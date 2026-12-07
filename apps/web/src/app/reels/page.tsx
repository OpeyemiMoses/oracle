"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronDown, ChevronUp, Sparkles } from "lucide-react";
import type { PredictionMarketDTO } from "@oracle/validation";
import { StatusBadge } from "@oracle/ui";
import { oracleApi } from "@/lib/api";
import { useOracleWallet } from "@/components/WalletProvider";
import { ReceiptCard } from "@/components/ReceiptCard";
import { AssetIcon } from "@/components/AssetIcon";
import { SenseiDrawer } from "@/components/SenseiDrawer";

/**
 * The Reel (/reels): Short-form vertical swipe feed of live PREDICT Devnet markets.
 * One live market per card, keyboard Up/Down navigation, 1-tap YES/NO trade,
 * and contextual Oracle Intelligence drawer right over the active card.
 */
export default function ReelsPage() {
  const { activePublicKey, isConnected, signAndSendPreparedTx, setPendingTx } = useOracleWallet();
  const [markets, setMarkets] = useState<PredictionMarketDTO[]>([]);
  const [index, setIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busySide, setBusySide] = useState<"usdcToYes" | "usdcToNo" | null>(null);
  const [senseiOpen, setSenseiOpen] = useState(false);

  useEffect(() => {
    oracleApi
      .listMarkets({ status: "ACTIVE", sort: "liquidity", limit: 30 })
      .then((res) => setMarkets(res.items))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (senseiOpen) return;
      if (e.key === "ArrowDown" || e.key === "j") {
        setIndex((i) => Math.min(Math.max(0, markets.length - 1), i + 1));
      } else if (e.key === "ArrowUp" || e.key === "k") {
        setIndex((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [markets.length, senseiOpen]);

  const current = markets[index] ?? null;

  const handleTap = async (direction: "usdcToYes" | "usdcToNo") => {
    if (!current || !activePublicKey) return;
    setBusySide(direction);
    try {
      const bundle = await oracleApi.prepareTrade({
        marketAddress: current.address,
        direction,
        amountInMicro: 5_000_000,
        slippageBps: 150,
        walletPublicKey: activePublicKey,
      });
      setPendingTx({
        status: "SIGNING",
        label: `Reel 5 mUSDC ${direction === "usdcToYes" ? "YES" : "NO"} · ${current.title.slice(0, 28)}`,
      });
      const sig = await signAndSendPreparedTx(bundle.transactionBase64);
      setPendingTx({ signature: sig, status: "PENDING", label: "Verifying Reel call on Devnet..." });
      const rec = await oracleApi.reconcileTransaction({
        signature: sig,
        walletPublicKey: activePublicKey,
        marketAddress: current.address,
        actionType: "PREDICT_SWAP",
      });
      setPendingTx({
        signature: sig,
        status: rec.status,
        label: rec.status === "CONFIRMED" ? "Reel trade confirmed!" : `Status: ${rec.status}`,
        explorerUrl: rec.explorerUrl,
        error: rec.error,
      });
    } catch (err) {
      setPendingTx({
        status: "FAILED",
        label: "Reel trade cancelled or failed",
        error: err instanceof Error ? err.message : "Failed",
      });
    } finally {
      setBusySide(null);
    }
  };

  return (
    <div className="max-w-xl mx-auto space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-[-0.03em] text-[#0A0B0A]">The Reel</h1>
            <StatusBadge status="TESTNET" label="LIVE SWIPE FEED" />
          </div>
          <p className="text-xs font-mono text-[#5C615B]">
            Card {markets.length ? index + 1 : 0} of {markets.length} · Use ↑ / ↓ keys or buttons
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={index === 0}
            onClick={() => setIndex((i) => Math.max(0, i - 1))}
            aria-label="Previous market"
            className="p-2 rounded-full border border-[#0A0B0A]/14 bg-white text-[#0A0B0A] disabled:opacity-35"
          >
            <ChevronUp className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={index >= markets.length - 1}
            onClick={() => setIndex((i) => Math.min(markets.length - 1, i + 1))}
            aria-label="Next market"
            className="p-2 rounded-full border border-[#0A0B0A]/14 bg-white text-[#0A0B0A] disabled:opacity-35"
          >
            <ChevronDown className="w-4 h-4" />
          </button>
        </div>
      </div>

      {loading && (
        <div className="h-[420px] rounded-[24px] bg-white border border-[#0A0B0A]/10 animate-pulse" />
      )}

      {!loading && current && (
        <ReceiptCard
          top={
            <div className="space-y-6 py-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-mono text-[#7B807A]">
                  {current.category} · Market #{current.marketId}
                </span>
                <button
                  type="button"
                  onClick={() => setSenseiOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0A0B0A] text-[#F5F4EE] text-[11.5px] font-medium"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#A3E635]" />
                  Ask Oracle
                </button>
              </div>

              <div className="flex items-start gap-3">
                <AssetIcon asset={current.title} size={36} className="mt-1" />
                <h2 className="text-2xl sm:text-3xl font-semibold tracking-[-0.03em] leading-tight text-[#0A0B0A]">
                  {current.title}
                </h2>
              </div>

              <div className="w-full h-3 rounded-full overflow-hidden bg-[#F0EFEA] flex">
                <div
                  style={{
                    width: `${Math.max(5, current.outcomes[0].price * 100)}%`,
                    backgroundColor: "#7BCB45",
                  }}
                />
                <div
                  style={{
                    width: `${Math.max(5, current.outcomes[1].price * 100)}%`,
                    backgroundColor: "#F16B70",
                  }}
                />
              </div>

              <div className="grid grid-cols-2 gap-3 font-mono">
                <div className="p-4 rounded-2xl bg-[#7BCB45]/12 border border-[#146C43]/25">
                  <div className="text-xs text-[#146C43] font-semibold">YES Implied</div>
                  <div className="text-3xl font-semibold text-[#0A0B0A] mt-1">
                    {(current.outcomes[0].price * 100).toFixed(1)}%
                  </div>
                </div>
                <div className="p-4 rounded-2xl bg-[#F16B70]/12 border border-[#B42318]/25">
                  <div className="text-xs text-[#B42318] font-semibold">NO Implied</div>
                  <div className="text-3xl font-semibold text-[#0A0B0A] mt-1">
                    {(current.outcomes[1].price * 100).toFixed(1)}%
                  </div>
                </div>
              </div>

              <div className="flex justify-between text-xs font-mono text-[#5C615B]">
                <span>Pool: {(Number(current.liquidityMicro) / 1_000_000).toFixed(2)} mUSDC</span>
                <Link href={`/markets/${current.address}`} className="underline text-[#0A0B0A]">
                  Full Market Detail →
                </Link>
              </div>
            </div>
          }
          bottom={
            <div className="space-y-3">
              {isConnected ? (
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    disabled={busySide !== null}
                    onClick={() => handleTap("usdcToYes")}
                    className="py-3 rounded-full text-sm font-semibold bg-[#7BCB45] text-[#0A0B0A] hover:bg-[#A3E635] transition-colors disabled:opacity-40"
                  >
                    {busySide === "usdcToYes" ? "Signing..." : "Buy 5 mUSDC YES"}
                  </button>
                  <button
                    type="button"
                    disabled={busySide !== null}
                    onClick={() => handleTap("usdcToNo")}
                    className="py-3 rounded-full text-sm font-semibold bg-[#F16B70] text-white hover:opacity-90 transition-opacity disabled:opacity-40"
                  >
                    {busySide === "usdcToNo" ? "Signing..." : "Buy 5 mUSDC NO"}
                  </button>
                </div>
              ) : (
                <p className="text-xs text-center text-[#5C615B]">
                  Connect a Solana Devnet wallet in the header to 1-tap trade.
                </p>
              )}
            </div>
          }
        />
      )}

      <SenseiDrawer open={senseiOpen} onClose={() => setSenseiOpen(false)} market={current} />
    </div>
  );
}
