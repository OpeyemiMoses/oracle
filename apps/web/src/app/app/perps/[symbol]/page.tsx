"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { DisclosureBanner, StatusBadge } from "@oracle/ui";
import { ReceiptCard } from "@/components/ReceiptCard";
import { LiveDepthChart } from "@/components/LiveDepthChart";
import { AssetIcon } from "@/components/AssetIcon";
import { TableSkeleton } from "@/components/Skeleton";

interface OrderbookResponse {
  symbol: string;
  slot: number | null;
  bestBid: number | null;
  bestAsk: number | null;
  midPrice: number | null;
  spreadBps: number | null;
  bids: Array<[number, number]>;
  asks: Array<[number, number]>;
  observedAt: string;
}

const QUICK_SYMBOLS = ["SOL", "BTC", "ETH", "AAVE", "LTC", "COIN", "SPY"];

export default function PerpsSymbolTerminalPage() {
  const params = useParams<{ symbol: string }>();
  const symbol = (params?.symbol ?? "SOL").toUpperCase();

  const [book, setBook] = useState<OrderbookResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadBook = useCallback(async () => {
    try {
      const resp = await fetch(`/api/v1/perps/orderbook/${encodeURIComponent(symbol)}`);
      const data = await resp.json();
      if (!resp.ok) throw new Error(data?.error?.message ?? "Orderbook unavailable");
      setBook(data as OrderbookResponse);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load Phoenix orderbook");
    } finally {
      setLoading(false);
    }
  }, [symbol]);

  useEffect(() => {
    setLoading(true);
    loadBook();
    const id = setInterval(() => {
      if (document.visibilityState === "visible") loadBook();
    }, 4000);
    return () => clearInterval(id);
  }, [loadBook]);

  const maxDepth = Math.max(
    1,
    ...(book?.bids.map((b) => b[1]) ?? []),
    ...(book?.asks.map((a) => a[1]) ?? []),
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <Link href="/app/perps" className="text-xs font-medium text-[#5C615B] hover:text-[#0A0B0A]">
            ← All Perps
          </Link>
          <div className="flex items-center gap-2.5">
            <AssetIcon asset={symbol} size={32} />
            <h1 className="text-3xl font-semibold tracking-[-0.03em] text-[#0A0B0A]">
              {symbol}-PERP
            </h1>
          </div>
          <StatusBadge status="LIVE" label="PHOENIX L2 · MAINNET READ-ONLY" />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {QUICK_SYMBOLS.map((s) => (
            <Link
              key={s}
              href={`/app/perps/${s}`}
              className={`px-3 py-1 rounded-full text-xs font-mono transition-colors ${
                s === symbol
                  ? "bg-[#0A0B0A] text-[#F5F4EE]"
                  : "bg-white border border-[#0A0B0A]/12 text-[#5C615B] hover:text-[#0A0B0A]"
              }`}
            >
              {s}
            </Link>
          ))}
        </div>
      </div>

      {error && <DisclosureBanner title="Orderbook Error" tone="danger">{error}</DisclosureBanner>}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 7 cols: Market Stats + Chart + Order Ticket */}
        <div className="lg:col-span-7 space-y-5">
          <ReceiptCard
            variant="dark"
            top={
              <div className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 font-mono text-xs">
                  <div>
                    <div className="text-[#F5F4EE]/55">Mid Price</div>
                    <div className="text-xl font-semibold text-[#F5F4EE] mt-0.5">
                      {book?.midPrice ? `$${book.midPrice.toLocaleString()}` : "--"}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#F5F4EE]/55">Best Bid</div>
                    <div className="text-base font-semibold text-[#A3E635] mt-1">
                      {book?.bestBid ? `$${book.bestBid.toLocaleString()}` : "--"}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#F5F4EE]/55">Best Ask</div>
                    <div className="text-base font-semibold text-[#F16B70] mt-1">
                      {book?.bestAsk ? `$${book.bestAsk.toLocaleString()}` : "--"}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#F5F4EE]/55">Spread</div>
                    <div className="text-base font-semibold text-[#14F1D9] mt-1">
                      {book?.spreadBps !== null && book?.spreadBps !== undefined
                        ? `${book.spreadBps} bps`
                        : "--"}
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-[#F5F4EE]/10">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-mono text-[#F5F4EE]/55">
                      Candlestick Structure Preview
                    </span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#181B18] border border-[#14F1D9]/35 text-[#14F1D9]">
                      DEMO CHART · LIVE L2 BOOK ON RIGHT
                    </span>
                  </div>
                  <LiveDepthChart
                    symbol={symbol}
                    bids={book?.bids ?? []}
                    asks={book?.asks ?? []}
                    midPrice={book?.midPrice ?? null}
                  />
                </div>
              </div>
            }
            bottom={
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-[#F5F4EE]/65">
                <span>Slot: {book?.slot ?? "--"}</span>
                <span>
                  Auto-refresh 4s · Observed{" "}
                  {book?.observedAt ? new Date(book.observedAt).toLocaleTimeString() : "--"}
                </span>
              </div>
            }
          />

          <DisclosureBanner title="Phoenix Perps Execution Gated (Mainnet-Beta)" tone="warn">
            Live L2 orderbooks are streamed directly from Phoenix on Solana (
            <code>perp-api.phoenix.trade</code>). Order entry is intentionally disabled until
            Phoenix trader onboarding and mainnet execution authorization are completed.
          </DisclosureBanner>
        </div>

        {/* Right 5 cols: Live L2 Orderbook Receipt */}
        <div className="lg:col-span-5">
          <ReceiptCard
            top={
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-[#0A0B0A]">Live L2 Orderbook</h2>
                  <span className="text-[11px] font-mono text-[#146C43]">LIVE · 4s</span>
                </div>

                {loading && !book ? (
                  <TableSkeleton rows={6} cols={2} />
                ) : (
                  <div className="space-y-3 font-mono text-xs">
                    {/* Asks (reversed so lowest ask is near spread) */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-[10.5px] text-[#7B807A] pb-1 border-b border-[#0A0B0A]/10">
                        <span>Ask Price (USD)</span>
                        <span>Size</span>
                      </div>
                      {[...(book?.asks ?? []).slice(0, 8)].reverse().map(([price, size], idx) => (
                        <div key={`a-${idx}`} className="relative flex justify-between py-0.5 px-1.5 rounded overflow-hidden">
                          <div
                            className="absolute inset-y-0 right-0 bg-[#F16B70]/18"
                            style={{ width: `${Math.min(100, (size / maxDepth) * 100)}%` }}
                          />
                          <span className="relative text-[#B42318] font-medium">${price.toFixed(2)}</span>
                          <span className="relative text-[#0A0B0A]">{size.toFixed(2)}</span>
                        </div>
                      ))}
                    </div>

                    {/* Mid Spread Bar */}
                    <div className="py-1.5 px-2.5 rounded-xl bg-[#F5F4EE] border border-[#0A0B0A]/10 flex justify-between items-center text-[11px]">
                      <span className="font-semibold text-[#0A0B0A]">
                        MID {book?.midPrice ? `$${book.midPrice.toFixed(2)}` : "--"}
                      </span>
                      <span className="text-[#5C615B]">
                        Spread {book?.spreadBps ?? "--"} bps
                      </span>
                    </div>

                    {/* Bids */}
                    <div className="space-y-1">
                      {(book?.bids ?? []).slice(0, 8).map(([price, size], idx) => (
                        <div key={`b-${idx}`} className="relative flex justify-between py-0.5 px-1.5 rounded overflow-hidden">
                          <div
                            className="absolute inset-y-0 right-0 bg-[#7BCB45]/22"
                            style={{ width: `${Math.min(100, (size / maxDepth) * 100)}%` }}
                          />
                          <span className="relative text-[#146C43] font-medium">${price.toFixed(2)}</span>
                          <span className="relative text-[#0A0B0A]">{size.toFixed(2)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            }
            bottom={
              <div className="text-xs font-mono text-[#5C615B]">
                Phoenix Perps Core · EtrnLzgbS7…1cjWih
              </div>
            }
          />
        </div>
      </div>
    </div>
  );
}
