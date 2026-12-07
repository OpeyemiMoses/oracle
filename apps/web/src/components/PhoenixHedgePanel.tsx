"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { ReceiptCard } from "./ReceiptCard";
import { Skeleton } from "./Skeleton";

interface PhoenixBook {
  symbol: string;
  midPrice: number | null;
  bestBid: number | null;
  bestAsk: number | null;
  spreadBps: number | null;
  observedAt: string;
}

function detectAssetSymbol(title: string): string {
  const upper = title.toUpperCase();
  if (/\bSOL\b|SOLANA/.test(upper)) return "SOL";
  if (/\bBTC\b|BITCOIN/.test(upper)) return "BTC";
  if (/\bETH\b|ETHEREUM/.test(upper)) return "ETH";
  if (/\bJUP\b|JUPITER/.test(upper)) return "JUP";
  if (/\bBONK\b/.test(upper)) return "BONK";
  if (/\bWIF\b/.test(upper)) return "WIF";
  return "SOL";
}

function extractTargetPrice(title: string): number | null {
  const m = title.match(/\$([0-9,]+(?:\.[0-9]+)?)\s*([kKmM])?/);
  if (!m) return null;
  const base = Number(m[1]!.replace(/,/g, ""));
  if (!Number.isFinite(base) || base <= 0) return null;
  const suffix = m[2]?.toLowerCase();
  if (suffix === "k") return base * 1_000;
  if (suffix === "m") return base * 1_000_000;
  return base;
}

/**
 * Perps × Prediction Markets Bridge:
 * Pulls live Phoenix Mainnet perp orderbook alongside a PREDICT Mainnet binary market,
 * computing distance-to-target and delta-hedge sizing so traders see both venues together.
 */
export function PhoenixHedgePanel({
  marketTitle,
  yesPrice,
  ticketStakeUsdc,
}: {
  marketTitle: string;
  yesPrice: number;
  ticketStakeUsdc: number;
}) {
  const detected = useMemo(() => detectAssetSymbol(marketTitle), [marketTitle]);
  const targetPrice = useMemo(() => extractTargetPrice(marketTitle), [marketTitle]);
  const [symbol, setSymbol] = useState(detected);
  const [hedgeSide, setHedgeSide] = useState<"YES" | "NO">("YES");
  const [leverage, setLeverage] = useState<1 | 2 | 5>(2);
  const [book, setBook] = useState<PhoenixBook | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setSymbol(detected);
  }, [detected]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch(`/api/v1/perps/orderbook/${encodeURIComponent(symbol)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!active || !d) return;
        setBook({
          symbol,
          midPrice: typeof d.midPrice === "number" ? d.midPrice : null,
          bestBid: typeof d.bestBid === "number" ? d.bestBid : null,
          bestAsk: typeof d.bestAsk === "number" ? d.bestAsk : null,
          spreadBps: typeof d.spreadBps === "number" ? d.spreadBps : null,
          observedAt: d.observedAt ?? new Date().toISOString(),
        });
      })
      .catch(() => {
        if (active) setBook(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [symbol]);

  const moveNeededPct =
    book?.midPrice && targetPrice
      ? ((targetPrice - book.midPrice) / book.midPrice) * 100
      : null;

  // Binary-to-Perp delta hedge calculator:
  // Hedging a YES position on an upside target uses a SHORT perp; hedging NO uses a LONG perp.
  const safeStake = Number.isFinite(ticketStakeUsdc) && ticketStakeUsdc > 0 ? ticketStakeUsdc : 5;
  const clampedYes = Math.max(0.05, Math.min(0.95, yesPrice));
  const hedgeRatio = hedgeSide === "YES" ? 1 + (1 - clampedYes) : 1 + clampedYes;
  const hedgeNotional = safeStake * hedgeRatio;
  const hedgeUnits = book?.midPrice ? hedgeNotional / book.midPrice : null;
  const marginRequired = hedgeNotional / leverage;
  const perpAction = hedgeSide === "YES" ? "SHORT" : "LONG";

  return (
    <ReceiptCard
      top={
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-[11px] font-mono uppercase tracking-[0.08em] text-[#0B7A70] font-semibold">
                PERPS × PREDICTION BRIDGE · PHOENIX LIVE
              </div>
              <h2 className="text-sm font-semibold text-[#0A0B0A] mt-0.5">
                Live {symbol}-PERP Reference &amp; Hedge Sizing
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(["YES", "NO"] as const).map((side) => (
                <button
                  key={side}
                  type="button"
                  onClick={() => setHedgeSide(side)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-mono font-semibold border transition-colors ${
                    hedgeSide === side
                      ? side === "YES"
                        ? "bg-[#7BCB45]/20 text-[#146C43] border-[#7BCB45]/40"
                        : "bg-[#F16B70]/20 text-[#B42318] border-[#F16B70]/40"
                      : "bg-[#F5F4EE] text-[#5C615B] border-[#0A0B0A]/12"
                  }`}
                >
                  Hedge {side}
                </button>
              ))}
              {([1, 2, 5] as const).map((lev) => (
                <button
                  key={lev}
                  type="button"
                  onClick={() => setLeverage(lev)}
                  className={`px-2 py-1 rounded-full text-[11px] font-mono border transition-colors ${
                    leverage === lev
                      ? "bg-[#0A0B0A] text-[#F5F4EE] border-[#0A0B0A]"
                      : "bg-[#F5F4EE] text-[#5C615B] border-[#0A0B0A]/12"
                  }`}
                >
                  {lev}x
                </button>
              ))}
              {(["SOL", "BTC", "ETH"] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSymbol(s)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-mono font-semibold border transition-colors ${
                    symbol === s
                      ? "bg-[#0A0B0A] text-[#F5F4EE] border-[#0A0B0A]"
                      : "bg-[#F5F4EE] text-[#5C615B] border-[#0A0B0A]/12 hover:text-[#0A0B0A]"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
            </div>
          ) : !book?.midPrice ? (
            <div className="text-xs font-mono text-[#7B807A]">
              Phoenix {symbol}-PERP orderbook currently unavailable.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
              <div className="p-3 rounded-xl bg-[#F5F4EE] border border-[#0A0B0A]/8">
                <div className="text-[10.5px] text-[#7B807A]">Phoenix Mid</div>
                <div className="text-base font-semibold text-[#0A0B0A] mt-0.5">
                  ${book.midPrice.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[#F5F4EE] border border-[#0A0B0A]/8">
                <div className="text-[10.5px] text-[#7B807A]">Book Spread</div>
                <div className="text-base font-semibold text-[#0B7A70] mt-0.5">
                  {book.spreadBps !== null ? `${book.spreadBps.toFixed(1)} bps` : "--"}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[#F5F4EE] border border-[#0A0B0A]/8">
                <div className="text-[10.5px] text-[#7B807A]">
                  {moveNeededPct !== null ? `Move to $${targetPrice}` : "Implied YES"}
                </div>
                <div
                  className={`text-base font-semibold mt-0.5 ${
                    moveNeededPct !== null
                      ? moveNeededPct >= 0
                        ? "text-[#146C43]"
                        : "text-[#B42318]"
                      : "text-[#146C43]"
                  }`}
                >
                  {moveNeededPct !== null
                    ? `${moveNeededPct >= 0 ? "+" : ""}${moveNeededPct.toFixed(1)}%`
                    : `${(yesPrice * 100).toFixed(1)}%`}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[#F5F4EE] border border-[#0A0B0A]/8">
                <div className="text-[10.5px] text-[#7B807A]">
                  {perpAction} Hedge ({leverage}x · ${marginRequired.toFixed(2)} margin)
                </div>
                <div className="text-base font-semibold text-[#6B21C8] mt-0.5">
                  {hedgeUnits !== null ? `${hedgeUnits.toFixed(3)} ${symbol}` : "--"}
                </div>
              </div>
            </div>
          )}
        </div>
      }
      bottom={
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#5C615B]">
          <span>
            Offsetting a {safeStake.toFixed(1)} USDC binary stake (~${hedgeNotional.toFixed(2)}{" "}
            notional) · Phoenix Mainnet Read-Only
          </span>
          <div className="flex flex-wrap items-center gap-4">
            <Link
              href={`/app/perps/${symbol}`}
              className="inline-flex items-center gap-1 text-[#0A0B0A] font-semibold hover:text-[#0B7A70]"
            >
              <span>Open {symbol}-PERP Book</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
            <a
              href="https://app.phoenix.trade"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-[#6B21C8] font-semibold hover:underline"
            >
              <span>Trade on Phoenix</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      }
    />
  );
}
