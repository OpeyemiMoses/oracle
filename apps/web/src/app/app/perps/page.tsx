"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import type { DataFreshness } from "@oracle/validation";
import { DisclosureBanner, StatusBadge } from "@oracle/ui";
import { oracleApi } from "@/lib/api";
import { ReceiptCard } from "@/components/ReceiptCard";
import { AssetIcon } from "@/components/AssetIcon";
import { TableSkeleton } from "@/components/Skeleton";

export default function PerpsReadOnlyPage() {
  const [markets, setMarkets] = useState<Array<Record<string, unknown>>>([]);
  const [freshness, setFreshness] = useState<DataFreshness>("LIVE");
  const [observedAt, setObservedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState(10);

  useEffect(() => {
    oracleApi
      .listPerpsMarkets()
      .then((res) => {
        setMarkets(res.markets);
        setFreshness(res.freshness);
        setObservedAt(res.observedAt);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Phoenix REST API unavailable"))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-3xl font-semibold tracking-[-0.03em] text-[#0A0B0A]">
            Perpetuals, Phoenix on Solana
          </h1>
          <StatusBadge status={freshness} label={`${freshness} · MAINNET READ-ONLY`} />
        </div>
        <p className="text-xs font-mono text-[#5C615B] mt-1">
          Source: perp-api.phoenix.trade (Ellipsis Labs) · Showing {markets.length} live markets
          {observedAt ? ` · Observed ${new Date(observedAt).toLocaleTimeString()}` : ""}
        </p>
      </div>

      <DisclosureBanner title="Trading Gated (Mainnet Read-Only Preview)" tone="warn">
        Phoenix Perps on Solana is live on Mainnet-Beta with <code>gated: true</code> (requires
        trader referral or builder onboarding). Order submission is disabled rather than fabricating
        execution.
      </DisclosureBanner>

      {error && <DisclosureBanner title="Provider Unavailable" tone="danger">{error}</DisclosureBanner>}

      <ReceiptCard
        top={
          loading ? (
            <TableSkeleton rows={8} cols={4} />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs font-mono">
                <thead className="text-left text-[#7B807A] border-b border-[#0A0B0A]/10">
                  <tr>
                    <th className="py-2.5 pr-4">Symbol</th>
                    <th className="py-2.5 pr-4">Market ID</th>
                    <th className="py-2.5 pr-4">Status</th>
                    <th className="py-2.5">Execution</th>
                  </tr>
                </thead>
                <tbody>
                  {markets.slice(0, visibleCount).map((m, idx) => {
                    const symbol = String(m.symbol ?? m.name ?? `MKT-${idx}`);
                    const id = String(m.marketId ?? m.id ?? idx);
                    const status = String(m.status ?? "ACTIVE");
                    return (
                      <tr key={`${symbol}-${id}`} className="border-b border-[#0A0B0A]/8 hover:bg-[#F5F4EE]">
                        <td className="py-2.5 pr-4 font-semibold text-[#0A0B0A]">
                          <Link
                            href={`/app/perps/${encodeURIComponent(symbol)}`}
                            className="inline-flex items-center gap-2 underline hover:text-[#146C43]"
                          >
                            <AssetIcon asset={symbol} size={20} />
                            <span>{symbol}-PERP</span>
                          </Link>
                        </td>
                        <td className="py-2.5 pr-4 text-[#5C615B]">{id}</td>
                        <td className="py-2.5 pr-4 text-[#146C43]">{status}</td>
                        <td className="py-2.5">
                          <Link
                            href={`/app/perps/${encodeURIComponent(symbol)}`}
                            className="oracle-btn-secondary text-[11.5px]"
                          >
                            Open L2 Book →
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {markets.length > 10 && (
                <div className="pt-4 flex justify-center">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((v) => (v < markets.length ? v + 15 : 10))}
                    className="oracle-btn-secondary text-xs font-mono"
                  >
                    {visibleCount < markets.length
                      ? `Show More (${markets.length - visibleCount} remaining)`
                      : "Show Less"}
                  </button>
                </div>
              )}
            </div>
          )
        }
        bottom={
          <div className="flex items-center justify-between text-xs font-mono text-[#5C615B]">
            <span>Program: EtrnLzgbS7nMMy5fbD42kXiUzGg8XQzJ972Xtk1cjWih</span>
            <span>Ember Vault: EMBERpYNE…M5qy</span>
          </div>
        }
      />
    </div>
  );
}
