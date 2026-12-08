"use client";

import React, { useEffect, useState } from "react";
import type { PredictionMarketDTO } from "@oracle/validation";
import { oracleApi } from "@/lib/api";
import { playSwipe, playWin } from "@/lib/gameFeedback";
import { useOracleWallet } from "./WalletProvider";
import { useToast } from "./ToastProvider";
import { AssetIcon } from "./AssetIcon";
import { CardSkeleton } from "./Skeleton";

interface PracticeSwipeProps {
  onFinish: (score: number, swipes: number) => void;
}

interface SwipeRecord {
  title: string;
  userSide: "YES" | "NO";
  botSide: "YES" | "NO";
  yesPct: number;
  userWon: boolean;
  signature?: string;
  stakeUsdc?: number;
}

/**
 * Tinder-style Swipe Deck:
 * Toggle between zero-stake Practice Mode and Live Mainnet Mode (executes real PREDICT pm-AMM swaps
 * in USDC on every right/left swipe via the connected Solana Mainnet wallet).
 */
export function PracticeSwipeGame({ onFinish }: PracticeSwipeProps) {
  const { activePublicKey, isConnected, signAndSendPreparedTx, setPendingTx } = useOracleWallet();
  const { toast } = useToast();
  const [deck, setDeck] = useState<PredictionMarketDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [index, setIndex] = useState(0);
  const [history, setHistory] = useState<SwipeRecord[]>([]);
  const [dragX, setDragX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const [liveMode, setLiveMode] = useState(false);
  const [stakeUsdc, setStakeUsdc] = useState("2");
  const [submitting, setSubmitting] = useState(false);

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

  const commitSwipe = async (side: "YES" | "NO") => {
    if (!current || submitting) return;
    const yesPrice = current.outcomes[0].price;
    const botSide: "YES" | "NO" = Math.random() > 0.5 ? "YES" : "NO";
    const userProb = side === "YES" ? yesPrice : 1 - yesPrice;
    const userWon = Math.random() < userProb;
    playSwipe(side);

    let signature: string | undefined;
    const parsedStake = Math.max(0.5, Number(stakeUsdc) || 2);

    if (liveMode) {
      if (!isConnected || !activePublicKey) {
        toast("Connect a Solana Mainnet wallet to use Live Swipe Mode.", {
          title: "Swipe Trade",
          tone: "error",
        });
        setDragX(0);
        setDragging(false);
        return;
      }
      setSubmitting(true);
      try {
        const bundle = await oracleApi.prepareTrade({
          marketAddress: current.address,
          direction: side === "YES" ? "usdcToYes" : "usdcToNo",
          amountInMicro: Math.round(parsedStake * 1_000_000),
          slippageBps: 200,
          walletPublicKey: activePublicKey,
        });
        signature = await signAndSendPreparedTx(bundle.transactionBase64);
        setPendingTx({
          signature,
          status: "PENDING",
          label: `Swipe ${side} (${parsedStake} USDC) on ${current.title.slice(0, 26)}`,
        });
        oracleApi
          .reconcileTransaction({
            signature,
            walletPublicKey: activePublicKey,
            marketAddress: current.address,
            actionType: "PREDICT_SWAP",
          })
          .catch(() => {});
        toast(`Live ${side} swap submitted (${signature.slice(0, 10)}...)`, {
          title: "Swipe Trade",
          tone: "success",
        });
        playWin();
      } catch (err) {
        toast(err instanceof Error ? err.message : "Live swipe transaction cancelled", {
          title: "Swipe Trade",
          tone: "error",
        });
        setDragX(0);
        setDragging(false);
        setSubmitting(false);
        return;
      } finally {
        setSubmitting(false);
      }
    }

    const nextHist: SwipeRecord[] = [
      ...history,
      {
        title: current.title,
        userSide: side,
        botSide,
        yesPct: yesPrice * 100,
        userWon,
        signature,
        stakeUsdc: liveMode ? parsedStake : undefined,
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
    return (
      <div className="rounded-2xl bg-[#181B18] border border-[#F5F4EE]/12 p-6">
        <CardSkeleton tone="dark" lines={4} />
      </div>
    );
  }

  if (deck.length === 0) {
    return (
      <div className="text-xs text-[#F5F4EE]/65 py-8 text-center">No active markets loaded yet.</div>
    );
  }

  if (finished) {
    const wins = history.filter((h) => h.userWon).length;
    const liveTrades = history.filter((h) => h.signature).length;
    return (
      <div className="space-y-4">
        <div className="text-center space-y-1">
          <div className="text-2xl font-mono font-bold text-[#A3E635]">
            {liveTrades > 0
              ? `${liveTrades} Live Mainnet Swaps Sent`
              : `${wins} / ${history.length} Calls Landed`}
          </div>
          <p className="text-xs text-[#F5F4EE]/65">
            {liveTrades > 0
              ? "Each live swipe executed a real PREDICT Mainnet swap."
              : "Practice round complete · zero stake risked"}
          </p>
        </div>
        <div className="space-y-1.5 text-xs font-mono">
          {history.map((h, i) => (
            <div
              key={i}
              className="p-2.5 rounded-xl bg-[#181B18] border border-[#F5F4EE]/10 flex items-center justify-between gap-2"
            >
              <span className="truncate text-[#F5F4EE]/85">{h.title}</span>
              {h.signature ? (
                <a
                  href={`https://solscan.io/tx/${h.signature}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#14F1D9] underline shrink-0"
                >
                  {h.userSide} {h.stakeUsdc} USDC · {h.signature.slice(0, 8)}... ↗
                </a>
              ) : (
                <span className={h.userWon ? "text-[#A3E635] shrink-0" : "text-[#F16B70] shrink-0"}>
                  You: {h.userSide} · {h.userWon ? "WIN" : "MISS"}
                </span>
              )}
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
      {/* Mode & Stake Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setLiveMode(false)}
            className={`px-3 py-1 rounded-full text-[11px] font-semibold ${
              !liveMode ? "bg-[#F5F4EE] text-[#0A0B0A]" : "bg-[#181B18] text-[#F5F4EE]/65"
            }`}
          >
            Practice (Zero Stake)
          </button>
          <button
            type="button"
            onClick={() => setLiveMode(true)}
            className={`px-3 py-1 rounded-full text-[11px] font-semibold ${
              liveMode ? "bg-[#A3E635] text-[#0A0B0A]" : "bg-[#181B18] text-[#F5F4EE]/65"
            }`}
          >
            Live Mainnet Trade
          </button>
        </div>

        {liveMode ? (
          <div className="flex items-center gap-1.5">
            <span className="text-[#F5F4EE]/60">Stake:</span>
            {["1", "2", "5"].map((amt) => (
              <button
                key={amt}
                type="button"
                onClick={() => setStakeUsdc(amt)}
                className={`px-2.5 py-0.5 rounded-full text-[11px] ${
                  stakeUsdc === amt
                    ? "bg-[#14F1D9] text-[#0A0B0A] font-bold"
                    : "bg-[#181B18] text-[#F5F4EE]/70"
                }`}
              >
                {amt} USDC
              </button>
            ))}
          </div>
        ) : (
          <span className="text-[#F5F4EE]/65">
            Card {index + 1} of {deck.length} · Drag left (NO) · right (YES)
          </span>
        )}
      </div>

      {/* Swipeable Card */}
      <div
        onPointerDown={(e) => {
          if (submitting) return;
          setDragging(true);
          setStartX(e.clientX);
        }}
        onPointerMove={(e) => {
          if (!dragging || submitting) return;
          setDragX(e.clientX - startX);
        }}
        onPointerUp={() => {
          if (!dragging || submitting) return;
          if (dragX > 70) void commitSwipe("YES");
          else if (dragX < -70) void commitSwipe("NO");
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
            {liveMode ? `${swipeHint} · ${stakeUsdc} USDC` : swipeHint}
          </div>
        )}

        <div className="text-[11px] font-mono text-[#14F1D9]">
          {current!.category} · {liveMode ? "Live Mainnet Execution" : "Live PREDICT Odds"}
        </div>
        <div className="flex items-start gap-3">
          <AssetIcon asset={current!.title} size={32} className="mt-0.5" />
          <div className="text-lg font-semibold text-[#F5F4EE] leading-snug">{current!.title}</div>
        </div>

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
          disabled={submitting}
          onClick={() => void commitSwipe("NO")}
          className="py-3 rounded-full bg-[#F16B70] text-white text-xs font-bold hover:opacity-90 disabled:opacity-45"
        >
          {submitting
            ? "Signing on Mainnet..."
            : liveMode
              ? `← Buy NO (${stakeUsdc} USDC)`
              : "← Swipe NO"}
        </button>
        <button
          type="button"
          disabled={submitting}
          onClick={() => void commitSwipe("YES")}
          className="py-3 rounded-full bg-[#A3E635] text-[#0A0B0A] text-xs font-bold hover:bg-[#8fdc5a] disabled:opacity-45"
        >
          {submitting
            ? "Signing on Mainnet..."
            : liveMode
              ? `Buy YES (${stakeUsdc} USDC) →`
              : "Swipe YES →"}
        </button>
      </div>
    </div>
  );
}
