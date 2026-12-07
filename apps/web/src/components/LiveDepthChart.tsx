"use client";

import React from "react";

export type DepthLevel = { price: number; size: number } | [number, number];

function normalizeLevel(lvl: DepthLevel): { price: number; size: number } {
  if (Array.isArray(lvl)) {
    return { price: Number(lvl[0]) || 0, size: Number(lvl[1]) || 0 };
  }
  return { price: Number(lvl.price) || 0, size: Number(lvl.size) || 0 };
}

/**
 * 100% Real Live Orderbook Depth Chart rendered directly from Phoenix Mainnet L2 bids & asks.
 * Zero mocked candlesticks, zero synthetic prices.
 */
export function LiveDepthChart({
  symbol,
  bids,
  asks,
  midPrice,
}: {
  symbol: string;
  bids: DepthLevel[];
  asks: DepthLevel[];
  midPrice: number | null;
}) {
  const topBids = bids.slice(0, 12).map(normalizeLevel);
  const topAsks = asks.slice(0, 12).map(normalizeLevel);

  if (topBids.length === 0 && topAsks.length === 0) {
    return (
      <div className="h-[190px] w-full rounded-2xl bg-[#181B18] border border-[#F5F4EE]/10 flex items-center justify-center text-xs font-mono text-[#F5F4EE]/55">
        Waiting for live Phoenix {symbol}-PERP orderbook levels...
      </div>
    );
  }

  // Build cumulative depth curves
  let bidCum = 0;
  const bidPoints = topBids.map((b) => {
    bidCum += b.size;
    return { price: b.price, cum: bidCum };
  });
  let askCum = 0;
  const askPoints = topAsks.map((a) => {
    askCum += a.size;
    return { price: a.price, cum: askCum };
  });

  const maxCum = Math.max(bidCum, askCum, 1);
  const W = 560;
  const H = 190;
  const midX = W / 2;
  const padY = 18;
  const chartH = H - padY * 2;

  // Bids go from center-left (best bid) outward to left edge
  const bidSvgPts = bidPoints.map((p, idx) => {
    const x = midX - 10 - (idx / Math.max(1, bidPoints.length - 1)) * (midX - 24);
    const y = padY + chartH - (p.cum / maxCum) * chartH;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  // Asks go from center-right (best ask) outward to right edge
  const askSvgPts = askPoints.map((p, idx) => {
    const x = midX + 10 + (idx / Math.max(1, askPoints.length - 1)) * (midX - 24);
    const y = padY + chartH - (p.cum / maxCum) * chartH;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  const bidArea =
    bidSvgPts.length > 0
      ? `M ${midX - 10},${H - padY} L ${bidSvgPts.join(" L ")} L 14,${H - padY} Z`
      : "";
  const askArea =
    askSvgPts.length > 0
      ? `M ${midX + 10},${H - padY} L ${askSvgPts.join(" L ")} L ${W - 14},${H - padY} Z`
      : "";

  return (
    <div className="rounded-2xl bg-[#181B18] border border-[#F5F4EE]/10 p-3 space-y-2">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-[180px]"
        aria-label={`Live Phoenix ${symbol}-PERP orderbook depth`}
      >
        {[0.25, 0.5, 0.75].map((ratio) => (
          <line
            key={ratio}
            x1="14"
            x2={W - 14}
            y1={padY + chartH * ratio}
            y2={padY + chartH * ratio}
            stroke="rgba(245,244,238,0.07)"
            strokeDasharray="4 4"
          />
        ))}

        {/* Center Mid-Price Axis */}
        <line
          x1={midX}
          x2={midX}
          y1={padY}
          y2={H - padY}
          stroke="rgba(20,241,217,0.4)"
          strokeDasharray="3 3"
        />

        {bidArea && <path d={bidArea} fill="rgba(123, 203, 69, 0.22)" />}
        {bidSvgPts.length > 1 && (
          <polyline
            fill="none"
            stroke="#7BCB45"
            strokeWidth="2.5"
            points={bidSvgPts.join(" ")}
          />
        )}

        {askArea && <path d={askArea} fill="rgba(241, 107, 112, 0.22)" />}
        {askSvgPts.length > 1 && (
          <polyline
            fill="none"
            stroke="#F16B70"
            strokeWidth="2.5"
            points={askSvgPts.join(" ")}
          />
        )}
      </svg>

      <div className="flex items-center justify-between text-[10.5px] font-mono px-1">
        <span className="text-[#A3E635]">
          Bids: {bidCum.toFixed(1)} {symbol} ({topBids.length} lvls)
        </span>
        <span className="text-[#14F1D9]">
          {midPrice ? `Mid $${midPrice.toLocaleString(undefined, { maximumFractionDigits: 2 })}` : ""}
        </span>
        <span className="text-[#F16B70]">
          Asks: {askCum.toFixed(1)} {symbol} ({topAsks.length} lvls)
        </span>
      </div>
    </div>
  );
}
