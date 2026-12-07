import React from "react";
import Link from "next/link";
import { DisclosureBanner, Panel, StatusBadge } from "@oracle/ui";

export default function DocsPage() {
  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <div className="flex items-center gap-2 mb-2">
          <h1 className="font-display text-3xl font-bold">ORACLE Documentation</h1>
          <StatusBadge status="TESTNET" label="DEVNET V1" />
        </div>
        <p className="text-sm text-[var(--oracle-text-muted)]">
          Architecture, verified protocol integrations, accounting rules, and safety boundaries.
        </p>
      </div>

      <DisclosureBanner title="Protocol Risk Disclosure" tone="warn">
        PREDICT pm-AMM resolution is currently centralized (market creator authority, no
        decentralized oracle, single-key upgrade authority, no third-party audit). Phoenix Perps on
        Solana is mainnet-beta and gated (`gated: true`), exposed read-only.
      </DisclosureBanner>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
        <Panel>
          <h2 className="font-display font-semibold mb-2">PREDICT pm-AMM (Solana Devnet)</h2>
          <p className="text-xs text-[var(--oracle-text-muted)] leading-relaxed font-mono">
            Program ID: GV1FMGHRYBjQLaghE5fnGuYCuCcpdt3GD5xEX3TwN16y
            <br />
            Collateral: mUSDC (3WQ8hCqTNwjrh8WzE2XyoZoUrd1miPcwWfMkmFPUMEWZ, 6 decimals)
            <br />
            Fee: 2% (200 bps) on USDC leg; YES↔NO free.
          </p>
        </Panel>

        <Panel>
          <h2 className="font-display font-semibold mb-2">Phoenix Perps (Read-Only)</h2>
          <p className="text-xs text-[var(--oracle-text-muted)] leading-relaxed font-mono">
            API: https://perp-api.phoenix.trade
            <br />
            Perps Core: EtrnLzgbS7nMMy5fbD42kXiUzGg8XQzJ972Xtk1cjWih
            <br />
            Status: LIVE Mainnet Read-Only (trading gated).
          </p>
        </Panel>
      </div>

      <div className="flex flex-wrap gap-3 text-xs font-mono">
        <Link href="/risk-disclosures" className="underline text-[var(--oracle-teal)]">Risk Disclosures</Link>
        <Link href="/terms" className="underline text-[var(--oracle-teal)]">Terms of Service</Link>
        <Link href="/privacy" className="underline text-[var(--oracle-teal)]">Privacy Policy</Link>
        <Link href="/restricted-regions" className="underline text-[var(--oracle-teal)]">Restricted Regions</Link>
      </div>
    </div>
  );
}
