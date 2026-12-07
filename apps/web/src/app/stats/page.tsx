"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { StatusBadge } from "@oracle/ui";
import { ReceiptCard } from "@/components/ReceiptCard";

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
  observedAt: string;
}

export default function StatsPage() {
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/v1/stats")
      .then((r) => r.json())
      .then((d) => setStats(d as StatsResponse))
      .catch(() => setStats(null))
      .finally(() => setLoading(false));
  }, []);

  const cards = [
    {
      label: "Active PREDICT Devnet Markets",
      value:
        stats?.activePredictMarkets !== null && stats?.activePredictMarkets !== undefined
          ? stats.activePredictMarkets.toLocaleString()
          : "--",
      accent: "#146C43",
    },
    {
      label: "Confirmed On-Chain Txs",
      value: stats ? stats.counts.confirmedTransactions.toLocaleString() : "--",
      accent: "#0B7A70",
    },
    {
      label: "Total Reconciled Txs",
      value: stats ? stats.counts.transactions.toLocaleString() : "--",
      accent: "#0A0B0A",
    },
    {
      label: "Cited Research Reports",
      value: stats ? stats.counts.researchReports.toLocaleString() : "--",
      accent: "#6B21C8",
    },
    {
      label: "Bounded Trading Agents",
      value: stats ? stats.counts.agents.toLocaleString() : "--",
      accent: "#0A0B0A",
    },
    {
      label: "Published Public Strategies",
      value: stats ? stats.counts.publishedStrategies.toLocaleString() : "--",
      accent: "#146C43",
    },
    {
      label: "Verified Arcade Sessions",
      value: stats ? stats.counts.verifiedGameSessions.toLocaleString() : "--",
      accent: "#0B7A70",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-3xl font-semibold tracking-[-0.03em] text-[#0A0B0A]">
              Live Ecosystem Stats
            </h1>
            <StatusBadge status="LIVE" label="REAL DB + RPC TELEMETRY" />
          </div>
          <p className="text-xs text-[#5C615B] mt-1">
            Direct PostgreSQL counts and live Solana Devnet RPC state. Zero synthetic or hardcoded
            vanity metrics.
          </p>
        </div>
        <Link href="/demo" className="text-xs font-medium underline text-[#5C615B]">
          View On-Chain Proofs →
        </Link>
      </div>

      {loading ? (
        <ReceiptCard
          top={<div className="text-xs text-[#5C615B]">Querying PostgreSQL &amp; Solana Devnet...</div>}
          bottom={<div className="text-[11px] font-mono text-[#7B807A]">/api/v1/stats</div>}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {cards.map((c) => (
            <ReceiptCard
              key={c.label}
              top={
                <div>
                  <div className="text-[11px] font-mono uppercase tracking-[0.08em] text-[#7B807A]">
                    {c.label}
                  </div>
                  <div
                    className="text-3xl font-mono font-semibold mt-2"
                    style={{ color: c.accent }}
                  >
                    {c.value}
                  </div>
                </div>
              }
              bottom={
                <div className="text-[11px] font-mono text-[#7B807A]">
                  Observed {stats ? new Date(stats.observedAt).toLocaleTimeString() : "--"}
                </div>
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
