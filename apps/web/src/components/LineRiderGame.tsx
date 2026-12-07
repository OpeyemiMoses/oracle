"use client";

import React, { useState } from "react";

interface LineRiderGameProps {
  seed: number | null;
  onSubmitForecast: (
    checkpoints: number[],
  ) => Promise<{ verifiedScore: number; curve: number[] | null; meanAbsError: number | null } | null>;
  onResetSession: () => void;
}

const DEFAULT_CHECKPOINTS = [50, 54, 58, 52, 60, 65, 58, 62];

/**
 * Interactive Line Rider Curve Forecaster:
 * Plot 8 future trajectory checkpoints (0..100). On submit, the server replays the exact
 * seeded curve from the session seed and computes the verified score + MAE.
 */
export function LineRiderGame({ seed, onSubmitForecast, onResetSession }: LineRiderGameProps) {
  const [points, setPoints] = useState<number[]>(DEFAULT_CHECKPOINTS);
  const [submitting, setSubmitting] = useState(false);
  const [revealedCurve, setRevealedCurve] = useState<number[] | null>(null);
  const [lastScore, setLastScore] = useState<{ score: number; mae: number | null } | null>(null);

  const width = 520;
  const height = 220;
  const padX = 28;
  const padY = 20;

  const toX = (idx: number) => padX + (idx / (points.length - 1)) * (width - padX * 2);
  const toY = (val: number) => padY + ((100 - val) / 100) * (height - padY * 2);

  const userPath = points.map((v, i) => `${i === 0 ? "M" : "L"} ${toX(i)} ${toY(v)}`).join(" ");
  const actualPath = revealedCurve
    ? revealedCurve.map((v, i) => `${i === 0 ? "M" : "L"} ${toX(i)} ${toY(v)}`).join(" ")
    : null;

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const res = await onSubmitForecast(points);
      if (res) {
        setRevealedCurve(res.curve);
        setLastScore({ score: res.verifiedScore, mae: res.meanAbsError });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleNewRound = () => {
    setRevealedCurve(null);
    setLastScore(null);
    setPoints(DEFAULT_CHECKPOINTS);
    onResetSession();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
        <span className="text-[#F5F4EE]/70">
          Seed: <span className="text-[#14F1D9]">{seed ?? "initializing"}</span>
        </span>
        {lastScore && (
          <span className="text-[#A3E635] font-semibold">
            Verified Score: {lastScore.score} pts{" "}
            {lastScore.mae !== null ? `(MAE ${lastScore.mae})` : ""}
          </span>
        )}
      </div>

      {/* SVG Curve Canvas */}
      <div className="rounded-2xl bg-[#181B18] border border-[#F5F4EE]/12 p-3 overflow-x-auto">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto min-w-[360px]">
          {[20, 40, 60, 80].map((level) => (
            <line
              key={level}
              x1={padX}
              x2={width - padX}
              y1={toY(level)}
              y2={toY(level)}
              stroke="rgba(245,244,238,0.08)"
              strokeDasharray="4 4"
            />
          ))}

          {/* Server-revealed actual seeded curve */}
          {actualPath && (
            <path
              d={actualPath}
              fill="none"
              stroke="#14F1D9"
              strokeWidth="2.5"
              strokeDasharray="6 3"
            />
          )}

          {/* User forecast curve */}
          <path d={userPath} fill="none" stroke="#A3E635" strokeWidth="3" />

          {points.map((v, i) => (
            <circle
              key={i}
              cx={toX(i)}
              cy={toY(v)}
              r="5"
              fill="#A3E635"
              stroke="#0A0B0A"
              strokeWidth="2"
            />
          ))}
        </svg>
        <div className="flex items-center justify-between text-[10.5px] font-mono text-[#F5F4EE]/55 px-2 mt-1">
          <span className="text-[#A3E635]">● Your Forecast</span>
          {revealedCurve && <span className="text-[#14F1D9]">--- Server Seeded Curve</span>}
          <span>T+1 → T+8</span>
        </div>
      </div>

      {/* 8 Checkpoint Sliders */}
      <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
        {points.map((val, idx) => (
          <div
            key={idx}
            className="flex flex-col items-center gap-1 p-2 rounded-xl bg-[#181B18] border border-[#F5F4EE]/10"
          >
            <span className="text-[10px] font-mono text-[#F5F4EE]/55">T+{idx + 1}</span>
            <input
              type="range"
              min={10}
              max={90}
              value={val}
              disabled={Boolean(revealedCurve)}
              onChange={(e) => {
                const next = [...points];
                next[idx] = Number(e.target.value);
                setPoints(next);
              }}
              aria-label={`Checkpoint T+${idx + 1}`}
              className="w-full accent-[#A3E635]"
            />
            <span className="text-[11px] font-mono text-[#F5F4EE]">{val}</span>
          </div>
        ))}
      </div>

      <div className="flex gap-2">
        {!revealedCurve ? (
          <button
            type="button"
            disabled={submitting || !seed}
            onClick={handleSubmit}
            className="flex-1 py-2.5 rounded-full bg-[#A3E635] text-[#0A0B0A] text-xs font-semibold hover:bg-[#8fdc5a] disabled:opacity-40"
          >
            {submitting ? "Replaying Seed on Server..." : "Lock Forecast & Score on Server"}
          </button>
        ) : (
          <button
            type="button"
            onClick={handleNewRound}
            className="flex-1 py-2.5 rounded-full bg-[#14F1D9] text-[#0A0B0A] text-xs font-semibold"
          >
            Play Next Seeded Round →
          </button>
        )}
      </div>
    </div>
  );
}
