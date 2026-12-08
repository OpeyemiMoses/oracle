"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

const SECTIONS = [
  { id: "overview", label: "Privacy Overview" },
  { id: "data-collected", label: "What We Store & Never Collect" },
  { id: "custody", label: "Wallet Custody & Buying Keys" },
  { id: "blockchain-privacy", label: "Public Chain vs. Private Markets" },
  { id: "third-party", label: "Third-Party Protocols & APIs" },
  { id: "local-storage", label: "Browser Storage & Analytics" },
  { id: "your-controls", label: "Your Controls & Data Deletion" },
  { id: "policy-updates", label: "Policy Rules & Contact" },
];

export default function PrivacyPolicyPage() {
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
          <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#146C43] font-semibold">
            Legal &amp; Trust
          </div>
          <div className="text-lg font-semibold text-[#0A0B0A] mt-0.5">
            Privacy &amp; Policy
          </div>
        </div>

        <nav aria-label="Privacy policy sections" className="space-y-0.5 border-l border-[#0A0B0A]/12 pl-3">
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
            <Link href="/docs" className="oracle-btn-secondary text-xs">
              <span>Technical Docs</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div>
            <Link href="/risk-disclosures" className="oracle-btn-secondary text-xs">
              <span>Risk Disclosures</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </aside>

      {/* Main Editorial Column */}
      <article className="lg:col-span-9 space-y-12 max-w-3xl">
        {/* 01. Overview */}
        <section id="overview" className="scroll-mt-28 space-y-4 pb-10 border-b border-[#0A0B0A]/10">
          <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#146C43] font-semibold">
            01 / Privacy Overview
          </div>
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-[-0.035em] text-[#0A0B0A]">
            ORACLE Privacy &amp; Policy
          </h1>
          <p className="text-[15px] leading-relaxed text-[#5C615B]">
            ORACLE is designed so you can trade prediction markets, provide liquidity, and create
            markets <strong className="text-[#0A0B0A]">anonymously using only a Solana wallet</strong>.
            We do not require emails, passwords, phone numbers, government IDs, or personal profiles to
            use ORACLE.
          </p>
          <p className="text-[14px] leading-relaxed text-[#5C615B]">
            This policy explains in plain language what minimal operational data ORACLE stores to make
            features like Portfolio tracking, Trade from X, and AI Agents work, what we never collect,
            and how you stay in control of your wallet and funds at all times.
          </p>
        </section>

        {/* 02. What We Store & Never Collect */}
        <section id="data-collected" className="scroll-mt-28 space-y-4 pb-10 border-b border-[#0A0B0A]/10">
          <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#7B807A]">
            02 / Data Inventory
          </div>
          <h2 className="text-2xl font-semibold tracking-[-0.03em] text-[#0A0B0A]">
            What We Store &amp; What We Never Collect
          </h2>

          <div className="rounded-2xl bg-white border border-[#0A0B0A]/10 overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="text-left font-mono text-[#7B807A] border-b border-[#0A0B0A]/10">
                <tr>
                  <th className="p-3.5">Category</th>
                  <th className="p-3.5">What ORACLE Stores</th>
                  <th className="p-3.5">Purpose</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#0A0B0A]/8 text-[#0A0B0A]">
                <tr>
                  <td className="p-3.5 font-semibold">Public Wallet Address</td>
                  <td className="p-3.5 text-[#5C615B]">Your connected Solana public key and submitted tx signatures</td>
                  <td className="p-3.5 text-[#5C615B]">Display balances, positions, activity history, and Solscan receipts</td>
                </tr>
                <tr>
                  <td className="p-3.5 font-semibold">Optional X Handle Binding</td>
                  <td className="p-3.5 text-[#5C615B]">Your X username (only if you opt in on Trade from X)</td>
                  <td className="p-3.5 text-[#5C615B]">Match your @oracle_fun tweets to your dedicated Buying Key</td>
                </tr>
                <tr>
                  <td className="p-3.5 font-semibold">Optional Buying Key</td>
                  <td className="p-3.5 text-[#5C615B]">AES-256-GCM encrypted keypair isolated from your main wallet</td>
                  <td className="p-3.5 text-[#5C615B]">Sign capped X or AI agent trades without touching your main wallet</td>
                </tr>
                <tr>
                  <td className="p-3.5 font-semibold">Created Market Metadata</td>
                  <td className="p-3.5 text-[#5C615B]">Market title, visibility (Public or Private), creator wallet</td>
                  <td className="p-3.5 text-[#5C615B]">Index public feeds, enforce private link-only filtering, and lock creator seeds when trades exist</td>
                </tr>
                <tr>
                  <td className="p-3.5 font-semibold">Agent &amp; Arcade State</td>
                  <td className="p-3.5 text-[#5C615B]">Agent strategy settings, spending caps, verified arcade scores</td>
                  <td className="p-3.5 text-[#5C615B]">Run bounded agents safely and display verified leaderboards</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="rounded-2xl bg-[#0A0B0A] text-[#F5F4EE] p-5 space-y-2">
            <div className="text-xs font-mono text-[#A3E635] font-semibold">
              WHAT ORACLE NEVER COLLECTS OR SEES
            </div>
            <ul className="space-y-1.5 text-[13.5px] text-[#D2D7D2] list-disc pl-5">
              <li>Your primary wallet seed phrase or private keys (Phantom, Solflare, Backpack sign locally).</li>
              <li>Emails, home addresses, phone numbers, payment cards, or identity documents.</li>
              <li>Cross-site advertising profiles or sold personal behavioral data.</li>
            </ul>
          </div>
        </section>

        {/* 03. Custody */}
        <section id="custody" className="scroll-mt-28 space-y-4 pb-10 border-b border-[#0A0B0A]/10">
          <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#7B807A]">
            03 / Custody &amp; Security
          </div>
          <h2 className="text-2xl font-semibold tracking-[-0.03em] text-[#0A0B0A]">
            Wallet Custody &amp; Buying Key Isolation
          </h2>
          <p className="text-[14.5px] leading-relaxed text-[#5C615B]">
            All standard ORACLE actions (buying or selling predictions, creating markets, adding or
            removing LP liquidity, redeeming pairs, and claiming winnings) are 100% non-custodial.
            ORACLE builds an unsigned Solana transaction and your browser wallet signs it locally.
          </p>
          <p className="text-[14.5px] leading-relaxed text-[#5C615B]">
            If you choose to enable autonomous{" "}
            <Link href="/app/trade-from-x" className="underline text-[#0A0B0A]">
              Trade from X
            </Link>{" "}
            or{" "}
            <Link href="/app/agents" className="underline text-[#0A0B0A]">
              AI Trading Agents
            </Link>
            , ORACLE creates a separate, dedicated Buying Key encrypted at rest with{" "}
            <strong className="text-[#0A0B0A]">AES-256-GCM</strong> and strictly bound to your
            connected <code className="font-mono text-[#0A0B0A]">ownerWallet</code>. Every autonomous
            trade enforces hard per-trade and daily USDC caps, and only your verified owner wallet can
            sweep funds back via <strong className="text-[#0A0B0A]">Withdraw to Main Wallet</strong>.
          </p>
        </section>

        {/* 04. Public Chain vs Private Markets */}
        <section id="blockchain-privacy" className="scroll-mt-28 space-y-4 pb-10 border-b border-[#0A0B0A]/10">
          <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#7B807A]">
            04 / On-Chain Transparency
          </div>
          <h2 className="text-2xl font-semibold tracking-[-0.03em] text-[#0A0B0A]">
            Public Blockchain Transparency vs. Private Markets
          </h2>
          <p className="text-[14.5px] leading-relaxed text-[#5C615B]">
            Solana Mainnet is a public blockchain. Any wallet address, trade amount, liquidity deposit,
            or settlement transaction submitted on-chain is permanently visible on public block
            explorers such as Solscan.
          </p>
          <p className="text-[14.5px] leading-relaxed text-[#5C615B]">
            When you create a <strong className="text-[#0A0B0A]">Private (Link-Only)</strong> market
            on ORACLE, it is hidden from ORACLE&apos;s public market directory, search results, Market
            Reels, and <code className="font-mono text-[#0A0B0A]">@oracle_fun</code> X indexing so
            only people who receive your invite link see it inside the app. However, the underlying
            Solana program accounts remain public on the Solana ledger.
          </p>
        </section>

        {/* 05. Third-Party Protocols */}
        <section id="third-party" className="scroll-mt-28 space-y-4 pb-10 border-b border-[#0A0B0A]/10">
          <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#7B807A]">
            05 / External Infrastructure
          </div>
          <h2 className="text-2xl font-semibold tracking-[-0.03em] text-[#0A0B0A]">
            Third-Party Protocols &amp; APIs
          </h2>
          <p className="text-[14.5px] leading-relaxed text-[#5C615B]">
            ORACLE interacts with external on-chain protocols and services only as needed to fulfill
            user requests:
          </p>
          <ul className="space-y-2 text-[14.5px] text-[#5C615B] list-disc pl-5">
            <li>
              <strong className="text-[#0A0B0A]">Solana Mainnet RPC:</strong> Reads balances and
              broadcasts signed transactions.
            </li>
            <li>
              <strong className="text-[#0A0B0A]">PREDICT pm-AMM &amp; Phoenix Perpetuals:</strong>{" "}
              On-chain protocols for binary prediction markets, liquidity pools, duels, and perpetual
              orderbooks.
            </li>
            <li>
              <strong className="text-[#0A0B0A]">X API v2:</strong> Used exclusively to read public
              mentions tagging <code className="font-mono text-[#0A0B0A]">@oracle_fun</code> and post
              automated execution replies for opted-in users.
            </li>
            <li>
              <strong className="text-[#0A0B0A]">AI Inference &amp; Research:</strong> Market questions
              and public web sources are analyzed for intelligence and agent reads with SSRF and
              prompt-injection protections; private wallet secrets are never sent to AI models.
            </li>
          </ul>
        </section>

        {/* 06. Browser Storage */}
        <section id="local-storage" className="scroll-mt-28 space-y-4 pb-10 border-b border-[#0A0B0A]/10">
          <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#7B807A]">
            06 / Local Storage
          </div>
          <h2 className="text-2xl font-semibold tracking-[-0.03em] text-[#0A0B0A]">
            Browser Local Storage &amp; Zero Ad Trackers
          </h2>
          <p className="text-[14.5px] leading-relaxed text-[#5C615B]">
            ORACLE uses browser local storage strictly for functional preferences, such as remembering
            your chosen Solana wallet adapter and storing local browser-only Price Alerts. We do not
            embed third-party ad networks, tracking pixels, or cross-site data brokers. Disconnecting
            or switching your wallet immediately clears active session bindings in the UI.
          </p>
        </section>

        {/* 07. User Controls */}
        <section id="your-controls" className="scroll-mt-28 space-y-4 pb-10 border-b border-[#0A0B0A]/10">
          <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#7B807A]">
            07 / Your Controls
          </div>
          <h2 className="text-2xl font-semibold tracking-[-0.03em] text-[#0A0B0A]">
            Controlling Your Funds &amp; Revoking Access
          </h2>
          <ul className="space-y-2.5 text-[14.5px] text-[#5C615B] list-disc pl-5">
            <li>
              <strong className="text-[#0A0B0A]">Withdraw Buying Key Funds Anytime:</strong> Connect
              your owner wallet on{" "}
              <Link href="/app/trade-from-x" className="underline text-[#0A0B0A]">
                Trade from X
              </Link>{" "}
              and click <strong className="text-[#0A0B0A]">Withdraw to Main Wallet</strong>.
            </li>
            <li>
              <strong className="text-[#0A0B0A]">Revoke &amp; Delete Agents:</strong> On{" "}
              <Link href="/app/agents" className="underline text-[#0A0B0A]">
                Agents
              </Link>
              , click <strong className="text-[#0A0B0A]">Revoke</strong> to halt execution immediately,
              then <strong className="text-[#0A0B0A]">Delete Agent</strong> to permanently delete its
              configuration, proposals, and permissions.
            </li>
            <li>
              <strong className="text-[#0A0B0A]">Recover Market Seed &amp; Positions:</strong> Follow
              our step-by-step{" "}
              <Link href="/guide#get-money-back" className="underline text-[#0A0B0A]">
                Fund Recovery Playbook
              </Link>{" "}
              for selling shares, redeeming pairs 1:1, and withdrawing LP before deleting a market.
            </li>
          </ul>
        </section>

        {/* 08. Policy Updates & Links */}
        <section id="policy-updates" className="scroll-mt-28 space-y-4">
          <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#7B807A]">
            08 / Policy &amp; Related Pages
          </div>
          <h2 className="text-2xl font-semibold tracking-[-0.03em] text-[#0A0B0A]">
            Policy Updates &amp; Further Reading
          </h2>
          <p className="text-[14.5px] leading-relaxed text-[#5C615B]">
            We may update this Privacy &amp; Policy page as ORACLE adds new Solana protocols or user
            controls. Using ORACLE on Solana Mainnet constitutes acceptance of this policy along with
            our Terms of Use and Risk Disclosures.
          </p>

          <div className="pt-3 flex flex-wrap gap-3 text-xs font-mono">
            <Link href="/guide" className="oracle-btn-secondary text-[#146C43]">
              <span>Read User Guide &amp; Safety Rules</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
            <Link href="/terms" className="oracle-btn-secondary">
              <span>Terms of Use</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
            <Link href="/risk-disclosures" className="oracle-btn-secondary">
              <span>Risk Disclosures</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </section>
      </article>
    </div>
  );
}
