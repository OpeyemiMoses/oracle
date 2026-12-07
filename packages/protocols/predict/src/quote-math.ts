import type { MarketAccount, SwapDirection } from "@pm-amm/sdk";
import { pmAmmMath } from "./sdk-loader.js";

const { capitalPhi, i80f48ToNumber, phi } = pmAmmMath;

export const PREDICT_FEE_BPS = 200; // 2% on USDC leg; YES<->NO is free
const Z_CLAMP = 5.9;

export interface ComputedMarketState {
  x: number;
  y: number;
  lEff: number;
  price: number;
  secondsLeft: number;
  expired: boolean;
  resolved: boolean;
  winner: "yes" | "no" | null;
}

export function computeMarketState(m: MarketAccount, now = Math.floor(Date.now() / 1000)): ComputedMarketState {
  const endTs = m.endTs.toNumber();
  const lZero = i80f48ToNumber(m.lZero);
  const secondsLeft = Math.max(endTs - now, 0);
  const lEff = lZero * Math.sqrt(Math.max(endTs - now, 1));
  const lLast = lZero * Math.sqrt(Math.max(endTs - m.lastAccrualTs.toNumber(), 1));
  const scale = lLast > 0 ? lEff / lLast : 0;
  const x = i80f48ToNumber(m.reserveYes) * scale;
  const y = i80f48ToNumber(m.reserveNo) * scale;
  const winner = m.winningSide === 1 ? "yes" : m.winningSide === 2 ? "no" : null;
  const price = winner ? (winner === "yes" ? 1 : 0) : lEff > 0 ? capitalPhi((y - x) / lEff) : 0.5;
  return {
    x,
    y,
    lEff,
    price,
    secondsLeft,
    expired: secondsLeft === 0,
    resolved: m.resolved,
    winner,
  };
}

const base = (u: number) => u * capitalPhi(u) + phi(u);

function solveU(f: (u: number) => number, target: number, increasing: boolean): number {
  let lo = -40;
  let hi = 40;
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    const v = f(mid);
    if (increasing ? v < target : v > target) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

const xFromY = (y: number, L: number) => y - L * solveU(base, y / L, true);
const yFromX = (x: number, L: number) => {
  const u = solveU((v) => base(v) - v, x / L, false);
  return x + u * L;
};

function curveOut(s: ComputedMarketState, dir: SwapDirection, dIn: number): number {
  const { x, y, lEff: L } = s;
  const clampZ = (z: number) => Math.max(-Z_CLAMP, Math.min(Z_CLAMP, z));
  switch (dir) {
    case "usdcToYes":
      return dIn + (x - xFromY(y + dIn, L));
    case "usdcToNo":
      return dIn + (y - yFromX(x + dIn, L));
    case "yesToUsdc":
      return y - L * base(clampZ((y - x - dIn) / L));
    case "noToUsdc": {
      const z = clampZ((y - x + dIn) / L);
      return x - L * (base(z) - z);
    }
    case "yesToNo":
      return y - yFromX(x + dIn, L);
    case "noToYes":
      return x - xFromY(y + dIn, L);
  }
}

export interface ExactSwapQuote {
  out: number;
  fee: number;
  avgPrice: number;
  spotYesPriceBefore: number;
}

export function quoteExactSwap(
  m: MarketAccount,
  direction: SwapDirection,
  amountInMicro: number,
  now = Math.floor(Date.now() / 1000),
): ExactSwapQuote {
  const s = computeMarketState(m, now);
  if (s.resolved || s.expired) {
    throw new Error("Market is resolved or expired; swaps are closed.");
  }
  if (amountInMicro <= 0 || !Number.isFinite(amountInMicro)) {
    throw new Error("Swap amount must be a positive integer in micro-units.");
  }
  const usdcIn = direction === "usdcToYes" || direction === "usdcToNo";
  const usdcOut = direction === "yesToUsdc" || direction === "noToUsdc";
  const feeIn = usdcIn ? Math.floor((amountInMicro * PREDICT_FEE_BPS) / 10_000) : 0;
  const gross = Math.max(Math.floor(curveOut(s, direction, amountInMicro - feeIn)), 0);
  const feeOut = usdcOut ? Math.floor((gross * PREDICT_FEE_BPS) / 10_000) : 0;
  const out = gross - feeOut;
  return {
    out,
    fee: feeIn + feeOut,
    avgPrice: amountInMicro > 0 ? out / amountInMicro : 0,
    spotYesPriceBefore: s.price,
  };
}

export function computeMinOutput(outMicro: number, slippageBps = 100): number {
  return Math.floor((outMicro * (10_000 - slippageBps)) / 10_000);
}
