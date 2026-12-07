import React from "react";
import { DisclosureBanner, Panel } from "@oracle/ui";

export default function RiskDisclosuresPage() {
  return (
    <div className="space-y-5 max-w-3xl">
      <h1 className="font-display text-3xl font-bold">Risk Disclosures</h1>
      <DisclosureBanner title="Not Financial Advice" tone="danger">
        ORACLE provides market discovery, informational AI research, and non-custodial transaction
        preparation tools. Nothing on ORACLE constitutes financial, investment, or legal advice.
      </DisclosureBanner>
      <Panel>
        <ul className="list-disc pl-5 space-y-2 text-sm text-[var(--oracle-text-muted)]">
          <li>Prediction markets and perpetual futures carry risk of total capital loss.</li>
          <li>PREDICT pm-AMM uses centralized creator resolution and has no third-party security audit.</li>
          <li>AI-generated research may be incomplete or incorrect; always inspect linked sources.</li>
          <li>Testnet (Devnet mUSDC) and simulated games/paper trading have zero real monetary value.</li>
        </ul>
      </Panel>
    </div>
  );
}
