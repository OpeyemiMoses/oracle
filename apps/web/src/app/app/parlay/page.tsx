"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import type { PredictionMarketDTO, SwapDirection } from "@oracle/validation";
import { DisclosureBanner, StatusBadge } from "@oracle/ui";
import { oracleApi } from "@/lib/api";
import { useOracleWallet } from "@/components/WalletProvider";
import { ReceiptCard } from "@/components/ReceiptCard";

interface ParlayLeg {
  market: PredictionMarketDTO;
  side: "YES" | "NO";
}

interface LegResult {
  marketTitle: string;
  side: "YES" | "NO";
  signature: string | null;
  status: string;
  explorerUrl: string | null;
  error?: string | null;
}

export default function ParlayPage() {
  const { activePublicKey, isConnected, burnerEnabled, enableDevnetBurner, signAndSendPreparedTx } =
    useOracleWallet();

  const [markets, setMarkets] = useState<PredictionMarketDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [legs, setLegs] = useState<ParlayLeg[]>([]);
  const [stakePerLeg, setStakePerLeg] = useState("2");
  const [executing, setExecuting] = useState(false);
  const [results, setResults] = useState<LegResult[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    oracleApi
      .listMarkets({ status: "ACTIVE", sort: "liquidity", limit: 24 })
      .then((res) => setMarkets(res.items ?? []))
      .catch(() => setMarkets([]))
      .finally(() => setLoading(false));
  }, []);

  const toggleLeg = (market: PredictionMarketDTO, side: "YES" | "NO") => {
    setLegs((prev) => {
      const existing = prev.find((l) => l.market.address === market.address);
      if (existing) {
        if (existing.side === side) {
          return prev.filter((l) => l.market.address !== market.address);
        }
        return prev.map((l) => (l.market.address === market.address ? { ...l, side } : l));
      }
      if (prev.length >= 4) return prev;
      return [...prev, { market, side }];
    });
  };

  const combinedProb = legs.reduce((acc, l) => {
    const p = l.side === "YES" ? l.market.outcomes[0].price : l.market.outcomes[1].price;
    return acc * Math.max(0.01, Math.min(0.99, p));
  }, 1);

  const impliedMultiplier = legs.length > 0 ? 1 / combinedProb : 0;
  const stakeNum = Math.max(0.5, Number(stakePerLeg) || 0);
  const totalStake = stakeNum * legs.length;

  const handleExecuteParlay = async () => {
    if (!activePublicKey || legs.length < 2) return;
    setExecuting(true);
    setErrorMsg(null);
    setResults([]);
    const out: LegResult[] = [];

    for (const leg of legs) {
      const direction: SwapDirection = leg.side === "YES" ? "usdcToYes" : "usdcToNo";
      try {
        const bundle = await oracleApi.prepareTrade({
          marketAddress: leg.market.address,
          direction,
          amountInMicro: Math.round(stakeNum * 1_000_000),
          slippageBps: 150,
          walletPublicKey: activePublicKey,
        });
        const sig = await signAndSendPreparedTx(bundle.transactionBase64);
        const rec = await oracleApi.reconcileTransaction({
          signature: sig,
          walletPublicKey: activePublicKey,
          marketAddress: leg.market.address,
          actionType: "PREDICT_SWAP",
        });
        out.push({
          marketTitle: leg.market.title,
          side: leg.side,
          signature: sig,
          status: rec.status,
          explorerUrl: rec.explorerUrl,
          error: rec.error,
        });
      } catch (err) {
        out.push({
          marketTitle: leg.market.title,
          side: leg.side,
          signature: null,
          status: "FAILED",
          explorerUrl: null,
          error: err instanceof Error ? err.message : "Leg failed",
        });
      }
      setResults([...out]);
    }
    setExecuting(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-3xl font-semibold tracking-[-0.03em] text-[#0A0B0A]">
              Parlay Combo Builder
            </h1>
            <StatusBadge status="TESTNET" label="PREDICT DEVNET · SEQUENTIAL LEGS" />
          </div>
          <p className="text-xs text-[#5C615B] mt-1">
            Combine 2 to 4 active PREDICT Devnet markets into one combo ticket. Each leg executes as
            an independent on-chain pm-AMM swap signed by your wallet.
          </p>
        </div>
        <Link href="/markets" className="text-xs font-medium underline text-[#5C615B]">
          All Markets →
        </Link>
      </div>

      <DisclosureBanner title="Independent Sequential Execution" tone="warn">
        PREDICT pm-AMM settles each market independently on-chain. Parlay tickets calculate combined
        implied probability for sizing and submit each leg sequentially with its own Solscan
        receipt.
      </DisclosureBanner>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Market Picker */}
        <div className="lg:col-span-7 space-y-3">
          {loading ? (
            <ReceiptCard
              top={<div className="text-xs text-[#5C615B]">Loading active PREDICT markets...</div>}
              bottom={<div className="text-[11px] font-mono text-[#7B807A]">SOLANA DEVNET</div>}
            />
          ) : (
            markets.map((m) => {
              const selected = legs.find((l) => l.market.address === m.address);
              const yesPct = (m.outcomes[0].price * 100).toFixed(1);
              const noPct = (m.outcomes[1].price * 100).toFixed(1);
              return (
                <div
                  key={m.address}
                  className={`rounded-2xl bg-white border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                    selected ? "border-[#0A0B0A]" : "border-[#0A0B0A]/10"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-[11px] font-mono text-[#7B807A]">
                      #{m.marketId} · {m.category}
                    </div>
                    <div className="text-sm font-semibold text-[#0A0B0A] mt-0.5">{m.title}</div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleLeg(m, "YES")}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-mono font-semibold border transition-colors ${
                        selected?.side === "YES"
                          ? "bg-[#146C43] text-white border-[#146C43]"
                          : "bg-[#7BCB45]/12 text-[#146C43] border-[#146C43]/25 hover:bg-[#7BCB45]/25"
                      }`}
                    >
                      YES {yesPct}%
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleLeg(m, "NO")}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-mono font-semibold border transition-colors ${
                        selected?.side === "NO"
                          ? "bg-[#B42318] text-white border-[#B42318]"
                          : "bg-[#F16B70]/12 text-[#B42318] border-[#B42318]/25 hover:bg-[#F16B70]/25"
                      }`}
                    >
                      NO {noPct}%
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Sticky Dark Receipt Ticket */}
        <div className="lg:col-span-5 lg:sticky lg:top-24">
          <ReceiptCard
            variant="dark"
            top={
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-[#F5F4EE]">
                    Parlay Slip ({legs.length}/4 legs)
                  </h2>
                  {legs.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setLegs([])}
                      className="text-[11px] font-mono text-[#F5F4EE]/60 hover:text-[#F5F4EE]"
                    >
                      Clear
                    </button>
                  )}
                </div>

                {legs.length === 0 ? (
                  <p className="text-xs text-[#F5F4EE]/60">
                    Pick 2 to 4 markets on the left to compute combined odds and build a Devnet
                    combo ticket.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {legs.map((l) => {
                      const pct =
                        (l.side === "YES" ? l.market.outcomes[0].price : l.market.outcomes[1].price) *
                        100;
                      return (
                        <div
                          key={l.market.address}
                          className="p-3 rounded-xl bg-[#181B18] border border-[#F5F4EE]/12 flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0">
                            <span
                              className={`font-mono font-bold mr-2 ${
                                l.side === "YES" ? "text-[#A3E635]" : "text-[#F16B70]"
                              }`}
                            >
                              {l.side}
                            </span>
                            <span className="text-[#F5F4EE] truncate">{l.market.title}</span>
                          </div>
                          <span className="font-mono text-[#14F1D9] shrink-0">
                            {pct.toFixed(1)}%
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3 text-xs font-mono pt-2 border-t border-[#F5F4EE]/12">
                  <div>
                    <div className="text-[#F5F4EE]/55">Combined Implied</div>
                    <div className="text-lg font-semibold text-[#14F1D9]">
                      {legs.length > 0 ? `${(combinedProb * 100).toFixed(2)}%` : "—"}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#F5F4EE]/55">Implied Multiplier</div>
                    <div className="text-lg font-semibold text-[#A3E635]">
                      {legs.length > 0 ? `${impliedMultiplier.toFixed(2)}x` : "—"}
                    </div>
                  </div>
                </div>

                <div className="text-xs">
                  <label className="block text-[#F5F4EE]/60 mb-1">Stake per Leg (mUSDC)</label>
                  <input
                    type="number"
                    min="0.5"
                    step="0.5"
                    value={stakePerLeg}
                    onChange={(e) => setStakePerLeg(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#F5F4EE]/15 bg-[#181B18] text-[#F5F4EE] font-mono"
                  />
                  <div className="text-[11px] font-mono text-[#F5F4EE]/55 mt-1">
                    Total allocation: {totalStake.toFixed(2)} mUSDC across {legs.length} legs
                  </div>
                </div>
              </div>
            }
            bottom={
              <div className="space-y-3">
                {!isConnected ? (
                  burnerEnabled ? (
                    <button
                      type="button"
                      onClick={enableDevnetBurner}
                      className="w-full py-2.5 rounded-full bg-[#9945FF] text-white text-xs font-semibold"
                    >
                      Launch Devnet Burner (1,000 mUSDC)
                    </button>
                  ) : (
                    <p className="text-xs text-[#F5F4EE]/65">Connect a Solana Devnet wallet above.</p>
                  )
                ) : (
                  <button
                    type="button"
                    disabled={legs.length < 2 || executing}
                    onClick={handleExecuteParlay}
                    className="w-full py-3 rounded-full bg-[#A3E635] text-[#0A0B0A] text-xs font-semibold disabled:opacity-40"
                  >
                    {executing
                      ? "Signing & Reconciling Legs..."
                      : legs.length < 2
                        ? "Select at least 2 legs"
                        : `Sign ${legs.length} Devnet Legs (${totalStake.toFixed(1)} mUSDC)`}
                  </button>
                )}

                {errorMsg && <div className="text-xs font-mono text-[#F16B70]">{errorMsg}</div>}

                {results.length > 0 && (
                  <div className="space-y-1.5 pt-2 border-t border-[#F5F4EE]/12 text-[11px] font-mono">
                    {results.map((r, i) => (
                      <div key={i} className="flex items-center justify-between gap-2">
                        <span className="truncate text-[#F5F4EE]/80">
                          [{r.status}] {r.side} · {r.marketTitle.slice(0, 26)}
                        </span>
                        {r.explorerUrl ? (
                          <a
                            href={r.explorerUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[#14F1D9] underline shrink-0"
                          >
                            Solscan
                          </a>
                        ) : (
                          <span className="text-[#F16B70] shrink-0">{r.error?.slice(0, 20)}</span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            }
          />
        </div>
      </div>
    </div>
  );
}
