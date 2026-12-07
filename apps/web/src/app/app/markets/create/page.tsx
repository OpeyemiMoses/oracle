"use client";

import React, { useState } from "react";
import { DisclosureBanner, StatusBadge } from "@oracle/ui";
import { useOracleWallet } from "@/components/WalletProvider";
import { ReceiptCard } from "@/components/ReceiptCard";

export default function CreateMarketPage() {
  const { activePublicKey, isConnected, signAndSendPreparedTx, setPendingTx } = useOracleWallet();
  const [name, setName] = useState("");
  const [durationHours, setDurationHours] = useState("24");
  const [initialPricePct, setInitialPricePct] = useState("50");
  const [initialLiquidity, setInitialLiquidity] = useState("50");
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePublicKey) return;
    setSubmitting(true);
    setMsg(null);
    try {
      const resp = await fetch("/api/v1/markets/create/prepare", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          walletPublicKey: activePublicKey,
          name,
          durationSecs: Math.max(300, Math.round(Number(durationHours) * 3600)),
          initialPriceBps: Math.round(Number(initialPricePct) * 100),
          initialLiquidityMicro: Math.round(Number(initialLiquidity) * 1_000_000),
        }),
      });
      const bundle = await resp.json();
      if (!resp.ok) throw new Error(bundle?.error?.message ?? "Failed to prepare market creation");
      const sig = await signAndSendPreparedTx(bundle.transactionBase64);
      setPendingTx({ signature: sig, status: "PENDING", label: `Create market "${name}"` });
      setMsg(`Market creation tx submitted: ${sig} (PDA: ${bundle.marketAddress})`);
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Failed to create market");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <div className="flex items-center gap-2.5">
          <h1 className="text-3xl font-semibold tracking-[-0.03em] text-[#0A0B0A]">
            Create Prediction Market
          </h1>
          <StatusBadge status="TESTNET" label="PREDICT DEVNET BINARY" />
        </div>
        <p className="text-xs text-[#5C615B] mt-1">
          Creates a real on-chain binary market on PREDICT pm-AMM (Solana Devnet). Requires ~0.05
          Devnet SOL for account rent plus initial mUSDC liquidity.
        </p>
      </div>

      <DisclosureBanner title="Creator Resolution Responsibility" tone="warn">
        In PREDICT pm-AMM, the wallet that creates the market is its manual resolution authority
        after expiry. There is no automated oracle or dispute mechanism.
      </DisclosureBanner>

      {msg && <DisclosureBanner title="Result" tone="info">{msg}</DisclosureBanner>}

      <ReceiptCard
        top={
          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block text-[#5C615B] mb-1">Market Question (1–64 bytes UTF-8)</label>
              <input
                maxLength={64}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Will SOL close above $200 this week?"
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#0A0B0A]/14 bg-[#F5F4EE] text-[#0A0B0A]"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[#5C615B] mb-1">Duration (hours)</label>
                <input
                  type="number"
                  min="0.1"
                  step="0.5"
                  value={durationHours}
                  onChange={(e) => setDurationHours(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#0A0B0A]/14 bg-[#F5F4EE] text-[#0A0B0A] font-mono"
                />
              </div>
              <div>
                <label className="block text-[#5C615B] mb-1">Initial YES % (1–99)</label>
                <input
                  type="number"
                  min="1"
                  max="99"
                  value={initialPricePct}
                  onChange={(e) => setInitialPricePct(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#0A0B0A]/14 bg-[#F5F4EE] text-[#0A0B0A] font-mono"
                />
              </div>
              <div>
                <label className="block text-[#5C615B] mb-1">Seed Liquidity (mUSDC)</label>
                <input
                  type="number"
                  min="0"
                  value={initialLiquidity}
                  onChange={(e) => setInitialLiquidity(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#0A0B0A]/14 bg-[#F5F4EE] text-[#0A0B0A] font-mono"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={!isConnected || submitting}
              className="px-6 py-2.5 rounded-full text-sm font-medium bg-[#0A0B0A] text-[#F5F4EE] disabled:opacity-40"
            >
              {!isConnected
                ? "Connect Devnet Wallet to Create"
                : submitting
                  ? "Preparing & Signing..."
                  : "Create Market on Devnet"}
            </button>
          </form>
        }
        bottom={
          <div className="text-xs font-mono text-[#5C615B]">
            Program: GV1FMGHRYBjQLaghE5fnGuYCuCcpdt3GD5xEX3TwN16y · Min duration 300s
          </div>
        }
      />
    </div>
  );
}
