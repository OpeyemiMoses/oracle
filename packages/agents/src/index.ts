import { z } from "zod";

export const AgentApprovalModeSchema = z.enum([
  "RESEARCH_ONLY",
  "PAPER",
  "APPROVAL_REQUIRED",
  "BOUNDED_DELEGATED",
]);
export type AgentApprovalMode = z.infer<typeof AgentApprovalModeSchema>;

export const AgentStrategyTypeSchema = z.enum([
  "TREND_FOLLOWING",
  "MEAN_REVERSION",
  "PROBABILITY_DIVERGENCE",
  "NEWS_EVENT_MONITOR",
  "FUNDING_RATE_MONITOR",
  "PORTFOLIO_EXPOSURE_MONITOR",
]);
export type AgentStrategyType = z.infer<typeof AgentStrategyTypeSchema>;

export const CreateAgentInputSchema = z.object({
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(400).optional(),
  strategyType: AgentStrategyTypeSchema,
  venue: z.enum(["predict", "perps", "both"]).default("predict"),
  marketAllowlist: z.array(z.string().trim().min(1)).default([]),
  tokenAllowlist: z.array(z.string().trim().min(1)).default(["mUSDC"]),
  maxTradeSize: z.coerce.number().positive().max(100_000).default(10),
  maxExposure: z.coerce.number().positive().max(500_000).default(50),
  dailyLossLimit: z.coerce.number().positive().max(100_000).default(20),
  maxDrawdown: z.coerce.number().positive().max(100).default(15),
  maxTradesPerDay: z.coerce.number().int().positive().max(200).default(10),
  cooldownSecs: z.coerce.number().int().min(0).max(86_400).default(300),
  maxSlippageBps: z.coerce.number().int().min(10).max(2000).default(150),
  minLiquidityUsdc: z.coerce.number().min(0).default(10),
  approvalMode: AgentApprovalModeSchema.default("PAPER"),
  expiresInDays: z.coerce.number().int().min(1).max(365).default(30),
});
export type CreateAgentInput = z.infer<typeof CreateAgentInputSchema>;

export interface PolicyPermission {
  agentStatus: string;
  venue: string;
  marketAllowlist: string[];
  tokenAllowlist: string[];
  maxTradeSize: number;
  maxExposure: number;
  dailyLossLimit: number;
  maxDrawdown: number;
  maxTradesPerDay: number;
  cooldownSecs: number;
  maxSlippageBps: number;
  minLiquidityUsdc: number;
  approvalMode: AgentApprovalMode;
  expiresAt: Date;
  revokedAt: Date | null;
}

export interface TradeProposalCandidate {
  idempotencyKey: string;
  venue: "predict" | "perps";
  marketAddress: string;
  tokenSymbol: string;
  direction: string;
  tradeSizeUsdc: number;
  slippageBps: number;
  marketLiquidityUsdc: number;
  reasoningSummary: string;
}

export interface AgentRuntimeTelemetry {
  currentExposureUsdc: number;
  dailyLossUsdc: number;
  drawdownPct: number;
  tradesToday: number;
  secondsSinceLastTrade: number | null;
  now?: Date;
}

export interface PolicyEvaluationResult {
  allowed: boolean;
  reasons: string[];
  requiresUserApproval: boolean;
  executionDisposition: "BLOCKED" | "RESEARCH_ONLY" | "PAPER_SIMULATED" | "AWAITING_APPROVAL" | "AUTHORIZED";
}

/**
 * Deterministic policy & risk engine.
 * Every agent proposal MUST pass this gate before paper simulation, user approval, or execution.
 */
export function evaluateAgentProposal(
  permission: PolicyPermission,
  proposal: TradeProposalCandidate,
  telemetry: AgentRuntimeTelemetry,
): PolicyEvaluationResult {
  const reasons: string[] = [];
  const now = telemetry.now ?? new Date();

  if (["REVOKED", "PAUSED", "RISK_BLOCKED", "ARCHIVED"].includes(permission.agentStatus)) {
    reasons.push(`Agent status is ${permission.agentStatus}; execution is blocked.`);
  }

  if (permission.revokedAt !== null) {
    reasons.push("Agent permission has been revoked.");
  }

  if (permission.expiresAt.getTime() <= now.getTime()) {
    reasons.push("Agent permission has expired.");
  }

  if (!proposal.idempotencyKey || proposal.idempotencyKey.trim().length < 8) {
    reasons.push("Missing valid idempotency key (required to prevent duplicate trades).");
  }

  if (permission.venue !== "both" && permission.venue !== proposal.venue) {
    reasons.push(`Venue '${proposal.venue}' is not permitted (allowed: '${permission.venue}').`);
  }

  if (
    permission.marketAllowlist.length > 0 &&
    !permission.marketAllowlist.includes(proposal.marketAddress)
  ) {
    reasons.push(`Market '${proposal.marketAddress}' is not in the agent market allowlist.`);
  }

  if (
    permission.tokenAllowlist.length > 0 &&
    !permission.tokenAllowlist.includes(proposal.tokenSymbol)
  ) {
    reasons.push(`Token '${proposal.tokenSymbol}' is not in the agent token allowlist.`);
  }

  if (proposal.tradeSizeUsdc <= 0 || proposal.tradeSizeUsdc > permission.maxTradeSize) {
    reasons.push(
      `Trade size ${proposal.tradeSizeUsdc} exceeds maxTradeSize limit (${permission.maxTradeSize}).`,
    );
  }

  if (telemetry.currentExposureUsdc + proposal.tradeSizeUsdc > permission.maxExposure) {
    reasons.push(
      `Projected exposure (${telemetry.currentExposureUsdc + proposal.tradeSizeUsdc}) exceeds maxExposure (${permission.maxExposure}).`,
    );
  }

  if (telemetry.dailyLossUsdc >= permission.dailyLossLimit) {
    reasons.push(
      `Daily loss (${telemetry.dailyLossUsdc}) reached or exceeded dailyLossLimit (${permission.dailyLossLimit}).`,
    );
  }

  if (telemetry.drawdownPct >= permission.maxDrawdown) {
    reasons.push(
      `Drawdown (${telemetry.drawdownPct}%) reached or exceeded maxDrawdown (${permission.maxDrawdown}%).`,
    );
  }

  if (telemetry.tradesToday >= permission.maxTradesPerDay) {
    reasons.push(
      `Daily trade count (${telemetry.tradesToday}) reached maxTradesPerDay (${permission.maxTradesPerDay}).`,
    );
  }

  if (
    telemetry.secondsSinceLastTrade !== null &&
    telemetry.secondsSinceLastTrade < permission.cooldownSecs
  ) {
    reasons.push(
      `Cooldown active: ${permission.cooldownSecs - telemetry.secondsSinceLastTrade}s remaining.`,
    );
  }

  if (proposal.slippageBps > permission.maxSlippageBps) {
    reasons.push(
      `Slippage (${proposal.slippageBps} bps) exceeds maxSlippageBps (${permission.maxSlippageBps} bps).`,
    );
  }

  if (proposal.marketLiquidityUsdc < permission.minLiquidityUsdc) {
    reasons.push(
      `Market liquidity (${proposal.marketLiquidityUsdc}) is below minimum requirement (${permission.minLiquidityUsdc}).`,
    );
  }

  if (reasons.length > 0) {
    return {
      allowed: false,
      reasons,
      requiresUserApproval: true,
      executionDisposition: "BLOCKED",
    };
  }

  switch (permission.approvalMode) {
    case "RESEARCH_ONLY":
      return {
        allowed: true,
        reasons: [],
        requiresUserApproval: true,
        executionDisposition: "RESEARCH_ONLY",
      };
    case "PAPER":
      return {
        allowed: true,
        reasons: [],
        requiresUserApproval: false,
        executionDisposition: "PAPER_SIMULATED",
      };
    case "APPROVAL_REQUIRED":
      return {
        allowed: true,
        reasons: [],
        requiresUserApproval: true,
        executionDisposition: "AWAITING_APPROVAL",
      };
    case "BOUNDED_DELEGATED":
      return {
        allowed: true,
        reasons: [],
        requiresUserApproval: true, // Still requires verified wallet/delegated signer at execution layer
        executionDisposition: "AUTHORIZED",
      };
  }
}

export interface PaperTradeSimulation {
  simulated: true;
  fillPrice: number;
  feeUsdc: number;
  sharesReceived: number;
  notionalUsdc: number;
  simulatedAt: string;
}

export function simulatePaperPredictionFill(args: {
  tradeSizeUsdc: number;
  spotPrice: number;
  feeBps?: number;
}): PaperTradeSimulation {
  const feeBps = args.feeBps ?? 200;
  const feeUsdc = Number(((args.tradeSizeUsdc * feeBps) / 10_000).toFixed(4));
  const netUsdc = Math.max(0, args.tradeSizeUsdc - feeUsdc);
  const clampedPrice = Math.min(0.99, Math.max(0.01, args.spotPrice));
  const sharesReceived = Number((netUsdc / clampedPrice).toFixed(4));
  return {
    simulated: true,
    fillPrice: clampedPrice,
    feeUsdc,
    sharesReceived,
    notionalUsdc: args.tradeSizeUsdc,
    simulatedAt: new Date().toISOString(),
  };
}
