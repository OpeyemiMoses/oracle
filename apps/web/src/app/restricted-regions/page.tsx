import React from "react";
import { DisclosureBanner, Panel } from "@oracle/ui";

export default function RestrictedRegionsPage() {
  return (
    <div className="space-y-5 max-w-3xl">
      <h1 className="font-display text-3xl font-bold">Restricted Regions &amp; Eligibility</h1>
      <DisclosureBanner title="Jurisdictional Notice" tone="warn">
        Access to real-money prediction markets and perpetual futures may be restricted in certain
        jurisdictions. ORACLE v1 operates on Solana Devnet with test mUSDC and read-only Phoenix
        market data.
      </DisclosureBanner>
      <Panel>
        <p className="text-sm text-[var(--oracle-text-muted)] leading-relaxed">
          Users are responsible for complying with all applicable local laws and sanctions
          regulations before interacting with any on-chain financial protocol.
        </p>
      </Panel>
    </div>
  );
}
