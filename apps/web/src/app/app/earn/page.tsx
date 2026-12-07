"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { DisclosureBanner, StatusBadge } from "@oracle/ui";
import { useOracleWallet } from "@/components/WalletProvider";
import { useToast } from "@/components/ToastProvider";
import { ReceiptCard } from "@/components/ReceiptCard";

interface PoolItem {
  poolId: string;
  marketId: string;
  marketTitle: string;
  collateralSymbol: string;
  liquidityMicro: string;
  lEff: number;
  feeBps: number;
  apy: null;
  apyDisclosure: string;
  closeAt: string;
}

interface SolanaYieldPool {
  poolId: string;
  project: string;
  symbol: string;
  tvlUsd: number;
  apy: number;
  apyBase: number | null;
  apyReward: number | null;
  stablecoin: boolean;
  protocolUrl: string;
}

function formatTvl(usd: number): string {
  if (usd >= 1_000_000_000) return `$${(usd / 1_000_000_000).toFixed(2)}B`;
  if (usd >= 1_000_000) return `$${(usd / 1_000_000).toFixed(2)}M`;
  return `$${(usd / 1_000).toFixed(0)}K`;
}

export default function EarnPage() {
  const { activePublicKey, isConnected, signAndSendPreparedTx, setPendingTx } = useOracleWallet();
  const { toast } = useToast();
  const [tab, setTab] = useState<"solana-yields" | "predict-lp">("solana-yields");
  const [pools, setPools] = useState<PoolItem[]>([]);
  const [yieldPools, setYieldPools] = useState<SolanaYieldPool[]>([]);
  const [yieldsObservedAt, setYieldsObservedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [depositAmt, setDepositAmt] = useState("10");
  const [visibleCount, setVisibleCount] = useState(8);
  const [visibleYields, setVisibleYields] = useState(8);

  useEffect(() => {
    Promise.all([
      fetch("/api/v1/earn/solana-yields")
        .then((r) => r.json())
        .catch(() => ({ pools: [] })),
      fetch("/api/v1/earn/pools")
        .then((r) => r.json())
        .catch(() => ({ pools: [] })),
    ])
      .then(([yData, pData]) => {
        setYieldPools(yData.pools ?? []);
        setYieldsObservedAt(yData.observedAt ?? null);
        setPools(pData.pools ?? []);
      })
      .finally(() => setLoading(false));
  }, []);

  const handleDeposit = async (pool: PoolItem) => {
    if (!activePublicKey) return;
    try {
      const resp = await fetch("/api/v1/markets/liquidity/prepare", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          marketAddress: pool.poolId,
          walletPublicKey: activePublicKey,
          amountMicro: Math.floor(Number(depositAmt) * 1_000_000),
        }),
      });
      const bundle = await resp.json();
      if (!resp.ok) throw new Error(bundle?.error?.message ?? "Failed to prepare LP deposit");
      const sig = await signAndSendPreparedTx(bundle.transactionBase64);
      setPendingTx({
        signature: sig,
        status: "PENDING",
        label: `LP Deposit ${depositAmt} mUSDC into ${pool.marketTitle.slice(0, 28)}`,
      });
      toast(`LP deposit submitted (${sig.slice(0, 10)}...)`, { title: "Liquidity", tone: "success" });
    } catch (err) {
      toast(err instanceof Error ? err.message : "LP deposit cancelled", {
        title: "Liquidity",
        tone: "error",
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-3xl font-semibold tracking-[-0.03em] text-[#0A0B0A]">
              Earn &amp; Liquidity Pools
            </h1>
            <StatusBadge
              status={tab === "solana-yields" ? "LIVE" : "TESTNET"}
              label={
                tab === "solana-yields"
                  ? "SOLANA MAINNET LIVE APY"
                  : "PREDICT DEVNET pm-AMM LP"
              }
            />
          </div>
          <p className="text-xs text-[#5C615B] mt-1">
            Live Solana Mainnet supply/borrow APYs (Kamino, Marginfi, Jito, Drift, Raydium, Orca,
            Meteora) alongside executable PREDICT Devnet prediction market LP pools.
          </p>
        </div>
        <Link
          href="/app/markets/create"
          className="px-5 py-2.5 rounded-full text-xs font-semibold bg-[#0A0B0A] text-[#F5F4EE]"
        >
          + Create Devnet Market
        </Link>
      </div>

      {/* Tab Switcher */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setTab("solana-yields")}
          className={`px-4 py-2 rounded-full text-xs font-semibold transition-colors ${
            tab === "solana-yields"
              ? "bg-[#0A0B0A] text-[#F5F4EE]"
              : "oracle-btn-secondary"
          }`}
        >
          Solana DeFi Yields ({yieldPools.length} Live APY)
        </button>
        <button
          type="button"
          onClick={() => setTab("predict-lp")}
          className={`px-4 py-2 rounded-full text-xs font-semibold transition-colors ${
            tab === "predict-lp"
              ? "bg-[#0A0B0A] text-[#F5F4EE]"
              : "oracle-btn-secondary"
          }`}
        >
          PREDICT Devnet LP Pools ({pools.length})
        </button>
      </div>

      {tab === "solana-yields" ? (
        <ReceiptCard
          top={
            <div>
              {loading ? (
                <p className="text-xs text-[#5C615B]">Loading live Solana DeFi APYs from DefiLlama...</p>
              ) : yieldPools.length === 0 ? (
                <p className="text-xs text-[#5C615B]">
                  Live Solana DeFi yield feed temporarily unavailable.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs font-mono">
                    <thead className="text-left text-[#7B807A] border-b border-[#0A0B0A]/10">
                      <tr>
                        <th className="py-2 pr-3">Protocol</th>
                        <th className="py-2 pr-3">Asset / Pool</th>
                        <th className="py-2 pr-3">TVL</th>
                        <th className="py-2 pr-3">Base APY</th>
                        <th className="py-2 pr-3">Total APY</th>
                        <th className="py-2">Deposit / Borrow</th>
                      </tr>
                    </thead>
                    <tbody>
                      {yieldPools.slice(0, visibleYields).map((y) => (
                        <tr key={y.poolId} className="border-b border-[#0A0B0A]/8 hover:bg-[#F5F4EE]">
                          <td className="py-2.5 pr-3 font-semibold text-[#0A0B0A] capitalize">
                            {y.project.replace(/-/g, " ")}
                          </td>
                          <td className="py-2.5 pr-3 text-[#0A0B0A]">
                            {y.symbol}
                            {y.stablecoin && (
                              <span className="ml-2 text-[10px] text-[#457A1F]">STABLE</span>
                            )}
                          </td>
                          <td className="py-2.5 pr-3 text-[#5C615B]">{formatTvl(y.tvlUsd)}</td>
                          <td className="py-2.5 pr-3 text-[#5C615B]">
                            {y.apyBase != null ? `${y.apyBase.toFixed(2)}%` : "--"}
                          </td>
                          <td className="py-2.5 pr-3 font-bold text-[#457A1F]">
                            {y.apy.toFixed(2)}%
                          </td>
                          <td className="py-2.5">
                            <a
                              href={y.protocolUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-block px-3 py-1.5 rounded-full bg-[#0A0B0A] text-[#F5F4EE] hover:bg-[#1E221E]"
                            >
                              Open Protocol ↗
                            </a>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {yieldPools.length > 8 && (
                    <div className="pt-4 flex justify-center">
                      <button
                        type="button"
                        onClick={() =>
                          setVisibleYields((v) => (v < yieldPools.length ? v + 10 : 8))
                        }
                        className="oracle-btn-secondary text-xs font-mono"
                      >
                        {visibleYields < yieldPools.length
                          ? `Show More (${yieldPools.length - visibleYields} remaining)`
                          : "Show Less"}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          }
          bottom={
            <div className="text-xs font-mono text-[#5C615B]">
              Source: DefiLlama Yields API (Solana Mainnet, TVL &gt;= $500K)
              {yieldsObservedAt ? ` · Updated ${new Date(yieldsObservedAt).toLocaleTimeString()}` : ""}
            </div>
          }
        />
      ) : (
        <>
          <DisclosureBanner title="PREDICT Devnet LP Fee Model" tone="warn">
            PREDICT pm-AMM liquidity providers earn from the 2% trading fee split and time-decaying
            liquidity (L_eff), exposed to inventory and outcome-resolution risk. APY is not
            fabricated because Devnet has no 24h fee-volume indexer.
          </DisclosureBanner>

          <ReceiptCard
            top={
              <div>
                <div className="flex items-center gap-3 mb-4 text-xs">
                  <span className="text-[#5C615B] font-medium">Deposit amount (mUSDC):</span>
                  <input
                    type="number"
                    min="1"
                    value={depositAmt}
                    onChange={(e) => setDepositAmt(e.target.value)}
                    className="w-28 px-3 py-1.5 rounded-xl border border-[#0A0B0A]/14 bg-[#F5F4EE] text-[#0A0B0A] font-mono"
                  />
                </div>

                {loading ? (
                  <p className="text-xs text-[#5C615B]">Loading verified PREDICT pools...</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs font-mono">
                      <thead className="text-left text-[#7B807A] border-b border-[#0A0B0A]/10">
                        <tr>
                          <th className="py-2 pr-3">Pool / Market</th>
                          <th className="py-2 pr-3">Reserves</th>
                          <th className="py-2 pr-3">Swap Fee</th>
                          <th className="py-2 pr-3">APY</th>
                          <th className="py-2">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {pools.slice(0, visibleCount).map((p) => (
                          <tr
                            key={p.poolId}
                            className="border-b border-[#0A0B0A]/8 hover:bg-[#F5F4EE]"
                          >
                            <td className="py-2.5 pr-3">
                              <Link
                                href={`/markets/${p.poolId}`}
                                className="underline text-[#0A0B0A] font-medium"
                              >
                                {p.marketTitle}
                              </Link>
                            </td>
                            <td className="py-2.5 pr-3 text-[#0A0B0A]">
                              {(Number(p.liquidityMicro) / 1_000_000).toFixed(2)}{" "}
                              {p.collateralSymbol}
                            </td>
                            <td className="py-2.5 pr-3 text-[#5C615B]">{p.feeBps / 100}%</td>
                            <td className="py-2.5 pr-3 text-[#7B807A]">Fee-based (Devnet)</td>
                            <td className="py-2.5">
                              <button
                                type="button"
                                disabled={!isConnected}
                                onClick={() => handleDeposit(p)}
                                className="px-3 py-1.5 rounded-full bg-[#0A0B0A] text-[#F5F4EE] disabled:opacity-35"
                              >
                                {isConnected ? `Deposit ${depositAmt} mUSDC` : "Connect Wallet"}
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {pools.length > 8 && (
                      <div className="pt-4 flex justify-center">
                        <button
                          type="button"
                          onClick={() => setVisibleCount((v) => (v < pools.length ? v + 10 : 8))}
                          className="oracle-btn-secondary text-xs font-mono"
                        >
                          {visibleCount < pools.length
                            ? `Show More (${pools.length - visibleCount} remaining)`
                            : "Show Less"}
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            }
            bottom={
              <div className="text-xs font-mono text-[#5C615B]">
                2% swap fee split 50% protocol DAO / 50% market creator · L_eff decays toward
                resolution
              </div>
            }
          />
        </>
      )}
    </div>
  );
}
