import { z } from "zod";

export const GameTypeSchema = z.enum([
  "PRACTICE",
  "DUEL",
  "CANDLE_HOP",
  "LINE_RIDER",
  "MOONSHOT",
  "PREDICTION_ARENA",
]);
export type GameType = z.infer<typeof GameTypeSchema>;

export interface GameCatalogItem {
  type: GameType;
  name: string;
  description: string;
  howToPlay: string;
  mode: "SIMULATED_PRACTICE" | "POINTS_COMPETITION";
  realMoneyWager: false;
  maxVerifiedScorePerRun: number;
  minDurationMs: number;
}

export const GAME_CATALOG: GameCatalogItem[] = [
  {
    type: "PRACTICE",
    name: "Market Practice",
    description: "Simulated binary prediction scenarios with a virtual balance and instant feedback.",
    howToPlay: "Predict YES/NO outcomes on deterministic price/event scenarios using virtual points.",
    mode: "SIMULATED_PRACTICE",
    realMoneyWager: false,
    maxVerifiedScorePerRun: 5_000,
    minDurationMs: 2_000,
  },
  {
    type: "CANDLE_HOP",
    name: "Candle Hop",
    description: "Arcade obstacle runner navigating moving candlestick volatility.",
    howToPlay: "Press Space / Up Arrow or tap to jump over red liquidation candles. Supports reduced motion.",
    mode: "POINTS_COMPETITION",
    realMoneyWager: false,
    maxVerifiedScorePerRun: 10_000,
    minDurationMs: 3_000,
  },
  {
    type: "LINE_RIDER",
    name: "Line Rider",
    description: "Forecast a price trajectory over a short practice interval.",
    howToPlay: "Select your directional path checkpoints and compare against the deterministic curve.",
    mode: "SIMULATED_PRACTICE",
    realMoneyWager: false,
    maxVerifiedScorePerRun: 3_000,
    minDurationMs: 2_000,
  },
  {
    type: "MOONSHOT",
    name: "Moonshot Target",
    description: "Price-target challenge with disclosed scoring rules (simulation mode).",
    howToPlay: "Pick a target range for a simulated asset round; closer targets earn higher points.",
    mode: "SIMULATED_PRACTICE",
    realMoneyWager: false,
    maxVerifiedScorePerRun: 4_000,
    minDurationMs: 2_000,
  },
  {
    type: "DUEL",
    name: "Prediction Duel",
    description: "Two-player points-only prediction challenge with fixed window and replay.",
    howToPlay: "Match against a rival on a binary call; no real-money wagers in initial release.",
    mode: "POINTS_COMPETITION",
    realMoneyWager: false,
    maxVerifiedScorePerRun: 2_500,
    minDurationMs: 2_000,
  },
  {
    type: "PREDICTION_ARENA",
    name: "Prediction Arena",
    description: "Scheduled points-based tournament with transparent scoring.",
    howToPlay: "Submit forecasts across scheduled rounds to climb the points leaderboard.",
    mode: "POINTS_COMPETITION",
    realMoneyWager: false,
    maxVerifiedScorePerRun: 15_000,
    minDurationMs: 2_000,
  },
];

/**
 * Deterministic Mulberry32 PRNG for server-seeded replay validation.
 */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Derive a deterministic numeric seed from a server-issued session ID.
 */
export function generateSessionSeed(sessionId: string): number {
  let h = 2166136261;
  for (let i = 0; i < sessionId.length; i++) {
    h ^= sessionId.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) || 1337;
}

/**
 * Deterministic Line Rider curve (values 15..85) generated from a server seed.
 */
export function generateLineRiderCurve(seed: number, steps = 8): number[] {
  const rand = mulberry32(seed);
  const curve: number[] = [];
  let y = 40 + rand() * 20;
  for (let i = 0; i < steps; i++) {
    const delta = (rand() - 0.5) * 26;
    y = Math.max(15, Math.min(85, y + delta));
    curve.push(Math.round(y * 10) / 10);
  }
  return curve;
}

/**
 * Server-side deterministic scoring for Line Rider forecasts.
 */
export function scoreLineRiderPrediction(
  seed: number,
  checkpoints: number[],
): { verifiedScore: number; meanAbsError: number; curve: number[] } {
  const curve = generateLineRiderCurve(seed, checkpoints.length || 8);
  const count = Math.min(curve.length, checkpoints.length);
  if (count === 0) {
    return { verifiedScore: 0, meanAbsError: 100, curve };
  }
  let totalErr = 0;
  for (let i = 0; i < count; i++) {
    const clamped = Math.max(0, Math.min(100, checkpoints[i] ?? 50));
    totalErr += Math.abs((curve[i] ?? 50) - clamped);
  }
  const mae = totalErr / count;
  // Max 3,000 pts at 0 MAE, linearly decaying to 0 at 45+ MAE
  const verifiedScore = Math.max(0, Math.round(3_000 * (1 - mae / 45)));
  return {
    verifiedScore,
    meanAbsError: Math.round(mae * 100) / 100,
    curve,
  };
}

/**
 * Server-side score validation to prevent trivial client score forgery.
 */
export function validateGameCompletion(args: {
  gameType: GameType;
  startedAt: Date;
  completedAt: Date;
  claimedScore: number;
  eventsCount?: number;
  seed?: number;
  replayTrace?: {
    checkpoints?: number[];
    jumps?: number[];
  };
}): { valid: boolean; verifiedScore: number; reason?: string; curve?: number[]; meanAbsError?: number } {
  const item = GAME_CATALOG.find((g) => g.type === args.gameType);
  if (!item) {
    return { valid: false, verifiedScore: 0, reason: "Unknown game type" };
  }
  const elapsedMs = args.completedAt.getTime() - args.startedAt.getTime();
  if (elapsedMs < item.minDurationMs) {
    return {
      valid: false,
      verifiedScore: 0,
      reason: `Session duration (${elapsedMs}ms) below minimum plausible duration (${item.minDurationMs}ms).`,
    };
  }
  if (!Number.isFinite(args.claimedScore) || args.claimedScore < 0) {
    return { valid: false, verifiedScore: 0, reason: "Score must be a non-negative number." };
  }

  // Deterministic server-seeded replay validation for LINE_RIDER
  if (args.gameType === "LINE_RIDER" && typeof args.seed === "number" && args.replayTrace?.checkpoints?.length) {
    const scored = scoreLineRiderPrediction(args.seed, args.replayTrace.checkpoints);
    return {
      valid: true,
      verifiedScore: Math.min(item.maxVerifiedScorePerRun, scored.verifiedScore),
      curve: scored.curve,
      meanAbsError: scored.meanAbsError,
    };
  }

  // Validate monotonic jump timestamps when supplied for CANDLE_HOP
  if (args.gameType === "CANDLE_HOP" && args.replayTrace?.jumps && args.replayTrace.jumps.length > 0) {
    let prev = -1;
    for (const ts of args.replayTrace.jumps) {
      if (!Number.isFinite(ts) || ts < prev || ts > elapsedMs + 5_000) {
        return {
          valid: false,
          verifiedScore: 0,
          reason: "Invalid replay jump trace timestamps.",
        };
      }
      prev = ts;
    }
  }

  if (args.claimedScore > item.maxVerifiedScorePerRun) {
    return {
      valid: false,
      verifiedScore: 0,
      reason: `Score (${args.claimedScore}) exceeds maximum verified cap (${item.maxVerifiedScorePerRun}).`,
    };
  }
  return { valid: true, verifiedScore: Math.floor(args.claimedScore) };
}
