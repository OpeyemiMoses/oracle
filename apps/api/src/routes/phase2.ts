import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { prisma } from "@oracle/database";
import { runResearchPipeline } from "@oracle/intelligence";
import {
  CreateAgentInputSchema,
  evaluateAgentProposal,
  simulatePaperPredictionFill,
  type AgentApprovalMode,
} from "@oracle/agents";
import {
  GAME_CATALOG,
  GameTypeSchema,
  generateSessionSeed,
  validateGameCompletion,
} from "@oracle/games";
import type { PredictPmAmmProvider } from "@oracle/protocol-predict";
import { SolanaPublicKeySchema } from "@oracle/validation";
import {
  ComputeBudgetProgram,
  PublicKey,
  Transaction,
  TransactionInstruction,
  createSolanaConnection,
  getSolanaNetwork,
  getSolanaRpcUrl,
} from "@oracle/solana";

const ResearchRequestSchema = z.object({
  question: z.string().trim().min(4).max(600),
  marketAddress: SolanaPublicKeySchema.optional(),
  assetSymbol: z.string().trim().max(24).optional(),
  includeModelEstimate: z.boolean().default(false),
});

const AgentProposeSchema = z.object({
  marketAddress: SolanaPublicKeySchema,
  direction: z.enum(["usdcToYes", "usdcToNo", "yesToUsdc", "noToUsdc"]).default("usdcToYes"),
  tradeSizeUsdc: z.coerce.number().positive(),
  slippageBps: z.coerce.number().int().min(10).max(5000).default(100),
  reasoningSummary: z.string().trim().min(4).max(400),
  idempotencyKey: z.string().trim().min(8).max(128).optional(),
});

const PrepareLiquiditySchema = z.object({
  marketAddress: SolanaPublicKeySchema,
  walletPublicKey: SolanaPublicKeySchema,
  amountMicro: z.coerce.number().int().positive(),
});

const PrepareCreateMarketSchema = z.object({
  walletPublicKey: SolanaPublicKeySchema,
  name: z.string().trim().min(3).max(64),
  durationSecs: z.coerce.number().int().min(300).max(365 * 86_400),
  initialPriceBps: z.coerce.number().int().min(100).max(9900).default(5000),
  initialLiquidityMicro: z.coerce.number().int().min(0).default(50_000_000),
});

const CreatePostSchema = z.object({
  authorName: z.string().trim().min(2).max(48),
  wallet: SolanaPublicKeySchema.optional(),
  body: z.string().trim().min(2).max(1000),
  marketId: z.string().trim().max(80).optional(),
});

const CompleteGameSchema = z.object({
  claimedScore: z.coerce.number().int().min(0).max(1_000_000),
  eventsCount: z.coerce.number().int().min(0).optional(),
  replayTrace: z
    .object({
      checkpoints: z.array(z.coerce.number().min(0).max(100)).max(16).optional(),
      jumps: z.array(z.coerce.number().min(0)).max(500).optional(),
    })
    .optional(),
});

async function ensureUserForWallet(wallet?: string): Promise<string> {
  if (wallet) {
    const existing = await prisma.wallet.findUnique({
      where: { chain_publicKey: { chain: "solana", publicKey: wallet } },
    });
    if (existing) return existing.userId;
    const short = `${wallet.slice(0, 4)}_${wallet.slice(-4)}`;
    const user = await prisma.user.create({
      data: {
        username: `trader_${short}_${Date.now().toString(36).slice(-4)}`,
        displayName: `Solana ${short}`,
        wallets: {
          create: {
            publicKey: wallet,
            chain: "solana",
            network: getSolanaNetwork(),
            label: "Connected Wallet",
            isPrimary: true,
          },
        },
      },
    });
    return user.id;
  }

  const guest = await prisma.user.upsert({
    where: { username: "oracle_workspace_guest" },
    create: {
      username: "oracle_workspace_guest",
      displayName: "ORACLE Workspace User",
    },
    update: {},
  });
  return guest.id;
}

export function registerPhase2Routes(
  app: FastifyInstance,
  predictProvider: PredictPmAmmProvider,
) {
  // -------------------------------------------------------------------------
  // Oracle Intelligence (Evidence-backed AI Research with Groq)
  // -------------------------------------------------------------------------
  app.post("/api/v1/intelligence/research", async (req, reply) => {
    const body = ResearchRequestSchema.parse(req.body);
    let marketContext = null;

    if (body.marketAddress) {
      const m = await predictProvider.getMarket(body.marketAddress);
      if (m) {
        marketContext = {
          marketId: m.marketId,
          address: m.address,
          title: m.title,
          yesPrice: m.outcomes[0].price,
          noPrice: m.outcomes[1].price,
          liquidityHuman: (Number(m.liquidityMicro) / 1_000_000).toFixed(2),
          closeAt: m.closeAt,
          status: m.status,
          resolutionDisclosure: m.resolutionDisclosure,
          observedAt: m.observedAt,
        };
      }
    }

    const result = await runResearchPipeline({
      question: body.question,
      marketContext,
      assetSymbol: body.assetSymbol ?? null,
      includeModelEstimate: body.includeModelEstimate,
    });

    const report = await prisma.researchReport.create({
      data: {
        assetSymbol: body.assetSymbol ?? null,
        question: body.question,
        summary: result.summary,
        structuredResult: result.structuredResult as object,
        modelProvider: result.modelProvider,
        modelName: result.modelName,
        promptVersion: result.promptVersion,
        sources: {
          create: result.sources.map((s) => ({
            url: s.url,
            title: s.title,
            publisher: s.publisher,
            publishedAt: s.publishedAt ? new Date(s.publishedAt) : null,
            retrievedAt: new Date(s.retrievedAt),
            excerpt: s.excerpt,
            contentHash: s.contentHash,
          })),
        },
      },
      include: { sources: true },
    });

    return reply.send({
      id: report.id,
      ...result,
    });
  });

  app.get("/api/v1/intelligence/research", async (_req, reply) => {
    const reports = await prisma.researchReport.findMany({
      orderBy: { createdAt: "desc" },
      take: 15,
      include: { sources: true },
    });
    return reply.send({ items: reports });
  });

  // -------------------------------------------------------------------------
  // Trading Agents (Deterministic Policy Engine + Bounded Buying Keys + Audit Trail)
  // -------------------------------------------------------------------------
  app.get("/api/v1/agents", async (_req, reply) => {
    const agents = await prisma.agent.findMany({
      orderBy: { createdAt: "desc" },
      take: 30,
      include: {
        permissions: true,
        proposals: { orderBy: { createdAt: "desc" }, take: 10 },
        auditEvents: { orderBy: { createdAt: "desc" }, take: 10 },
      },
    });
    return reply.send({ items: agents });
  });

  app.post("/api/v1/agents", async (req, reply) => {
    const raw = req.body as Record<string, unknown>;
    const input = CreateAgentInputSchema.parse(raw);
    const wallet = typeof raw.wallet === "string" ? raw.wallet : undefined;
    const userId = await ensureUserForWallet(wallet);

    const expiresAt = new Date(Date.now() + input.expiresInDays * 86_400_000);
    const initialStatus = input.approvalMode === "PAPER" ? "PAPER" : "CONFIGURED";

    const agent = await prisma.agent.create({
      data: {
        userId,
        name: input.name,
        description: input.description ?? null,
        status: initialStatus,
        strategyType: input.strategyType,
        configuration: {
          cooldownSecs: input.cooldownSecs,
          minLiquidityUsdc: input.minLiquidityUsdc,
        },
        permissions: {
          create: {
            venue: input.venue,
            marketAllowlist: input.marketAllowlist,
            tokenAllowlist: input.tokenAllowlist,
            maxTradeSize: input.maxTradeSize,
            maxExposure: input.maxExposure,
            dailyLossLimit: input.dailyLossLimit,
            maxDrawdown: input.maxDrawdown,
            maxTradesPerDay: input.maxTradesPerDay,
            maxSlippageBps: input.maxSlippageBps,
            expiresAt,
            approvalMode: input.approvalMode,
          },
        },
        auditEvents: {
          create: {
            actorType: "USER",
            actorId: userId,
            eventType: "AGENT_CREATED",
            details: {
              strategyType: input.strategyType,
              approvalMode: input.approvalMode,
              maxTradeSize: input.maxTradeSize,
              maxExposure: input.maxExposure,
            },
          },
        },
      },
      include: { permissions: true, proposals: true, auditEvents: true },
    });

    return reply.status(201).send(agent);
  });

  app.post("/api/v1/agents/:id/propose", async (req, reply) => {
    const { id } = req.params as { id: string };
    const input = AgentProposeSchema.parse(req.body);

    const agent = await prisma.agent.findUnique({
      where: { id },
      include: { permissions: true, proposals: { orderBy: { createdAt: "desc" }, take: 20 } },
    });
    if (!agent || !agent.permissions[0]) {
      return reply.status(404).send({
        error: { code: "AGENT_NOT_FOUND", message: "Agent or permission scope not found." },
      });
    }

    const perm = agent.permissions[0];
    const config = (agent.configuration as { cooldownSecs?: number; minLiquidityUsdc?: number }) ?? {};
    const market = await predictProvider.getMarket(input.marketAddress);
    const marketLiquidityUsdc = market ? Number(market.liquidityMicro) / 1_000_000 : 0;

    const todayStart = new Date();
    todayStart.setUTCHours(0, 0, 0, 0);
    const tradesToday = agent.proposals.filter(
      (p) => p.createdAt >= todayStart && p.status !== "REJECTED" && p.status !== "BLOCKED",
    ).length;

    const evalResult = evaluateAgentProposal(
      {
        agentStatus: agent.status,
        venue: perm.venue,
        marketAllowlist: (perm.marketAllowlist as string[]) ?? [],
        tokenAllowlist: (perm.tokenAllowlist as string[]) ?? [],
        maxTradeSize: Number(perm.maxTradeSize),
        maxExposure: Number(perm.maxExposure),
        dailyLossLimit: Number(perm.dailyLossLimit),
        maxDrawdown: Number(perm.maxDrawdown),
        maxTradesPerDay: perm.maxTradesPerDay,
        cooldownSecs: config.cooldownSecs ?? 300,
        maxSlippageBps: perm.maxSlippageBps,
        minLiquidityUsdc: config.minLiquidityUsdc ?? 10,
        approvalMode: perm.approvalMode as AgentApprovalMode,
        expiresAt: perm.expiresAt,
        revokedAt: perm.revokedAt,
      },
      {
        idempotencyKey: input.idempotencyKey ?? `prop_${id.slice(0, 8)}_${Date.now()}`,
        venue: "predict",
        marketAddress: input.marketAddress,
        tokenSymbol: "USDC",
        direction: input.direction,
        tradeSizeUsdc: input.tradeSizeUsdc,
        slippageBps: input.slippageBps,
        marketLiquidityUsdc,
        reasoningSummary: input.reasoningSummary,
      },
      {
        currentExposureUsdc: 0,
        dailyLossUsdc: 0,
        drawdownPct: 0,
        tradesToday,
        secondsSinceLastTrade: null,
      },
    );

    const paperFill =
      evalResult.executionDisposition === "PAPER_SIMULATED" && market
        ? simulatePaperPredictionFill({
            tradeSizeUsdc: input.tradeSizeUsdc,
            spotPrice:
              input.direction === "usdcToNo" ? market.outcomes[1].price : market.outcomes[0].price,
          })
        : null;

    const proposalStatus = !evalResult.allowed
      ? "BLOCKED"
      : evalResult.executionDisposition === "PAPER_SIMULATED"
        ? "PAPER_EXECUTED"
        : "PENDING_APPROVAL";

    const proposal = await prisma.agentProposal.create({
      data: {
        agentId: agent.id,
        proposal: {
          marketAddress: input.marketAddress,
          marketTitle: market?.title ?? input.marketAddress,
          direction: input.direction,
          tradeSizeUsdc: input.tradeSizeUsdc,
          slippageBps: input.slippageBps,
          paperFill: paperFill ? { ...paperFill } : null,
        } as unknown as object,
        reasoningSummary: input.reasoningSummary,
        riskCheckResult: evalResult as unknown as object,
        status: proposalStatus,
        expiresAt: new Date(Date.now() + 10 * 60_000),
      },
    });

    await prisma.agentAuditEvent.create({
      data: {
        agentId: agent.id,
        actorType: "POLICY_ENGINE",
        actorId: "deterministic-risk-engine",
        eventType: evalResult.allowed ? "PROPOSAL_EVALUATED" : "PROPOSAL_RISK_BLOCKED",
        details: {
          proposalId: proposal.id,
          status: proposalStatus,
          reasons: evalResult.reasons,
          paperSimulated: Boolean(paperFill),
        },
      },
    });

    return reply.send({ proposal, evaluation: evalResult, paperFill });
  });

  app.post("/api/v1/agents/:id/pause", async (req, reply) => {
    const { id } = req.params as { id: string };
    const agent = await prisma.agent.update({
      where: { id },
      data: {
        status: "PAUSED",
        auditEvents: {
          create: {
            actorType: "USER",
            actorId: "owner",
            eventType: "AGENT_PAUSED",
            details: { reason: "Manual pause" },
          },
        },
      },
    });
    return reply.send(agent);
  });

  app.post("/api/v1/agents/:id/revoke", async (req, reply) => {
    const { id } = req.params as { id: string };
    const now = new Date();
    await prisma.agentPermission.updateMany({
      where: { agentId: id, revokedAt: null },
      data: { revokedAt: now },
    });
    const agent = await prisma.agent.update({
      where: { id },
      data: {
        status: "REVOKED",
        auditEvents: {
          create: {
            actorType: "USER",
            actorId: "owner",
            eventType: "AGENT_REVOKED",
            details: { revokedAt: now.toISOString() },
          },
        },
      },
    });
    return reply.send(agent);
  });

  app.delete("/api/v1/agents/:id", async (req, reply) => {
    const { id } = req.params as { id: string };
    await prisma.agentPermission.deleteMany({ where: { agentId: id } }).catch(() => {});
    await prisma.agentProposal.deleteMany({ where: { agentId: id } }).catch(() => {});
    await prisma.agentAuditEvent.deleteMany({ where: { agentId: id } }).catch(() => {});
    await prisma.agent.delete({ where: { id } }).catch(() => null);
    return reply.send({ ok: true, deleted: true, id });
  });

  // -------------------------------------------------------------------------
  // Earn / Liquidity & Market Creation (PREDICT pm-AMM)
  // -------------------------------------------------------------------------
  app.get("/api/v1/earn/pools", async (_req, reply) => {
    const [poolsRes, privateRows] = await Promise.all([
      predictProvider.listLiquidityPools(24),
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
    return reply.send({
      ...poolsRes,
      pools: poolsRes.pools.filter((p) => !privateSet.has(p.poolId)),
    });
  });

  app.post("/api/v1/markets/liquidity/prepare", async (req, reply) => {
    const input = PrepareLiquiditySchema.parse(req.body);
    const bundle = await predictProvider.prepareDepositLiquidityTransaction(input);
    return reply.send(bundle);
  });

  app.get("/api/v1/earn/positions", async (req, reply) => {
    const wallet = String((req.query as { wallet?: string }).wallet ?? "").trim();
    if (!wallet) {
      return reply.status(400).send({
        error: { code: "WALLET_REQUIRED", message: "Query parameter ?wallet=<pubkey> is required." },
      });
    }

    // Also include any linked X Buying Key + markets created by either wallet
    const xBindingRow = await prisma.auditLog
      .findFirst({
        where: { action: "X_HANDLE_BINDING", actorId: wallet },
        orderBy: { createdAt: "desc" },
      })
      .catch(() => null);
    const xMeta = (xBindingRow?.metadata ?? null) as
      | { buyingKeyPublicKey?: string; handle?: string; revoked?: boolean }
      | null;
    const xBuyingKey =
      xMeta && !xMeta.revoked && xMeta.buyingKeyPublicKey ? xMeta.buyingKeyPublicKey : null;
    const xHandle = xMeta?.handle ?? "@x";

    const creatorWallets = xBuyingKey ? [wallet, xBuyingKey] : [wallet];
    const createdRows = await prisma.auditLog
      .findMany({
        where: {
          action: "MARKET_VISIBILITY",
          actorId: { in: creatorWallets },
        },
        orderBy: { createdAt: "desc" },
        take: 40,
      })
      .catch(() => []);
    const extraMarkets = await Promise.all(
      createdRows
        .map((r) => {
          const meta = (r.metadata ?? {}) as { title?: string; marketAddress?: string };
          return {
            marketAddress: r.resourceId || meta.marketAddress || "",
            marketTitle: meta.title || "",
          };
        })
        .filter((m) => m.marketAddress.length >= 32)
        .map(async (m) => {
          if (m.marketTitle) return m;
          const live = await predictProvider.getMarket(m.marketAddress).catch(() => null);
          return {
            marketAddress: m.marketAddress,
            marketTitle: live?.title || `PREDICT Market ${m.marketAddress.slice(0, 8)}...`,
          };
        }),
    );

    const createdSet = new Set(extraMarkets.map((m) => m.marketAddress));

    const [ownerRes, xRes] = await Promise.all([
      predictProvider.listUserLpPositions(wallet, extraMarkets),
      xBuyingKey
        ? predictProvider.listUserLpPositions(xBuyingKey, extraMarkets)
        : Promise.resolve({ positions: [] }),
    ]);

    const annotate = async (
      items: typeof ownerRes.positions,
      isXKey: boolean,
    ) =>
      Promise.all(
        items.map(async (p) => {
          const isCreator = createdSet.has(p.marketAddress);
          let tradeCount = 0;
          if (isCreator) {
            tradeCount = await prisma.transaction
              .count({
                where: {
                  actionType: { in: ["PREDICT_SWAP", "PREDICT_ADD_LP", "PREDICT_LP_DEPOSIT"] },
                  metadata: { path: ["marketAddress"], equals: p.marketAddress },
                },
              })
              .catch(() => 0);
          }
          const canWithdraw = !isCreator || tradeCount === 0;
          return {
            ...p,
            marketTitle: isXKey ? `${p.marketTitle} (${xHandle} Key)` : p.marketTitle,
            isXKey,
            xHandle: isXKey ? xHandle : null,
            walletLabel: isXKey ? `${xHandle} Key` : null,
            isCreator,
            tradeCount,
            canWithdraw,
          };
        }),
      );

    const [annotatedOwner, annotatedX] = await Promise.all([
      annotate(ownerRes.positions, false),
      annotate(xRes.positions, true),
    ]);

    return reply.send({ positions: [...annotatedOwner, ...annotatedX] });
  });

  app.post("/api/v1/markets/liquidity/withdraw/prepare", async (req, reply) => {
    const input = z
      .object({
        marketAddress: SolanaPublicKeySchema,
        walletPublicKey: SolanaPublicKeySchema,
        sharesToBurnMicro: z.string().regex(/^\d+$/),
      })
      .parse(req.body);

    // Creator seed lock: if this wallet created the market and anyone else has traded, block unstaking seed
    const creatorRow = await prisma.auditLog
      .findFirst({
        where: {
          action: "MARKET_VISIBILITY",
          resourceId: input.marketAddress,
          actorId: input.walletPublicKey,
        },
        select: { id: true },
      })
      .catch(() => null);
    if (creatorRow) {
      const dbTrades = await prisma.transaction
        .count({
          where: {
            actionType: { in: ["PREDICT_SWAP", "PREDICT_ADD_LP", "PREDICT_LP_DEPOSIT"] },
            metadata: { path: ["marketAddress"], equals: input.marketAddress },
          },
        })
        .catch(() => 0);
      if (dbTrades > 0) {
        return reply.status(409).send({
          error: {
            code: "CREATOR_SEED_LOCKED",
            message:
              "Other traders have already staked in this market. Creator seed liquidity cannot be withdrawn until resolution.",
          },
        });
      }
    }

    const bundle = await predictProvider.prepareWithdrawLiquidityTransaction(input);
    return reply.send(bundle);
  });

  app.post("/api/v1/markets/redeem-pair/prepare", async (req, reply) => {
    const input = z
      .object({
        marketAddress: SolanaPublicKeySchema,
        walletPublicKey: SolanaPublicKeySchema,
        amountMicro: z.string().regex(/^\d+$/),
      })
      .parse(req.body);
    const bundle = await predictProvider.prepareRedeemPairTransaction(input);
    return reply.send(bundle);
  });

  app.post("/api/v1/markets/create/prepare", async (req, reply) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const visibility = body.visibility === "PRIVATE" ? "PRIVATE" : "PUBLIC";
    const input = PrepareCreateMarketSchema.parse(body);
    const bundle = await predictProvider.prepareCreateMarketTransaction(input);

    // Record creator ownership + visibility so My Created Markets & Delete guard work cleanly
    await prisma.auditLog
      .create({
        data: {
          actorType: "WALLET",
          actorId: input.walletPublicKey,
          action: "MARKET_VISIBILITY",
          resourceType: "MARKET",
          resourceId: bundle.marketAddress,
          metadata: {
            visibility,
            creatorWallet: input.walletPublicKey,
            name: input.name,
            initialLiquidityMicro: input.initialLiquidityMicro,
            durationSecs: input.durationSecs,
            deleted: false,
          },
        },
      })
      .catch(() => {});

    return reply.send({ ...bundle, visibility });
  });

  app.get("/api/v1/markets/created", async (req, reply) => {
    const wallet = String((req.query as { wallet?: string }).wallet ?? "").trim();
    if (!wallet) {
      return reply.status(400).send({
        error: { code: "WALLET_REQUIRED", message: "Query parameter ?wallet=<pubkey> is required." },
      });
    }

    const [rows, xBindings] = await Promise.all([
      prisma.auditLog.findMany({
        where: {
          action: "MARKET_VISIBILITY",
          resourceType: "MARKET",
          actorId: wallet,
        },
        orderBy: { createdAt: "desc" },
        take: 40,
      }),
      prisma.auditLog.findMany({
        where: { action: "X_HANDLE_BINDING", resourceType: "X_HANDLE" },
        orderBy: { createdAt: "desc" },
        take: 30,
      }),
    ]);

    const linkedBuyingKeys = new Set<string>();
    const seenHandles = new Set<string>();
    for (const b of xBindings) {
      if (!b.resourceId || seenHandles.has(b.resourceId)) continue;
      seenHandles.add(b.resourceId);
      const m = (b.metadata ?? {}) as { ownerWallet?: string; buyingKeyPublicKey?: string; revoked?: boolean };
      if (!m.revoked && m.ownerWallet === wallet && m.buyingKeyPublicKey) {
        linkedBuyingKeys.add(m.buyingKeyPublicKey);
      }
    }

    const xCreatedTxs =
      linkedBuyingKeys.size > 0
        ? await prisma.transaction.findMany({
            where: {
              actionType: "PREDICT_CREATE_MARKET",
              network: getSolanaNetwork(),
              walletAddress: { in: Array.from(linkedBuyingKeys) },
            },
            orderBy: { createdAt: "desc" },
            take: 20,
          })
        : [];

    // Latest record per marketAddress wins
    const latestByMarket = new Map<
      string,
      {
        createdAt: Date;
        metadata: {
          visibility?: "PUBLIC" | "PRIVATE";
          name?: string;
          initialLiquidityMicro?: number;
          deleted?: boolean;
        };
      }
    >();
    for (const r of rows) {
      if (!r.resourceId) continue;
      if (!latestByMarket.has(r.resourceId)) {
        latestByMarket.set(r.resourceId, {
          createdAt: r.createdAt,
          metadata: (r.metadata ?? {}) as {
            visibility?: "PUBLIC" | "PRIVATE";
            name?: string;
            initialLiquidityMicro?: number;
            deleted?: boolean;
          },
        });
      }
    }
    for (const tx of xCreatedTxs) {
      const m = (tx.metadata ?? {}) as { marketAddress?: string; marketTitle?: string; amountUsdc?: number };
      if (!m.marketAddress || latestByMarket.has(m.marketAddress)) continue;
      latestByMarket.set(m.marketAddress, {
        createdAt: tx.createdAt,
        metadata: {
          visibility: "PUBLIC",
          name: m.marketTitle,
          initialLiquidityMicro: Math.round((m.amountUsdc ?? 5) * 1_000_000),
          deleted: false,
        },
      });
    }

    const rawItems = await Promise.all(
      Array.from(latestByMarket.entries())
        .filter(([, r]) => !r.metadata.deleted)
        .map(async ([addr, r]) => {
          const meta = r.metadata;
          const [liveMarket, tradeCount] = await Promise.all([
            predictProvider.getMarket(addr).catch(() => null),
            prisma.transaction.count({
              where: {
                network: getSolanaNetwork(),
                actionType: { in: ["PREDICT_SWAP", "PREDICT_ADD_LP", "PREDICT_LP_DEPOSIT"] },
                metadata: { path: ["marketAddress"], equals: addr },
              },
            }),
          ]);

          // Exclude legacy Devnet market PDAs that do not exist on Solana Mainnet
          if (!liveMarket) return null;

          const liveMicro = Number(liveMarket.liquidityMicro);
          const hasStakers = tradeCount > 0;

          return {
            marketAddress: addr,
            name: liveMarket.title ?? meta.name ?? `Market ${addr.slice(0, 8)}`,
            visibility: meta.visibility ?? "PUBLIC",
            status: liveMarket.status,
            liquidityUsdc: (liveMicro / 1_000_000).toFixed(2),
            tradeCount,
            hasStakers,
            canDelete: !hasStakers,
            createdAt: r.createdAt.toISOString(),
          };
        }),
    );

    const items = rawItems.filter((x): x is NonNullable<typeof x> => x !== null);
    return reply.send({ items });
  });

  app.delete("/api/v1/markets/:marketAddress", async (req, reply) => {
    const { marketAddress } = req.params as { marketAddress: string };
    const wallet = String((req.query as { wallet?: string }).wallet ?? "").trim();
    if (!wallet) {
      return reply.status(400).send({
        error: { code: "WALLET_REQUIRED", message: "Connected creator wallet is required." },
      });
    }

    const latest = await prisma.auditLog.findFirst({
      where: {
        action: "MARKET_VISIBILITY",
        resourceType: "MARKET",
        resourceId: marketAddress,
      },
      orderBy: { createdAt: "desc" },
    });

    const meta = (latest?.metadata ?? {}) as {
      creatorWallet?: string;
      name?: string;
      initialLiquidityMicro?: number;
      deleted?: boolean;
    };

    if (!latest || meta.creatorWallet !== wallet) {
      return reply.status(403).send({
        error: { code: "FORBIDDEN", message: "Only the wallet that created this market can delete it." },
      });
    }

    const [liveMarket, tradeCount] = await Promise.all([
      predictProvider.getMarket(marketAddress).catch(() => null),
      prisma.transaction.count({
        where: {
          actionType: { in: ["PREDICT_SWAP", "PREDICT_LP_DEPOSIT"] },
          metadata: { path: ["marketAddress"], equals: marketAddress },
        },
      }),
    ]);

    if (tradeCount > 0) {
      return reply.status(409).send({
        error: {
          code: "MARKET_HAS_STAKERS",
          message: "Cannot delete this market because users have already staked or traded in it.",
        },
      });
    }

    await prisma.auditLog.create({
      data: {
        actorType: "WALLET",
        actorId: wallet,
        action: "MARKET_VISIBILITY",
        resourceType: "MARKET",
        resourceId: marketAddress,
        metadata: {
          ...meta,
          visibility: "PRIVATE",
          deleted: true,
          deletedAt: new Date().toISOString(),
        },
      },
    });

    return reply.send({ ok: true, deleted: true, marketAddress });
  });

  app.post("/api/v1/markets/claim/prepare", async (req, reply) => {
    const input = z
      .object({
        marketAddress: SolanaPublicKeySchema,
        walletPublicKey: SolanaPublicKeySchema,
      })
      .parse(req.body);
    const bundle = await predictProvider.prepareClaimWinningsTransaction(input);
    return reply.send(bundle);
  });

  // PREDICT Bet Vault v2 (On-Chain Duels)
  app.get("/api/v1/bet-vaults", async (_req, reply) => {
    const res = await predictProvider.listBetVaults(24);
    return reply.send(res);
  });

  app.post("/api/v1/bet-vaults/create/prepare", async (req, reply) => {
    const input = z
      .object({
        walletPublicKey: SolanaPublicKeySchema,
        name: z.string().trim().min(3).max(64),
        commitDurationSecs: z.coerce.number().int().min(60).max(86_400).default(300),
        marketDurationSecs: z.coerce.number().int().min(300).max(30 * 86_400).default(3600),
        minTotalMicro: z.coerce.number().int().positive().default(10_000_000),
        lpBps: z.coerce.number().int().min(1000).max(9000).default(5000),
      })
      .parse(req.body);
    const bundle = await predictProvider.prepareCreateBetVaultTransaction(input);
    return reply.send(bundle);
  });

  app.post("/api/v1/bet-vaults/commit/prepare", async (req, reply) => {
    const input = z
      .object({
        walletPublicKey: SolanaPublicKeySchema,
        betVaultAddress: SolanaPublicKeySchema,
        side: z.enum(["yes", "no"]),
        amountMicro: z.coerce.number().int().positive(),
      })
      .parse(req.body);
    const bundle = await predictProvider.prepareBetCommitTransaction(input);
    return reply.send(bundle);
  });

  // Phoenix Perps Live L2 Orderbook Snapshot
  app.get("/api/v1/perps/orderbook/:symbol", async (req, reply) => {
    const { symbol } = req.params as { symbol: string };
    const clean = symbol.replace(/[^a-zA-Z0-9_-]/g, "").toUpperCase();
    const baseUrl = process.env.PERPS_API_URL ?? "https://perp-api.phoenix.trade";
    try {
      const resp = await fetch(`${baseUrl}/v1/view/orderbook/${encodeURIComponent(clean)}`, {
        signal: AbortSignal.timeout(8000),
      });
      if (!resp.ok) {
        return reply.status(resp.status).send({
          error: {
            code: "ORDERBOOK_UNAVAILABLE",
            message: `Phoenix orderbook for ${clean} returned HTTP ${resp.status}`,
          },
        });
      }
      const book = (await resp.json()) as {
        slot?: number;
        symbol?: string;
        bids?: Array<[number, number]>;
        asks?: Array<[number, number]>;
      };
      const bids = (book.bids ?? []).slice(0, 18);
      const asks = (book.asks ?? []).slice(0, 18);
      const bestBid = bids[0]?.[0] ?? null;
      const bestAsk = asks[0]?.[0] ?? null;
      const midPrice = bestBid && bestAsk ? Number(((bestBid + bestAsk) / 2).toFixed(4)) : null;
      const spreadBps =
        bestBid && bestAsk && midPrice
          ? Number((((bestAsk - bestBid) / midPrice) * 10_000).toFixed(2))
          : null;

      return reply.send({
        provider: "phoenix-solana",
        network: "mainnet-beta",
        freshness: "LIVE",
        tradingEnabled: true,
        symbol: book.symbol ?? clean,
        slot: book.slot ?? null,
        bestBid,
        bestAsk,
        midPrice,
        spreadBps,
        bids,
        asks,
        observedAt: new Date().toISOString(),
      });
    } catch (err) {
      return reply.status(503).send({
        error: {
          code: "ORDERBOOK_FETCH_ERROR",
          message: err instanceof Error ? err.message : "Failed to fetch Phoenix orderbook",
        },
      });
    }
  });

  // Phoenix Perps Mainnet Execution via @ellipsis-labs/rise
  type KitIx = {
    programAddress: string;
    accounts?: Array<{ address: string; role: number }>;
    data?: Uint8Array;
  };
  const toLegacyIx = (ix: KitIx): TransactionInstruction =>
    new TransactionInstruction({
      programId: new PublicKey(ix.programAddress),
      keys: (ix.accounts ?? []).map((a) => ({
        pubkey: new PublicKey(a.address),
        isWritable: (a.role & 1) !== 0,
        isSigner: (a.role & 2) !== 0,
      })),
      data: Buffer.from(ix.data ?? []),
    });

  const getPhoenixRiseClient = async () => {
    const rise = await import("@ellipsis-labs/rise");
    const client = rise.createPhoenixClient({
      apiUrl: process.env.PERPS_API_URL ?? "https://perp-api.phoenix.trade",
      rpcUrl: getSolanaRpcUrl(),
      ws: { connectMode: "lazy" },
      exchangeMetadata: { stream: false },
    });
    return { rise, client };
  };

  app.post("/api/v1/perps/deposit/prepare", async (req, reply) => {
    const input = z
      .object({
        walletPublicKey: SolanaPublicKeySchema,
        amountUsdc: z.coerce.number().positive().max(100_000),
      })
      .parse(req.body ?? {});

    const { client } = await getPhoenixRiseClient();
    const amountRaw = BigInt(Math.round(input.amountUsdc * 1_000_000));
    const built = await client.ixs.buildDepositIxs({
      authority: input.walletPublicKey as never,
      amount: amountRaw,
    });
    const conn = createSolanaConnection();
    const { blockhash, lastValidBlockHeight } = await conn.getLatestBlockhash("confirmed");
    const tx = new Transaction({
      feePayer: new PublicKey(input.walletPublicKey),
      blockhash,
      lastValidBlockHeight,
    });
    tx.add(ComputeBudgetProgram.setComputeUnitLimit({ units: 400_000 }));
    for (const ix of built.instructions as unknown as KitIx[]) {
      tx.add(toLegacyIx(ix));
    }
    return reply.send({
      transactionBase64: tx.serialize({ requireAllSignatures: false }).toString("base64"),
      amountUsdc: input.amountUsdc,
      network: "mainnet-beta",
    });
  });

  app.post("/api/v1/perps/withdraw/prepare", async (req, reply) => {
    const input = z
      .object({
        walletPublicKey: SolanaPublicKeySchema,
        amountUsdc: z.coerce.number().positive().max(100_000),
      })
      .parse(req.body ?? {});

    const { client } = await getPhoenixRiseClient();
    const amountRaw = BigInt(Math.round(input.amountUsdc * 1_000_000));
    const built = await client.ixs.buildWithdrawIxs({
      authority: input.walletPublicKey as never,
      amount: amountRaw,
    });
    const conn = createSolanaConnection();
    const { blockhash, lastValidBlockHeight } = await conn.getLatestBlockhash("confirmed");
    const tx = new Transaction({
      feePayer: new PublicKey(input.walletPublicKey),
      blockhash,
      lastValidBlockHeight,
    });
    tx.add(ComputeBudgetProgram.setComputeUnitLimit({ units: 400_000 }));
    const ixList = Array.isArray(built)
      ? (built as unknown as KitIx[])
      : ((built as unknown as { instructions?: KitIx[] }).instructions ?? []);
    for (const ix of ixList) {
      tx.add(toLegacyIx(ix));
    }
    return reply.send({
      transactionBase64: tx.serialize({ requireAllSignatures: false }).toString("base64"),
      amountUsdc: input.amountUsdc,
      network: "mainnet-beta",
    });
  });

  app.post("/api/v1/perps/order/prepare", async (req, reply) => {
    const input = z
      .object({
        walletPublicKey: SolanaPublicKeySchema,
        symbol: z.string().trim().min(1).max(20),
        side: z.enum(["LONG", "SHORT"]),
        orderType: z.enum(["MARKET", "LIMIT"]).default("MARKET"),
        baseUnits: z.string().trim().min(1).max(32),
        priceUsd: z.string().trim().optional(),
      })
      .parse(req.body ?? {});

    const cleanSymbol = input.symbol.replace(/-PERP$/i, "").toUpperCase();
    const { rise, client } = await getPhoenixRiseClient();
    const side = input.side === "LONG" ? rise.Side.Bid : rise.Side.Ask;

    let orderIx: KitIx;
    if (input.orderType === "LIMIT" && input.priceUsd) {
      const limitPacket = await client.orderPackets.buildLimitOrderPacket({
        symbol: cleanSymbol,
        side,
        priceUsd: input.priceUsd,
        baseUnits: input.baseUnits,
      });
      orderIx = (await client.ixs.placeLimitOrder({
        authority: input.walletPublicKey as never,
        symbol: cleanSymbol as never,
        orderPacket: limitPacket,
      })) as unknown as KitIx;
    } else {
      const marketPacket = await client.orderPackets.buildMarketOrderPacket({
        symbol: cleanSymbol,
        side,
        baseUnits: input.baseUnits,
      });
      orderIx = (await client.ixs.placeMarketOrder({
        authority: input.walletPublicKey as never,
        symbol: cleanSymbol as never,
        orderPacket: marketPacket,
      })) as unknown as KitIx;
    }

    const conn = createSolanaConnection();
    const { blockhash, lastValidBlockHeight } = await conn.getLatestBlockhash("confirmed");
    const tx = new Transaction({
      feePayer: new PublicKey(input.walletPublicKey),
      blockhash,
      lastValidBlockHeight,
    });
    tx.add(ComputeBudgetProgram.setComputeUnitLimit({ units: 400_000 }));
    tx.add(toLegacyIx(orderIx));

    return reply.send({
      transactionBase64: tx.serialize({ requireAllSignatures: false }).toString("base64"),
      symbol: cleanSymbol,
      side: input.side,
      orderType: input.orderType,
      baseUnits: input.baseUnits,
      priceUsd: input.priceUsd ?? null,
      programId: orderIx.programAddress,
      network: "mainnet-beta",
    });
  });

  // -------------------------------------------------------------------------
  // Social Trading (Feed, Moderation, Verified Leaderboard)
  // -------------------------------------------------------------------------
  app.get("/api/v1/feed", async (_req, reply) => {
    const posts = await prisma.socialPost.findMany({
      where: { status: "ACTIVE", visibility: "PUBLIC" },
      orderBy: { createdAt: "desc" },
      take: 30,
      include: { comments: { orderBy: { createdAt: "asc" }, take: 10 } },
    });
    return reply.send({ items: posts });
  });

  app.post("/api/v1/posts", async (req, reply) => {
    const input = CreatePostSchema.parse(req.body);
    const userId = await ensureUserForWallet(input.wallet);
    const post = await prisma.socialPost.create({
      data: {
        userId,
        authorName: input.authorName,
        body: input.body,
        marketId: input.marketId ?? null,
      },
    });
    return reply.status(201).send(post);
  });

  app.post("/api/v1/posts/:id/report", async (req, reply) => {
    const { id } = req.params as { id: string };
    const body = z.object({ reason: z.string().trim().min(3).max(200) }).parse(req.body);
    const report = await prisma.socialReport.create({
      data: {
        reporterId: "community-user",
        targetType: "POST",
        targetId: id,
        reason: body.reason,
      },
    });
    return reply.status(201).send(report);
  });

  app.get("/api/v1/leaderboard", async (_req, reply) => {
    const confirmedTxs = await prisma.transaction.groupBy({
      by: ["walletAddress"],
      where: { status: "CONFIRMED" },
      _count: { id: true },
      orderBy: { _count: { id: "desc" } },
      take: 20,
    });
    return reply.send({
      methodology:
        "Ranked strictly by verified on-chain CONFIRMED Solana Mainnet transactions recorded by ORACLE. No fabricated PnL or self-reported volume.",
      items: confirmedTxs.map((row, idx) => ({
        rank: idx + 1,
        walletAddress: row.walletAddress,
        confirmedTransactions: row._count.id,
      })),
    });
  });

  // -------------------------------------------------------------------------
  // Games (Strictly Simulated / Points-Only with Server-Issued Sessions)
  // -------------------------------------------------------------------------
  app.get("/api/v1/games", async (_req, reply) => {
    return reply.send({
      disclaimer:
        "All ORACLE games are simulated / points-only educational experiences with zero real-money wagering.",
      games: GAME_CATALOG,
    });
  });

  app.post("/api/v1/games/:type/sessions", async (req, reply) => {
    const { type } = req.params as { type: string };
    const gameType = GameTypeSchema.parse(type.toUpperCase());
    const raw = (req.body as { wallet?: string } | undefined) ?? {};
    const session = await prisma.gameSession.create({
      data: {
        wallet: raw.wallet ?? null,
        gameType,
        mode: "SIMULATED_PRACTICE",
        isSimulated: true,
      },
    });
    const seed = generateSessionSeed(session.id);
    return reply.status(201).send({ ...session, seed });
  });

  app.post("/api/v1/games/sessions/:id/complete", async (req, reply) => {
    const { id } = req.params as { id: string };
    const input = CompleteGameSchema.parse(req.body);
    const session = await prisma.gameSession.findUnique({ where: { id } });
    if (!session) {
      return reply.status(404).send({
        error: { code: "SESSION_NOT_FOUND", message: "Game session not found." },
      });
    }
    if (session.completedAt) {
      return reply.status(409).send({
        error: { code: "ALREADY_COMPLETED", message: "Game session already completed." },
      });
    }
    const now = new Date();
    const seed = generateSessionSeed(session.id);
    const validation = validateGameCompletion({
      gameType: GameTypeSchema.parse(session.gameType),
      startedAt: session.startedAt,
      completedAt: now,
      claimedScore: input.claimedScore,
      eventsCount: input.eventsCount,
      seed,
      replayTrace: input.replayTrace,
    });

    if (!validation.valid) {
      return reply.status(400).send({
        error: { code: "INVALID_GAME_SCORE", message: validation.reason ?? "Invalid score" },
      });
    }

    const updated = await prisma.gameSession.update({
      where: { id },
      data: {
        score: validation.verifiedScore,
        completedAt: now,
        result: {
          verified: true,
          seed,
          eventsCount: input.eventsCount ?? 0,
          meanAbsError: validation.meanAbsError ?? null,
          curve: validation.curve ?? null,
        },
      },
    });
    return reply.send({
      ...updated,
      seed,
      curve: validation.curve ?? null,
      meanAbsError: validation.meanAbsError ?? null,
    });
  });

  app.get("/api/v1/games/leaderboard", async (_req, reply) => {
    const sessions = await prisma.gameSession.findMany({
      where: { completedAt: { not: null }, isSimulated: true },
      orderBy: { score: "desc" },
      take: 25,
    });
    return reply.send({ items: sessions });
  });

  // -------------------------------------------------------------------------
  // Activity & Notifications
  // -------------------------------------------------------------------------
  app.get("/api/v1/activity", async (_req, reply) => {
    const net = getSolanaNetwork();
    const [auditLogs, transactions] = await Promise.all([
      prisma.auditLog.findMany({
        where: { action: { notIn: ["X_OAUTH2_TOKEN_CACHE", "X_HANDLE_BINDING"] } },
        orderBy: { createdAt: "desc" },
        take: 30,
      }),
      prisma.transaction.findMany({
        where: { network: net },
        orderBy: { createdAt: "desc" },
        take: 30,
      }),
    ]);
    return reply.send({ auditLogs, transactions });
  });

  // -------------------------------------------------------------------------
  // Agent Live Model Test Read (BUY_YES / BUY_NO / HOLD — no wallet required)
  // -------------------------------------------------------------------------
  app.post("/api/v1/agents/test-read", async (req, reply) => {
    const input = z
      .object({
        marketAddress: SolanaPublicKeySchema,
        strategyType: z.string().trim().min(2).max(64),
        minEdgeBps: z.coerce.number().int().min(10).max(5000).default(250),
      })
      .parse(req.body);

    const market = await predictProvider.getMarket(input.marketAddress);
    if (!market) {
      return reply.status(404).send({
        error: { code: "MARKET_NOT_FOUND", message: "Market not found on Solana Mainnet." },
      });
    }

    const research = await runResearchPipeline({
      question: `Evaluate ${input.strategyType} opportunity on "${market.title}" (current YES ${(market.outcomes[0].price * 100).toFixed(2)}%).`,
      marketContext: {
        marketId: market.marketId,
        address: market.address,
        title: market.title,
        yesPrice: market.outcomes[0].price,
        noPrice: market.outcomes[1].price,
        liquidityHuman: (Number(market.liquidityMicro) / 1_000_000).toFixed(2),
        closeAt: market.closeAt,
        status: market.status,
        resolutionDisclosure: market.resolutionDisclosure,
        observedAt: market.observedAt,
      },
      includeModelEstimate: true,
    });

    const marketYes = market.outcomes[0].price;
    const estYes = research.structuredResult.modelEstimate?.probability ?? marketYes;
    const edgeBps = Math.round((estYes - marketYes) * 10_000);
    const absEdge = Math.abs(edgeBps);

    const decision: "BUY_YES" | "BUY_NO" | "HOLD" =
      absEdge < input.minEdgeBps ? "HOLD" : edgeBps > 0 ? "BUY_YES" : "BUY_NO";

    return reply.send({
      decision,
      edgeBps,
      minEdgeBps: input.minEdgeBps,
      marketYesPrice: marketYes,
      modelEstimateYes: estYes,
      marketTitle: market.title,
      marketAddress: market.address,
      reasoning:
        decision === "HOLD"
          ? `Model read saw ${absEdge} bps edge (below ${input.minEdgeBps} bps threshold) — chose HOLD. A hold is a valid risk-managed result.`
          : research.summary,
      sourcesCount: research.sources.length,
      degradedFallback: research.degradedFallback,
      evaluatedAt: new Date().toISOString(),
    });
  });

  // -------------------------------------------------------------------------
  // Public Strategy Catalogue & Separate Follower Copy Consent
  // -------------------------------------------------------------------------
  app.get("/api/v1/strategies", async (_req, reply) => {
    const items = await prisma.strategy.findMany({
      where: { visibility: "PUBLIC" },
      orderBy: { createdAt: "desc" },
      take: 30,
      include: { subscriptions: true },
    });
    return reply.send({ items });
  });

  app.post("/api/v1/strategies", async (req, reply) => {
    const input = z
      .object({
        wallet: SolanaPublicKeySchema.optional(),
        name: z.string().trim().min(2).max(80),
        description: z.string().trim().max(400).optional(),
        strategyType: z.string().trim().min(2).max(64),
        maxTradeSize: z.coerce.number().positive().default(10),
        minEdgeBps: z.coerce.number().int().min(10).max(5000).default(250),
      })
      .parse(req.body);

    const userId = await ensureUserForWallet(input.wallet);
    const strategy = await prisma.strategy.create({
      data: {
        ownerUserId: userId,
        name: input.name,
        description: input.description ?? null,
        visibility: "PUBLIC",
        configuration: {
          strategyType: input.strategyType,
          maxTradeSize: input.maxTradeSize,
          minEdgeBps: input.minEdgeBps,
        },
      },
    });
    return reply.status(201).send(strategy);
  });

  app.post("/api/v1/strategies/:id/subscribe", async (req, reply) => {
    const { id } = req.params as { id: string };
    const input = z
      .object({
        wallet: SolanaPublicKeySchema.optional(),
        totalBudgetUsdc: z.coerce.number().positive().max(100_000).default(25),
        perTradeCapUsdc: z.coerce.number().positive().max(10_000).default(5),
        expiresInDays: z.coerce.number().int().min(1).max(365).default(14),
      })
      .parse(req.body);

    const userId = await ensureUserForWallet(input.wallet);
    const sub = await prisma.strategySubscription.upsert({
      where: { userId_strategyId: { userId, strategyId: id } },
      create: {
        userId,
        strategyId: id,
        status: "ACTIVE",
        riskLimits: {
          totalBudgetUsdc: input.totalBudgetUsdc,
          perTradeCapUsdc: input.perTradeCapUsdc,
          expiresAt: new Date(Date.now() + input.expiresInDays * 86_400_000).toISOString(),
        },
      },
      update: {
        status: "ACTIVE",
        revokedAt: null,
        riskLimits: {
          totalBudgetUsdc: input.totalBudgetUsdc,
          perTradeCapUsdc: input.perTradeCapUsdc,
          expiresAt: new Date(Date.now() + input.expiresInDays * 86_400_000).toISOString(),
        },
      },
    });
    return reply.status(201).send(sub);
  });

  app.post("/api/v1/strategies/:id/revoke", async (req, reply) => {
    const { id } = req.params as { id: string };
    await prisma.strategySubscription.updateMany({
      where: { strategyId: id, status: "ACTIVE" },
      data: { status: "REVOKED", revokedAt: new Date() },
    });
    return reply.send({ ok: true, status: "REVOKED" });
  });

  // -------------------------------------------------------------------------
  // Trade from X — Command Parser & Receipt Intent Builder
  // -------------------------------------------------------------------------
  app.post("/api/v1/x/parse-command", async (req, reply) => {
    const input = z
      .object({
        commandText: z.string().trim().min(5).max(280),
        senderHandle: z.string().trim().max(40).default("@oracle_trader"),
        walletPublicKey: SolanaPublicKeySchema.optional(),
      })
      .parse(req.body);

    const amountMatch = input.commandText.match(/(\d+(?:\.\d+)?)\s*(?:musdc|usdc|\$)?/i);
    const amountUsdc = amountMatch ? Math.min(1000, Math.max(0.5, Number(amountMatch[1]))) : 5;
    const isNo = /\b(no|down|short)\b/i.test(input.commandText);
    const direction = isNo ? "usdcToNo" : "usdcToYes";

    const searchMatch = input.commandText.match(/\bon\s+(.+)$/i);
    const searchQuery = searchMatch?.[1]?.trim() ?? "";

    const list = await predictProvider.listMarkets({
      search: searchQuery || undefined,
      status: "ACTIVE",
      sort: "liquidity",
      limit: 1,
      offset: 0,
    });
    const fallbackList =
      list.items.length > 0
        ? list
        : await predictProvider.listMarkets({
            status: "ACTIVE",
            sort: "liquidity",
            limit: 1,
            offset: 0,
          });
    const market = fallbackList.items[0];
    if (!market) {
      return reply.status(404).send({
        error: { code: "NO_ACTIVE_MARKET", message: "No active PREDICT Mainnet market matched." },
      });
    }

    const amountInMicro = Math.round(amountUsdc * 1_000_000);
    const quote = await predictProvider.getQuote({
      marketAddress: market.address,
      direction,
      amountInMicro,
      slippageBps: 150,
    });

    const prepared = input.walletPublicKey
      ? await predictProvider.prepareSwapTransaction({
          marketAddress: market.address,
          direction,
          amountInMicro,
          slippageBps: 150,
          walletPublicKey: input.walletPublicKey,
        })
      : null;

    return reply.send({
      parsed: {
        senderHandle: input.senderHandle,
        commandText: input.commandText,
        direction,
        side: isNo ? "NO" : "YES",
        amountUsdc,
        matchedMarketTitle: market.title,
        matchedMarketAddress: market.address,
      },
      quote,
      prepared,
    });
  });

  // -------------------------------------------------------------------------
  // Stats & Verifiable Demo Proofs
  // -------------------------------------------------------------------------
  app.get("/api/v1/stats", async (_req, reply) => {
    const [txCount, confirmedTxCount, reportCount, agentCount, strategyCount, gameCount, markets] =
      await Promise.all([
        prisma.transaction.count(),
        prisma.transaction.count({ where: { status: "CONFIRMED" } }),
        prisma.researchReport.count(),
        prisma.agent.count(),
        prisma.strategy.count(),
        prisma.gameSession.count({ where: { completedAt: { not: null } } }),
        predictProvider.listMarkets({ status: "ACTIVE", sort: "liquidity", limit: 1, offset: 0 }).catch(() => null),
      ]);

    const recentProofs = await prisma.transaction.findMany({
      where: { network: getSolanaNetwork() },
      orderBy: { createdAt: "desc" },
      take: 10,
    });

    return reply.send({
      network: predictProvider.network,
      predictProgramId: predictProvider.programId.toBase58(),
      predictCollateralMint: predictProvider.collateralMint.toBase58(),
      activePredictMarkets: markets?.total ?? null,
      counts: {
        transactions: txCount,
        confirmedTransactions: confirmedTxCount,
        researchReports: reportCount,
        agents: agentCount,
        publishedStrategies: strategyCount,
        verifiedGameSessions: gameCount,
      },
      recentProofs,
      observedAt: new Date().toISOString(),
    });
  });

  // -------------------------------------------------------------------------
  // Market Rooms (Scoped Discussion per PREDICT Market)
  // -------------------------------------------------------------------------
  app.get("/api/v1/markets/:marketAddress/room", async (req, reply) => {
    const { marketAddress } = req.params as { marketAddress: string };
    const messages = await prisma.socialPost.findMany({
      where: { marketId: marketAddress, status: "ACTIVE" },
      orderBy: { createdAt: "desc" },
      take: 40,
    });
    return reply.send({
      marketAddress,
      items: messages.map((m) => ({
        id: m.id,
        authorName: m.authorName,
        title: "Market Room",
        body: m.body,
        createdAt: m.createdAt,
      })),
    });
  });

  app.post("/api/v1/markets/:marketAddress/room", async (req, reply) => {
    const { marketAddress } = req.params as { marketAddress: string };
    const input = z
      .object({
        wallet: SolanaPublicKeySchema.optional(),
        authorName: z.string().trim().min(2).max(60).optional(),
        body: z.string().trim().min(2).max(600),
        stance: z.enum(["YES", "NO", "NEUTRAL"]).default("NEUTRAL"),
      })
      .parse(req.body);

    const userId = await ensureUserForWallet(input.wallet);
    const display =
      input.authorName ??
      (input.wallet ? `${input.wallet.slice(0, 4)}…${input.wallet.slice(-4)}` : "Solana Trader");

    const post = await prisma.socialPost.create({
      data: {
        userId,
        authorName: `${display} [${input.stance}]`,
        body: input.body,
        marketId: marketAddress,
      },
    });
    return reply.status(201).send(post);
  });

  // -------------------------------------------------------------------------
  // Strategy Memory & Playbook Inspector
  // -------------------------------------------------------------------------
  app.get("/api/v1/strategies/:id/memory", async (req, reply) => {
    const { id } = req.params as { id: string };
    const strategy = await prisma.strategy.findUnique({
      where: { id },
      include: { subscriptions: true },
    });
    if (!strategy) {
      return reply.status(404).send({
        error: { code: "STRATEGY_NOT_FOUND", message: "Strategy not found." },
      });
    }

    const ownerAgents = await prisma.agent.findMany({
      where: { userId: strategy.ownerUserId },
      select: { id: true, name: true, strategyType: true, status: true },
    });
    const agentIds = ownerAgents.map((a) => a.id);

    const [decisions, recentReports, workerTicks] = await Promise.all([
      agentIds.length > 0
        ? prisma.agentProposal.findMany({
            where: { agentId: { in: agentIds } },
            orderBy: { createdAt: "desc" },
            take: 15,
          })
        : Promise.resolve([]),
      prisma.researchReport.findMany({
        orderBy: { createdAt: "desc" },
        take: 5,
        select: { id: true, question: true, summary: true, createdAt: true },
      }),
      prisma.auditLog.findMany({
        where: {
          action: "STRATEGY_TICK",
          resourceType: "STRATEGY",
          resourceId: id,
        },
        orderBy: { createdAt: "desc" },
        take: 15,
        select: { id: true, metadata: true, createdAt: true },
      }),
    ]);

    return reply.send({
      strategy: {
        id: strategy.id,
        name: strategy.name,
        description: strategy.description,
        configuration: strategy.configuration,
        createdAt: strategy.createdAt,
        activeFollowers: strategy.subscriptions.filter((s) => s.status === "ACTIVE").length,
      },
      ownerAgents,
      decisions,
      workerTicks,
      recentReports,
      boundaryNote:
        "Strategy memory records real model/policy decisions and worker evaluation ticks. Past decisions are evidence to inspect, not guaranteed future returns.",
    });
  });
}
