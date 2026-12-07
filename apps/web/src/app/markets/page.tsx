"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { DataFreshness, PredictionMarketDTO } from "@oracle/validation";
import { DisclosureBanner, StatusBadge } from "@oracle/ui";
import { oracleApi } from "@/lib/api";
import { ReceiptCard } from "@/components/ReceiptCard";
import { AssetIcon } from "@/components/AssetIcon";
import { useOracleWallet } from "@/components/WalletProvider";

const CATEGORIES = ["ALL", "Crypto", "Sports", "Politics", "Technology", "Business", "Other"];

function formatMicroUsdc(micro: string): string {
  return (Number(micro) / 1_000_000).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatTimeLeft(seconds: number, status: string): string {
  if (status === "RESOLVED") return "Resolved";
  if (seconds <= 0) return "Expired";
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  if (days > 0) return `${days}d ${hours}h left`;
  if (hours > 0) return `${hours}h ${mins}m left`;
  return `${mins}m left`;
}

export default function MarketsPage() {
  const { activePublicKey, isConnected, signAndSendPreparedTx, setPendingTx } = useOracleWallet();
  const [markets, setMarkets] = useState<PredictionMarketDTO[]>([]);
  const [quickBusy, setQuickBusy] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [freshness, setFreshness] = useState<DataFreshness>("TESTNET");
  const [observedAt, setObservedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("ALL");
  const [status, setStatus] = useState("ACTIVE");
  const [sort, setSort] = useState("liquidity");

  const loadMarkets = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await oracleApi.listMarkets({
        search: search.trim() || undefined,
        category: category === "ALL" ? undefined : category,
        status,
        sort,
        limit: 48,
      });
      setMarkets(res.items);
      setTotal(res.total);
      setFreshness(res.freshness);
      setObservedAt(res.observedAt);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load markets from PREDICT pm-AMM.");
    } finally {
      setLoading(false);
    }
  }, [category, search, sort, status]);

  useEffect(() => {
    loadMarkets();
  }, [loadMarkets]);

  const handleQuickTap = async (
    e: React.MouseEvent,
    market: PredictionMarketDTO,
    side: "usdcToYes" | "usdcToNo",
  ) => {
    e.preventDefault();
    e.stopPropagation();
    if (!activePublicKey) return;
    const key = `${market.address}:${side}`;
    setQuickBusy(key);
    try {
      const bundle = await oracleApi.prepareTrade({
        marketAddress: market.address,
        direction: side,
        amountInMicro: 5_000_000,
        slippageBps: 150,
        walletPublicKey: activePublicKey,
      });
      setPendingTx({
        status: "SIGNING",
        label: `Quick 5 USDC ${side === "usdcToYes" ? "YES" : "NO"} on ${market.title.slice(0, 28)}`,
      });
      const sig = await signAndSendPreparedTx(bundle.transactionBase64);
      setPendingTx({
        signature: sig,
        status: "PENDING",
        label: "Submitted quick tap trade to Solana Mainnet...",
      });
      const rec = await oracleApi.reconcileTransaction({
        signature: sig,
        walletPublicKey: activePublicKey,
        marketAddress: market.address,
        actionType: "PREDICT_SWAP",
      });
      setPendingTx({
        signature: sig,
        status: rec.status,
        label: rec.status === "CONFIRMED" ? "Quick tap trade confirmed!" : `Status: ${rec.status}`,
        explorerUrl: rec.explorerUrl,
        error: rec.error,
      });
    } catch (err) {
      setPendingTx({
        status: "FAILED",
        label: "Quick tap trade cancelled or failed",
        error: err instanceof Error ? err.message : "Failed",
      });
    } finally {
      setQuickBusy(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 mb-1.5">
            <h1 className="text-3xl font-semibold tracking-[-0.03em] text-[#0A0B0A]">
              Prediction Markets
            </h1>
            <StatusBadge status={freshness} />
          </div>
          <p className="text-xs font-mono text-[#5C615B]">
            Provider: PREDICT pm-AMM (GV1FMG…TwN16y) · {total} matching markets
            {observedAt ? ` · Observed ${new Date(observedAt).toLocaleTimeString()}` : ""}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/app/markets/create"
            className="px-4 py-2 text-xs font-medium rounded-full bg-[#0A0B0A] text-[#F5F4EE] hover:bg-[#1A1C1A] transition-colors"
          >
            + Create Market
          </Link>
          <button
            type="button"
            onClick={loadMarkets}
            disabled={loading}
            className="oracle-btn-secondary text-xs"
          >
            {loading ? "Refreshing..." : "Refresh Chain"}
          </button>
        </div>
      </div>

      <DisclosureBanner title="PREDICT pm-AMM Mainnet Notice" tone="info">
        All markets below are fetched directly from the PREDICT pm-AMM program on Solana Mainnet.
        Resolution is controlled by each market&apos;s creator authority (no decentralized oracle).
      </DisclosureBanner>

      <div className="bg-white border border-[#0A0B0A]/12 rounded-2xl p-4 grid grid-cols-1 md:grid-cols-4 gap-3">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search title, PDA, market ID..."
          className="px-3.5 py-2 text-sm rounded-xl border border-[#0A0B0A]/14 bg-[#F5F4EE] text-[#0A0B0A] placeholder:text-[#7B807A] outline-none focus:border-[#0A0B0A]"
        />

        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          aria-label="Filter by category"
          className="px-3.5 py-2 text-sm rounded-xl border border-[#0A0B0A]/14 bg-[#F5F4EE] text-[#0A0B0A]"
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              Category: {c}
            </option>
          ))}
        </select>

        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          aria-label="Filter by status"
          className="px-3.5 py-2 text-sm rounded-xl border border-[#0A0B0A]/14 bg-[#F5F4EE] text-[#0A0B0A]"
        >
          <option value="ACTIVE">Status: Active</option>
          <option value="EXPIRED">Status: Expired</option>
          <option value="RESOLVED">Status: Resolved</option>
          <option value="ALL">Status: All</option>
        </select>

        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          aria-label="Sort markets"
          className="px-3.5 py-2 text-sm rounded-xl border border-[#0A0B0A]/14 bg-[#F5F4EE] text-[#0A0B0A]"
        >
          <option value="liquidity">Sort: Highest Liquidity</option>
          <option value="closeTime">Sort: Closing Soon</option>
          <option value="newest">Sort: Newest</option>
          <option value="yesPrice">Sort: Highest YES Price</option>
        </select>
      </div>

      {error && (
        <DisclosureBanner title="Provider Error" tone="danger">
          {error}
        </DisclosureBanner>
      )}

      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-52 rounded-[24px] border border-[#0A0B0A]/10 bg-white animate-pulse"
            />
          ))}
        </div>
      )}

      {!loading && !error && markets.length === 0 && (
        <ReceiptCard
          top={<div className="text-sm font-medium text-[#0A0B0A]">No matching markets</div>}
          bottom={
            <p className="text-xs text-[#5C615B]">
              No {status.toLowerCase()} markets matched your filters on Solana Mainnet. Try switching
              Status to <strong>All</strong> or clearing the search query.
            </p>
          }
        />
      )}

      {!loading && markets.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {markets.map((m) => {
            const yesPct = (m.outcomes[0].price * 100).toFixed(1);
            const noPct = (m.outcomes[1].price * 100).toFixed(1);
            return (
              <Link key={m.address} href={`/markets/${m.address}`} className="block h-full">
                <ReceiptCard
                  className="h-full oracle-surface-hover"
                  top={
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2.5">
                        <span className="text-[11px] font-mono text-[#7B807A]">
                          {m.category} · #{m.marketId}
                        </span>
                        <StatusBadge
                          status={m.status === "ACTIVE" ? m.freshness : "CACHED"}
                          label={m.status}
                        />
                      </div>

                      <div className="flex items-start gap-2.5 mb-4 min-h-[2.75rem]">
                        <AssetIcon asset={m.title} size={26} className="mt-0.5" />
                        <h2 className="text-[15.5px] font-semibold text-[#0A0B0A] leading-snug line-clamp-2">
                          {m.title}
                        </h2>
                      </div>

                      <div className="w-full h-2 rounded-full overflow-hidden bg-[#F0EFEA] flex mb-3">
                        <div
                          style={{
                            width: `${Math.max(4, m.outcomes[0].price * 100)}%`,
                            backgroundColor: "#7BCB45",
                          }}
                        />
                        <div
                          style={{
                            width: `${Math.max(4, m.outcomes[1].price * 100)}%`,
                            backgroundColor: "#F16B70",
                          }}
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                        <div className="rounded-xl px-2.5 py-1.5 bg-[#7BCB45]/12 border border-[#146C43]/20 flex justify-between">
                          <span className="text-[#146C43] font-semibold">YES</span>
                          <span className="text-[#0A0B0A] font-semibold">{yesPct}%</span>
                        </div>
                        <div className="rounded-xl px-2.5 py-1.5 bg-[#F16B70]/12 border border-[#B42318]/20 flex justify-between">
                          <span className="text-[#B42318] font-semibold">NO</span>
                          <span className="text-[#0A0B0A] font-semibold">{noPct}%</span>
                        </div>
                      </div>
                    </div>
                  }
                  bottom={
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between text-[11.5px] font-mono text-[#5C615B]">
                        <span>
                          Pool: {formatMicroUsdc(m.liquidityMicro)} {m.collateralSymbol}
                        </span>
                        <span>{formatTimeLeft(m.secondsLeft, m.status)}</span>
                      </div>
                      {isConnected && m.status === "ACTIVE" && (
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            disabled={quickBusy !== null}
                            onClick={(e) => handleQuickTap(e, m, "usdcToYes")}
                            className="py-1.5 rounded-full text-[11px] font-semibold bg-[#7BCB45]/20 text-[#146C43] hover:bg-[#7BCB45] hover:text-[#0A0B0A] transition-colors disabled:opacity-40"
                          >
                            {quickBusy === `${m.address}:usdcToYes` ? "Signing..." : "Buy 5 YES"}
                          </button>
                          <button
                            type="button"
                            disabled={quickBusy !== null}
                            onClick={(e) => handleQuickTap(e, m, "usdcToNo")}
                            className="py-1.5 rounded-full text-[11px] font-semibold bg-[#F16B70]/20 text-[#B42318] hover:bg-[#F16B70] hover:text-white transition-colors disabled:opacity-40"
                          >
                            {quickBusy === `${m.address}:usdcToNo` ? "Signing..." : "Buy 5 NO"}
                          </button>
                        </div>
                      )}
                    </div>
                  }
                />
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
