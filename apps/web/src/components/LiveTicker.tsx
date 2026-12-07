"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";

interface TickerItem {
  label: string;
  value: string;
  href: string;
  accent: "green" | "teal" | "violet";
}

export function LiveTicker() {
  const [items, setItems] = useState<TickerItem[]>([]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const [solBook, btcBook, mkts] = await Promise.all([
          fetch("/api/v1/perps/orderbook/SOL").then((r) => (r.ok ? r.json() : null)).catch(() => null),
          fetch("/api/v1/perps/orderbook/BTC").then((r) => (r.ok ? r.json() : null)).catch(() => null),
          fetch("/api/v1/markets?status=ACTIVE&sort=liquidity&limit=4")
            .then((r) => (r.ok ? r.json() : null))
            .catch(() => null),
        ]);
        if (!active) return;

        const next: TickerItem[] = [];
        if (solBook?.midPrice) {
          next.push({
            label: "SOL-PERP (Phoenix)",
            value: `$${Number(solBook.midPrice).toFixed(2)}`,
            href: "/app/perps/SOL",
            accent: "teal",
          });
        }
        if (btcBook?.midPrice) {
          next.push({
            label: "BTC-PERP (Phoenix)",
            value: `$${Number(btcBook.midPrice).toLocaleString()}`,
            href: "/app/perps/BTC",
            accent: "teal",
          });
        }
        for (const m of (mkts?.items ?? []).slice(0, 4)) {
          next.push({
            label: String(m.title).slice(0, 34),
            value: `YES ${(Number(m.outcomes?.[0]?.price ?? 0.5) * 100).toFixed(1)}%`,
            href: `/markets/${m.address}`,
            accent: "green",
          });
        }
        setItems(next);
      } catch {
        // Non-fatal
      }
    };
    load();
    const id = setInterval(() => {
      if (document.visibilityState === "visible") load();
    }, 20_000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, []);

  if (items.length === 0) return null;

  const loopItems = [...items, ...items];

  return (
    <div className="w-full border-b border-[#0A0B0A]/10 bg-white/85 overflow-hidden">
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 md:px-10 h-9 flex items-center gap-4 text-[11.5px] font-mono">
        <span className="inline-flex items-center gap-1.5 text-[#0A0B0A] font-semibold uppercase tracking-wider shrink-0 pr-3 border-r border-[#0A0B0A]/12">
          <span className="w-1.5 h-1.5 rounded-full bg-[#7BCB45] animate-pulse" />
          Live Feed
        </span>

        <div className="oracle-ticker-viewport flex-1 overflow-hidden">
          <div className="oracle-ticker-track gap-8 pr-8">
            {loopItems.map((it, idx) => (
              <Link
                key={`${it.label}-${it.href}-${idx}`}
                href={it.href}
                className="inline-flex items-center gap-2 whitespace-nowrap hover:text-[#0A0B0A] transition-colors shrink-0"
              >
                <span
                  className="w-1.5 h-1.5 rounded-full"
                  style={{
                    backgroundColor:
                      it.accent === "teal"
                        ? "#14F1D9"
                        : it.accent === "violet"
                          ? "#9945FF"
                          : "#7BCB45",
                  }}
                />
                <span className="text-[#5C615B]">{it.label}</span>
                <span className="font-semibold text-[#0A0B0A]">{it.value}</span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
