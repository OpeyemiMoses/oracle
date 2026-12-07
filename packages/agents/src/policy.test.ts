import { describe, expect, it } from "vitest";
import {
  evaluateAgentProposal,
  simulatePaperPredictionFill,
  type PolicyPermission,
  type TradeProposalCandidate,
} from "./index.js";

function basePermission(overrides: Partial<PolicyPermission> = {}): PolicyPermission {
  return {
    agentStatus: "ACTIVE",
    venue: "predict",
    marketAllowlist: ["MKT_1"],
    tokenAllowlist: ["mUSDC"],
    maxTradeSize: 20,
    maxExposure: 100,
    dailyLossLimit: 30,
    maxDrawdown: 15,
    maxTradesPerDay: 5,
    cooldownSecs: 60,
    maxSlippageBps: 150,
    minLiquidityUsdc: 50,
    approvalMode: "PAPER",
    expiresAt: new Date(Date.now() + 86_400_000),
    revokedAt: null,
    ...overrides,
  };
}

function baseProposal(overrides: Partial<TradeProposalCandidate> = {}): TradeProposalCandidate {
  return {
    idempotencyKey: "proposal-idem-12345678",
    venue: "predict",
    marketAddress: "MKT_1",
    tokenSymbol: "mUSDC",
    direction: "usdcToYes",
    tradeSizeUsdc: 10,
    slippageBps: 100,
    marketLiquidityUsdc: 200,
    reasoningSummary: "Probability divergence check",
    ...overrides,
  };
}

describe("@oracle/agents deterministic policy engine", () => {
  it("allows a compliant proposal in PAPER mode", () => {
    const res = evaluateAgentProposal(basePermission(), baseProposal(), {
      currentExposureUsdc: 20,
      dailyLossUsdc: 0,
      drawdownPct: 0,
      tradesToday: 1,
      secondsSinceLastTrade: 120,
    });
    expect(res.allowed).toBe(true);
    expect(res.executionDisposition).toBe("PAPER_SIMULATED");
    expect(res.reasons).toHaveLength(0);
  });

  it("rejects over-limit trade size, expired permission, and revoked agent", () => {
    const res = evaluateAgentProposal(
      basePermission({
        agentStatus: "REVOKED",
        revokedAt: new Date(),
        expiresAt: new Date(Date.now() - 1000),
      }),
      baseProposal({ tradeSizeUsdc: 50 }),
      {
        currentExposureUsdc: 90,
        dailyLossUsdc: 35,
        drawdownPct: 20,
        tradesToday: 5,
        secondsSinceLastTrade: 10,
      },
    );
    expect(res.allowed).toBe(false);
    expect(res.executionDisposition).toBe("BLOCKED");
    expect(res.reasons.length).toBeGreaterThanOrEqual(7);
  });

  it("requires explicit user approval in APPROVAL_REQUIRED mode", () => {
    const res = evaluateAgentProposal(
      basePermission({ approvalMode: "APPROVAL_REQUIRED" }),
      baseProposal(),
      {
        currentExposureUsdc: 0,
        dailyLossUsdc: 0,
        drawdownPct: 0,
        tradesToday: 0,
        secondsSinceLastTrade: null,
      },
    );
    expect(res.allowed).toBe(true);
    expect(res.requiresUserApproval).toBe(true);
    expect(res.executionDisposition).toBe("AWAITING_APPROVAL");
  });

  it("simulates paper fills deterministically with 2% fee", () => {
    const sim = simulatePaperPredictionFill({ tradeSizeUsdc: 10, spotPrice: 0.5 });
    expect(sim.simulated).toBe(true);
    expect(sim.feeUsdc).toBe(0.2);
    expect(sim.sharesReceived).toBe(19.6);
  });
});
