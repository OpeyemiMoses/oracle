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
          <div className="md:col-span-6 space-y-5">
            <OracleLogo size="lg" />
            <p className="text-[14.5px] leading-relaxed text-[#5C615B] max-w-md">
              Prediction markets, perpetuals, liquidity pools, games, and bounded AI agents,
              connected in one non-custodial Solana Mainnet experience.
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

          <div className="md:col-span-3 space-y-3">
            <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#7B807A]">
              Guides &amp; Docs
            </div>
            <ul className="space-y-2.5 text-[14px] text-[#0A0B0A]">
              <li><Link href="/guide" className="hover:text-[#5C615B]">How to Use ORACLE</Link></li>
              <li><Link href="/docs" className="hover:text-[#5C615B]">Documentation</Link></li>
              <li>
                <a
                  href="https://x.com/oracle_fun"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-[#5C615B]"
                >
                  X (@oracle_fun)
                </a>
              </li>
              <li>
                <a
                  href="https://github.com/OpeyemiMoses/oracle"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-[#5C615B]"
                >
                  GitHub
                </a>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-3">
            <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#7B807A]">
              Legal
            </div>
            <ul className="space-y-2.5 text-[14px] text-[#0A0B0A]">
              <li><Link href="/privacy" className="hover:text-[#5C615B]">Privacy &amp; Policy</Link></li>
              <li><Link href="/risk-disclosures" className="hover:text-[#5C615B]">Risk Disclosures</Link></li>
              <li><Link href="/terms" className="hover:text-[#5C615B]">Terms of Service</Link></li>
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
