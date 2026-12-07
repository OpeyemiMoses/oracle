"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowUpRight,
  ChevronDown,
  Command,
  Menu,
  X,
  TrendingUp,
  BarChart3,
  Sparkles,
  Bot,
  Wallet,
  Zap,
} from "lucide-react";
import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";
import { StatusBadge } from "@oracle/ui";
import { useOracleWallet } from "./WalletProvider";
import { CommandPalette } from "./CommandPalette";
import { OracleFooter } from "./Footer";
import { OracleLogo } from "./OracleLogo";
import { LiveTicker } from "./LiveTicker";
import { TapTradingModal } from "./TapTradingModal";

const LANDING_NAV = [
  { href: "#problem", label: "Why ORACLE" },
  { href: "#ecosystem", label: "How It Works" },
  { href: "#live-markets", label: "Markets" },
  { href: "#features", label: "Features" },
  { href: "#security", label: "Security" },
];

const PRIMARY_NAV = [
  { href: "/markets", label: "Markets" },
  { href: "/app/perps", label: "Perps" },
  { href: "/app/intelligence", label: "Intelligence" },
  { href: "/app/agents", label: "Agents" },
  { href: "/app", label: "Portfolio" },
];

const EXPLORE_NAV = [
  { href: "/reels", label: "Market Reels", desc: "Swipe-ready vertical market feed" },
  { href: "/app/parlay", label: "Parlay Builder", desc: "Multi-leg PREDICT Devnet combos" },
  { href: "/app/trade-from-x", label: "Trade from X", desc: "@oracle command parser & instant quote" },
  { href: "/app/social", label: "Social Trading", desc: "Research feed & verified leaderboard" },
  { href: "/app/games", label: "Games & Arena", desc: "Candle Hop, Line Rider & Bet Vaults" },
  { href: "/app/earn", label: "Earn & Liquidity", desc: "PREDICT pm-AMM pools (no fake APY)" },
  { href: "/app/markets/create", label: "Create Market", desc: "Launch a Devnet binary market" },
  { href: "/demo", label: "Live Proof & Demo", desc: "Pinned program IDs & verified txs" },
  { href: "/stats", label: "Live Stats", desc: "Real-time venue & DB telemetry" },
  { href: "/app/activity", label: "Activity & Audit", desc: "Reconciled txs & security trail" },
  { href: "/app/settings/profile", label: "Settings", desc: "Profile, wallets & permissions" },
  { href: "/status", label: "Service Status", desc: "Live Postgres, Redis, RPC & venues" },
];

const MOBILE_BOTTOM_NAV = [
  { href: "/markets", label: "Markets", icon: TrendingUp },
  { href: "/app/perps", label: "Perps", icon: BarChart3 },
  { href: "/app/intelligence", label: "Oracle", icon: Sparkles },
  { href: "/app/agents", label: "Agents", icon: Bot },
  { href: "/app", label: "Portfolio", icon: Wallet },
];

/**
 * Signature Fixed Full-Width -> Centered Floating Pill Navigation:
 * - Full-width cleanly across the top at scrollY = 0
 * - Smoothly transforms into a compact centered pill container on scroll and stays centered
 * - Identical across public landing page and authenticated app (no desktop left sidebar)
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isLanding = pathname === "/";
  const {
    network,
    activePublicKey,
    isBurner,
    burnerEnabled,
    enableDevnetBurner,
    disableDevnetBurner,
    pendingTx,
    setPendingTx,
    tapSession,
  } = useOracleWallet();

  const [scrolled, setScrolled] = useState(false);
  const [exploreOpen, setExploreOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [tapOpen, setTapOpen] = useState(false);
  const [burnerLoading, setBurnerLoading] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    setExploreOpen(false);
    setMobileOpen(false);
  }, [pathname]);

  const handleEnableBurner = async () => {
    setBurnerLoading(true);
    try {
      await enableDevnetBurner();
    } finally {
      setBurnerLoading(false);
    }
  };

  return (
    <div className={`min-h-screen flex flex-col bg-[#F5F4EE] text-[#0A0B0A] ${isLanding ? "" : "pb-16 md:pb-0"}`}>
      {/* Fixed Full-Width -> Centered Floating Pill Navigation */}
      <header
        className={`fixed top-0 inset-x-0 z-50 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          scrolled ? "px-4 pt-3.5" : "px-0 pt-0"
        }`}
      >
        <nav
          aria-label={isLanding ? "Landing navigation" : "App navigation"}
          className={`mx-auto flex items-center justify-between gap-2 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            scrolled
              ? `${isLanding ? "max-w-[780px]" : "max-w-[960px]"} rounded-full bg-[#F5F4EE]/92 backdrop-blur-md border border-[#0A0B0A]/12 shadow-[0_14px_38px_-18px_rgba(10,11,10,0.22)] px-4 md:px-5 h-14`
              : "max-w-[1380px] rounded-none bg-[#F5F4EE]/88 backdrop-blur-sm border-b border-[#0A0B0A]/10 px-4 sm:px-6 md:px-10 h-20"
          }`}
        >
          {/* Left: Official ORACLE Logo */}
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <OracleLogo size={scrolled ? "sm" : "md"} />
            {!isLanding && !scrolled && (
              <span className="hidden sm:inline-flex">
                <StatusBadge
                  status={network === "devnet" ? "TESTNET" : "LIVE"}
                  label={network.toUpperCase()}
                />
              </span>
            )}
          </Link>

          {/* Center Links: Editorial Landing Nav vs Full App Trading Nav */}
          {isLanding ? (
            <div className="hidden md:flex items-center gap-1">
              {LANDING_NAV.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className="px-3.5 py-1.5 rounded-full text-[13.5px] font-medium text-[#5C615B] hover:text-[#0A0B0A] hover:bg-[#0A0B0A]/[0.05] transition-colors tracking-[-0.01em] whitespace-nowrap"
                >
                  {item.label}
                </a>
              ))}
            </div>
          ) : (
            <div className="hidden lg:flex items-center gap-0.5">
              {PRIMARY_NAV.map((item) => {
                const active =
                  item.href === "/markets"
                    ? pathname?.startsWith("/markets")
                    : pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`px-3 py-1.5 rounded-full text-[13px] font-medium transition-colors tracking-[-0.01em] whitespace-nowrap ${
                      active
                        ? "bg-[#0A0B0A] text-[#F5F4EE]"
                        : "text-[#5C615B] hover:text-[#0A0B0A] hover:bg-[#0A0B0A]/[0.05]"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}

              {/* Explore Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setExploreOpen((v) => !v)}
                  aria-expanded={exploreOpen}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[13px] font-medium text-[#5C615B] hover:text-[#0A0B0A] hover:bg-[#0A0B0A]/[0.05] transition-colors"
                >
                  Explore
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform ${exploreOpen ? "rotate-180" : ""}`}
                  />
                </button>

                {exploreOpen && (
                  <div className="absolute left-0 mt-2 w-72 max-h-[75vh] overflow-y-auto rounded-2xl border border-[#0A0B0A]/12 bg-white p-2 shadow-[0_24px_48px_-18px_rgba(10,11,10,0.2)] z-50">
                    {EXPLORE_NAV.map((item) => (
                      <Link
                        key={item.href}
                        href={item.href}
                        className="block px-3 py-2 rounded-xl hover:bg-[#F5F4EE] transition-colors"
                      >
                        <div className="text-[13px] font-semibold text-[#0A0B0A]">{item.label}</div>
                        <div className="text-[11.5px] text-[#5C615B]">{item.desc}</div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Right Controls: Clean Launch App CTA on Landing vs Wallet/Burner/Cmd+K in App */}
          {isLanding ? (
            <div className="flex items-center gap-2 shrink-0">
              <Link
                href="/app"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#0A0B0A] text-[#F5F4EE] text-[13px] font-medium hover:bg-[#1A1C1A] transition-colors"
              >
                <span>Launch App</span>
                <ArrowUpRight className="w-3.5 h-3.5 text-[#A3E635]" />
              </Link>
              <button
                type="button"
                onClick={() => setMobileOpen((v) => !v)}
                aria-label="Toggle mobile menu"
                className="md:hidden p-2 rounded-lg text-[#0A0B0A] hover:bg-[#0A0B0A]/[0.06]"
              >
                {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setCmdOpen(true)}
                aria-label="Open command palette"
                className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full border border-[#0A0B0A]/14 bg-white text-xs font-mono text-[#5C615B] hover:text-[#0A0B0A] transition-colors"
              >
                <Command className="w-3.5 h-3.5" />
                <span>K</span>
              </button>

              <button
                type="button"
                onClick={() => setTapOpen(true)}
                className={`hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full border text-[12px] font-mono font-medium transition-colors ${
                  tapSession?.armed
                    ? "border-[#146C43]/40 bg-[#7BCB45]/15 text-[#146C43]"
                    : "border-[#0A0B0A]/14 bg-white text-[#5C615B] hover:text-[#0A0B0A]"
                }`}
              >
                <Zap className="w-3.5 h-3.5" />
                <span>{tapSession?.armed ? "Tap Armed" : "Tap"}</span>
              </button>

              {burnerEnabled && !activePublicKey && !scrolled && (
                <button
                  type="button"
                  onClick={handleEnableBurner}
                  disabled={burnerLoading}
                  className="hidden xl:inline-flex px-3 py-1.5 text-[12.5px] font-medium rounded-full border border-[#0A0B0A]/18 bg-white text-[#0A0B0A] hover:border-[#9945FF] transition-colors"
                >
                  {burnerLoading ? "Funding..." : "Burner"}
                </button>
              )}

              {isBurner && activePublicKey && (
                <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-[#9945FF]/35 bg-[#9945FF]/10 text-[11px] font-mono text-[#6B21C8]">
                  <span>{activePublicKey.slice(0, 4)}…{activePublicKey.slice(-4)}</span>
                  <button
                    type="button"
                    onClick={disableDevnetBurner}
                    className="underline hover:text-[#0A0B0A]"
                  >
                    ×
                  </button>
                </div>
              )}

              <WalletMultiButton />

              <button
                type="button"
                onClick={() => setMobileOpen((v) => !v)}
                aria-label="Toggle mobile menu"
                className="lg:hidden p-2 rounded-lg text-[#0A0B0A] hover:bg-[#0A0B0A]/[0.06]"
              >
                {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          )}
        </nav>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className={`${isLanding ? "md:hidden" : "lg:hidden"} mx-auto max-w-[940px] mt-2 px-4`}>
            <div className="bg-white border border-[#0A0B0A]/14 rounded-2xl shadow-[0_24px_48px_-18px_rgba(10,11,10,0.22)] p-4 space-y-1">
              {isLanding
                ? LANDING_NAV.map((item) => (
                    <a
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className="block px-3 py-2 rounded-lg text-sm font-medium text-[#0A0B0A] hover:bg-[#F5F4EE]"
                    >
                      {item.label}
                    </a>
                  ))
                : [...PRIMARY_NAV, ...EXPLORE_NAV].map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      className="block px-3 py-2 rounded-lg text-sm font-medium text-[#0A0B0A] hover:bg-[#F5F4EE]"
                    >
                      {item.label}
                    </Link>
                  ))}
            </div>
          </div>
        )}
      </header>

      {/* Offset spacer for fixed header */}
      <div className="h-20" aria-hidden="true" />

      {/* Live On-Chain Ticker Tape (shown on trading/app routes, kept off editorial landing hero) */}
      {!isLanding && <LiveTicker />}

      {/* Persistent Transaction Status Surface */}
      {pendingTx && (
        <div role="status" className="border-b border-[#0A0B0A]/12 bg-white px-4 py-2.5 text-xs">
          <div className="max-w-[1380px] mx-auto flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-mono">
              <StatusBadge
                status={
                  pendingTx.status === "CONFIRMED"
                    ? "CONFIRMED"
                    : pendingTx.status === "FAILED"
                      ? "FAILED"
                      : "PENDING"
                }
                label={pendingTx.status}
              />
              <span className="text-[#0A0B0A]">{pendingTx.label}</span>
              {pendingTx.signature && (
                <span className="text-[#5C615B]">
                  {pendingTx.signature.slice(0, 10)}…{pendingTx.signature.slice(-6)}
                </span>
              )}
              {pendingTx.error && <span className="text-[#B42318]">{pendingTx.error}</span>}
            </div>
            <div className="flex items-center gap-3">
              {pendingTx.explorerUrl && (
                <a
                  href={pendingTx.explorerUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="underline text-[#0B7A70] font-medium"
                >
                  View on Solscan ({network})
                </a>
              )}
              <button
                type="button"
                onClick={() => setPendingTx(null)}
                className="text-[#5C615B] hover:text-[#0A0B0A]"
              >
                Dismiss
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main
        className={
          isLanding
            ? "flex-1 w-full"
            : "flex-1 max-w-[1380px] w-full mx-auto px-4 sm:px-6 md:px-10 py-8"
        }
      >
        {children}
      </main>

      {!pathname?.startsWith("/app") && <OracleFooter />}

      {/* Mobile Bottom Navigation (app/trading routes only) */}
      {!isLanding && (
        <nav
          aria-label="Mobile quick navigation"
          className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-[#0A0B0A]/12 bg-[#F5F4EE]/95 backdrop-blur-md px-2 py-1.5 grid grid-cols-5 gap-1"
        >
          {MOBILE_BOTTOM_NAV.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/markets" ? pathname?.startsWith("/markets") : pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="flex flex-col items-center justify-center py-1 rounded-lg text-[10px] font-medium"
                style={{ color: active ? "#0A0B0A" : "#5C615B" }}
              >
                <Icon className={`w-4 h-4 mb-0.5 ${active ? "text-[#146C43]" : ""}`} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      )}

      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} />
      <TapTradingModal open={tapOpen} onClose={() => setTapOpen(false)} />
    </div>
  );
}
