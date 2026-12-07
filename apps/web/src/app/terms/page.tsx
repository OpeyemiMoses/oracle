import React from "react";
import { Panel } from "@oracle/ui";

export default function TermsPage() {
  return (
    <div className="space-y-5 max-w-3xl">
      <h1 className="font-display text-3xl font-bold">Terms of Service</h1>
      <Panel>
        <p className="text-sm text-[var(--oracle-text-muted)] leading-relaxed">
          ORACLE is a non-custodial Solana trading interface. You retain full custody and
          responsibility for your wallet keys and every transaction you sign. Automated agents
          operate strictly within user-configured limits and default to paper trading.
        </p>
      </Panel>
    </div>
  );
}
