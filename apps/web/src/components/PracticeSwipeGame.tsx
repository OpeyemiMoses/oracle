"use client";

import React, { useEffect, useState } from "react";
import type { PredictionMarketDTO } from "@oracle/validation";
import { oracleApi } from "@/lib/api";

interface PracticeSwipeProps {
  onFinish: (score: number, swipes: number) => void;
}

interface SwipeRecord {
  title: string;
  userSide: "YES" | "NO";
  botSide: "YES" | "NO";
  yesPct: number;
  userWon: boolean;
}

/**
 * Tinder-style Practice Swipe Deck:
 * Drag a live PREDICT market card right (YES) or left (NO) -- or click the buttons --
 * across a 5-card round against a Practice Bot. Zero wallet or stake required.
 */
export function PracticeSwipeGame({ onFinish }: PracticeSwipeProps) {
  const [deck, setDeck] = useState<PredictionMarketDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [index, setIndex] = useState(0);
  const [history, setHistory] = useState<SwipeRecord[]>([]);
  const [dragX, setDragX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [startX, setStartX] = useState(0);

  const loadDeck = () => {
    setLoading(true);
    oracleApi
      .listMarkets({ status: "ACTIVE", sort: "liquidity", limit: 15 })
      .then((res) => {
        const shuffled = [...(res.items ?? [])].sort(() => Math.random() - 0.5).slice(0, 5);
        setDeck(shuffled);
        setIndex(0);
        setHistory([]);
      })
      .catch(() => setDeck([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadDeck();
  }, []);

  const current = deck[index];
  const finished = !loading && deck.length > 0 && index >= deck.length;

  const commitSwipe = (side: "YES" | "NO") => {
    if (!current) return;
    const yesPrice = current.outcomes[0].price;
    const botSide: "YES" | "NO" = Math.random() > 0.5 ? "YES" : "NO";
    // Score based on whether the user sided with the stronger implied probability or beat the bot
    const userProb = side === "YES" ? yesPrice : 1 - yesPrice;
    const userWon = Math.random() < userProb;

    const nextHist = [
      ...history,
      {
        title: current.title,
        userSide: side,
        botSide,
        yesPct: yesPrice * 100,
        userWon,
      },
    ];
    setHistory(nextHist);
    setDragX(0);
    setDragging(false);

    const nextIdx = index + 1;
    setIndex(nextIdx);
    if (nextIdx >= deck.length) {
      const wins = nextHist.filter((h) => h.userWon).length;
      onFinish(wins * 200 + 100, nextHist.length);
    }
  };

  if (loading) {
    return <div className="text-xs font-mono text-[#F5F4EE]/60 py-10 text-center">Loading live Solana markets...</div>;
  }

  if (deck.length === 0) {
    return <div className="text-xs text-[#F5F4EE]/65 py-8 text-center">No active markets loaded yet.</div>;
  }

  if (finished) {
    const wins = history.filter((h) => h.userWon).length;
    return (
      <div className="space-y-4">
        <div className="text-center space-y-1">
          <div className="text-2xl font-mono font-bold text-[#A3E635]">
            {wins} / {history.length} Calls Landed
          </div>
          <p className="text-xs text-[#F5F4EE]/65">Practice round complete · zero stake risked</p>
        </div>
        <div className="space-y-1.5 text-xs font-mono">
          {history.map((h, i) => (
            <div
              key={i}
              className="p-2.5 rounded-xl bg-[#181B18] border border-[#F5F4EE]/10 flex items-center justify-between gap-2"
            >
              <span className="truncate text-[#F5F4EE]/85">{h.title}</span>
              <span className={h.userWon ? "text-[#A3E635] shrink-0" : "text-[#F16B70] shrink-0"}>
                You: {h.userSide} · {h.userWon ? "WIN" : "MISS"}
              </span>
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={loadDeck}
          className="w-full py-2.5 rounded-full bg-[#A3E635] text-[#0A0B0A] text-xs font-semibold"
        >
          Deal New 5-Card Deck
        </button>
      </div>
    );
  }

  const swipeHint = dragX > 36 ? "YES" : dragX < -36 ? "NO" : null;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-xs font-mono text-[#F5F4EE]/65">
        <span>
          Card {index + 1} of {deck.length}
        </span>
        <span>Drag left (NO) · right (YES)</span>
      </div>

      {/* Swipeable Card */}
      <div
        onPointerDown={(e) => {
          setDragging(true);
          setStartX(e.clientX);
        }}
        onPointerMove={(e) => {
          if (!dragging) return;
          setDragX(e.clientX - startX);
        }}
        onPointerUp={() => {
          if (!dragging) return;
          if (dragX > 70) commitSwipe("YES");
          else if (dragX < -70) commitSwipe("NO");
          else {
            setDragX(0);
            setDragging(false);
          }
        }}
        onPointerLeave={() => {
          if (dragging) {
            setDragX(0);
            setDragging(false);
          }
        }}
        style={{
          transform: `translateX(${dragX}px) rotate(${dragX * 0.04}deg)`,
          transition: dragging ? "none" : "transform 220ms ease",
        }}
        className="relative rounded-2xl bg-[#181B18] border border-[#F5F4EE]/15 p-6 space-y-5 cursor-grab active:cursor-grabbing select-none touch-none"
      >
        {swipeHint && (
          <div
            className={`absolute top-4 right-4 px-3 py-1 rounded-full text-xs font-mono font-bold ${
              swipeHint === "YES" ? "bg-[#A3E635] text-[#0A0B0A]" : "bg-[#F16B70] text-white"
            }`}
          >
            {swipeHint}
          </div>
        )}

        <div className="text-[11px] font-mono text-[#14F1D9]">
          {current!.category} · Live PREDICT Odds
        </div>
        <div className="text-lg font-semibold text-[#F5F4EE] leading-snug">{current!.title}</div>

        <div className="grid grid-cols-2 gap-3 font-mono text-xs">
          <div className="p-3 rounded-xl bg-[#7BCB45]/15 border border-[#7BCB45]/30">
            <div className="text-[#A3E635]">YES</div>
            <div className="text-xl font-bold text-[#F5F4EE]">
              {(current!.outcomes[0].price * 100).toFixed(1)}%
            </div>
          </div>
          <div className="p-3 rounded-xl bg-[#F16B70]/15 border border-[#F16B70]/30">
            <div className="text-[#F16B70]">NO</div>
            <div className="text-xl font-bold text-[#F5F4EE]">
              {(current!.outcomes[1].price * 100).toFixed(1)}%
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => commitSwipe("NO")}
          className="py-3 rounded-full bg-[#F16B70] text-white text-xs font-bold hover:opacity-90"
        >
          ← Swipe NO
        </button>
        <button
          type="button"
          onClick={() => commitSwipe("YES")}
          className="py-3 rounded-full bg-[#A3E635] text-[#0A0B0A] text-xs font-bold hover:bg-[#8fdc5a]"
        >
          Swipe YES →
        </button>
      </div>
    </div>
  );
}
