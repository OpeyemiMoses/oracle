"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

const SECTIONS = [
  { id: "acceptance", label: "Acceptance of Terms" },
  { id: "nature-of-interface", label: "Non-Custodial Interface" },
  { id: "eligibility", label: "Eligibility & Compliance" },
  { id: "wallets-keys", label: "Wallets & Buying Keys" },
  { id: "market-rules", label: "Market Creation & Deletion Rules" },
  { id: "fees", label: "Fees & On-Chain Costs" },
  { id: "prohibited", label: "Prohibited Conduct" },
  { id: "liability", label: "Disclaimers & Liability" },
];

export default function TermsOfServicePage() {
  const [activeId, setActiveId] = useState("acceptance");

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
            Legal &amp; Rules
          </div>
          <div className="text-lg font-semibold text-[#0A0B0A] mt-0.5">
            Terms of Service
          </div>
        </div>

        <nav aria-label="Terms of service sections" className="space-y-0.5 border-l border-[#0A0B0A]/12 pl-3">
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
        {/* 01. Acceptance */}
        <section id="acceptance" className="scroll-mt-28 space-y-4 pb-10 border-b border-[#0A0B0A]/10">
          <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#146C43] font-semibold">
            01 / Agreement
          </div>
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-[-0.035em] text-[#0A0B0A]">
            Terms of Service
          </h1>
          <p className="text-[15px] leading-relaxed text-[#5C615B]">
            By accessing or using the ORACLE web application, documentation, or{" "}
            <code className="font-mono text-[#0A0B0A]">@oracle_fun</code> social execution bot, you
            agree to these Terms of Service along with our{" "}
            <Link href="/privacy" className="underline text-[#0A0B0A]">
              Privacy &amp; Policy
            </Link>{" "}
            and{" "}
            <Link href="/risk-disclosures" className="underline text-[#0A0B0A]">
              Risk Disclosures
            </Link>
            . If you do not agree, do not connect a wallet or submit transactions through ORACLE.
          </p>
        </section>

        {/* 02. Nature of Interface */}
        <section id="nature-of-interface" className="scroll-mt-28 space-y-4 pb-10 border-b border-[#0A0B0A]/10">
          <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#7B807A]">
            02 / Interface Role
          </div>
          <h2 className="text-2xl font-semibold tracking-[-0.03em] text-[#0A0B0A]">
            Non-Custodial Software Interface
          </h2>
          <p className="text-[14.5px] leading-relaxed text-[#5C615B]">
            ORACLE is a consumer software interface that helps users construct and sign transactions
            for independent, publicly deployed Solana Mainnet protocols, including{" "}
            <strong className="text-[#0A0B0A]">PREDICT pm-AMM</strong> and{" "}
            <strong className="text-[#0A0B0A]">Phoenix Perpetuals</strong>. ORACLE is not an
            exchange, broker, financial advisor, or custodian of your primary Solana wallet.
          </p>
          <p className="text-[14.5px] leading-relaxed text-[#5C615B]">
            Every standard swap, liquidity deposit, withdrawal, pair redemption, claim, and market
            creation settles directly on Solana Mainnet when signed by your wallet. ORACLE cannot
            reverse confirmed blockchain transactions.
          </p>
        </section>

        {/* 03. Eligibility */}
        <section id="eligibility" className="scroll-mt-28 space-y-4 pb-10 border-b border-[#0A0B0A]/10">
          <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#7B807A]">
            03 / Eligibility
          </div>
          <h2 className="text-2xl font-semibold tracking-[-0.03em] text-[#0A0B0A]">
            Eligibility &amp; Jurisdictional Responsibility
          </h2>
          <ul className="space-y-2 text-[14.5px] text-[#5C615B] list-disc pl-5">
            <li>You must be at least 18 years old (or the age of majority in your jurisdiction).</li>
            <li>
              You are solely responsible for determining whether participating in on-chain prediction
              markets, liquidity pools, or perpetual futures is lawful in your country or region.
            </li>
            <li>
              You may not use ORACLE if you are located in, or a resident of, any jurisdiction where
              interacting with decentralized prediction markets or derivatives is prohibited, or if
              you are subject to applicable economic sanctions.
            </li>
          </ul>
        </section>

        {/* 04. Wallets & Buying Keys */}
        <section id="wallets-keys" className="scroll-mt-28 space-y-4 pb-10 border-b border-[#0A0B0A]/10">
          <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#7B807A]">
            04 / Wallet Security
          </div>
          <h2 className="text-2xl font-semibold tracking-[-0.03em] text-[#0A0B0A]">
            Wallets, Buying Keys &amp; Autonomous Execution
          </h2>
          <p className="text-[14.5px] leading-relaxed text-[#5C615B]">
            You are solely responsible for securing your Solana wallet seed phrase, device, and X
            account. When you opt into <strong className="text-[#0A0B0A]">Trade from X</strong> or{" "}
            <strong className="text-[#0A0B0A]">AI Trading Agents</strong>, you explicitly authorize
            your isolated, capped Buying Key to sign Solana Mainnet transactions within the USDC
            spending caps you configure.
          </p>
          <p className="text-[14.5px] leading-relaxed text-[#5C615B]">
            You may stop autonomous execution at any time by revoking your agent, unlinking your X
            handle, and sweeping remaining Buying Key funds back to your main wallet via{" "}
            <strong className="text-[#0A0B0A]">Withdraw to Main Wallet</strong>.
          </p>
        </section>

        {/* 05. Market Rules */}
        <section id="market-rules" className="scroll-mt-28 space-y-4 pb-10 border-b border-[#0A0B0A]/10">
          <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#7B807A]">
            05 / Market Creator Rules
          </div>
          <h2 className="text-2xl font-semibold tracking-[-0.03em] text-[#0A0B0A]">
            Market Creation, Seed Locks &amp; Deletion Rules
          </h2>
          <ul className="space-y-2.5 text-[14.5px] text-[#5C615B] list-disc pl-5">
            <li>
              <strong className="text-[#0A0B0A]">Clear &amp; Honest Criteria:</strong> Market creators
              must write unambiguous, verifiable questions with clear resolution dates and resolve
              their markets fairly.
            </li>
            <li>
              <strong className="text-[#0A0B0A]">Creator-Seed Lock:</strong> Once any external user
              trades in a created market (<code className="font-mono text-[#0A0B0A]">Trades &gt; 0</code>),
              ORACLE locks creator seed LP withdrawal and market deletion until the market resolves to
              protect active traders.
            </li>
            <li>
              <strong className="text-[#0A0B0A]">Withdraw Before Deleting:</strong> For markets with
              zero outside trades, creators are responsible for withdrawing 100% of their seed LP on
              the Earn page and redeeming any paired shares before deleting the market listing. Full
              steps are documented in{" "}
              <Link href="/guide#delete-market-safely" className="underline text-[#0A0B0A]">
                How to Use ORACLE
              </Link>
              .
            </li>
          </ul>
        </section>

        {/* 06. Fees */}
        <section id="fees" className="scroll-mt-28 space-y-4 pb-10 border-b border-[#0A0B0A]/10">
          <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#7B807A]">
            06 / Fees
          </div>
          <h2 className="text-2xl font-semibold tracking-[-0.03em] text-[#0A0B0A]">
            Protocol &amp; Network Fees
          </h2>
          <p className="text-[14.5px] leading-relaxed text-[#5C615B]">
            ORACLE currently charges <strong className="text-[#0A0B0A]">0% extra interface fee</strong>.
            Underlying on-chain protocols apply their own fees: PREDICT pm-AMM applies a 2% swap fee on
            USDC-leg trades (split 50% protocol DAO and 50% market creator), Phoenix Perpetuals applies
            its protocol maker/taker schedule, and Solana validators charge standard SOL transaction
            and account rent fees.
          </p>
        </section>

        {/* 07. Prohibited Conduct */}
        <section id="prohibited" className="scroll-mt-28 space-y-4 pb-10 border-b border-[#0A0B0A]/10">
          <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#7B807A]">
            07 / Fair Use
          </div>
          <h2 className="text-2xl font-semibold tracking-[-0.03em] text-[#0A0B0A]">
            Prohibited Conduct
          </h2>
          <ul className="space-y-2 text-[14.5px] text-[#5C615B] list-disc pl-5">
            <li>Creating fraudulent, illegal, violent, or deliberately unresolvable markets.</li>
            <li>Attempting to manipulate arcade leaderboards, spam <code className="font-mono text-[#0A0B0A]">@oracle_fun</code>, or bypass API rate limits and security guards.</li>
            <li>Using ORACLE to launder funds or violate applicable financial sanctions.</li>
          </ul>
        </section>

        {/* 08. Disclaimers & Liability */}
        <section id="liability" className="scroll-mt-28 space-y-4">
          <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#7B807A]">
            08 / Disclaimers
          </div>
          <h2 className="text-2xl font-semibold tracking-[-0.03em] text-[#0A0B0A]">
            As-Is Software &amp; Limitation of Liability
          </h2>
          <p className="text-[14.5px] leading-relaxed text-[#5C615B]">
            ORACLE is provided on an &quot;as is&quot; and &quot;as available&quot; basis without
            warranties of any kind. To the fullest extent permitted by law, ORACLE and its contributors
            are not liable for trading losses, smart contract vulnerabilities in third-party Solana
            protocols, RPC downtime, X API delays, or lost wallet credentials.
          </p>

          <div className="pt-3 flex flex-wrap gap-3 text-xs font-mono">
            <Link href="/risk-disclosures" className="oracle-btn-secondary">
              <span>Risk Disclosures</span>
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
