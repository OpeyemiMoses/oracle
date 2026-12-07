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
// 2. Strategy Runner Actor (evaluates published strategies via Groq test-read)
// ---------------------------------------------------------------------------
let strategyRotationIdx = 0;

async function runStrategyRunnerTick() {
  try {
    const strategies = await prisma.strategy.findMany({
      where: { visibility: "PUBLIC" },
      include: {
        subscriptions: { where: { status: "ACTIVE" } },
      },
      take: 12,
    });
    if (strategies.length === 0) return;

    const markets = await predictProvider
      .listMarkets({ status: "ACTIVE", sort: "liquidity", limit: 6, offset: 0 })
      .catch(() => null);
    const activeMarkets = markets?.items ?? [];
    if (activeMarkets.length === 0) return;

    const apiUrl = process.env.API_URL?.replace(/\/$/, "");
    const targetMarket = activeMarkets[strategyRotationIdx % activeMarkets.length]!;
    strategyRotationIdx += 1;

    for (const st of strategies) {
      const cfg = (st.configuration ?? {}) as {
        strategyType?: string;
        minEdgeBps?: number;
        maxPositionUsdc?: number;
      };
      const strategyType = cfg.strategyType ?? "PROBABILITY_EDGE";
      const minEdgeBps = typeof cfg.minEdgeBps === "number" ? cfg.minEdgeBps : 250;
      const yesPct = (targetMarket.outcomes[0].price * 100).toFixed(1);

      let decision: "BUY_YES" | "BUY_NO" | "HOLD" = "HOLD";
      let edgeBps = 0;
      let modelEstimateYes = targetMarket.outcomes[0].price;
      let reasoning = "Scanned market odds; awaiting live Groq evaluation.";
      let execution: { executed: boolean; signature?: string; reason?: string } | null = null;

      if (apiUrl) {
        try {
          const readResp = await fetch(`${apiUrl}/api/v1/agents/test-read`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({
              marketAddress: targetMarket.address,
              strategyType,
              minEdgeBps,
            }),
          });
          if (readResp.ok) {
            const readData = (await readResp.json()) as {
              decision: "BUY_YES" | "BUY_NO" | "HOLD";
              edgeBps: number;
              modelEstimateYes: number;
              reasoning: string;
            };
            decision = readData.decision;
            edgeBps = readData.edgeBps;
            modelEstimateYes = readData.modelEstimateYes;
            reasoning = readData.reasoning;
          }
        } catch {
          // Keep graceful HOLD if Groq is temporarily rate-limited
        }

        // If model found actionable edge and owner has an active linked Buying Key, execute capped Devnet swap
        if (decision !== "HOLD") {
          const ownerWalletRow = await prisma.wallet.findFirst({
            where: { userId: st.ownerUserId, isBurner: false },
            orderBy: { connectedAt: "desc" },
          });
          const ownerPubkey = ownerWalletRow?.publicKey;
          const bindingRow = ownerPubkey
            ? await prisma.auditLog.findFirst({
                where: { action: "X_HANDLE_BINDING", resourceType: "X_HANDLE" },
                orderBy: { createdAt: "desc" },
              })
            : null;
          const meta = bindingRow?.metadata as
            | { ownerWallet?: string; handle?: string; revoked?: boolean; perTradeCapUsdc?: number }
            | undefined;
          if (meta && !meta.revoked && meta.handle && ownerPubkey && meta.ownerWallet === ownerPubkey) {
            const side = decision === "BUY_YES" ? "yes" : "no";
            const tradeSize = Math.min(meta.perTradeCapUsdc ?? 2, cfg.maxPositionUsdc ?? 2, 2);
            try {
              const execResp = await fetch(`${apiUrl}/api/v1/x/execute-tweet`, {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({
                  senderHandle: meta.handle,
                  commandText: `@oracle_fun buy ${tradeSize} ${side} on ${targetMarket.title}`,
                }),
              });
              const execData = (await execResp.json().catch(() => ({}))) as {
                executed?: boolean;
                signature?: string;
                reason?: string;
              };
              execution = {
                executed: Boolean(execData.executed),
                signature: execData.signature,
                reason: execData.reason,
              };
            } catch (err) {
              execution = {
                executed: false,
                reason: err instanceof Error ? err.message : "Execution call failed",
              };
            }
          }
        }
      }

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
              strategyType,
              activeFollowers: st.subscriptions.length,
              scannedMarket: targetMarket.title,
              marketAddress: targetMarket.address,
              yesPct,
              modelEstimateYesPct: (modelEstimateYes * 100).toFixed(1),
              decision,
              edgeBps,
              reasoning: reasoning.slice(0, 280),
              execution,
              checkedAt: new Date().toISOString(),
            },
          },
        })
        .catch(() => {});
    }

    logger.info("Strategy runner tick completed", {
      strategiesEvaluated: strategies.length,
      scannedMarket: targetMarket.title,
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
