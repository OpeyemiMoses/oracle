import React from "react";
import { Panel } from "@oracle/ui";

export default function PrivacyPage() {
  return (
    <div className="space-y-5 max-w-3xl">
      <h1 className="font-display text-3xl font-bold">Privacy Policy</h1>
      <Panel>
        <p className="text-sm text-[var(--oracle-text-muted)] leading-relaxed">
          ORACLE minimizes personal data collection. We never request or store seed phrases or
          private keys. Public profiles and social trade disclosures are strictly opt-in.
        </p>
      </Panel>
    </div>
  );
}
