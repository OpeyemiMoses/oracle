"use client";

import React, { useEffect, useState } from "react";

interface MoonshotRangeProps {
  mode: "moonshot" | "range";
  onRecorded: (msg: string) => void;
}

/**
 * Playable Moonshot (Long/Short + Reach Multiple) and Range (Inside/Outside Band)
 * anchored to live Phoenix SOL-PERP / BTC-PERP mid-price with server-issued sessions.
 */
export function MoonshotAndRangeGames({ mode, onRecorded }: MoonshotRangeProps) {
  const [symbol, setSymbol] = useState<"SOL" | "BTC">("SOL");
  const [spotPrice, setSpotPrice] = useState<number | null>(null);

  // Moonshot state
  const [side, setSide] = useState<"LONG" | "SHORT">("LONG");
  const [reachMultiple, setReachMultiple] = useState(2.0);

  // Range state
  const [rangeDir, setRangeDir] = useState<"INSIDE" | "OUTSIDE">("INSIDE");
  const [bandPct, setBandPct] = useState(3.0);

  const [sessionId, setSessionId] = useState<string | null>(null);
  const [sessionStart, setSessionStart] = useState<number>(Date.now());
  const [submitting, setSubmitting] = useState(false);
  const [lastOutcome, setLastOutcome] = useState<{
    settledPrice: number;
    won: boolean;
    points: number;
    rule: string;
  } | null>(null);

  useEffect(() => {
    fetch(`/api/v1/perps/orderbook/${symbol}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.midPrice) setSpotPrice(Number(d.midPrice));
      })
      .catch(() => {});
  }, [symbol]);

  useEffect(() => {
    const gameType = mode === "moonshot" ? "MOONSHOT" : "PRACTICE";
    fetch(`/api/v1/games/${gameType}/sessions`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({}),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((s) => {
        if (s?.id) {
          setSessionId(s.id as string);
          setSessionStart(Date.now());
        }
      })
      .catch(() => {});
  }, [mode]);

  const refPrice = spotPrice ?? (symbol === "SOL" ? 145 : 88000);
  // Moonshot: reachMultiple 1.5x..5x maps to 1.2%..6.5% move target
  const movePct = 0.008 * reachMultiple;
  const targetPrice =
    side === "LONG" ? refPrice * (1 + movePct) : refPrice * (1 - movePct);

  // Range: band around refPrice
  const lowBand = refPrice * (1 - bandPct / 100);
  const highBand = refPrice * (1 + bandPct / 100);
  const rangeMultiplier =
    rangeDir === "INSIDE"
      ? Math.max(1.2, Number((5.5 / bandPct).toFixed(2)))
      : Math.max(1.2, Number((1 + bandPct / 4).toFixed(2)));

  const handleLockRound = async () => {
    if (!sessionId) return;
    setSubmitting(true);
    try {
      // Ensure minDurationMs (2s) has elapsed
      const elapsed = Date.now() - sessionStart;
      if (elapsed < 2200) {
        await new Promise((r) => setTimeout(r, 2200 - elapsed));
      }

      // Simulated closing drift for points-only practice round
      const drift = (Math.random() - 0.5) * 0.08;
      const settledPrice = Number((refPrice * (1 + drift)).toFixed(2));

      let won = false;
      let points = 0;
      let rule = "";

      if (mode === "moonshot") {
        won = side === "LONG" ? settledPrice >= targetPrice : settledPrice <= targetPrice;
        points = won ? Math.round(500 * reachMultiple) : 100;
        rule =
          side === "LONG"
            ? `Close ≥ $${targetPrice.toFixed(2)}`
            : `Close ≤ $${targetPrice.toFixed(2)}`;
      } else {
        const inside = settledPrice >= lowBand && settledPrice <= highBand;
        won = rangeDir === "INSIDE" ? inside : !inside;
        points = won ? Math.round(450 * rangeMultiplier) : 100;
        rule = `${rangeDir} [$${lowBand.toFixed(2)} – $${highBand.toFixed(2)}]`;
      }

      const resp = await fetch(`/api/v1/games/sessions/${sessionId}/complete`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ claimedScore: points, eventsCount: 1 }),
      });
      const body = await resp.json();
      if (resp.ok) {
        setLastOutcome({ settledPrice, won, points: body.score, rule });
        onRecorded(
          `${mode === "moonshot" ? "Moonshot" : "Range"} round verified: ${body.score} pts (${won ? "HIT" : "MISS"}).`,
        );
        // Issue fresh session for next round
        const gameType = mode === "moonshot" ? "MOONSHOT" : "PRACTICE";
        const nextSess = await fetch(`/api/v1/games/${gameType}/sessions`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({}),
        }).then((r) => (r.ok ? r.json() : null));
        if (nextSess?.id) {
          setSessionId(nextSess.id as string);
          setSessionStart(Date.now());
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 font-mono">
        <div className="flex gap-2">
          {(["SOL", "BTC"] as const).map((sym) => (
            <button
              key={sym}
              type="button"
              onClick={() => setSymbol(sym)}
              className={`px-3 py-1 rounded-full border ${
                symbol === sym
                  ? "bg-[#A3E635] text-[#0A0B0A] border-[#A3E635] font-bold"
                  : "bg-[#181B18] text-[#F5F4EE]/70 border-[#F5F4EE]/15"
              }`}
            >
              {sym}-PERP
            </button>
          ))}
        </div>
        <span className="text-[#14F1D9]">
          Phoenix Ref: ${refPrice.toLocaleString(undefined, { maximumFractionDigits: 2 })}
        </span>
      </div>

      {mode === "moonshot" ? (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setSide("LONG")}
              className={`py-2.5 rounded-xl font-mono font-bold border ${
                side === "LONG"
                  ? "bg-[#A3E635] text-[#0A0B0A] border-[#A3E635]"
                  : "bg-[#181B18] text-[#F5F4EE]/70 border-[#F5F4EE]/15"
              }`}
            >
              LONG (Up Target)
            </button>
            <button
              type="button"
              onClick={() => setSide("SHORT")}
              className={`py-2.5 rounded-xl font-mono font-bold border ${
                side === "SHORT"
                  ? "bg-[#F16B70] text-[#0A0B0A] border-[#F16B70]"
                  : "bg-[#181B18] text-[#F5F4EE]/70 border-[#F5F4EE]/15"
              }`}
            >
              SHORT (Down Target)
            </button>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#181B18] border border-[#F5F4EE]/12 space-y-2">
            <div className="flex justify-between font-mono">
              <span className="text-[#F5F4EE]/60">Reach Multiple</span>
              <span className="text-[#A3E635] font-bold">{reachMultiple.toFixed(1)}x</span>
            </div>
            <input
              type="range"
              min={1.5}
              max={5.0}
              step={0.5}
              value={reachMultiple}
              onChange={(e) => setReachMultiple(Number(e.target.value))}
              className="w-full accent-[#A3E635]"
            />
            <div className="flex justify-between font-mono text-[11px] pt-1 border-t border-[#F5F4EE]/10">
              <span className="text-[#F5F4EE]/60">Solved Target</span>
              <span className="text-[#14F1D9] font-semibold">
                {side === "LONG" ? "≥" : "≤"} ${targetPrice.toFixed(2)} ({(movePct * 100).toFixed(1)}%)
              </span>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setRangeDir("INSIDE")}
              className={`py-2.5 rounded-xl font-mono font-bold border ${
                rangeDir === "INSIDE"
                  ? "bg-[#14F1D9] text-[#0A0B0A] border-[#14F1D9]"
                  : "bg-[#181B18] text-[#F5F4EE]/70 border-[#F5F4EE]/15"
              }`}
            >
              INSIDE Band
            </button>
            <button
              type="button"
              onClick={() => setRangeDir("OUTSIDE")}
              className={`py-2.5 rounded-xl font-mono font-bold border ${
                rangeDir === "OUTSIDE"
                  ? "bg-[#9945FF] text-white border-[#9945FF]"
                  : "bg-[#181B18] text-[#F5F4EE]/70 border-[#F5F4EE]/15"
              }`}
            >
              OUTSIDE Band
            </button>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#181B18] border border-[#F5F4EE]/12 space-y-2">
            <div className="flex justify-between font-mono">
              <span className="text-[#F5F4EE]/60">Band Width (±{bandPct.toFixed(1)}%)</span>
              <span className="text-[#A3E635] font-bold">{rangeMultiplier.toFixed(2)}x pts</span>
            </div>
            <input
              type="range"
              min={1.0}
              max={6.0}
              step={0.5}
              value={bandPct}
              onChange={(e) => setBandPct(Number(e.target.value))}
              className="w-full accent-[#14F1D9]"
            />
            <div className="flex justify-between font-mono text-[11px] pt-1 border-t border-[#F5F4EE]/10">
              <span className="text-[#F5F4EE]/60">Boundary Rule</span>
              <span className="text-[#F5F4EE]">
                ${lowBand.toFixed(2)} -- ${highBand.toFixed(2)}
              </span>
            </div>
          </div>
        </div>
      )}

      <button
        type="button"
        disabled={submitting || !sessionId}
        onClick={handleLockRound}
        className="w-full py-2.5 rounded-full bg-[#A3E635] text-[#0A0B0A] font-semibold hover:bg-[#8fdc5a] disabled:opacity-45"
      >
        {submitting
          ? "Settling Simulated Round..."
          : mode === "moonshot"
            ? `Aim Moonshot (${reachMultiple.toFixed(1)}x)`
            : `Lock ${rangeDir} Range Call`}
      </button>

      {lastOutcome && (
        <div className="p-3 rounded-xl bg-[#181B18] border border-[#F5F4EE]/12 font-mono space-y-1">
          <div className={lastOutcome.won ? "text-[#A3E635] font-bold" : "text-[#E9B85B] font-bold"}>
            {lastOutcome.won ? "TARGET HIT!" : "MISSED TARGET"} · +{lastOutcome.points} pts
          </div>
          <div className="text-[#F5F4EE]/70">
            Simulated Close: ${lastOutcome.settledPrice.toFixed(2)} · Rule: {lastOutcome.rule}
          </div>
        </div>
      )}
    </div>
  );
}
