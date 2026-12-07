import "dotenv/config";
import { Queue, Worker } from "bullmq";
import { Redis } from "ioredis";
import { createLogger } from "@oracle/observability";
import { prisma } from "@oracle/database";
import { createSolanaConnection, reconcileSignature } from "@oracle/solana";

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

const txWorker = new Worker(
  "oracle-tx-reconcile",
  async (job) => {
    const { signature, network } = job.data as { signature: string; network: "devnet" | "mainnet-beta" };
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

logger.info("ORACLE worker started", { queues: ["oracle-tx-reconcile"] });
