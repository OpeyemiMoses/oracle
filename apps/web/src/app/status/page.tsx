"use client";

import React, { useEffect, useState } from "react";
import { StatusBadge } from "@oracle/ui";
import { oracleApi } from "@/lib/api";
import { ReceiptCard } from "@/components/ReceiptCard";

export default function StatusPage() {
  const [health, setHealth] = useState<{
    status: string;
    network: string;
    checkedAt: string;
    providers: Array<{
      provider: string;
      status: string;
      latencyMs: number | null;
      details?: string;
    }>;
  } | null>(null);
  const [marketsCount, setMarketsCount] = useState<number | null>(null);
  const [perpsCount, setPerpsCount] = useState<number | null>(null);

  useEffect(() => {
    oracleApi.getHealth().then(setHealth).catch(() => {});
    oracleApi
      .listMarkets({ status: "ACTIVE", limit: 1 })
      .then((r) => setMarketsCount(r.total))
      .catch(() => {});
    oracleApi
      .listPerpsMarkets()
      .then((r) => setPerpsCount(r.total ?? r.markets.length))
      .catch(() => {});
  }, []);

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <div className="flex items-center gap-2.5">
          <h1 className="text-3xl font-semibold tracking-[-0.03em] text-[#0A0B0A]">
            ORACLE Service Status
          </h1>
          <StatusBadge
            status={health?.status === "healthy" ? "LIVE" : "STALE"}
            label={(health?.status ?? "CHECKING").toUpperCase()}
          />
        </div>
        <p className="text-xs font-mono text-[#5C615B] mt-1">
          Live infrastructure &amp; protocol verification · Network: Solana{" "}
          {health?.network ?? "mainnet-beta"}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {(health?.providers ?? []).map((p) => (
          <ReceiptCard
            key={p.provider}
            top={
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-sm font-semibold text-[#0A0B0A]">
                    {p.provider}
                  </span>
                  <StatusBadge
                    status={p.status === "healthy" ? "LIVE" : "UNAVAILABLE"}
                    label={p.status.toUpperCase()}
                  />
                </div>
                <div className="text-xs font-mono text-[#5C615B]">
                  Latency: {p.latencyMs !== null ? `${p.latencyMs}ms` : "--"}
                </div>
              </div>
            }
            bottom={
              <div className="text-[11px] font-mono text-[#7B807A] truncate">
                {p.details ?? "Railway managed service"}
              </div>
            }
          />
        ))}
      </div>

      <ReceiptCard
        variant="dark"
        top={
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 font-mono text-xs">
            <div>
              <div className="text-[#F5F4EE]/55">PREDICT pm-AMM (Solana Mainnet)</div>
              <div className="text-xl font-semibold text-[#A3E635] mt-1">
                {marketsCount !== null ? `${marketsCount.toLocaleString()} Active Markets` : "Checking..."}
              </div>
              <div className="text-[#F5F4EE]/60 mt-1">GV1FMGHRYBjQLaghE5fnGuYCuCcpdt3GD5xEX3TwN16y</div>
            </div>
            <div>
              <div className="text-[#F5F4EE]/55">Phoenix Perps (Mainnet Read-Only)</div>
              <div className="text-xl font-semibold text-[#14F1D9] mt-1">
                {perpsCount !== null ? `${perpsCount} Live Markets` : "Checking..."}
              </div>
              <div className="text-[#F5F4EE]/60 mt-1">https://perp-api.phoenix.trade (gated: true)</div>
            </div>
          </div>
        }
        bottom={
          <div className="text-xs font-mono text-[#F5F4EE]/65">
            Last checked: {health?.checkedAt ? new Date(health.checkedAt).toLocaleString() : "--"}
          </div>
        }
      />
    </div>
  );
}
