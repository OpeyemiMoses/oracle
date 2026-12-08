"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

const SECTIONS = [
  { id: "introduction", label: "What is ORACLE?" },
  { id: "quickstart", label: "Quickstart" },
  { id: "how-it-works", label: "How ORACLE works" },
  { id: "markets", label: "Prediction Markets" },
  { id: "perps", label: "Phoenix Perpetuals" },
  { id: "agents", label: "Agent Studio & Copy" },
  { id: "trade-from-x", label: "Trade from X (@oracle_fun)" },
  { id: "games", label: "Games & Arena" },
  { id: "earn", label: "Earn & Liquidity" },
  { id: "networks", label: "Networks & Programs" },
  { id: "security", label: "Security & Custody" },
  { id: "fees", label: "Fees & Disclosures" },
];

export default function DocsPage() {
  const [activeId, setActiveId] = useState("introduction");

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
      {/* Sticky Left Sidebar TOC (flow.devhub.forum/docs style) */}
      <aside className="lg:col-span-3 lg:sticky lg:top-28 space-y-4">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#7B807A]">
            Documentation
          </div>
          <div className="text-lg font-semibold text-[#0A0B0A] mt-0.5">ORACLE Docs</div>
        </div>

        <nav aria-label="Documentation sections" className="space-y-0.5 border-l border-[#0A0B0A]/12 pl-3">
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
            <Link href="/privacy" className="oracle-btn-secondary text-xs">
              <span>Privacy &amp; Policy</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <a href="/llms.txt" className="oracle-btn-secondary text-xs text-[#0B7A70]">
            <span>llms.txt (AI / Judge Index)</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </a>
          <div>
            <Link href="/markets" className="oracle-btn-secondary text-xs">
              <span>Browse Live Markets</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </aside>

      {/* Main Editorial Documentation Column */}
      <article className="lg:col-span-9 space-y-12 max-w-3xl">
        {/* 1. Introduction */}
        <section id="introduction" className="scroll-mt-28 space-y-4 pb-10 border-b border-[#0A0B0A]/10">
          <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#146C43] font-semibold">
            01 / Introduction
          </div>
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-[-0.035em] text-[#0A0B0A]">
            What is ORACLE?
          </h1>
          <p className="text-[15px] leading-relaxed text-[#5C615B]">
            ORACLE is a Solana prediction market, perpetuals, and AI trading workspace built for the
            Solana Perps and Prediction Markets Hackathon. It connects live{" "}
            <strong className="text-[#0A0B0A]">PREDICT pm-AMM</strong> binary markets on Solana
            Mainnet with live <strong className="text-[#0A0B0A]">Phoenix on Solana</strong> mainnet
            perpetual orderbooks, cited Groq market research, bounded AI agents, fullscreen arcade
            games, and X trading via <code className="font-mono text-[#0A0B0A]">@oracle_fun</code>.
          </p>
          <p className="text-[15px] leading-relaxed text-[#5C615B]">
            Every market price, orderbook level, balance, and transaction receipt comes directly
            from Solana RPC, Phoenix REST endpoints, or PostgreSQL. ORACLE never fabricates fills,
            APY, or wallet balances.
          </p>
        </section>

        {/* 2. Quickstart */}
        <section id="quickstart" className="scroll-mt-28 space-y-4 pb-10 border-b border-[#0A0B0A]/10">
          <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#7B807A]">
            02 / Quickstart
          </div>
          <h2 className="text-2xl font-semibold tracking-[-0.03em] text-[#0A0B0A]">Quickstart</h2>
          <ol className="space-y-3 text-[14.5px] text-[#5C615B] list-decimal pl-5">
            <li>
              <strong className="text-[#0A0B0A]">Connect a Solana Mainnet wallet:</strong> Click{" "}
              <code className="font-mono text-[#0A0B0A]">Select Wallet</code> in the top bar
              (Phantom, Solflare, Backpack, or any Solana Wallet Standard adapter set to Mainnet).
            </li>
            <li>
              <strong className="text-[#0A0B0A]">Hold Solana Mainnet SOL &amp; USDC:</strong>{" "}
              Ensure your connected wallet holds native{" "}
              <code className="font-mono text-[#0A0B0A]">SOL</code> for transaction fees and SPL{" "}
              <code className="font-mono text-[#0A0B0A]">USDC</code> (
              <code className="font-mono text-xs text-[#0A0B0A]">EPjFWdd5...TDt1v</code>) for
              trading, LP deposits, and market creation. View live balances in{" "}
              <Link href="/app" className="underline text-[#0A0B0A]">
                Portfolio
              </Link>
              .
            </li>
            <li>
              <strong className="text-[#0A0B0A]">Trade or swipe a market:</strong> Open{" "}
              <Link href="/markets" className="underline text-[#0A0B0A]">
                Markets
              </Link>{" "}
              or{" "}
              <Link href="/reels" className="underline text-[#0A0B0A]">
                Market Reels
              </Link>
              , inspect live Phoenix perp reference pricing, preview the exact pm-AMM quote, and
              sign non-custodially.
            </li>
          </ol>
        </section>

        {/* 3. How ORACLE works */}
        <section id="how-it-works" className="scroll-mt-28 space-y-4 pb-10 border-b border-[#0A0B0A]/10">
          <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#7B807A]">
            03 / Architecture
          </div>
          <h2 className="text-2xl font-semibold tracking-[-0.03em] text-[#0A0B0A]">
            How ORACLE works
          </h2>
          <div className="grid sm:grid-cols-3 gap-4 text-xs">
            <div className="rounded-2xl bg-white border border-[#0A0B0A]/10 p-4 space-y-1.5">
              <div className="font-mono font-semibold text-[#146C43]">1. Web App (Next.js)</div>
              <p className="text-[#5C615B] leading-relaxed">
                Non-custodial Wallet Standard client, Market Reels, Phoenix L2 depth charts,
                fullscreen canvas games, and dynamic <code>/api/og</code> receipt previews.
              </p>
            </div>
            <div className="rounded-2xl bg-white border border-[#0A0B0A]/10 p-4 space-y-1.5">
              <div className="font-mono font-semibold text-[#0B7A70]">2. API Server (Fastify)</div>
              <p className="text-[#5C615B] leading-relaxed">
                Builds unsigned PREDICT pm-AMM transactions, streams Phoenix orderbooks, runs Groq
                research with SSRF guards, enforces agent policy limits, and handles X webhooks.
              </p>
            </div>
            <div className="rounded-2xl bg-white border border-[#0A0B0A]/10 p-4 space-y-1.5">
              <div className="font-mono font-semibold text-[#6B21C8]">3. Worker (BullMQ)</div>
              <p className="text-[#5C615B] leading-relaxed">
                Runs on Railway Redis + Postgres to reconcile Solana signatures, evaluate active
                published strategies on a schedule, and relay <code>@oracle_fun</code> mentions.
              </p>
            </div>
          </div>
        </section>

        {/* 4. Prediction Markets */}
        <section id="markets" className="scroll-mt-28 space-y-4 pb-10 border-b border-[#0A0B0A]/10">
          <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#7B807A]">
            04 / Prediction Markets
          </div>
          <h2 className="text-2xl font-semibold tracking-[-0.03em] text-[#0A0B0A]">
            PREDICT pm-AMM Markets, Reels &amp; Parlays
          </h2>
          <p className="text-[14.5px] leading-relaxed text-[#5C615B]">
            ORACLE integrates directly with <code className="font-mono text-[#0A0B0A]">@pm-amm/sdk</code>{" "}
            on Solana Mainnet. Quotes account for time-decaying liquidity (<code className="font-mono">L_eff</code>)
            and the 2% USDC-leg fee (0% on YES/NO swaps). Every market page includes a live{" "}
            <strong className="text-[#0A0B0A]">Phoenix Perps Reference &amp; Hedge Panel</strong>,
            contextual <strong className="text-[#0A0B0A]">Ask Oracle</strong> AI drawer, a
            PostgreSQL-backed <strong className="text-[#0A0B0A]">Market Room</strong>, and private
            browser-local <strong className="text-[#0A0B0A]">Price Alerts</strong>.
          </p>
        </section>

        {/* 5. Phoenix Perpetuals */}
        <section id="perps" className="scroll-mt-28 space-y-4 pb-10 border-b border-[#0A0B0A]/10">
          <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#7B807A]">
            05 / Perpetuals
          </div>
          <h2 className="text-2xl font-semibold tracking-[-0.03em] text-[#0A0B0A]">
            Phoenix Perpetuals (Solana Mainnet)
          </h2>
          <p className="text-[14.5px] leading-relaxed text-[#5C615B]">
            ORACLE reads live perpetual markets and L2 orderbook bids/asks directly from{" "}
            <code className="font-mono text-[#0A0B0A]">https://perp-api.phoenix.trade</code> and builds
            non-custodial Mainnet orders and USDC margin deposits via{" "}
            <code className="font-mono text-[#0A0B0A]">@ellipsis-labs/rise</code>. Live mid-prices,
            spreads, cumulative depth charts, and the Perps Hedge Calculator work immediately for
            everyone; submitting live Phoenix Mainnet orders requires an onboarded Phoenix Trader
            Account via <code className="font-mono text-[#0A0B0A]">phoenix.trade</code>.
          </p>
        </section>

        {/* 6. Agent Studio */}
        <section id="agents" className="scroll-mt-28 space-y-4 pb-10 border-b border-[#0A0B0A]/10">
          <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#7B807A]">
            06 / Agents
          </div>
          <h2 className="text-2xl font-semibold tracking-[-0.03em] text-[#0A0B0A]">
            Agent Studio, Buying Keys &amp; Copy Consent
          </h2>
          <p className="text-[14.5px] leading-relaxed text-[#5C615B]">
            The 4-Stage Agent Builder lets you define an agent thesis, set hard per-trade, total
            exposure, and daily loss caps, run a live Groq{" "}
            <code className="font-mono text-[#0A0B0A]">BUY_YES / BUY_NO / HOLD</code> test read
            against real Mainnet odds, and either deploy privately or publish to the Public Strategy
            Catalogue. Followers inspect real decision memory before granting separate per-follower
            copy consent and can revoke anytime in one click.
          </p>
        </section>

        {/* 7. Trade from X */}
        <section id="trade-from-x" className="scroll-mt-28 space-y-4 pb-10 border-b border-[#0A0B0A]/10">
          <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#7B807A]">
            07 / Social Execution
          </div>
          <h2 className="text-2xl font-semibold tracking-[-0.03em] text-[#0A0B0A]">
            Trade from X (@oracle_fun)
          </h2>
          <p className="text-[14.5px] leading-relaxed text-[#5C615B]">
            Connect your Solana Mainnet wallet on{" "}
            <Link href="/app/trade-from-x" className="underline text-[#0A0B0A]">
              Trade from X
            </Link>{" "}
            to link your X handle to a dedicated, capped Mainnet Buying Key (encrypted with
            AES-256-GCM). Tagging <code className="font-mono text-[#0A0B0A]">@oracle_fun</code>{" "}
            parses your command, checks your per-trade and daily caps, executes on Mainnet, and
            generates a receipt link with a dynamic{" "}
            <code className="font-mono text-[#0A0B0A]">POSITION FILLED</code> preview card showing
            the full market title and transaction hash.
          </p>
          <pre className="rounded-2xl bg-[#0A0B0A] text-[#A3E635] p-4 text-xs font-mono overflow-x-auto">
            {`@oracle_fun buy 5 USDC YES on Solana`}
          </pre>
        </section>

        {/* 8. Games */}
        <section id="games" className="scroll-mt-28 space-y-4 pb-10 border-b border-[#0A0B0A]/10">
          <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#7B807A]">
            08 / Arcade &amp; Duels
          </div>
          <h2 className="text-2xl font-semibold tracking-[-0.03em] text-[#0A0B0A]">
            Games &amp; Arena
          </h2>
          <p className="text-[14.5px] leading-relaxed text-[#5C615B]">
            <Link href="/app/games" className="underline text-[#0A0B0A]">
              Games &amp; Arena
            </Link>{" "}
            includes fullscreen 60fps <strong className="text-[#0A0B0A]">Candle Hop</strong>,
            real-time <strong className="text-[#0A0B0A]">Line Rider</strong> (with Grip bar and x5
            combo), Tinder-style <strong className="text-[#0A0B0A]">Practice Swipe</strong> over
            live PREDICT markets, <strong className="text-[#0A0B0A]">Lucky Draw</strong> slot
            spinner into a real quote, and live on-chain{" "}
            <strong className="text-[#0A0B0A]">PREDICT Bet Vault v2 Duels</strong>. Arcade modes
            are strictly free/points-only with server-side score verification.
          </p>
        </section>

        {/* 9. Earn */}
        <section id="earn" className="scroll-mt-28 space-y-4 pb-10 border-b border-[#0A0B0A]/10">
          <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#7B807A]">
            09 / Liquidity
          </div>
          <h2 className="text-2xl font-semibold tracking-[-0.03em] text-[#0A0B0A]">
            Earn &amp; Liquidity
          </h2>
          <p className="text-[14.5px] leading-relaxed text-[#5C615B]">
            Supply Mainnet <code className="font-mono text-[#0A0B0A]">USDC</code> directly into
            verified PREDICT pm-AMM pools on{" "}
            <Link href="/app/earn" className="underline text-[#0A0B0A]">
              Earn
            </Link>
            . ORACLE explicitly displays APY as <strong>Unavailable</strong> rather than inventing a
            headline yield.
          </p>
        </section>

        {/* 10. Networks & Programs */}
        <section id="networks" className="scroll-mt-28 space-y-4 pb-10 border-b border-[#0A0B0A]/10">
          <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#7B807A]">
            10 / Networks &amp; Programs
          </div>
          <h2 className="text-2xl font-semibold tracking-[-0.03em] text-[#0A0B0A]">
            Pinned On-Chain Addresses
          </h2>
          <div className="rounded-2xl bg-white border border-[#0A0B0A]/10 overflow-x-auto">
            <table className="w-full text-xs font-mono">
              <thead className="text-left text-[#7B807A] border-b border-[#0A0B0A]/10">
                <tr>
                  <th className="p-3">Protocol / Asset</th>
                  <th className="p-3">Network</th>
                  <th className="p-3">Address / Endpoint</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#0A0B0A]/8 text-[#0A0B0A]">
                <tr>
                  <td className="p-3 font-semibold">PREDICT pm-AMM Program</td>
                  <td className="p-3">Solana Mainnet</td>
                  <td className="p-3 break-all">GV1FMGHRYBjQLaghE5fnGuYCuCcpdt3GD5xEX3TwN16y</td>
                </tr>
                <tr>
                  <td className="p-3 font-semibold">PREDICT USDC Collateral (6 dec)</td>
                  <td className="p-3">Solana Mainnet</td>
                  <td className="p-3 break-all">EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v</td>
                </tr>
                <tr>
                  <td className="p-3 font-semibold">Phoenix Perpetuals API</td>
                  <td className="p-3">Mainnet Read-Only</td>
                  <td className="p-3 break-all">https://perp-api.phoenix.trade</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* 11. Security & Custody */}
        <section id="security" className="scroll-mt-28 space-y-4 pb-10 border-b border-[#0A0B0A]/10">
          <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#7B807A]">
            11 / Security
          </div>
          <h2 className="text-2xl font-semibold tracking-[-0.03em] text-[#0A0B0A]">
            Security &amp; Custody
          </h2>
          <ul className="space-y-2 text-[14.5px] text-[#5C615B] list-disc pl-5">
            <li>Main wallet private keys never leave your browser wallet extension.</li>
            <li>
              Optional Agent and X Buying Keys are strictly isolated Mainnet keypairs encrypted at
              rest with AES-256-GCM, capped by per-trade and daily limits, and revocable in one
              click.
            </li>
            <li>
              Oracle Intelligence enforces SSRF blocking and prompt-injection stripping on external
              research sources.
            </li>
          </ul>
        </section>

        {/* 12. Fees & Disclosures */}
        <section id="fees" className="scroll-mt-28 space-y-4">
          <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#7B807A]">
            12 / Fees &amp; Disclosures
          </div>
          <h2 className="text-2xl font-semibold tracking-[-0.03em] text-[#0A0B0A]">
            Fees &amp; Protocol Risk Disclosures
          </h2>
          <p className="text-[14.5px] leading-relaxed text-[#5C615B]">
            PREDICT pm-AMM charges a 2% fee on USDC-leg swaps (split 50% DAO / 50% market creator)
            and 0% on direct YES/NO swaps. ORACLE charges 0% extra interface fee on Mainnet. Note
            that PREDICT Mainnet markets currently use centralized creator resolution authority,
            single-key upgrade authority, and have no third-party security audit.
          </p>
        </section>
      </article>
    </div>
  );
}
