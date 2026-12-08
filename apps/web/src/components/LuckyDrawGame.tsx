"use client";

import React, { useEffect, useState } from "react";
import type { PredictionMarketDTO, PredictionQuoteDTO } from "@oracle/validation";
import { oracleApi } from "@/lib/api";
import { playTick, playWin } from "@/lib/gameFeedback";
import { useOracleWallet } from "./WalletProvider";

/**
 * Animated Lucky Draw Slot Spinner:
 * Spins through real active PREDICT Mainnet markets, lands on a market + YES/NO side + live quote,
 * and lets the user choose whether to sign & place the actual Mainnet order.
 */
export function LuckyDrawGame() {
  const { activePublicKey, isConnected, signAndSendPreparedTx } = useOracleWallet();

  const [markets, setMarkets] = useState<PredictionMarketDTO[]>([]);
  const [stakeUsdc, setStakeUsdc] = useState("2");
  const [spinning, setSpinning] = useState(false);
  const [displayTitle, setDisplayTitle] = useState("Spin to draw a live Solana market");
  const [displaySide, setDisplaySide] = useState<"YES" | "NO" | "?">("?");
  const [landed, setLanded] = useState<{
    market: PredictionMarketDTO;
    side: "YES" | "NO";
    quote: PredictionQuoteDTO | null;
  } | null>(null);
  const [placing, setPlacing] = useState(false);
  const [receiptMsg, setReceiptMsg] = useState<string | null>(null);
  const [receiptSig, setReceiptSig] = useState<string | null>(null);

  useEffect(() => {
    oracleApi
      .listMarkets({ status: "ACTIVE", sort: "liquidity", limit: 25 })
      .then((res) => setMarkets(res.items ?? []))
      .catch(() => {});
  }, []);

  const handleSpin = async () => {
    if (markets.length === 0 || spinning) return;
    setSpinning(true);
    setLanded(null);
    setReceiptMsg(null);

    // Animated slot ticks slowing down
    for (let i = 0; i < 14; i++) {
      const pick = markets[Math.floor(Math.random() * markets.length)]!;
      setDisplayTitle(pick.title);
      setDisplaySide(Math.random() > 0.5 ? "YES" : "NO");
      playTick();
      await new Promise((r) => setTimeout(r, 55 + i * 16));
    }

    const finalMarket = markets[Math.floor(Math.random() * markets.length)]!;
    const finalSide: "YES" | "NO" = Math.random() > 0.5 ? "YES" : "NO";
    setDisplayTitle(finalMarket.title);
    setDisplaySide(finalSide);
    playWin();

    let quote: PredictionQuoteDTO | null = null;
    try {
      const amountInMicro = Math.max(500_000, Math.round((Number(stakeUsdc) || 2) * 1_000_000));
      quote = await oracleApi.getQuote({
        marketAddress: finalMarket.address,
        direction: finalSide === "YES" ? "usdcToYes" : "usdcToNo",
        amountInMicro,
        slippageBps: 150,
      });
    } catch {
      quote = null;
    }

    setLanded({ market: finalMarket, side: finalSide, quote });
    setSpinning(false);
  };

  const handlePlaceOrder = async () => {
    if (!landed || !activePublicKey) return;
    setPlacing(true);
    setReceiptMsg(null);
    try {
      const amountInMicro = Math.max(500_000, Math.round((Number(stakeUsdc) || 2) * 1_000_000));
      const bundle = await oracleApi.prepareTrade({
        marketAddress: landed.market.address,
        direction: landed.side === "YES" ? "usdcToYes" : "usdcToNo",
        amountInMicro,
        slippageBps: 150,
        walletPublicKey: activePublicKey,
      });
      const sig = await signAndSendPreparedTx(bundle.transactionBase64);
      const rec = await oracleApi.reconcileTransaction({
        signature: sig,
        walletPublicKey: activePublicKey,
        marketAddress: landed.market.address,
        actionType: "PREDICT_SWAP",
      });
      setReceiptSig(sig);
      setReceiptMsg(`Order ${rec.status} on Mainnet (${sig.slice(0, 10)}...)`);
    } catch (err) {
      setReceiptMsg(err instanceof Error ? err.message : "Order cancelled");
    } finally {
      setPlacing(false);
    }
  };

  return (
    <div className="space-y-4 text-xs">
      {/* Slot Reels Window */}
      <div className="rounded-2xl bg-[#181B18] border border-[#F5F4EE]/15 p-5 space-y-4">
        <div className="grid grid-cols-12 gap-2.5 items-stretch font-mono">
          <div className="col-span-8 p-3.5 rounded-xl bg-[#0F120F] border border-[#F5F4EE]/12 flex flex-col justify-center">
            <div className="text-[10px] text-[#F5F4EE]/50 uppercase mb-1">Market Reel</div>
            <div className="text-sm font-sans font-semibold text-[#F5F4EE] line-clamp-2">
              {displayTitle}
            </div>
          </div>
          <div className="col-span-4 p-3.5 rounded-xl bg-[#0F120F] border border-[#F5F4EE]/12 flex flex-col items-center justify-center">
            <div className="text-[10px] text-[#F5F4EE]/50 uppercase mb-1">Side</div>
            <div
              className={`text-2xl font-bold ${
                displaySide === "YES"
                  ? "text-[#A3E635]"
                  : displaySide === "NO"
                    ? "text-[#F16B70]"
                    : "text-[#14F1D9]"
              }`}
            >
              {displaySide}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <label className="text-[#F5F4EE]/65 shrink-0">Stake (USDC)</label>
          <input
            type="number"
            min="0.5"
            step="0.5"
            value={stakeUsdc}
            onChange={(e) => setStakeUsdc(e.target.value)}
            className="w-24 px-3 py-1.5 rounded-xl bg-[#0F120F] border border-[#F5F4EE]/15 text-[#F5F4EE] font-mono"
          />
          <button
            type="button"
            disabled={spinning || markets.length === 0}
            onClick={handleSpin}
            className="flex-1 py-2.5 rounded-full bg-[#14F1D9] text-[#0A0B0A] font-bold hover:opacity-95 disabled:opacity-40"
          >
            {spinning ? "Spinning Reels..." : "Spin Lucky Draw"}
          </button>
        </div>
      </div>

      {landed && (
        <div className="rounded-2xl bg-[#181B18] border border-[#A3E635]/30 p-4 space-y-3">
          <div className="flex items-center justify-between font-mono">
            <span className="text-[#A3E635] font-semibold">
              Draw: {stakeUsdc} USDC on {landed.side}
            </span>
            {landed.quote && (
              <span className="text-[#F5F4EE]">
                Est. Out: {(Number(landed.quote.expectedOutMicro) / 1_000_000).toFixed(3)}{" "}
                {landed.side}
              </span>
            )}
          </div>
          <p className="text-[11px] text-[#F5F4EE]/60">
            Spinning never places a trade automatically. Review the live quote and choose whether to
            place the real Mainnet order below.
          </p>
          {!isConnected ? (
            <div className="text-[#F5F4EE]/65">Connect a Solana Mainnet wallet to place this order.</div>
          ) : (
            <button
              type="button"
              disabled={placing}
              onClick={handlePlaceOrder}
              className="w-full py-2.5 rounded-full bg-[#A3E635] text-[#0A0B0A] font-semibold disabled:opacity-45"
            >
              {placing ? "Signing on Mainnet..." : `Place ${landed.side} Order (${stakeUsdc} USDC)`}
            </button>
          )}
          {receiptMsg && (
            <div className="font-mono text-[#14F1D9] flex flex-wrap items-center gap-2">
              <span>{receiptMsg}</span>
              {receiptSig && (
                <a
                  href={`https://solscan.io/tx/${receiptSig}`}
                  target="_blank"
                  rel="noreferrer"
                  className="underline text-[#A3E635]"
                >
                  View on Solscan ↗
                </a>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
