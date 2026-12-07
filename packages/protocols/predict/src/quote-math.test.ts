import { describe, expect, it } from "vitest";
import { BN } from "@anchor-lang/core";
import { PublicKey } from "@solana/web3.js";
import type { MarketAccount } from "@pm-amm/sdk";
import { computeMarketState, computeMinOutput, quoteExactSwap } from "./quote-math.js";

function toI80F48(val: number): BN {
  return new BN(Math.round(val)).shln(48);
}

function makeMockMarket(now: number): MarketAccount {
  const zero = PublicKey.default;
  return {
    authority: zero,
    marketId: new BN(1),
    collateralMint: zero,
    yesMint: zero,
    noMint: zero,
    vault: zero,
    startTs: new BN(now - 3600),
    endTs: new BN(now + 3600),
    lZero: toI80F48(100_000),
    reserveYes: toI80F48(50_000_000),
    reserveNo: toI80F48(50_000_000),
    lastAccrualTs: new BN(now),
    cumYesPerShare: new BN(0),
    cumNoPerShare: new BN(0),
    totalYesDistributed: new BN(0),
    totalNoDistributed: new BN(0),
    totalLpShares: new BN(100_000_000),
    resolved: false,
    winningSide: 0,
    bump: 255,
    name: Array.from(Buffer.from("Test market")),
    initialPriceBps: 5000,
    group: zero,
    unclaimedExcessYes: new BN(0),
    unclaimedExcessNo: new BN(0),
  };
}

describe("PREDICT pm-AMM exact quote math", () => {
  it("computes 50% YES price when YES and NO reserves are equal", () => {
    const now = 1_800_000_000;
    const market = makeMockMarket(now);
    const state = computeMarketState(market, now);
    expect(state.price).toBeCloseTo(0.5, 4);
    expect(state.expired).toBe(false);
    expect(state.resolved).toBe(false);
  });

  it("applies 2% USDC-leg fee on usdcToYes and computes slippage minOutput", () => {
    const now = 1_800_000_000;
    const market = makeMockMarket(now);
    const quote = quoteExactSwap(market, "usdcToYes", 5_000_000, now);
    expect(quote.fee).toBe(100_000); // 2% of 5,000,000
    expect(quote.out).toBeGreaterThan(5_000_000); // Buying YES at ~0.50 yields > 5 YES tokens
    expect(computeMinOutput(quote.out, 100)).toBe(Math.floor(quote.out * 0.99));
  });

  it("charges 0% fee on yesToNo swaps", () => {
    const now = 1_800_000_000;
    const market = makeMockMarket(now);
    const quote = quoteExactSwap(market, "yesToNo", 1_000_000, now);
    expect(quote.fee).toBe(0);
    expect(quote.out).toBeGreaterThan(0);
  });

  it("rejects quotes on resolved or expired markets", () => {
    const now = 1_800_000_000;
    const expired = makeMockMarket(now);
    expired.endTs = new BN(now - 10);
    expect(() => quoteExactSwap(expired, "usdcToYes", 1_000_000, now)).toThrow();
  });
});
