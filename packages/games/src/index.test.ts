import { describe, expect, it } from "vitest";
import {
  generateLineRiderCurve,
  generateSessionSeed,
  validateGameCompletion,
} from "./index.js";

describe("@oracle/games server-side score validation", () => {
  it("accepts a plausible Candle Hop session score", () => {
    const start = new Date(1_800_000_000_000);
    const end = new Date(1_800_000_015_000);
    const res = validateGameCompletion({
      gameType: "CANDLE_HOP",
      startedAt: start,
      completedAt: end,
      claimedScore: 420,
    });
    expect(res.valid).toBe(true);
    expect(res.verifiedScore).toBe(420);
  });

  it("rejects impossibly fast or over-cap forged scores", () => {
    const start = new Date(1_800_000_000_000);
    const tooFast = validateGameCompletion({
      gameType: "CANDLE_HOP",
      startedAt: start,
      completedAt: new Date(start.getTime() + 500),
      claimedScore: 500,
    });
    expect(tooFast.valid).toBe(false);

    const forged = validateGameCompletion({
      gameType: "CANDLE_HOP",
      startedAt: start,
      completedAt: new Date(start.getTime() + 20_000),
      claimedScore: 999_999,
    });
    expect(forged.valid).toBe(false);
  });

  it("recomputes Line Rider score deterministically from server seed ignoring claimedScore", () => {
    const start = new Date(1_800_000_000_000);
    const end = new Date(1_800_000_005_000);
    const seed = generateSessionSeed("session_abc_123");
    const exactCurve = generateLineRiderCurve(seed, 8);

    const perfect = validateGameCompletion({
      gameType: "LINE_RIDER",
      startedAt: start,
      completedAt: end,
      claimedScore: 0,
      seed,
      replayTrace: { checkpoints: exactCurve },
    });
    expect(perfect.valid).toBe(true);
    expect(perfect.verifiedScore).toBe(3000);
    expect(perfect.meanAbsError).toBe(0);
  });
});
