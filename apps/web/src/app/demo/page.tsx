"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { StatusBadge } from "@oracle/ui";
import { ReceiptCard } from "@/components/ReceiptCard";
import { TableSkeleton } from "@/components/Skeleton";

interface StatsResponse {
  network: string;
  predictProgramId: string;
  predictCollateralMint: string;
  activePredictMarkets: number | null;
  counts: {
    transactions: number;
    confirmedTransactions: number;
    researchReports: number;
    agents: number;
    publishedStrategies: number;
    verifiedGameSessions: number;
  };
  recentProofs: Array<{
    id: string;
    signature: string | null;
    actionType: string;
    status: string;
    network: string;
    explorerUrl: string | null;
    createdAt: string;
  }>;
  observedAt: string;
}

export default function DemoProofPage() {
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/v1/stats")
      .then((r) => r.json())
      .then((d) => setStats(d as StatsResponse))
      .catch(() => setStats(null))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-3xl font-semibold tracking-[-0.03em] text-[#0A0B0A]">
              Live Proof &amp; Architecture Walkthrough
            </h1>
            <StatusBadge status="TESTNET" label="VERIFIABLE ON SOLSCAN" />
          </div>
          <p className="text-xs text-[#5C615B] mt-1 max-w-2xl">
            Every program ID, collateral mint, and transaction receipt below is pinned to real
            Solana infrastructure, zero fabricated fills, zero mocked APYs.
          </p>
        </div>
        <Link
          href="/stats"
          className="px-4 py-2 rounded-full bg-[#0A0B0A] text-[#F5F4EE] text-xs font-semibold"
        >
          View Live Stats →
        </Link>
      </div>

      {/* Pinned Protocol Contracts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <ReceiptCard
          top={
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-semibold text-[#146C43]">
                  PREDICT pm-AMM · SOLANA DEVNET
                </span>
                <StatusBadge status="TESTNET" label="LIVE EXECUTION" />
              </div>
              <dl className="space-y-2 text-xs font-mono">
                <div>
                  <dt className="text-[#7B807A]">Program ID</dt>
                  <dd className="break-all text-[#0A0B0A]">
                    {stats?.predictProgramId ?? "GV1FMGHRYBjQLaghE5fnGuYCuCcpdt3GD5xEX3TwN16y"}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#7B807A]">Devnet mUSDC Mint (6 decimals)</dt>
                  <dd className="break-all text-[#0A0B0A]">
                    {stats?.predictCollateralMint ?? "3WQ8hCqTNwjrh8WzE2XyoZoUrd1miPcwWfMkmFPUMEWZ"}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#7B807A]">Active On-Chain Markets</dt>
                  <dd className="text-[#0A0B0A] font-semibold">
                    {stats?.activePredictMarkets !== null && stats?.activePredictMarkets !== undefined
                      ? stats.activePredictMarkets.toLocaleString()
                      : "Checking RPC..."}
                  </dd>
                </div>
              </dl>
            </div>
          }
          bottom={
            <div className="flex items-center justify-between text-xs font-mono">
              <a
                href={`https://solscan.io/account/${stats?.predictProgramId ?? "GV1FMGHRYBjQLaghE5fnGuYCuCcpdt3GD5xEX3TwN16y"}?cluster=devnet`}
                target="_blank"
                rel="noreferrer"
                className="underline text-[#0B7A70]"
              >
                Inspect Program on Solscan ↗
              </a>
              <Link href="/markets" className="underline text-[#0A0B0A]">
                Trade Live →
              </Link>
            </div>
          }
        />

        <ReceiptCard
          variant="dark"
          top={
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-semibold text-[#14F1D9]">
                  PHOENIX PERPS · SOLANA MAINNET
                </span>
                <StatusBadge status="LIVE" label="MAINNET READ-ONLY" />
              </div>
              <dl className="space-y-2 text-xs font-mono">
                <div>
                  <dt className="text-[#F5F4EE]/55">Exchange Data Endpoint</dt>
                  <dd className="break-all text-[#F5F4EE]">
                    https://perp-api.phoenix.trade/v1/view/exchange
                  </dd>
                </div>
                <div>
                  <dt className="text-[#F5F4EE]/55">Order Execution Gate</dt>
                  <dd className="text-[#E9B85B]">
                    Explicitly gated (mainnet referral/builder onboarding required)
                  </dd>
                </div>
                <div>
                  <dt className="text-[#F5F4EE]/55">Live Orderbook &amp; Funding</dt>
                  <dd className="text-[#A3E635]">Real-time bids/asks &amp; mid-price streaming</dd>
                </div>
              </dl>
            </div>
          }
          bottom={
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-[#F5F4EE]/60">Zero synthetic fills</span>
              <Link href="/app/perps" className="underline text-[#14F1D9]">
                Inspect Perps Orderbooks →
              </Link>
            </div>
          }
        />
      </div>

      {/* Interactive Judge Walkthrough */}
      <ReceiptCard
        top={
          <div className="space-y-4">
            <h2 className="text-base font-semibold text-[#0A0B0A]">
              60-Second End-to-End Verification Checklist
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              {[
                {
                  step: "01",
                  title: "Swipe & Trade Live Markets",
                  desc: "Open Market Reels or Markets, connect a Solana Devnet wallet, and sign a real pm-AMM swap.",
                  href: "/reels",
                },
                {
                  step: "02",
                  title: "Ask Oracle & Test an Agent",
                  desc: "Open Agent Studio Stage 3 to run a live Groq BUY_YES / BUY_NO / HOLD read against Devnet odds.",
                  href: "/app/agents",
                },
                {
                  step: "03",
                  title: "Parlay, X Parser & Arena",
                  desc: "Build a multi-leg combo, parse an @oracle X command, or play seeded Candle Hop / Line Rider.",
                  href: "/app/trade-from-x",
                },
              ].map((item) => (
                <Link
                  key={item.step}
                  href={item.href}
                  className="p-4 rounded-2xl bg-[#F5F4EE] border border-[#0A0B0A]/10 hover:border-[#0A0B0A]/35 transition-colors block"
                >
                  <div className="font-mono text-[11px] text-[#146C43] font-bold">STEP {item.step}</div>
                  <div className="font-semibold text-[#0A0B0A] mt-1">{item.title}</div>
                  <p className="text-[#5C615B] mt-1 leading-relaxed">{item.desc}</p>
                </Link>
              ))}
            </div>
          </div>
        }
        bottom={
          <div className="space-y-2">
            <div className="text-xs font-semibold text-[#0A0B0A]">
              Recent Reconciled On-Chain Transaction Proofs
            </div>
            {loading ? (
              <TableSkeleton rows={3} cols={3} />
            ) : !stats || stats.recentProofs.length === 0 ? (
              <div className="text-xs font-mono text-[#7B807A]">
                No Devnet transactions recorded yet. Execute a swap on /markets or /reels to record
                the first Solscan proof here.
              </div>
            ) : (
              <div className="space-y-1.5 text-xs font-mono">
                {stats.recentProofs.map((tx) => (
                  <div
                    key={tx.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-1.5 border-b border-[#0A0B0A]/8 last:border-0"
                  >
                    <div className="flex items-center gap-2">
                      <StatusBadge
                        status={tx.status === "CONFIRMED" ? "CONFIRMED" : "PENDING"}
                        label={tx.status}
                      />
                      <span className="text-[#0A0B0A]">{tx.actionType}</span>
                      {tx.signature && (
                        <span className="text-[#5C615B]">
                          {tx.signature.slice(0, 10)}…{tx.signature.slice(-6)}
                        </span>
                      )}
                    </div>
                    {tx.explorerUrl && (
                      <a
                        href={tx.explorerUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="underline text-[#0B7A70]"
                      >
                        Solscan ↗
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        }
      />
    </div>
  );
}
