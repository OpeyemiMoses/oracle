"use client";

import React from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { OracleLogo } from "./OracleLogo";

export function OracleFooter() {
  return (
    <footer className="bg-[#F5F4EE] border-t border-[#0A0B0A]/12 pt-20 pb-6 overflow-hidden mt-16">
      <div className="max-w-[1380px] mx-auto px-6 md:px-10">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-12 pb-16 border-b border-[#0A0B0A]/10">
          <div className="md:col-span-4 space-y-5">
            <OracleLogo size="lg" />
            <p className="text-[14.5px] leading-relaxed text-[#5C615B] max-w-sm">
              Prediction markets, perpetuals, evidence-backed AI research, and bounded trading
              agents, connected in one non-custodial Solana ecosystem.
            </p>
            <div className="pt-1">
              <Link
                href="/markets"
                className="inline-flex items-center gap-2 bg-[#0A0B0A] text-[#F5F4EE] hover:bg-[#1A1C1A] px-5 py-2.5 text-[13.5px] font-medium rounded-full transition-colors"
              >
                <span>Explore Markets</span>
                <ArrowUpRight className="w-4 h-4 text-[#A3E635]" />
              </Link>
            </div>
          </div>

          <div className="md:col-span-2 space-y-3">
            <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#7B807A]">
              Trading
            </div>
            <ul className="space-y-2.5 text-[14px] text-[#0A0B0A]">
              <li><Link href="/markets" className="hover:text-[#5C615B]">Prediction Markets</Link></li>
              <li><Link href="/reels" className="hover:text-[#5C615B]">Market Reels</Link></li>
              <li><Link href="/app/parlay" className="hover:text-[#5C615B]">Parlay Builder</Link></li>
              <li><Link href="/app/perps" className="hover:text-[#5C615B]">Perpetuals</Link></li>
              <li><Link href="/app/earn" className="hover:text-[#5C615B]">Earn &amp; Liquidity</Link></li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-3">
            <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#7B807A]">
              Intelligence
            </div>
            <ul className="space-y-2.5 text-[14px] text-[#0A0B0A]">
              <li><Link href="/app/intelligence" className="hover:text-[#5C615B]">Research Desk</Link></li>
              <li><Link href="/app/agents" className="hover:text-[#5C615B]">Agent Studio</Link></li>
              <li><Link href="/app/trade-from-x" className="hover:text-[#5C615B]">Trade from X</Link></li>
              <li><Link href="/app/social" className="hover:text-[#5C615B]">Social Trading</Link></li>
              <li><Link href="/app/games" className="hover:text-[#5C615B]">Games &amp; Arena</Link></li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-3">
            <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#7B807A]">
              Account
            </div>
            <ul className="space-y-2.5 text-[14px] text-[#0A0B0A]">
              <li><Link href="/app" className="hover:text-[#5C615B]">Portfolio</Link></li>
              <li><Link href="/app/activity" className="hover:text-[#5C615B]">Activity &amp; Audit</Link></li>
              <li><Link href="/app/notifications" className="hover:text-[#5C615B]">Notifications</Link></li>
              <li><Link href="/app/settings/profile" className="hover:text-[#5C615B]">Settings</Link></li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-3">
            <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#7B807A]">
              Docs &amp; Legal
            </div>
            <ul className="space-y-2.5 text-[14px] text-[#0A0B0A]">
              <li><Link href="/guide" className="hover:text-[#5C615B]">How to Use ORACLE</Link></li>
              <li><Link href="/docs" className="hover:text-[#5C615B]">Documentation</Link></li>
              <li><Link href="/privacy" className="hover:text-[#5C615B]">Privacy &amp; Policy</Link></li>
              <li><Link href="/risk-disclosures" className="hover:text-[#5C615B]">Risk Disclosures</Link></li>
              <li><Link href="/terms" className="hover:text-[#5C615B]">Terms</Link></li>
              <li><Link href="/status" className="hover:text-[#5C615B]">Service Status</Link></li>
            </ul>
          </div>
        </div>

        <div className="py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-[12.5px] text-[#5C615B]">
          <span>© {new Date().getFullYear()} ORACLE. See the market differently.</span>
          <span className="font-mono text-[12px]">
            PREDICT pm-AMM (Solana Mainnet) · Phoenix Perps (Solana Mainnet)
          </span>
        </div>
      </div>

      {/* Signature Oversized Full-Width Black Outline Stroke-Only ORACLE Wordmark */}
      <div className="max-w-[1440px] mx-auto px-3 sm:px-6 pt-4">
        <div
          aria-hidden="true"
          className="oracle-outline-wordmark w-full text-center font-bold uppercase leading-[0.82] tracking-[-0.045em] text-[20vw] xl:text-[275px]"
        >
          ORACLE
        </div>
      </div>
    </footer>
  );
}
