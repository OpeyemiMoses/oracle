import { config as loadEnv } from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
loadEnv({ path: path.resolve(__dirname, "../../../.env") });

import Fastify from "fastify";
import cors from "@fastify/cors";
import cookie from "@fastify/cookie";
import rateLimit from "@fastify/rate-limit";
import { Redis } from "ioredis";
import { ZodError } from "zod";
import { prisma } from "@oracle/database";
import { createLogger, createTraceId } from "@oracle/observability";
import {
  buildWalletSignInMessage,
  generateNonce,
  generateSessionToken,
  hashToken,
  verifySolanaWalletSignature,
} from "@oracle/auth";
import {
  createSolanaConnection,
  getExplorerUrl,
  getSolanaNetwork,
  getWalletBalances,
  reconcileSignature,
} from "@oracle/solana";
import { PredictPmAmmProvider } from "@oracle/protocol-predict";
import { registerPhase2Routes } from "./routes/phase2.js";
import { registerXRoutes } from "./routes/x.js";
import {
  FaucetRequestSchema,
  MarketListQuerySchema,
  PredictionQuoteInputSchema,
  PrepareTradeInputSchema,
  ReconcileTransactionInputSchema,
  SolanaPublicKeySchema,
  WalletNonceRequestSchema,
  WalletVerifyRequestSchema,
} from "@oracle/validation";

const logger = createLogger("oracle-api");
const PORT = Number(process.env.PORT ?? process.env.API_PORT ?? 4000);
const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? process.env.APP_URL ?? "http://localhost:3005";
const SESSION_COOKIE = "oracle_session";

const app = Fastify({ logger: false });

await app.register(cors, {
  origin: (origin, cb) => {
    if (!origin) return cb(null, true);
    if (
      origin === APP_URL ||
      origin === "http://localhost:3000" ||
      origin === "http://localhost:3005" ||
      origin.endsWith(".up.railway.app")
    ) {
      return cb(null, true);
    }
    return cb(null, false);
  },
  credentials: true,
});
await app.register(cookie);
await app.register(rateLimit, {
  max: 120,
  timeWindow: "1 minute",
});

const solanaConnection = createSolanaConnection();
const network = getSolanaNetwork();
const predictProvider = new PredictPmAmmProvider({
  connection: solanaConnection,
  network,
});

const redis = process.env.REDIS_URL
  ? new Redis(process.env.REDIS_URL, { maxRetriesPerRequest: 2, lazyConnect: true })
  : null;

if (redis) {
  redis.on("error", (err) => {
    logger.warn("Redis connection error", { error: err.message });
  });
}

// Structured error handler
app.setErrorHandler((err, _req, reply) => {
  const traceId = createTraceId();
  if (err instanceof ZodError) {
    return reply.status(400).send({
      error: {
        code: "VALIDATION_ERROR",
        message: "Invalid request payload",
        details: err.flatten(),
        traceId,
      },
    });
  }
  const message = err instanceof Error ? err.message : "Internal server error";
  logger.error("API error", { traceId, message });
  return reply.status(500).send({
    error: {
      code: "INTERNAL_ERROR",
      message,
      traceId,
    },
  });
});

// Helper: resolve authenticated session if present
async function getSessionUser(cookieToken?: string) {
  if (!cookieToken) return null;
  const tokenHash = hashToken(cookieToken);
  const session = await prisma.session.findUnique({
    where: { tokenHash },
    include: { user: { include: { wallets: true } } },
  });
  if (!session || session.revokedAt || session.expiresAt < new Date()) {
    return null;
  }
  return session.user;
}

// ---------------------------------------------------------------------------
// Health & Capabilities
// ---------------------------------------------------------------------------

app.get("/api/v1/health", async () => {
  const checkedAt = new Date().toISOString();

  const dbCheck = await (async () => {
    const t0 = Date.now();
    try {
      await prisma.$queryRaw`SELECT 1`;
      return { provider: "postgres", status: "healthy", latencyMs: Date.now() - t0, checkedAt };
    } catch (e) {
      return {
        provider: "postgres",
        status: "unavailable",
        latencyMs: null,
        checkedAt,
        details: e instanceof Error ? e.message : String(e),
      };
    }
  })();

  const redisCheck = await (async () => {
    if (!redis) {
      return { provider: "redis", status: "unavailable", latencyMs: null, checkedAt, details: "REDIS_URL not configured" };
    }
    const t0 = Date.now();
    try {
      const pong = await redis.ping();
      return {
        provider: "redis",
        status: pong === "PONG" ? "healthy" : "degraded",
        latencyMs: Date.now() - t0,
        checkedAt,
      };
    } catch (e) {
      return {
        provider: "redis",
        status: "unavailable",
        latencyMs: null,
        checkedAt,
        details: e instanceof Error ? e.message : String(e),
      };
    }
  })();

  const rpcCheck = await (async () => {
    const t0 = Date.now();
    try {
      const slot = await solanaConnection.getSlot("confirmed");
      return {
        provider: "solana-rpc",
        status: "healthy",
        latencyMs: Date.now() - t0,
        checkedAt,
        details: `network=${network} slot=${slot}`,
      };
    } catch (e) {
      return {
        provider: "solana-rpc",
        status: "unavailable",
        latencyMs: null,
        checkedAt,
        details: e instanceof Error ? e.message : String(e),
      };
    }
  })();

  const allHealthy = [dbCheck, redisCheck, rpcCheck].every((c) => c.status === "healthy");
  return {
    status: allHealthy ? "healthy" : "degraded",
    network,
    checkedAt,
    providers: [dbCheck, redisCheck, rpcCheck],
  };
});

app.get("/api/v1/capabilities", async () => {
  return {
    network,
    prediction: predictProvider.getCapabilities(),
    perps: {
      provider: "phoenix-solana",
      network: "mainnet-beta",
      readOnlyAvailable: true,
      tradingEnabled: false,
      gatedReason:
        "Phoenix Perps on Solana is mainnet-beta and gated (requires referral or builder onboarding). Exposed as LIVE MAINNET READ-ONLY until onboarding and mainnet execution authorization.",
    },
  };
});

// ---------------------------------------------------------------------------
// Wallet Authentication (Nonce + Ed25519 Signature)
// ---------------------------------------------------------------------------

app.post("/api/v1/auth/nonce", async (req, reply) => {
  const body = WalletNonceRequestSchema.parse(req.body);
  const nonce = generateNonce();
  const domain = new URL(APP_URL).host;
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 5 * 60_000);

  await prisma.walletNonce.create({
    data: {
      publicKey: body.publicKey,
      nonce,
      domain,
      expiresAt,
      createdAt: now,
    },
  });

  const message = buildWalletSignInMessage({
    domain,
    publicKey: body.publicKey,
    nonce,
    network,
    issuedAt: now.toISOString(),
    expiresAt: expiresAt.toISOString(),
  });

  return reply.send({
    nonce,
    message,
    expiresAt: expiresAt.toISOString(),
  });
});

app.post("/api/v1/auth/verify", async (req, reply) => {
  const body = WalletVerifyRequestSchema.parse(req.body);

  const record = await prisma.walletNonce.findUnique({ where: { nonce: body.nonce } });
  if (!record || record.publicKey !== body.publicKey) {
    return reply.status(401).send({
      error: { code: "INVALID_NONCE", message: "Nonce not found for this wallet." },
    });
  }
  if (record.usedAt || record.expiresAt < new Date()) {
    return reply.status(401).send({
      error: { code: "EXPIRED_NONCE", message: "Nonce has expired or was already used." },
    });
  }

  const message = buildWalletSignInMessage({
    domain: record.domain,
    publicKey: record.publicKey,
    nonce: record.nonce,
    network,
    issuedAt: record.createdAt.toISOString(),
    expiresAt: record.expiresAt.toISOString(),
  });

  const valid = verifySolanaWalletSignature({
    message,
    signatureBase58: body.signature,
    publicKeyBase58: body.publicKey,
  });

  if (!valid) {
    return reply.status(401).send({
      error: { code: "INVALID_SIGNATURE", message: "Wallet signature verification failed." },
    });
  }

  // Mark nonce used + upsert wallet & user atomically
  const sessionToken = generateSessionToken();
  const tokenHash = hashToken(sessionToken);
  const sessionExpires = new Date(Date.now() + 7 * 24 * 60 * 60_000);

  const result = await prisma.$transaction(async (tx) => {
    await tx.walletNonce.update({
      where: { id: record.id },
      data: { usedAt: new Date() },
    });

    let wallet = await tx.wallet.findUnique({
      where: { chain_publicKey: { chain: "solana", publicKey: body.publicKey } },
      include: { user: true },
    });

    if (!wallet) {
      const short = `${body.publicKey.slice(0, 4)}_${body.publicKey.slice(-4)}`;
      const user = await tx.user.create({
        data: {
          username: `trader_${short}_${Date.now().toString(36).slice(-4)}`,
          displayName: body.label ?? `Solana ${short}`,
          wallets: {
            create: {
              publicKey: body.publicKey,
              chain: "solana",
              network,
              label: body.label ?? "Primary Solana Wallet",
              isPrimary: true,
              lastVerifiedAt: new Date(),
            },
          },
        },
      });
      wallet = await tx.wallet.findUniqueOrThrow({
        where: { chain_publicKey: { chain: "solana", publicKey: body.publicKey } },
        include: { user: true },
      });
      await tx.auditLog.create({
        data: {
          actorType: "USER",
          actorId: user.id,
          action: "WALLET_VERIFIED_SIGNUP",
          resourceType: "WALLET",
          resourceId: wallet.id,
          metadata: { publicKey: body.publicKey, network },
        },
      });
    } else {
      await tx.wallet.update({
        where: { id: wallet.id },
        data: { lastVerifiedAt: new Date() },
      });
    }

    await tx.session.create({
      data: {
        userId: wallet.userId,
        tokenHash,
        expiresAt: sessionExpires,
      },
    });

    return { user: wallet.user, wallet };
  }, { timeout: 20_000, maxWait: 10_000 });

  reply.setCookie(SESSION_COOKIE, sessionToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: sessionExpires,
  });

  return reply.send({
    authenticated: true,
    user: {
      id: result.user.id,
      username: result.user.username,
      displayName: result.user.displayName,
    },
    wallet: {
      id: result.wallet.id,
      publicKey: result.wallet.publicKey,
      network: result.wallet.network,
    },
  });
});

app.get("/api/v1/me", async (req, reply) => {
  const user = await getSessionUser(req.cookies[SESSION_COOKIE]);
  if (!user) {
    return reply.status(401).send({
      error: { code: "UNAUTHENTICATED", message: "No active wallet session." },
    });
  }
  return reply.send({
    id: user.id,
    username: user.username,
    displayName: user.displayName,
    profileVisibility: user.profileVisibility,
    wallets: user.wallets.map((w) => ({
      id: w.id,
      publicKey: w.publicKey,
      network: w.network,
      label: w.label,
      isPrimary: w.isPrimary,
      lastVerifiedAt: w.lastVerifiedAt,
    })),
  });
});

// ---------------------------------------------------------------------------
// PREDICT pm-AMM Markets, Quotes, Unsigned Trade Preparation & Faucet
// ---------------------------------------------------------------------------

app.get("/api/v1/markets", async (req, reply) => {
  const query = MarketListQuerySchema.parse(req.query);
  const [result, privateRows] = await Promise.all([
    predictProvider.listMarkets(query),
    prisma.auditLog.findMany({
      where: { action: "MARKET_VISIBILITY", resourceType: "MARKET" },
      select: { resourceId: true, metadata: true },
    }),
  ]);
  const privateSet = new Set(
    privateRows
      .filter((r) => (r.metadata as { visibility?: string } | null)?.visibility === "PRIVATE")
      .map((r) => r.resourceId),
  );
  const publicItems = result.items.filter((m) => !privateSet.has(m.address));
  return reply.send({
    provider: "predict-pm-amm",
    network,
    freshness: result.freshness,
    observedAt: result.observedAt,
    total: Math.max(0, result.total - privateSet.size),
    limit: query.limit,
    offset: query.offset,
    items: publicItems,
  });
});

app.get("/api/v1/markets/:marketId", async (req, reply) => {
  const { marketId } = req.params as { marketId: string };
  const market = await predictProvider.getMarket(marketId);
  if (!market) {
    return reply.status(404).send({
      error: { code: "MARKET_NOT_FOUND", message: `Market ${marketId} not found on ${network}.` },
    });
  }
  const visRow = await prisma.auditLog.findFirst({
    where: {
      action: "MARKET_VISIBILITY",
      resourceType: "MARKET",
      resourceId: market.address,
    },
    orderBy: { createdAt: "desc" },
  });
  const visibility =
    (visRow?.metadata as { visibility?: string } | null)?.visibility === "PRIVATE"
      ? "PRIVATE"
      : "PUBLIC";
  return reply.send({ ...market, visibility });
});

app.post("/api/v1/markets/quote", async (req, reply) => {
  const input = PredictionQuoteInputSchema.parse(req.body);
  const quote = await predictProvider.getQuote(input);
  return reply.send(quote);
});

app.post("/api/v1/markets/trade/prepare", async (req, reply) => {
  const input = PrepareTradeInputSchema.parse(req.body);
  const bundle = await predictProvider.prepareSwapTransaction(input);
  return reply.send(bundle);
});

app.post("/api/v1/markets/faucet", async (req, reply) => {
  const input = FaucetRequestSchema.parse(req.body);
  const res = await predictProvider.requestDevnetFaucet(input.wallet);
  if (!res.ok) {
    return reply.status(429).send({
      error: {
        code: "FAUCET_UNAVAILABLE",
        message: res.error ?? "Faucet request rejected.",
        details: { retryAfter: res.retryAfter },
      },
    });
  }
  return reply.send({
    ...res,
    explorerUrl: res.signature ? getExplorerUrl(res.signature, "tx", network) : null,
  });
});

// ---------------------------------------------------------------------------
// Transaction Reconciliation (Authoritative Chain Verification)
// ---------------------------------------------------------------------------

app.post("/api/v1/transactions/reconcile", async (req, reply) => {
  const input = ReconcileTransactionInputSchema.parse(req.body);
  const reconciled = await reconcileSignature(solanaConnection, input.signature, network);
  const sessionUser = await getSessionUser(req.cookies[SESSION_COOKIE]);

  const txRecord = await prisma.transaction.upsert({
    where: {
      network_signature: {
        network,
        signature: input.signature,
      },
    },
    create: {
      userId: sessionUser?.id ?? null,
      walletAddress: input.walletPublicKey,
      network,
      signature: input.signature,
      actionType: input.actionType,
      status: reconciled.status,
      blockTime: reconciled.blockTime ? new Date(reconciled.blockTime) : null,
      confirmedAt: reconciled.status === "CONFIRMED" ? new Date() : null,
      errorMessage: reconciled.error,
      idempotencyKey: input.idempotencyKey,
      metadata: {
        marketAddress: input.marketAddress ?? null,
        confirmationStatus: reconciled.confirmationStatus,
        slot: reconciled.slot,
      },
    },
    update: {
      status: reconciled.status,
      blockTime: reconciled.blockTime ? new Date(reconciled.blockTime) : undefined,
      confirmedAt: reconciled.status === "CONFIRMED" ? new Date() : undefined,
      errorMessage: reconciled.error,
      metadata: {
        marketAddress: input.marketAddress ?? null,
        confirmationStatus: reconciled.confirmationStatus,
        slot: reconciled.slot,
      },
    },
  });

  await prisma.auditLog.create({
    data: {
      actorType: sessionUser ? "USER" : "WALLET",
      actorId: sessionUser?.id ?? input.walletPublicKey,
      action: "TRANSACTION_RECONCILED",
      resourceType: "TRANSACTION",
      resourceId: txRecord.id,
      metadata: {
        signature: input.signature,
        status: reconciled.status,
        network,
      },
    },
  });

  return reply.send({
    id: txRecord.id,
    ...reconciled,
  });
});

// ---------------------------------------------------------------------------
// Portfolio & Balances (Authoritative On-Chain + DB Activity)
// ---------------------------------------------------------------------------

app.get("/api/v1/portfolio/summary", async (req, reply) => {
  const query = req.query as { wallet?: string };
  const wallet = SolanaPublicKeySchema.parse(query.wallet);

  // Check if this wallet owns an active linked X Buying Key so X-autonomous positions show up in Unified Portfolio
  const xBindings = await prisma.auditLog.findMany({
    where: { action: "X_HANDLE_BINDING", resourceType: "X_HANDLE" },
    orderBy: { createdAt: "desc" },
    take: 30,
  });
  const latestByHandle = new Map<string, { ownerWallet?: string; buyingKeyPublicKey?: string; revoked?: boolean; handle?: string }>();
  for (const row of xBindings) {
    if (!row.resourceId || latestByHandle.has(row.resourceId)) continue;
    latestByHandle.set(
      row.resourceId,
      (row.metadata ?? {}) as { ownerWallet?: string; buyingKeyPublicKey?: string; revoked?: boolean; handle?: string },
    );
  }
  const linkedKeys = Array.from(latestByHandle.values())
    .filter((b) => !b.revoked && b.ownerWallet === wallet && b.buyingKeyPublicKey)
    .map((b) => ({ pubkey: b.buyingKeyPublicKey!, handle: b.handle ?? "@x" }));

  const trackedWallets = [wallet, ...linkedKeys.map((k) => k.pubkey)];

  const [balances, mainPositions, linkedPositionsArr, recentTransactions] = await Promise.all([
    getWalletBalances(
      solanaConnection,
      wallet,
      predictProvider.collateralMint.toBase58(),
      predictProvider.collateralDecimals,
      network,
    ),
    predictProvider.getUserPositions(wallet),
    Promise.all(
      linkedKeys.map(async (k) => {
        const ps = await predictProvider.getUserPositions(k.pubkey).catch(() => []);
        return ps.map((p) => ({
          ...p,
          marketTitle: `${p.marketTitle} (${k.handle} Key)`,
          managedByXHandle: k.handle,
        }));
      }),
    ),
    prisma.transaction.findMany({
      where: { walletAddress: { in: trackedWallets }, network },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
  ]);

  const positions = [...mainPositions, ...linkedPositionsArr.flat()];
  const totalPositionsMicro = positions.reduce((acc, p) => acc + Number(p.estimatedValueMicro), 0);
  const totalCollateralMicro = Number(balances.collateralMicro);

  return reply.send({
    wallet,
    network,
    freshness: network === "devnet" ? "TESTNET" : "LIVE",
    observedAt: new Date().toISOString(),
    balances,
    predictions: {
      count: positions.length,
      estimatedValueMicro: String(totalPositionsMicro),
      estimatedValueHuman: (totalPositionsMicro / 1_000_000).toFixed(2),
      positions,
    },
    totals: {
      collateralPlusPredictionsMicro: String(totalCollateralMicro + totalPositionsMicro),
      collateralPlusPredictionsHuman: ((totalCollateralMicro + totalPositionsMicro) / 1_000_000).toFixed(2),
      currency: predictProvider.collateralSymbol,
      note: "SOL balance is reported separately from mUSDC collateral and prediction positions (no unpriced conversion).",
    },
    recentTransactions: recentTransactions.map((t) => ({
      id: t.id,
      signature: t.signature,
      actionType: t.actionType,
      status: t.status,
      network: t.network,
      submittedAt: t.submittedAt,
      confirmedAt: t.confirmedAt,
      explorerUrl: t.signature ? getExplorerUrl(t.signature, "tx", network) : null,
    })),
  });
});

app.get("/api/v1/portfolio/predictions", async (req, reply) => {
  const query = req.query as { wallet?: string };
  const wallet = SolanaPublicKeySchema.parse(query.wallet);
  const positions = await predictProvider.getUserPositions(wallet);
  return reply.send({
    wallet,
    network,
    freshness: network === "devnet" ? "TESTNET" : "LIVE",
    observedAt: new Date().toISOString(),
    positions,
  });
});

// ---------------------------------------------------------------------------
// Phoenix Perps (Read-Only Mainnet Preview — Trading Honestly Gated)
// ---------------------------------------------------------------------------

let phoenixCache: { fetchedAt: number; data: unknown } | null = null;

app.get("/api/v1/perps/markets", async (_req, reply) => {
  const now = Date.now();
  if (phoenixCache && now - phoenixCache.fetchedAt < 15_000) {
    return reply.send({
      provider: "phoenix-solana",
      network: "mainnet-beta",
      freshness: "CACHED",
      tradingEnabled: false,
      gated: true,
      observedAt: new Date(phoenixCache.fetchedAt).toISOString(),
      markets: phoenixCache.data,
    });
  }

  const baseUrl = process.env.PERPS_API_URL ?? "https://perp-api.phoenix.trade";
  try {
    const [statusResp, exResp] = await Promise.all([
      fetch(`${baseUrl}/v1/view/exchange/status`),
      fetch(`${baseUrl}/v1/view/exchange`),
    ]);
    if (!exResp.ok) {
      throw new Error(`Phoenix REST API returned HTTP ${exResp.status}`);
    }
    const statusJson = (await statusResp.json().catch(() => ({}))) as {
      active?: boolean;
      gated?: boolean;
    };
    const exJson = (await exResp.json()) as { markets?: unknown[] };
    const markets = Array.isArray(exJson.markets) ? exJson.markets : [];
    phoenixCache = { fetchedAt: now, data: markets };
    return reply.send({
      provider: "phoenix-solana",
      network: "mainnet-beta",
      freshness: "LIVE",
      tradingEnabled: false,
      gated: Boolean(statusJson.gated ?? true),
      observedAt: new Date(now).toISOString(),
      total: markets.length,
      markets: markets.slice(0, 50),
    });
  } catch (err) {
    return reply.status(503).send({
      error: {
        code: "PERPS_PROVIDER_UNAVAILABLE",
        message: err instanceof Error ? err.message : "Phoenix REST API unavailable",
      },
    });
  }
});

registerPhase2Routes(app, predictProvider);
registerXRoutes(app, predictProvider);

// Start server
app.listen({ port: PORT, host: "0.0.0.0" }).then(() => {
  logger.info("ORACLE API listening", { port: PORT, network });
});
