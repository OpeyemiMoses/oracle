"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, ShieldAlert, CheckCircle2 } from "lucide-react";

const SECTIONS = [
  { id: "getting-started", label: "Getting Started" },
  { id: "trading", label: "Buying & Selling Predictions" },
  { id: "get-money-back", label: "How to Get Your Money Back" },
  { id: "creating-markets", label: "Creating Markets & Seed Rules" },
  { id: "delete-market-safely", label: "Withdraw Before Deleting a Market" },
  { id: "trade-from-x", label: "Using Trade from X (@oracle_fun)" },
  { id: "earn", label: "Earn & Liquidity Pools" },
  { id: "perps", label: "Phoenix Perpetuals & Hedging" },
  { id: "games", label: "Games & Arena Rules" },
  { id: "agents", label: "AI Trading Agents" },
  { id: "platform-rules", label: "Platform Rules & Safety" },
];

export default function UserGuidePage() {
  const [activeId, setActiveId] = useState("getting-started");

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
          <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#146C43] font-semibold">
            User Handbook
          </div>
          <div className="text-lg font-semibold text-[#0A0B0A] mt-0.5">
            How to Use ORACLE
          </div>
        </div>

        <nav aria-label="User Guide sections" className="space-y-0.5 border-l border-[#0A0B0A]/12 pl-3">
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
            <Link href="/privacy" className="oracle-btn-secondary text-xs text-[#0B7A70]">
              <span>Privacy &amp; Policy</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div>
            <Link href="/docs" className="oracle-btn-secondary text-xs">
              <span>Technical Docs</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div>
            <Link href="/app" className="oracle-btn-secondary text-xs">
              <span>Open Portfolio</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </aside>

      {/* Main Editorial Column */}
      <article className="lg:col-span-9 space-y-12 max-w-3xl">
        {/* 01. Getting Started */}
        <section id="getting-started" className="scroll-mt-28 space-y-4 pb-10 border-b border-[#0A0B0A]/10">
          <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#146C43] font-semibold">
            01 / Getting Started
          </div>
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-[-0.035em] text-[#0A0B0A]">
            Complete Guide to Using ORACLE Safely
          </h1>
          <p className="text-[15px] leading-relaxed text-[#5C615B]">
            ORACLE runs live on <strong className="text-[#0A0B0A]">Solana Mainnet-Beta</strong> using
            native <strong className="text-[#0A0B0A]">SPL USDC</strong> and{" "}
            <strong className="text-[#0A0B0A]">SOL</strong>. This guide explains every feature end to end,
            the rules that protect traders and creators, and the exact steps to always get your money
            back into your main wallet without losing funds.
          </p>

          <div className="grid sm:grid-cols-3 gap-4 text-xs pt-2">
            <div className="rounded-2xl bg-white border border-[#0A0B0A]/10 p-4 space-y-1.5">
              <div className="font-mono font-semibold text-[#146C43]">1. Connect Wallet</div>
              <p className="text-[#5C615B] leading-relaxed">
                Connect Phantom, Solflare, or Backpack set to Solana Mainnet. No email, password, or
                profile is required to trade anonymously.
              </p>
            </div>
            <div className="rounded-2xl bg-white border border-[#0A0B0A]/10 p-4 space-y-1.5">
              <div className="font-mono font-semibold text-[#0B7A70]">2. Hold SOL &amp; USDC</div>
              <p className="text-[#5C615B] leading-relaxed">
                Keep a small amount of SOL (for Solana network fees) plus native SPL USDC for trades,
                liquidity pools, or market creation.
              </p>
            </div>
            <div className="rounded-2xl bg-white border border-[#0A0B0A]/10 p-4 space-y-1.5">
              <div className="font-mono font-semibold text-[#0A0B0A]">3. Non-Custodial Control</div>
              <p className="text-[#5C615B] leading-relaxed">
                Every standard action is signed directly by your wallet. You keep full custody of your
                funds and can verify every transaction on Solscan.
              </p>
            </div>
          </div>
        </section>

        {/* 02. Buying & Selling */}
        <section id="trading" className="scroll-mt-28 space-y-4 pb-10 border-b border-[#0A0B0A]/10">
          <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#7B807A]">
            02 / Prediction Markets
          </div>
          <h2 className="text-2xl font-semibold tracking-[-0.03em] text-[#0A0B0A]">
            Buying &amp; Selling Predictions
          </h2>
          <ol className="space-y-3 text-[14.5px] text-[#5C615B] list-decimal pl-5">
            <li>
              Open{" "}
              <Link href="/markets" className="underline text-[#0A0B0A]">
                Markets
              </Link>{" "}
              and pick any active question (for example, whether SOL finishes above a target price on a
              specific date).
            </li>
            <li>
              Choose <strong className="text-[#0A0B0A]">YES</strong> or{" "}
              <strong className="text-[#0A0B0A]">NO</strong>, enter your USDC amount, review the live
              estimated shares and 2% protocol swap fee, and click buy.
            </li>
            <li>
              Approve the transaction once in your Solana wallet. Your outcome shares appear immediately
              in{" "}
              <Link href="/app" className="underline text-[#0A0B0A]">
                Portfolio
              </Link>
              .
            </li>
            <li>
              <strong className="text-[#0A0B0A]">You do not have to wait for expiry:</strong> You can
              sell your shares back into USDC anytime before the market closes by clicking{" "}
              <strong className="text-[#0A0B0A]">Sell</strong> (or <strong className="text-[#0A0B0A]">MAX</strong>)
              on the market page or inside your Portfolio.
            </li>
          </ol>
        </section>

        {/* 03. How to Get Your Money Back */}
        <section id="get-money-back" className="scroll-mt-28 space-y-5 pb-10 border-b border-[#0A0B0A]/10">
          <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#146C43] font-semibold">
            03 / Fund Recovery Playbook
          </div>
          <h2 className="text-2xl font-semibold tracking-[-0.03em] text-[#0A0B0A]">
            How to Get Your Money Back (Every Scenario)
          </h2>
          <p className="text-[14.5px] leading-relaxed text-[#5C615B]">
            Your funds on ORACLE can sit in five places depending on what you did. Follow the exact
            path below to turn any position back into native USDC in your main wallet:
          </p>

          <div className="space-y-3">
            <div className="rounded-2xl bg-white border border-[#0A0B0A]/12 p-5 space-y-1.5">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#0A0B0A]">
                <CheckCircle2 className="w-4 h-4 text-[#146C43] shrink-0" />
                <span>1. Active YES or NO Shares (Before Market Expiry)</span>
              </div>
              <p className="text-[13.5px] text-[#5C615B] leading-relaxed pl-6">
                Open{" "}
                <Link href="/app" className="underline text-[#0A0B0A]">
                  Portfolio (/app)
                </Link>{" "}
                or the market page, switch to <strong className="text-[#0A0B0A]">Sell</strong>, click{" "}
                <strong className="text-[#0A0B0A]">MAX</strong>, and sign. Your shares swap immediately
                back into native USDC at the current live pool price.
              </p>
            </div>

            <div className="rounded-2xl bg-white border border-[#0A0B0A]/12 p-5 space-y-1.5">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#0A0B0A]">
                <CheckCircle2 className="w-4 h-4 text-[#146C43] shrink-0" />
                <span>2. Matched YES + NO Shares (1:1 Zero-Slippage Redemption)</span>
              </div>
              <p className="text-[13.5px] text-[#5C615B] leading-relaxed pl-6">
                If you hold both YES and NO shares for the same market (for example, right after
                withdrawing LP liquidity), open{" "}
                <Link href="/app" className="underline text-[#0A0B0A]">
                  Portfolio (/app)
                </Link>{" "}
                and click <strong className="text-[#0A0B0A]">Redeem Pair</strong>. Every matched pair
                (1 YES + 1 NO) burns directly into <strong className="text-[#0A0B0A]">1.00 USDC</strong>{" "}
                with zero swap slippage.
              </p>
            </div>

            <div className="rounded-2xl bg-white border border-[#0A0B0A]/12 p-5 space-y-1.5">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#0A0B0A]">
                <CheckCircle2 className="w-4 h-4 text-[#146C43] shrink-0" />
                <span>3. Liquidity Pool Deposits (Earn Page)</span>
              </div>
              <p className="text-[13.5px] text-[#5C615B] leading-relaxed pl-6">
                Open{" "}
                <Link href="/app/earn" className="underline text-[#0A0B0A]">
                  Earn (/app/earn)
                </Link>
                , scroll to <strong className="text-[#0A0B0A]">My Liquidity Positions</strong>, and click{" "}
                <strong className="text-[#0A0B0A]">Withdraw 100%</strong>. This burns your LP tokens and
                returns the underlying USDC and outcome shares to your wallet. If you receive equal YES
                and NO shares, click <strong className="text-[#0A0B0A]">Redeem Pair</strong> in Portfolio
                to turn them straight into USDC.
              </p>
            </div>

            <div className="rounded-2xl bg-white border border-[#0A0B0A]/12 p-5 space-y-1.5">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#0A0B0A]">
                <CheckCircle2 className="w-4 h-4 text-[#146C43] shrink-0" />
                <span>4. Funds Inside Your X / Agent Buying Key</span>
              </div>
              <p className="text-[13.5px] text-[#5C615B] leading-relaxed pl-6">
                First, exit any open positions held by your Buying Key inside{" "}
                <Link href="/app" className="underline text-[#0A0B0A]">
                  Portfolio
                </Link>{" "}
                (using <strong className="text-[#0A0B0A]">Sell (X Key)</strong> or{" "}
                <strong className="text-[#0A0B0A]">Redeem Pair (X Key)</strong>) or withdraw LP in{" "}
                <Link href="/app/earn" className="underline text-[#0A0B0A]">
                  Earn
                </Link>
                . Then open{" "}
                <Link href="/app/trade-from-x" className="underline text-[#0A0B0A]">
                  Trade from X
                </Link>{" "}
                with your main wallet connected and click{" "}
                <strong className="text-[#0A0B0A]">Withdraw to Main Wallet</strong>. ORACLE sweeps all
                USDC and excess SOL straight back to your verified owner wallet.
              </p>
            </div>

            <div className="rounded-2xl bg-white border border-[#0A0B0A]/12 p-5 space-y-1.5">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#0A0B0A]">
                <CheckCircle2 className="w-4 h-4 text-[#146C43] shrink-0" />
                <span>5. Winning Positions After Resolution</span>
              </div>
              <p className="text-[13.5px] text-[#5C615B] leading-relaxed pl-6">
                Once a market settles, open{" "}
                <Link href="/app" className="underline text-[#0A0B0A]">
                  Portfolio (/app)
                </Link>{" "}
                and click <strong className="text-[#0A0B0A]">Claim</strong> on your winning side to
                collect 1.00 USDC per winning share.
              </p>
            </div>
          </div>
        </section>

        {/* 04. Creating Markets */}
        <section id="creating-markets" className="scroll-mt-28 space-y-4 pb-10 border-b border-[#0A0B0A]/10">
          <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#7B807A]">
            04 / Market Creation
          </div>
          <h2 className="text-2xl font-semibold tracking-[-0.03em] text-[#0A0B0A]">
            How Markets You Create Work
          </h2>
          <p className="text-[14.5px] leading-relaxed text-[#5C615B]">
            Anyone can launch a live Solana Mainnet prediction market on{" "}
            <Link href="/app/markets/create" className="underline text-[#0A0B0A]">
              Create Market
            </Link>{" "}
            or launch a public market straight from X by tagging{" "}
            <code className="font-mono text-[#0A0B0A]">@oracle_fun</code>.
          </p>
          <ul className="space-y-2.5 text-[14.5px] text-[#5C615B] list-disc pl-5">
            <li>
              <strong className="text-[#0A0B0A]">Seed Liquidity:</strong> When you create a market,
              your USDC seeds the PREDICT pm-AMM liquidity pool so traders can buy or sell immediately
              from trade #1. In return, your wallet receives LP shares for that pool.
            </li>
            <li>
              <strong className="text-[#0A0B0A]">Creator Swap Fees:</strong> Market creators earn{" "}
              <strong className="text-[#0A0B0A]">50% of the 2% swap fee</strong> generated on USDC
              trades in their market.
            </li>
            <li>
              <strong className="text-[#0A0B0A]">Public vs. Private (Link-Only):</strong>{" "}
              <strong className="text-[#0A0B0A]">Public</strong> markets appear in feeds, search, and
              X trading. <strong className="text-[#0A0B0A]">Private (Link-Only)</strong> markets are
              created exclusively from the dashboard, stay hidden from public feeds and search, and are
              accessed only by people you share the direct link with.
            </li>
            <li>
              <strong className="text-[#0A0B0A]">Resolution Authority:</strong> Under PREDICT pm-AMM,
              the wallet that created the market is responsible for resolving the final outcome fairly
              after the expiry timestamp.
            </li>
          </ul>
        </section>

        {/* 05. Withdraw Before Deleting a Market */}
        <section id="delete-market-safely" className="scroll-mt-28 space-y-4 pb-10 border-b border-[#0A0B0A]/10">
          <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#B45309] font-semibold">
            05 / Critical Creator Safety Rule
          </div>
          <h2 className="text-2xl font-semibold tracking-[-0.03em] text-[#0A0B0A]">
            How to Get Your Seed Money Back Before Deleting a Market
          </h2>

          <div className="rounded-2xl bg-[#FFFBEB] border border-[#D97706]/35 p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#92400E]">
              <ShieldAlert className="w-5 h-5 shrink-0" />
              <span>Important: Always withdraw your LP liquidity BEFORE deleting a market!</span>
            </div>
            <p className="text-[13.5px] text-[#78350F] leading-relaxed">
              Deleting a market removes it from ORACLE&apos;s directory index, but your seed USDC lives
              inside the on-chain Solana liquidity pool. If you remove a market from the listing before
              withdrawing your LP shares, you will have a harder time finding the pool to withdraw.
              Always follow these exact 3 steps in order:
            </p>
            <ol className="space-y-2 text-[13.5px] text-[#78350F] list-decimal pl-5">
              <li>
                <strong className="text-[#0A0B0A]">Verify zero outside trades (Trades: 0):</strong>{" "}
                Check your market card under{" "}
                <Link href="/app/markets/create" className="underline text-[#0A0B0A]">
                  Create Market -&gt; My Created Markets
                </Link>
                . You can only pull creator seed liquidity and delete a market while no other trader has
                staked in it.
              </li>
              <li>
                <strong className="text-[#0A0B0A]">Withdraw 100% of your LP seed FIRST:</strong> Go to{" "}
                <Link href="/app/earn" className="underline text-[#0A0B0A]">
                  Earn (/app/earn) -&gt; My Liquidity Positions
                </Link>{" "}
                and click <strong className="text-[#0A0B0A]">Withdraw 100%</strong> on your market.
                Then open{" "}
                <Link href="/app" className="underline text-[#0A0B0A]">
                  Portfolio (/app)
                </Link>{" "}
                and click <strong className="text-[#0A0B0A]">Redeem Pair</strong> if you received
                matched YES + NO tokens so everything returns cleanly as native USDC.
              </li>
              <li>
                <strong className="text-[#0A0B0A]">Delete the market listing last:</strong> Once your
                USDC is back in your wallet, return to{" "}
                <Link href="/app/markets/create" className="underline text-[#0A0B0A]">
                  My Created Markets
                </Link>{" "}
                and remove the market.
              </li>
            </ol>
          </div>

          <div className="rounded-2xl bg-[#0A0B0A] text-[#F5F4EE] p-5 space-y-2">
            <div className="text-xs font-mono text-[#A3E635] font-semibold">
              TRADER PROTECTION · CREATOR-SEED LOCK RULE
            </div>
            <p className="text-[13.5px] text-[#D2D7D2] leading-relaxed">
              Once even one outside trader places a trade in your market (<code className="font-mono text-[#A3E635]">Trades &gt; 0</code>),
              ORACLE automatically locks both creator seed LP withdrawal and market deletion until the
              market resolves. This prevents creators from pulling liquidity while active traders hold
              positions.
            </p>
          </div>
        </section>

        {/* 06. Trade from X */}
        <section id="trade-from-x" className="scroll-mt-28 space-y-4 pb-10 border-b border-[#0A0B0A]/10">
          <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#7B807A]">
            06 / Social Execution
          </div>
          <h2 className="text-2xl font-semibold tracking-[-0.03em] text-[#0A0B0A]">
            Using Trade from X (@oracle_fun)
          </h2>
          <ol className="space-y-2.5 text-[14.5px] text-[#5C615B] list-decimal pl-5">
            <li>
              Open{" "}
              <Link href="/app/trade-from-x" className="underline text-[#0A0B0A]">
                Trade from X
              </Link>
              , connect your main Solana wallet, and bind your X username. ORACLE generates a dedicated,
              isolated Mainnet Buying Key owned exclusively by your connected wallet.
            </li>
            <li>
              Fund that Buying Key only with the USDC and small SOL gas amount you want available for
              tweeting trades. Set your hard per-trade and daily USDC caps.
            </li>
            <li>
              From anywhere on X, post a tweet tagging{" "}
              <code className="font-mono text-[#0A0B0A]">@oracle_fun</code>:
            </li>
          </ol>
          <div className="space-y-2">
            <pre className="rounded-2xl bg-[#0A0B0A] text-[#A3E635] p-4 text-xs font-mono overflow-x-auto">
{`# Buy into a live market
@oracle_fun buy 1 USDC YES on SOL above $60 Dec 15

# Launch a new public market from X
@oracle_fun create market SOL > $75 in 24h with 5 USDC`}
            </pre>
          </div>
          <p className="text-[14px] text-[#5C615B] leading-relaxed">
            ORACLE checks mentions automatically every 2 minutes, executes your trade on Solana
            Mainnet, and replies under your tweet with an order receipt card and a direct Solscan link.
            When you are finished, return to{" "}
            <Link href="/app/trade-from-x" className="underline text-[#0A0B0A]">
              Trade from X
            </Link>{" "}
            and click <strong className="text-[#0A0B0A]">Withdraw to Main Wallet</strong> to sweep all
            USDC and excess SOL back into Phantom.
          </p>
        </section>

        {/* 07. Earn & Liquidity */}
        <section id="earn" className="scroll-mt-28 space-y-4 pb-10 border-b border-[#0A0B0A]/10">
          <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#7B807A]">
            07 / Earn &amp; Liquidity Pools
          </div>
          <h2 className="text-2xl font-semibold tracking-[-0.03em] text-[#0A0B0A]">
            Supplying Liquidity &amp; Earning Swap Fees
          </h2>
          <p className="text-[14.5px] leading-relaxed text-[#5C615B]">
            On{" "}
            <Link href="/app/earn" className="underline text-[#0A0B0A]">
              Earn
            </Link>
            , you can deposit USDC into any active PREDICT Mainnet market pool without picking YES or
            NO. Liquidity providers earn a share of swap fees proportional to their pool share.
          </p>
          <p className="text-[14px] leading-relaxed text-[#5C615B]">
            <strong className="text-[#0A0B0A]">Honest Risk Rule:</strong> LP positions carry real
            inventory and outcome-resolution risk as market probabilities shift toward 0% or 100%.
            ORACLE shows real reserves and pool shares rather than inventing a fake headline APY.
            Non-creator LPs can withdraw 100% of their LP shares at any time.
          </p>
        </section>

        {/* 08. Perps */}
        <section id="perps" className="scroll-mt-28 space-y-4 pb-10 border-b border-[#0A0B0A]/10">
          <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#7B807A]">
            08 / Perpetuals
          </div>
          <h2 className="text-2xl font-semibold tracking-[-0.03em] text-[#0A0B0A]">
            Phoenix Perpetuals &amp; Hedging
          </h2>
          <p className="text-[14.5px] leading-relaxed text-[#5C615B]">
            Open{" "}
            <Link href="/app/perps" className="underline text-[#0A0B0A]">
              Perps
            </Link>{" "}
            or any prediction market&apos;s side-by-side Hedge Calculator to inspect live Solana
            Mainnet L2 orderbooks, cumulative depth, and hedge sizing for SOL, BTC, and ETH. Live
            orderbooks and hedge calculations work immediately for everyone. Submitting live Phoenix
            Mainnet orders or USDC margin deposits requires a wallet onboarded as a Phoenix Perps
            trader via <code className="font-mono text-[#0A0B0A]">phoenix.trade</code>.
          </p>
        </section>

        {/* 09. Games */}
        <section id="games" className="scroll-mt-28 space-y-4 pb-10 border-b border-[#0A0B0A]/10">
          <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#7B807A]">
            09 / Games &amp; Arena
          </div>
          <h2 className="text-2xl font-semibold tracking-[-0.03em] text-[#0A0B0A]">
            Games &amp; Arena Rules
          </h2>
          <ul className="space-y-2 text-[14.5px] text-[#5C615B] list-disc pl-5">
            <li>
              <strong className="text-[#0A0B0A]">Candle Hop &amp; Line Rider:</strong> 100% free to
              play with server-verified arcade points and leaderboards. No funds are spent.
            </li>
            <li>
              <strong className="text-[#0A0B0A]">Swipe Trade:</strong> Defaults to{" "}
              <strong className="text-[#0A0B0A]">Practice (Zero Stake)</strong> so you can sharpen your
              instincts risk-free. Only switches to real USDC swaps when you explicitly select{" "}
              <strong className="text-[#0A0B0A]">Live Mainnet Trade</strong> and sign in your wallet.
            </li>
            <li>
              <strong className="text-[#0A0B0A]">Lucky Draw:</strong> Spins to draw a random live
              Solana market and lets you review the real odds before deciding whether to sign an order.
            </li>
            <li>
              <strong className="text-[#0A0B0A]">On-Chain Duels:</strong> Real Mainnet USDC peer-to-peer
              pools where committed funds convert into AMM liquidity and the winning side takes the pot.
            </li>
          </ul>
        </section>

        {/* 10. AI Agents */}
        <section id="agents" className="scroll-mt-28 space-y-4 pb-10 border-b border-[#0A0B0A]/10">
          <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#7B807A]">
            10 / AI Trading Agents
          </div>
          <h2 className="text-2xl font-semibold tracking-[-0.03em] text-[#0A0B0A]">
            Running Bounded AI Trading Agents
          </h2>
          <p className="text-[14.5px] leading-relaxed text-[#5C615B]">
            On{" "}
            <Link href="/app/agents" className="underline text-[#0A0B0A]">
              Agents
            </Link>
            , you set a strategy thesis, define strict per-trade, total exposure, and daily USDC limits,
            and run live model test reads before activating. Agents never touch your main wallet: they
            execute only within their isolated Buying Key limits. Click{" "}
            <strong className="text-[#0A0B0A]">Revoke</strong> at any moment to immediately stop an
            agent, and click <strong className="text-[#0A0B0A]">Delete Agent</strong> once revoked to
            remove it cleanly.
          </p>
        </section>

        {/* 11. Platform Rules */}
        <section id="platform-rules" className="scroll-mt-28 space-y-4">
          <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#7B807A]">
            11 / Platform Rules &amp; Fair Use
          </div>
          <h2 className="text-2xl font-semibold tracking-[-0.03em] text-[#0A0B0A]">
            Core Rules Every User Should Know
          </h2>
          <ul className="space-y-2.5 text-[14.5px] text-[#5C615B] list-disc pl-5">
            <li>
              <strong className="text-[#0A0B0A]">Mainnet Transactions Are Final:</strong> Confirmed
              Solana Mainnet transactions cannot be reversed. Always review quotes and wallet popups
              before signing.
            </li>
            <li>
              <strong className="text-[#0A0B0A]">Keep Buying Keys Funded Only With What You Risk:</strong>{" "}
              Treat your X or Agent Buying Key like a spending wallet, and sweep funds back to your
              main wallet whenever you are not actively using it.
            </li>
            <li>
              <strong className="text-[#0A0B0A]">Write Clear Market Questions:</strong> When creating a
              market, specify an objective metric, exact threshold, and UTC date/time so every
              participant knows how it resolves.
            </li>
            <li>
              <strong className="text-[#0A0B0A]">Jurisdiction &amp; Compliance:</strong> You are
              responsible for ensuring that interacting with on-chain prediction markets and perpetuals
              is permitted in your local jurisdiction.
            </li>
          </ul>

          <div className="pt-4 flex flex-wrap gap-3 text-xs font-mono">
            <Link href="/privacy" className="oracle-btn-secondary">
              <span>Read Privacy &amp; Policy</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
            <Link href="/risk-disclosures" className="oracle-btn-secondary">
              <span>Risk Disclosures</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
            <Link href="/terms" className="oracle-btn-secondary">
              <span>Terms of Use</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </section>
      </article>
    </div>
  );
}
