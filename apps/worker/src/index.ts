import "dotenv/config";
import { Queue, Worker } from "bullmq";
import { Redis } from "ioredis";
import { createLogger } from "@oracle/observability";
import { prisma } from "@oracle/database";
import { createSolanaConnection, reconcileSignature } from "@oracle/solana";
import { PredictPmAmmProvider } from "@oracle/protocol-predict";

const logger = createLogger("oracle-worker");

const redisUrl = process.env.REDIS_URL;
if (!redisUrl) {
  logger.error("REDIS_URL is not set; worker cannot start");
  process.exit(1);
}

const connection = new Redis(redisUrl, {
  maxRetriesPerRequest: null,
});

export const txReconcileQueue = new Queue("oracle-tx-reconcile", { connection });

const solanaConnection = createSolanaConnection();
const predictProvider = new PredictPmAmmProvider({
  connection: solanaConnection,
  network: "devnet",
});

// ---------------------------------------------------------------------------
// 1. Transaction Reconciliation Worker (BullMQ)
// ---------------------------------------------------------------------------
const txWorker = new Worker(
  "oracle-tx-reconcile",
  async (job) => {
    const { signature, network } = job.data as {
      signature: string;
      network: "devnet" | "mainnet-beta";
    };
    logger.info("Reconciling transaction", { jobId: job.id, signature, network });
    const reconciled = await reconcileSignature(solanaConnection, signature, network);

    await prisma.transaction.updateMany({
      where: { signature, network },
      data: {
        status: reconciled.status,
        confirmedAt: reconciled.status === "CONFIRMED" ? new Date() : undefined,
        blockTime: reconciled.blockTime ? new Date(reconciled.blockTime) : undefined,
        errorMessage: reconciled.error ?? undefined,
      },
    });

    if (reconciled.status === "PENDING" || reconciled.status === "UNKNOWN") {
      throw new Error(`Transaction still ${reconciled.status}; retrying`);
    }

    logger.info("Transaction reconciled", { signature, status: reconciled.status });
    return reconciled;
  },
  {
    connection,
    concurrency: 5,
  },
);

txWorker.on("failed", (job, err) => {
  logger.warn("Transaction reconciliation job failed", {
    jobId: job?.id,
    attemptsMade: job?.attemptsMade,
    error: err.message,
  });
});

// ---------------------------------------------------------------------------
// 2. Strategy Runner Actor (evaluates published strategies & active followers)
// ---------------------------------------------------------------------------
async function runStrategyRunnerTick() {
  try {
    const strategies = await prisma.strategy.findMany({
      where: { visibility: "PUBLIC" },
      include: { subscriptions: { where: { status: "ACTIVE" } } },
      take: 25,
    });
    if (strategies.length === 0) return;

    const markets = await predictProvider
      .listMarkets({ status: "ACTIVE", sort: "liquidity", limit: 3, offset: 0 })
      .catch(() => null);
    const topMarket = markets?.items[0];
    if (!topMarket) return;

    for (const st of strategies) {
      if (st.subscriptions.length === 0) continue;
      const cfg = (st.configuration ?? {}) as { strategyType?: string; minEdgeBps?: number };
      const yesPct = (topMarket.outcomes[0].price * 100).toFixed(1);

      await prisma.auditLog
        .create({
          data: {
            actorType: "WORKER",
            actorId: "strategy-runner",
            action: "STRATEGY_TICK",
            resourceType: "STRATEGY",
            resourceId: st.id,
            metadata: {
              strategyName: st.name,
              strategyType: cfg.strategyType ?? "CUSTOM",
              activeFollowers: st.subscriptions.length,
              scannedMarket: topMarket.title,
              marketAddress: topMarket.address,
              yesPct,
              checkedAt: new Date().toISOString(),
            },
          },
        })
        .catch(() => {});
    }

    logger.info("Strategy runner tick completed", {
      strategiesEvaluated: strategies.length,
      topMarket: topMarket.title,
    });
  } catch (err) {
    logger.warn("Strategy runner tick error", {
      error: err instanceof Error ? err.message : String(err),
    });
  }
}

// ---------------------------------------------------------------------------
// 3. X Relay Actor (polls @oracle_fun mentions when API credits are available)
// ---------------------------------------------------------------------------
async function runXRelayTick() {
  const apiUrl = process.env.API_URL;
  const bearer = process.env.X_BEARER_TOKEN;
  if (!apiUrl || !bearer) return;

  try {
    const resp = await fetch(`${apiUrl.replace(/\/$/, "")}/api/v1/x/poll-mentions`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ autoReply: true, maxResults: 5 }),
    });
    const body = (await resp.json().catch(() => ({}))) as {
      count?: number;
      error?: { message?: string };
    };
    if (!resp.ok) {
      logger.info("X relay tick skipped", { reason: body.error?.message ?? `HTTP ${resp.status}` });
      return;
    }
    logger.info("X relay tick synced mentions", { count: body.count ?? 0 });
  } catch (err) {
    logger.warn("X relay tick error", {
      error: err instanceof Error ? err.message : String(err),
    });
  }
}

// Schedule actors cleanly without overlapping
const STRATEGY_INTERVAL_MS = 5 * 60_000;
const X_RELAY_INTERVAL_MS = 2 * 60_000;

setInterval(() => {
  runStrategyRunnerTick().catch(() => {});
}, STRATEGY_INTERVAL_MS);

setInterval(() => {
  runXRelayTick().catch(() => {});
}, X_RELAY_INTERVAL_MS);

// Initial boot tick after 10 seconds
setTimeout(() => {
  runStrategyRunnerTick().catch(() => {});
}, 10_000);

logger.info("ORACLE worker started", {
  actors: ["tx-reconcile", "strategy-runner", "x-relay"],
});
