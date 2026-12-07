"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Bot,
  CheckCircle2,
  Gamepad2,
  Layers,
  Lock,
  Sparkles,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import type { PredictionMarketDTO } from "@oracle/validation";
import { StatusBadge } from "@oracle/ui";
import { oracleApi } from "@/lib/api";
import { OracleMascot, type MascotState } from "@/components/OracleMascot";
import { ReceiptCard } from "@/components/ReceiptCard";
import { LiveDepthChart, type DepthLevel } from "@/components/LiveDepthChart";
import { Skeleton } from "@/components/Skeleton";
import { ScrollReveal, StackedWorkflowCards, TextReveal } from "@/components/MotionPrimitives";

export default function LandingPage() {
  const [liveMarkets, setLiveMarkets] = useState<PredictionMarketDTO[]>([]);
  const [activeMarketTotal, setActiveMarketTotal] = useState<number | null>(null);
  const [perpsCount, setPerpsCount] = useState<number | null>(null);
  const [solBook, setSolBook] = useState<{
    midPrice: number | null;
    spreadBps: number | null;
    bids: DepthLevel[];
    asks: DepthLevel[];
  } | null>(null);
  const [mascotState, setMascotState] = useState<MascotState>("idle");

  useEffect(() => {
    oracleApi
      .listMarkets({ status: "ACTIVE", sort: "liquidity", limit: 4 })
      .then((res) => {
        setLiveMarkets(res.items);
        setActiveMarketTotal(res.total);
      })
      .catch(() => {});

    oracleApi
      .listPerpsMarkets()
      .then((res) => setPerpsCount(res.total ?? res.markets.length))
      .catch(() => {});

    fetch("/api/v1/perps/orderbook/SOL")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) {
          setSolBook({
            midPrice: typeof d.midPrice === "number" ? d.midPrice : null,
            spreadBps: typeof d.spreadBps === "number" ? d.spreadBps : null,
            bids: Array.isArray(d.bids) ? d.bids : [],
            asks: Array.isArray(d.asks) ? d.asks : [],
          });
        }
      })
      .catch(() => {});
  }, []);

  const heroMarket = liveMarkets[0];

  return (
    <div className="w-full bg-[#F5F4EE] text-[#0A0B0A]">
      {/* ================================================================= */}
      {/* SECTION 1 -- EDITORIAL HERO + PERFORATED RECEIPT CARDS             */}
      {/* ================================================================= */}
      <section className="relative pt-10 sm:pt-14 md:pt-16 pb-20 md:pb-28 px-6 md:px-10 max-w-[1380px] mx-auto">
        <ScrollReveal delay={0} className="flex flex-wrap items-center justify-between gap-4 mb-12 sm:mb-16">
          <div className="inline-flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#7BCB45]" />
            <span className="text-[12.5px] font-medium tracking-[0.04em] uppercase text-[#5C615B]">
              Solana Prediction Markets, Perpetuals &amp; AI Intelligence
            </span>
          </div>
          <div className="hidden md:flex items-center gap-2 text-[12.5px] text-[#5C615B]">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#146C43]" />
            <span>Live on Solana Devnet · PREDICT pm-AMM &amp; Phoenix Read-Only</span>
          </div>
        </ScrollReveal>

        {/* Giant Editorial Headline with Green Candlestick Mascot Perched */}
        <div className="relative max-w-[1160px] pt-8 sm:pt-12">
          <h1 className="text-[44px] sm:text-[64px] md:text-[80px] lg:text-[92px] font-semibold tracking-[-0.045em] leading-[1.04] text-[#0A0B0A]">
            <span className="block">
              <span className="relative inline-block">
                <span
                  className="absolute z-20 pointer-events-none"
                  style={{ bottom: "0.68em", left: "-0.18em" }}
                  aria-hidden="true"
                >
                  <OracleMascot state={mascotState} size={96} trackPointer />
                </span>
                <TextReveal text="Call" delay={0.06} stagger={0.06} />
              </span>{" "}
              <TextReveal text="the market." delay={0.14} stagger={0.07} />
            </span>
            <span className="block">
              <TextReveal
                text="Play the move."
                delay={0.28}
                stagger={0.07}
                className="font-serif-editorial italic font-normal text-[#0A0B0A]"
              />{" "}
              <TextReveal text="Run an agent." delay={0.48} stagger={0.07} />
            </span>
            <span className="block">
              <span className="relative inline-block">
                <TextReveal text="Tweet the trade." delay={0.68} stagger={0.07} className="relative z-10" />
                <span
                  aria-hidden="true"
                  className="absolute left-0 right-0 bottom-1.5 sm:bottom-2.5 md:bottom-3.5 h-3 sm:h-4 md:h-5 bg-[#A3E635] -z-0"
                />
              </span>
            </span>
          </h1>
        </div>

        {/* Subcopy + Signature Ink CTA */}
        <div className="mt-10 md:mt-14 grid md:grid-cols-12 gap-8 items-end">
          <div className="md:col-span-6">
            <p className="text-[17px] sm:text-[19px] leading-[1.55] text-[#5C615B] max-w-[520px]">
              <TextReveal
                text="Live Solana prediction markets, Phoenix perpetual orderbooks, and bounded AI agents in one fast, non-custodial app."
                delay={0.85}
                stagger={0.025}
              />
            </p>
          </div>

          <ScrollReveal delay={0.95} className="md:col-span-6 flex flex-wrap items-center md:justify-end gap-4">
            <Link
              href="/markets"
              onMouseEnter={() => setMascotState("excited")}
              onMouseLeave={() => setMascotState("idle")}
              className="group inline-flex items-center gap-3 bg-[#0A0B0A] text-[#F5F4EE] hover:bg-[#171917] px-7 py-4 text-[15px] font-medium rounded-full transition-all"
            >
              <span>Explore Markets</span>
              <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#A3E635] text-[#0A0B0A] transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                <ArrowUpRight className="w-4 h-4 stroke-[2.4]" />
              </span>
            </Link>

            <a
              href="#ecosystem"
              onMouseEnter={() => setMascotState("curious")}
              onMouseLeave={() => setMascotState("idle")}
              className="oracle-btn-secondary text-[15px]"
            >
              <span>Discover ORACLE</span>
              <ArrowRight className="w-4 h-4" />
            </a>
          </ScrollReveal>
        </div>

        {/* Hero Dual Perforated Receipt Composition */}
        <ScrollReveal direction="scale" delay={0.6} className="mt-16 md:mt-20">
          <div className="grid lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-7 min-w-0">
              <ReceiptCard
                className="h-full oracle-surface-hover"
                top={
                  <div className="space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span className="text-[13.5px] font-medium text-[#5C615B]">
                        Live Market Receipt · PREDICT pm-AMM
                      </span>
                      <StatusBadge status="TESTNET" label="SOLANA DEVNET" />
                    </div>

                    <div className="text-xl sm:text-2xl font-semibold tracking-[-0.025em] text-[#0A0B0A] leading-snug">
                      {heroMarket ? (
                        heroMarket.title
                      ) : (
                        <Skeleton tone="dark" className="h-6 w-3/4 mt-1" />
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 pt-2">
                      <div>
                        <div className="text-[12.5px] text-[#5C615B]">YES Implied</div>
                        <div className="mt-1 font-mono text-2xl font-semibold text-[#146C43]">
                          {heroMarket ? `${(heroMarket.outcomes[0].price * 100).toFixed(1)}%` : "--"}
                        </div>
                      </div>
                      <div>
                        <div className="text-[12.5px] text-[#5C615B]">NO Implied</div>
                        <div className="mt-1 font-mono text-2xl font-semibold text-[#B42318]">
                          {heroMarket ? `${(heroMarket.outcomes[1].price * 100).toFixed(1)}%` : "--"}
                        </div>
                      </div>
                      <div>
                        <div className="text-[12.5px] text-[#5C615B]">Pool Liquidity</div>
                        <div className="mt-1 font-mono text-2xl font-semibold text-[#0A0B0A]">
                          {heroMarket
                            ? `${(Number(heroMarket.liquidityMicro) / 1_000_000).toFixed(1)} mUSDC`
                            : "--"}
                        </div>
                      </div>
                    </div>
                  </div>
                }
                bottom={
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-6 text-[13px]">
                      <div>
                        <div className="text-[#7B807A] text-[11.5px]">Custody</div>
                        <div className="font-semibold text-[#0A0B0A]">User-Signed Wallet</div>
                      </div>
                      <div>
                        <div className="text-[#7B807A] text-[11.5px]">Fee Structure</div>
                        <div className="font-mono font-semibold text-[#0A0B0A]">2% USDC Leg</div>
                      </div>
                    </div>

                    {heroMarket && (
                      <Link
                        href={`/markets/${heroMarket.address}`}
                        className="inline-flex items-center gap-2 bg-[#0A0B0A] text-[#F5F4EE] hover:bg-[#1A1C1A] px-5 py-2.5 rounded-full text-[13px] font-medium transition-colors"
                      >
                        <span>Quote &amp; Trade</span>
                        <ArrowRight className="w-3.5 h-3.5 text-[#A3E635]" />
                      </Link>
                    )}
                  </div>
                }
              />
            </div>

            <div className="lg:col-span-5 min-w-0">
              <ReceiptCard
                variant="dark"
                className="h-full"
                top={
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-[13px] font-mono text-[#14F1D9] font-medium">
                        Live Solana Telemetry
                      </span>
                      <Sparkles className="w-4 h-4 text-[#A3E635]" />
                    </div>

                    <div className="grid grid-cols-2 gap-3 font-mono text-xs">
                      <div className="rounded-2xl bg-[#1C1F1C] border border-[#F5F4EE]/10 p-3.5">
                        <div className="text-[#F5F4EE]/55 text-[11px]">PREDICT Markets</div>
                        <div className="text-xl font-semibold text-[#A3E635] mt-1">
                          {activeMarketTotal !== null ? activeMarketTotal.toLocaleString() : "..."}
                        </div>
                      </div>
                      <div className="rounded-2xl bg-[#1C1F1C] border border-[#F5F4EE]/10 p-3.5">
                        <div className="text-[#F5F4EE]/55 text-[11px]">Phoenix Perps</div>
                        <div className="text-xl font-semibold text-[#14F1D9] mt-1">
                          {perpsCount !== null ? perpsCount.toLocaleString() : "..."}
                        </div>
                      </div>
                      <div className="rounded-2xl bg-[#1C1F1C] border border-[#F5F4EE]/10 p-3.5 col-span-2 flex items-center justify-between">
                        <div>
                          <div className="text-[#F5F4EE]/55 text-[11px]">Phoenix SOL-PERP Mid</div>
                          <div className="text-lg font-semibold text-[#F5F4EE] mt-0.5">
                            {solBook?.midPrice
                              ? `$${solBook.midPrice.toLocaleString(undefined, { maximumFractionDigits: 2 })}`
                              : "Syncing..."}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-[#F5F4EE]/55 text-[11px]">L2 Spread</div>
                          <div className="text-sm font-semibold text-[#14F1D9] mt-0.5">
                            {solBook?.spreadBps !== null && solBook?.spreadBps !== undefined
                              ? `${solBook.spreadBps.toFixed(1)} bps`
                              : "..."}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                }
                bottom={
                  <div className="flex items-center justify-between text-[12.5px] text-[#F5F4EE]/70">
                    <span>Direct on-chain &amp; Phoenix REST reads</span>
                    <Link href="/app/intelligence" className="text-[#14F1D9] font-medium hover:underline">
                      Open Research Desk →
                    </Link>
                  </div>
                }
              />
            </div>
          </div>
        </ScrollReveal>
      </section>

      {/* ================================================================= */}
      {/* SECTION 2 -- THE PROBLEM (PERFORATED RECEIPT CARDS)                */}
      {/* ================================================================= */}
      <section id="problem" className="scroll-mt-24 py-24 md:py-28 px-6 md:px-10 max-w-[1380px] mx-auto border-t border-[#0A0B0A]/10">
        <div className="grid lg:grid-cols-12 gap-12 items-start">
          <ScrollReveal className="lg:col-span-5">
            <div className="font-mono text-[11.5px] uppercase tracking-[0.14em] text-[#5C615B] mb-4">
              01 / The Problem
            </div>
            <h2 className="text-[36px] sm:text-[48px] font-semibold tracking-[-0.035em] leading-[1.06] text-[#0A0B0A]">
              <TextReveal text="Traders don't have a tooling shortage. They have a" delay={0.08} />{" "}
              <TextReveal
                text="fragmentation gap."
                delay={0.34}
                className="font-serif-editorial italic font-normal"
              />
            </h2>
          </ScrollReveal>

          <div className="lg:col-span-7 space-y-8">
            <p className="text-[17px] leading-[1.65] text-[#5C615B]">
              <TextReveal
                text="Prediction markets live in one tab, perpetuals in another, unverified AI chat in a third, and risky trading bots ask for raw private keys. ORACLE unifies discovery, research, execution, and reconciliation under one roof."
                delay={0.12}
                stagger={0.018}
              />
            </p>

            <div className="grid sm:grid-cols-3 gap-5">
              {[
                {
                  num: "01",
                  title: "Siloed Venues",
                  body: "Event probabilities and perp funding are analyzed apart instead of side by side.",
                  stub: "Unified discovery",
                  accent: "#14F1D9",
                },
                {
                  num: "02",
                  title: "Unverified AI",
                  body: "Generic bots invent market prices and lack clickable source provenance.",
                  stub: "Cited provenance only",
                  accent: "#9945FF",
                },
                {
                  num: "03",
                  title: "Unbounded Agents",
                  body: "Autonomous scripts lack hard size caps, loss limits, and instant revocation.",
                  stub: "Deterministic limits",
                  accent: "#7BCB45",
                },
              ].map((item, idx) => (
                <ScrollReveal key={item.title} delay={0.08 + idx * 0.06}>
                  <ReceiptCard
                    className="oracle-surface-hover h-full"
                    top={
                      <div>
                        <div className="flex items-center justify-between mb-3">
                          <span className="font-mono text-[11.5px] text-[#7B807A]">{item.num}</span>
                          <span
                            className="w-2.5 h-2.5 rounded-full"
                            style={{ backgroundColor: item.accent }}
                          />
                        </div>
                        <h3 className="text-[16.5px] font-semibold text-[#0A0B0A]">{item.title}</h3>
                        <p className="mt-2 text-[13.5px] leading-relaxed text-[#5C615B]">
                          {item.body}
                        </p>
                      </div>
                    }
                    bottom={
                      <div className="text-[12px] font-medium text-[#0A0B0A]">{item.stub}</div>
                    }
                  />
                </ScrollReveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* SECTION 3 -- DEEP INK ARCHITECTURAL CHAPTER + STACKED CARDS        */}
      {/* ================================================================= */}
      <section id="ecosystem" className="scroll-mt-24 bg-[#0A0B0A] text-[#F5F4EE] py-24 md:py-32 px-6 md:px-10">
        <div className="max-w-[1380px] mx-auto space-y-12">
          <div>
            <ScrollReveal delay={0}>
              <div className="font-mono text-[11.5px] uppercase tracking-[0.14em] text-[#A3E635] mb-5">
                02 / The ORACLE Ecosystem
              </div>
            </ScrollReveal>
            <h2 className="text-[36px] sm:text-[54px] md:text-[62px] font-semibold tracking-[-0.04em] leading-[1.03] max-w-[960px]">
              <TextReveal text="Discover. Research. Predict. Trade." delay={0.08} stagger={0.07} />{" "}
              <TextReveal
                text="One connected Solana trading loop."
                delay={0.34}
                stagger={0.05}
                className="text-[#F5F4EE]/55"
              />
            </h2>
          </div>

          <ScrollReveal delay={0.22}>
            <StackedWorkflowCards />
          </ScrollReveal>
        </div>
      </section>

      {/* ================================================================= */}
      {/* SECTION 4 -- PREDICTION MARKETS (PERFORATED LIVE MARKET RECEIPTS)  */}
      {/* ================================================================= */}
      <section id="live-markets" className="scroll-mt-24 py-24 px-6 md:px-10 max-w-[1380px] mx-auto">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
          <div>
            <ScrollReveal delay={0}>
              <div className="inline-flex items-center gap-2 font-mono text-[11.5px] uppercase tracking-[0.14em] text-[#146C43] mb-3">
                <TrendingUp className="w-3.5 h-3.5" /> 03 / Prediction Markets
              </div>
            </ScrollReveal>
            <h2 className="text-[32px] sm:text-[44px] font-semibold tracking-[-0.035em] leading-[1.08] text-[#0A0B0A]">
              <TextReveal text="Live PREDICT pm-AMM markets on Solana Devnet." delay={0.08} />
            </h2>
          </div>
          <ScrollReveal delay={0.2}>
            <Link
              href="/markets"
              className="text-[14px] font-medium text-[#0A0B0A] underline underline-offset-4 hover:text-[#146C43]"
            >
              Browse all active markets →
            </Link>
          </ScrollReveal>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {liveMarkets.map((m, idx) => (
            <ScrollReveal key={m.address} delay={idx * 0.09}>
              <Link href={`/markets/${m.address}`} className="block h-full">
                <ReceiptCard
                  className="h-full oracle-surface-hover"
                  top={
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span className="text-xs font-mono text-[#7B807A]">
                          {m.category} · #{m.marketId}
                        </span>
                        <StatusBadge status="TESTNET" label={m.status} />
                      </div>
                      <div className="text-[17px] font-semibold text-[#0A0B0A] mb-4 leading-snug">
                        {m.title}
                      </div>
                      <div className="w-full h-2 rounded-full overflow-hidden bg-[#F0EFEA] flex">
                        <div
                          style={{
                            width: `${Math.max(4, m.outcomes[0].price * 100)}%`,
                            backgroundColor: "#7BCB45",
                          }}
                        />
                        <div
                          style={{
                            width: `${Math.max(4, m.outcomes[1].price * 100)}%`,
                            backgroundColor: "#F16B70",
                          }}
                        />
                      </div>
                    </div>
                  }
                  bottom={
                    <div className="flex justify-between text-xs font-mono">
                      <span className="text-[#146C43] font-semibold">
                        YES {(m.outcomes[0].price * 100).toFixed(1)}%
                      </span>
                      <span className="text-[#5C615B]">
                        Pool {(Number(m.liquidityMicro) / 1_000_000).toFixed(1)} mUSDC
                      </span>
                      <span className="text-[#B42318] font-semibold">
                        NO {(m.outcomes[1].price * 100).toFixed(1)}%
                      </span>
                    </div>
                  }
                />
              </Link>
            </ScrollReveal>
          ))}
        </div>
      </section>

      {/* ================================================================= */}
      {/* SECTION 5 -- PERPETUALS (DARK RECEIPT TERMINAL ON WARM CANVAS)     */}
      {/* ================================================================= */}
      <section id="perps" className="scroll-mt-24 py-20 px-6 md:px-10 max-w-[1380px] mx-auto border-t border-[#0A0B0A]/10">
        <div className="grid lg:grid-cols-12 gap-10 items-center">
          <ScrollReveal direction="left" className="lg:col-span-5 space-y-4">
            <StatusBadge status="LIVE" label="PHOENIX ON SOLANA · READ-ONLY" />
            <h2 className="text-[32px] sm:text-[42px] font-semibold tracking-[-0.035em] leading-[1.08] text-[#0A0B0A]">
              <TextReveal text="Perpetual markets, honestly" delay={0.08} />{" "}
              <TextReveal
                text="represented."
                delay={0.24}
                className="font-serif-editorial italic font-normal"
              />
            </h2>
            <p className="text-[15.5px] leading-relaxed text-[#5C615B]">
              <TextReveal
                text={`Connected directly to Phoenix on Solana (${
                  perpsCount !== null
                    ? `${perpsCount} live mainnet perpetual markets`
                    : "live mainnet perpetual markets"
                }). Because trader onboarding is currently gated, ORACLE shows real live orderbooks as read-only rather than fabricating execution.`}
                delay={0.18}
                stagger={0.018}
              />
            </p>
            <Link
              href="/app/perps"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-[13.5px] font-medium bg-[#0A0B0A] text-[#F5F4EE] hover:bg-[#1A1C1A] transition-colors"
            >
              <span>Inspect Phoenix Markets</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#14F1D9]" />
            </Link>
          </ScrollReveal>

          <ScrollReveal direction="right" className="lg:col-span-7">
            <ReceiptCard
              variant="dark"
              top={
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs text-[#F5F4EE] font-medium">
                      SOL-PERP · Live Phoenix L2 Depth
                    </span>
                    <span className="font-mono text-[10.5px] text-[#14F1D9]">
                      LIVE MAINNET BOOK
                    </span>
                  </div>
                  <LiveDepthChart
                    symbol="SOL"
                    bids={solBook?.bids ?? []}
                    asks={solBook?.asks ?? []}
                    midPrice={solBook?.midPrice ?? null}
                  />
                </div>
              }
              bottom={
                <div className="grid grid-cols-3 gap-3 text-xs font-mono">
                  <div>
                    <div className="text-[#F5F4EE]/55">Venue</div>
                    <div>Phoenix CLOB</div>
                  </div>
                  <div>
                    <div className="text-[#F5F4EE]/55">Live Markets</div>
                    <div className="text-[#14F1D9]">
                      {perpsCount !== null ? perpsCount : "..."}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#F5F4EE]/55">Execution</div>
                    <div className="text-[#E9B85B]">Gated (Read-Only)</div>
                  </div>
                </div>
              }
            />
          </ScrollReveal>
        </div>
      </section>

      {/* ================================================================= */}
      {/* SECTIONS 6–11 -- ECOSYSTEM RECEIPT CARDS                           */}
      {/* ================================================================= */}
      <section id="features" className="scroll-mt-24 py-20 px-6 md:px-10 max-w-[1380px] mx-auto border-t border-[#0A0B0A]/10 space-y-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <ScrollReveal delay={0}>
              <div className="font-mono text-[11.5px] uppercase tracking-[0.14em] text-[#5C615B] mb-3">
                04 / Complete Ecosystem
              </div>
            </ScrollReveal>
            <h2 className="text-[32px] sm:text-[44px] font-semibold tracking-[-0.035em] leading-[1.08] text-[#0A0B0A]">
              <TextReveal text="Intelligence, bounded agents, games, liquidity & portfolio." delay={0.08} />
            </h2>
          </div>
          <ScrollReveal delay={0.2}>
            <OracleMascot state="thinking" size={76} />
          </ScrollReveal>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[
            {
              icon: Sparkles,
              accent: "#0B8F82",
              badge: "GROQ + CITATIONS",
              badgeStatus: "LIVE" as const,
              title: "Oracle Intelligence",
              desc: "Evidence-backed market research with external news retrieval, SSRF protection, prompt-injection stripping, and saved provenance.",
              href: "/app/intelligence",
              cta: "Open Research Desk →",
            },
            {
              icon: Bot,
              accent: "#9945FF",
              badge: "PAPER DEFAULT",
              badgeStatus: "SIMULATED" as const,
              title: "AI Trading Agents",
              desc: "Deterministic policy engine enforces max trade size, exposure, daily loss, slippage caps, and instant emergency revocation.",
              href: "/app/agents",
              cta: "Configure Bounded Agent →",
            },
            {
              icon: Users,
              accent: "#0B8F82",
              badge: "OPT-IN",
              badgeStatus: "LIVE" as const,
              title: "Social Trading",
              desc: "Research-first market feed with moderation reporting and leaderboards ranked strictly by verified on-chain confirmations.",
              href: "/app/social",
              cta: "Explore Community →",
            },
            {
              icon: Gamepad2,
              accent: "#7BCB45",
              badge: "POINTS ONLY",
              badgeStatus: "SIMULATED" as const,
              title: "Games & Arena",
              desc: "Practice, Candle Hop, Line Rider, Moonshot, Duel, and Arena with server-issued sessions and anti-cheat validation. Zero real money.",
              href: "/app/games",
              cta: "Enter Games Lobby →",
            },
            {
              icon: Layers,
              accent: "#146C43",
              badge: "NO FAKE APY",
              badgeStatus: "TESTNET" as const,
              title: "Earn & Liquidity",
              desc: "Verified PREDICT pm-AMM pools with transparent reserves and LVR disclosures. APY is honestly marked Unavailable.",
              href: "/app/earn",
              cta: "Inspect Pools →",
            },
            {
              icon: Wallet,
              accent: "#0A0B0A",
              badge: "RECONCILED",
              badgeStatus: "TESTNET" as const,
              title: "Unified Portfolio",
              desc: "Separates SOL gas, mUSDC collateral, open prediction tokens, and reconciled transactions directly from Solana state.",
              href: "/app",
              cta: "Open Portfolio →",
            },
          ].map((card, idx) => {
            const Icon = card.icon;
            return (
              <ScrollReveal key={card.title} delay={idx * 0.04}>
                <ReceiptCard
                  className="h-full oracle-surface-hover"
                  top={
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span
                          className="w-9 h-9 rounded-xl flex items-center justify-center bg-[#F5F4EE] border border-[#0A0B0A]/10"
                          style={{ color: card.accent }}
                        >
                          <Icon className="w-4 h-4" />
                        </span>
                        <StatusBadge status={card.badgeStatus} label={card.badge} />
                      </div>
                      <h3 className="text-[18px] font-semibold text-[#0A0B0A]">{card.title}</h3>
                      <p className="text-[13.5px] leading-relaxed text-[#5C615B]">{card.desc}</p>
                    </div>
                  }
                  bottom={
                    <Link
                      href={card.href}
                      className="text-[13px] font-mono font-medium text-[#0A0B0A] hover:text-[#146C43]"
                    >
                      {card.cta}
                    </Link>
                  }
                />
              </ScrollReveal>
            );
          })}
        </div>
      </section>

      {/* ================================================================= */}
      {/* SECTION 12 & 13 -- CUSTODY RECEIPT & FINAL CTA                     */}
      {/* ================================================================= */}
      <section id="security" className="scroll-mt-24 py-20 px-6 md:px-10 max-w-[1380px] mx-auto border-t border-[#0A0B0A]/10">
        <ReceiptCard
          top={
            <div className="grid lg:grid-cols-12 gap-8 items-center p-2 sm:p-4">
              <div className="lg:col-span-7 space-y-5">
                <ScrollReveal delay={0}>
                  <div className="font-mono text-[11.5px] uppercase tracking-[0.14em] text-[#146C43]">
                    05 / Custody &amp; Control
                  </div>
                </ScrollReveal>
                <h2 className="text-[32px] sm:text-[42px] font-semibold tracking-[-0.035em] leading-[1.08] text-[#0A0B0A]">
                  <TextReveal text="Your wallet. Your limits." delay={0.08} stagger={0.06} />{" "}
                  <TextReveal
                    text="On-chain truth."
                    delay={0.28}
                    stagger={0.06}
                    className="font-serif-editorial italic font-normal"
                  />
                </h2>
                <div className="grid sm:grid-cols-2 gap-3 text-[13.5px] text-[#5C615B]">
                  {[
                    "Non-custodial Solana Wallet Standard signing",
                    "Human-readable transaction previews & quote expiry",
                    "Deterministic server-side agent policy checks",
                    "Instant agent pause & permission revocation",
                  ].map((item, idx) => (
                    <ScrollReveal key={item} delay={0.14 + idx * 0.08} className="flex items-start gap-2">
                      <Lock className="w-4 h-4 text-[#7BCB45] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </ScrollReveal>
                  ))}
                </div>
              </div>
              <ScrollReveal delay={0.26} direction="scale" className="lg:col-span-5 flex justify-center">
                <OracleMascot state="success" size={148} />
              </ScrollReveal>
            </div>
          }
          bottom={
            <div className="flex flex-wrap items-center justify-between gap-4">
              <span className="text-[13px] font-mono text-[#5C615B]">
                PREDICT Devnet mUSDC · Non-custodial signing · Zero fabricated data
              </span>
              <div className="flex flex-wrap gap-3">
                <Link
                  href="/markets"
                  className="inline-flex items-center gap-2 bg-[#0A0B0A] text-[#F5F4EE] hover:bg-[#1A1C1A] px-6 py-2.5 rounded-full text-[13.5px] font-medium transition-colors"
                >
                  <span>Launch Prediction Markets</span>
                  <ArrowUpRight className="w-4 h-4 text-[#A3E635]" />
                </Link>
                <Link
                  href="/app/intelligence"
                  className="oracle-btn-secondary text-[13.5px]"
                >
                  <span>Ask Oracle Intelligence</span>
                </Link>
              </div>
            </div>
          }
        />
      </section>
    </div>
  );
}
