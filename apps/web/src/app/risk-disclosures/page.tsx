"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, ShieldAlert } from "lucide-react";

const SECTIONS = [
  { id: "overview", label: "Overview" },
  { id: "binary-risk", label: "Prediction Market Risk" },
  { id: "liquidity-risk", label: "Liquidity Pool & LP Risk" },
  { id: "creator-resolution", label: "Protocol & Resolution Risk" },
  { id: "perps-risk", label: "Perpetuals & Leverage Risk" },
  { id: "buying-keys", label: "X Trading & AI Agent Risk" },
  { id: "solana-network", label: "Blockchain & Finality Risk" },
  { id: "not-advice", label: "No Financial Advice" },
];

export default function RiskDisclosuresPage() {
  const [activeId, setActiveId] = useState("overview");

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveId(entry.target.id);
          }
        }
      },
      { rootMargin: "-20% 0px -70% 0px" },
    );

    for (const s of SECTIONS) {
      const el = document.getElementById(s.id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, []);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start py-4">
      {/* Sticky Left Sidebar TOC (matches /docs style) */}
      <aside className="lg:col-span-3 lg:sticky lg:top-28 space-y-4">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#B45309] font-semibold">
            Legal &amp; Safety
          </div>
          <div className="text-lg font-semibold text-[#0A0B0A] mt-0.5">
            Risk Disclosures
          </div>
        </div>

        <nav aria-label="Risk disclosures sections" className="space-y-0.5 border-l border-[#0A0B0A]/12 pl-3">
          {SECTIONS.map((s) => {
            const active = activeId === s.id;
            return (
              <a
                key={s.id}
                href={`#${s.id}`}
                className={`block py-1.5 text-[13px] transition-colors ${
                  active
                    ? "font-semibold text-[#0A0B0A] border-l-2 border-[#0A0B0A] -ml-[13px] pl-[11px]"
                    : "text-[#5C615B] hover:text-[#0A0B0A]"
                }`}
              >
                {s.label}
              </a>
            );
          })}
        </nav>

        <div className="pt-3 border-t border-[#0A0B0A]/10 space-y-2 text-xs font-mono">
          <div>
            <Link href="/guide" className="oracle-btn-secondary text-xs text-[#146C43]">
              <span>How to Use ORACLE</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div>
            <Link href="/terms" className="oracle-btn-secondary text-xs">
              <span>Terms of Service</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div>
            <Link href="/privacy" className="oracle-btn-secondary text-xs">
              <span>Privacy &amp; Policy</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </aside>

      {/* Main Editorial Column */}
      <article className="lg:col-span-9 space-y-12 max-w-3xl">
        {/* 01. Overview */}
        <section id="overview" className="scroll-mt-28 space-y-4 pb-10 border-b border-[#0A0B0A]/10">
          <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#B45309] font-semibold">
            01 / Risk Overview
          </div>
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-[-0.035em] text-[#0A0B0A]">
            Risk Disclosures
          </h1>
          <p className="text-[15px] leading-relaxed text-[#5C615B]">
            ORACLE operates live on <strong className="text-[#0A0B0A]">Solana Mainnet-Beta</strong>{" "}
            with real <strong className="text-[#0A0B0A]">SOL</strong> and native{" "}
            <strong className="text-[#0A0B0A]">SPL USDC</strong>. Interacting with on-chain prediction
            markets, liquidity pools, perpetual futures, and automated trading tools involves real
            financial risk, including the possible loss of 100% of the funds you commit.
          </p>
          <div className="rounded-2xl bg-[#FFFBEB] border border-[#D97706]/35 p-5 flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-[#B45309] shrink-0 mt-0.5" />
            <p className="text-[13.5px] text-[#78350F] leading-relaxed">
              Read these disclosures alongside our{" "}
              <Link href="/guide" className="underline font-semibold text-[#0A0B0A]">
                How to Use ORACLE
              </Link>{" "}
              handbook before signing Mainnet transactions so you understand how positions settle, how
              liquidity pools behave, and how to withdraw funds safely.
            </p>
          </div>
        </section>

        {/* 02. Binary Risk */}
        <section id="binary-risk" className="scroll-mt-28 space-y-4 pb-10 border-b border-[#0A0B0A]/10">
          <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#7B807A]">
            02 / Prediction Markets
          </div>
          <h2 className="text-2xl font-semibold tracking-[-0.03em] text-[#0A0B0A]">
            Binary Outcome &amp; Loss-of-Principal Risk
          </h2>
          <p className="text-[14.5px] leading-relaxed text-[#5C615B]">
            Prediction market outcome tokens (<strong className="text-[#0A0B0A]">YES</strong> or{" "}
            <strong className="text-[#0A0B0A]">NO</strong>) resolve to either{" "}
            <strong className="text-[#0A0B0A]">1.00 USDC</strong> or{" "}
            <strong className="text-[#0A0B0A]">0.00 USDC</strong> at settlement. If the outcome you
            hold does not occur, your shares expire worthless.
          </p>
          <ul className="space-y-2 text-[14.5px] text-[#5C615B] list-disc pl-5">
            <li>
              <strong className="text-[#0A0B0A]">Price Volatility &amp; Slippage:</strong> Automated
              market maker prices move dynamically with every trade and as expiry approaches. Exiting
              early before settlement may return more or less USDC than you paid.
            </li>
            <li>
              <strong className="text-[#0A0B0A]">Protocol Swap Fees:</strong> PREDICT pm-AMM charges a
              2% fee on USDC-leg swaps (split 50% protocol DAO and 50% market creator).
            </li>
          </ul>
        </section>

        {/* 03. Liquidity Risk */}
        <section id="liquidity-risk" className="scroll-mt-28 space-y-4 pb-10 border-b border-[#0A0B0A]/10">
          <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#7B807A]">
            03 / Earn &amp; Liquidity Pools
          </div>
          <h2 className="text-2xl font-semibold tracking-[-0.03em] text-[#0A0B0A]">
            Liquidity Provider &amp; Inventory Risk
          </h2>
          <p className="text-[14.5px] leading-relaxed text-[#5C615B]">
            Supplying USDC to a PREDICT pm-AMM pool on{" "}
            <Link href="/app/earn" className="underline text-[#0A0B0A]">
              Earn
            </Link>{" "}
            is not a fixed-yield savings account. While liquidity providers earn a share of swap fees,
            the pool automatically takes the other side of trader bets.
          </p>
          <ul className="space-y-2 text-[14.5px] text-[#5C615B] list-disc pl-5">
            <li>
              <strong className="text-[#0A0B0A]">No Guaranteed APY:</strong> ORACLE deliberately does
              not display invented APYs. Real returns depend on swap volume versus inventory loss.
            </li>
            <li>
              <strong className="text-[#0A0B0A]">Outcome Skew &amp; Resolution Risk:</strong> If
              informed traders buy the winning side heavily before expiry, LPs can receive less USDC
              upon withdrawal or settlement than they originally deposited.
            </li>
            <li>
              <strong className="text-[#0A0B0A]">Creator-Seed Lock:</strong> If you created a market,
              your initial seed liquidity locks automatically as soon as an external trader places a
              trade, remaining locked until the market resolves. Always withdraw LP before deleting any
              zero-trade market (see{" "}
              <Link href="/guide#delete-market-safely" className="underline text-[#0A0B0A]">
                Withdraw Before Deleting a Market
              </Link>
              ).
            </li>
          </ul>
        </section>

        {/* 04. Protocol & Resolution Risk */}
        <section id="creator-resolution" className="scroll-mt-28 space-y-4 pb-10 border-b border-[#0A0B0A]/10">
          <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#7B807A]">
            04 / Smart Contracts &amp; Resolution
          </div>
          <h2 className="text-2xl font-semibold tracking-[-0.03em] text-[#0A0B0A]">
            Protocol Smart Contract &amp; Creator Resolution Risk
          </h2>
          <p className="text-[14.5px] leading-relaxed text-[#5C615B]">
            ORACLE interfaces with third-party on-chain protocols deployed on Solana Mainnet, including{" "}
            <strong className="text-[#0A0B0A]">PREDICT pm-AMM</strong> (
            <code className="font-mono text-xs text-[#0A0B0A]">GV1FMGHRYBjQLaghE5fnGuYCuCcpdt3GD5xEX3TwN16y</code>)
            and <strong className="text-[#0A0B0A]">Phoenix Perpetuals</strong>.
          </p>
          <ul className="space-y-2 text-[14.5px] text-[#5C615B] list-disc pl-5">
            <li>
              <strong className="text-[#0A0B0A]">Creator Resolution Authority:</strong> Resolution on
              PREDICT pm-AMM markets is currently controlled by each market&apos;s creator authority,
              without a decentralized oracle or on-chain dispute mechanism. Only trade in markets whose
              resolution criteria and creator you trust.
            </li>
            <li>
              <strong className="text-[#0A0B0A]">Smart Contract &amp; Upgrade Risk:</strong> External
              Solana programs may contain undiscovered bugs, may lack third-party security audits, or
              may be subject to program upgrade authorities outside ORACLE&apos;s control.
            </li>
          </ul>
        </section>

        {/* 05. Perps Risk */}
        <section id="perps-risk" className="scroll-mt-28 space-y-4 pb-10 border-b border-[#0A0B0A]/10">
          <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#7B807A]">
            05 / Perpetual Futures
          </div>
          <h2 className="text-2xl font-semibold tracking-[-0.03em] text-[#0A0B0A]">
            Perpetuals, Margin &amp; Liquidation Risk
          </h2>
          <p className="text-[14.5px] leading-relaxed text-[#5C615B]">
            Perpetual futures involve leveraged exposure, funding rate payments, and rapid liquidation
            risk during volatile market swings. You can lose your entire deposited USDC margin rapidly
            if price moves against your position. Live Phoenix orderbooks and hedge sizing work for
            everyone on ORACLE, while submitting live Phoenix Mainnet orders requires an onboarded
            Phoenix Trader Account via <code className="font-mono text-[#0A0B0A]">phoenix.trade</code>.
          </p>
        </section>

        {/* 06. Buying Keys & AI Agents */}
        <section id="buying-keys" className="scroll-mt-28 space-y-4 pb-10 border-b border-[#0A0B0A]/10">
          <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#7B807A]">
            06 / Automation &amp; Social Execution
          </div>
          <h2 className="text-2xl font-semibold tracking-[-0.03em] text-[#0A0B0A]">
            Trade from X &amp; AI Trading Agent Risks
          </h2>
          <ul className="space-y-2.5 text-[14.5px] text-[#5C615B] list-disc pl-5">
            <li>
              <strong className="text-[#0A0B0A]">Dedicated Buying Keys:</strong> Optional X and Agent
              Buying Keys are encrypted server-side (AES-256-GCM) so autonomous orders can execute
              without popping up your browser wallet. Never deposit more USDC or SOL into a Buying Key
              than you are comfortable risking, and sweep balances back to your main wallet whenever
              idle.
            </li>
            <li>
              <strong className="text-[#0A0B0A]">AI Model Limitations:</strong> AI research summaries
              and trading agent signals can be wrong, delayed, or misread breaking news. Always enforce
              conservative per-trade and daily USDC caps and monitor active agents.
            </li>
            <li>
              <strong className="text-[#0A0B0A]">X Account Security:</strong> Because public tweets
              from your linked X account can trigger your Buying Key within its configured caps, keep
              strong two-factor authentication enabled on X and unlink immediately if your X account is
              ever compromised.
            </li>
          </ul>
        </section>

        {/* 07. Solana Network */}
        <section id="solana-network" className="scroll-mt-28 space-y-4 pb-10 border-b border-[#0A0B0A]/10">
          <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#7B807A]">
            07 / Network &amp; Finality
          </div>
          <h2 className="text-2xl font-semibold tracking-[-0.03em] text-[#0A0B0A]">
            Blockchain Finality, Congestion &amp; Latency
          </h2>
          <p className="text-[14.5px] leading-relaxed text-[#5C615B]">
            Solana Mainnet transactions are irreversible once finalized. Network congestion, RPC rate
            limits, or X polling intervals (typically 1 to 2 minutes for <code className="font-mono text-[#0A0B0A]">@oracle_fun</code>)
            can cause execution prices to differ from the price visible when you initiated a trade.
          </p>
        </section>

        {/* 08. No Financial Advice */}
        <section id="not-advice" className="scroll-mt-28 space-y-4">
          <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#7B807A]">
            08 / Disclaimer
          </div>
          <h2 className="text-2xl font-semibold tracking-[-0.03em] text-[#0A0B0A]">
            No Financial, Legal, or Investment Advice
          </h2>
          <p className="text-[14.5px] leading-relaxed text-[#5C615B]">
            Nothing shown on ORACLE (including market odds, AI research reads, Phoenix hedge
            calculations, or arcade tools) constitutes financial, investment, tax, or legal advice.
            You are solely responsible for your own trading decisions and compliance with applicable
            local laws.
          </p>

          <div className="pt-3 flex flex-wrap gap-3 text-xs font-mono">
            <Link href="/terms" className="oracle-btn-secondary">
              <span>Read Terms of Service</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
            <Link href="/privacy" className="oracle-btn-secondary">
              <span>Privacy &amp; Policy</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
            <Link href="/guide" className="oracle-btn-secondary text-[#146C43]">
              <span>How to Use ORACLE</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </section>
      </article>
    </div>
  );
}
