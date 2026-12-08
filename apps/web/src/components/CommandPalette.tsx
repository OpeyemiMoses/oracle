"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";

const COMMAND_ROUTES = [
  { href: "/", label: "Landing Page", group: "Public" },
  { href: "/markets", label: "Prediction Markets Discovery", group: "Trading" },
  { href: "/app/markets/create", label: "Create Prediction Market", group: "Trading" },
  { href: "/app/perps", label: "Phoenix Perpetuals (Solana Mainnet)", group: "Trading" },
  { href: "/app/intelligence", label: "Oracle Intelligence Research Desk", group: "AI" },
  { href: "/app/agents", label: "AI Trading Agents", group: "AI" },
  { href: "/app/earn", label: "Earn & Liquidity Pools", group: "DeFi" },
  { href: "/app", label: "Unified Portfolio & Overview", group: "Account" },
  { href: "/app/social", label: "Social Trading & Leaderboard", group: "Community" },
  { href: "/app/games", label: "Games & Practice Arena", group: "Community" },
  { href: "/app/activity", label: "Activity & Audit Log", group: "Account" },
  { href: "/app/notifications", label: "Notifications", group: "Account" },
  { href: "/app/settings/profile", label: "Settings", group: "Account" },
  { href: "/guide", label: "How to Use ORACLE (Rules & Fund Recovery)", group: "Docs" },
  { href: "/privacy", label: "Privacy & Policy", group: "Docs" },
  { href: "/docs", label: "Documentation & Risk Disclosures", group: "Docs" },
];

export function CommandPalette({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (open) onClose();
      } else if (e.key === "Escape" && open) {
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return COMMAND_ROUTES;
    return COMMAND_ROUTES.filter(
      (r) => r.label.toLowerCase().includes(q) || r.group.toLowerCase().includes(q) || r.href.includes(q),
    );
  }, [query]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-[#0A0B0A]/45 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="ORACLE Command Palette"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-[#0A0B0A]/14 bg-white overflow-hidden shadow-[0_24px_60px_-20px_rgba(10,11,10,0.3)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#0A0B0A]/10">
          <Search className="w-4 h-4 text-[#146C43]" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to Markets, Perps, Intelligence, Agents, Portfolio..."
            className="flex-1 bg-transparent text-sm text-[#0A0B0A] outline-none placeholder:text-[#7B807A]"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="text-[#5C615B] hover:text-[#0A0B0A]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-2 space-y-1">
          {filtered.map((item) => (
            <button
              key={item.href}
              type="button"
              onClick={() => {
                router.push(item.href);
                onClose();
              }}
              className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-left text-sm text-[#0A0B0A] hover:bg-[#F5F4EE] transition-colors"
            >
              <span>{item.label}</span>
              <span className="text-[11px] font-mono text-[#7B807A]">{item.group}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
