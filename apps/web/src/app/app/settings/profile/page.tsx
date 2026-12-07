"use client";

import React, { useState } from "react";
import { Panel, StatusBadge } from "@oracle/ui";
import { useOracleWallet } from "@/components/WalletProvider";

export default function SettingsProfilePage() {
  const { activePublicKey, network, isBurner, isAuthenticated, authenticateWalletSession } =
    useOracleWallet();
  const [visibility, setVisibility] = useState("PRIVATE");
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  return (
    <div className="space-y-5 max-w-3xl">
      <div>
        <div className="flex items-center gap-2">
          <h1 className="font-display text-2xl font-bold">Settings</h1>
          <StatusBadge status="TESTNET" label={network.toUpperCase()} />
        </div>
        <p className="text-xs text-[var(--oracle-text-muted)] mt-1">
          Manage profile visibility, connected Solana wallets, and session verification.
        </p>
      </div>

      <Panel>
        <h2 className="text-sm font-semibold mb-3">Connected Wallet &amp; Security</h2>
        <div className="space-y-2 text-xs font-mono">
          <div>
            Active Wallet:{" "}
            <span className="text-[var(--oracle-teal)]">
              {activePublicKey ?? "Not connected"}
            </span>
          </div>
          <div>Type: {isBurner ? "Devnet Burner (localStorage)" : "Solana Wallet Standard"}</div>
          <div>Session Verified: {isAuthenticated ? "Yes (ed25519)" : "Not yet signed"}</div>
        </div>
        {activePublicKey && !isAuthenticated && (
          <button
            type="button"
            onClick={() =>
              authenticateWalletSession()
                .then(() => setSavedMsg("Wallet ownership verified."))
                .catch((e) => setSavedMsg(e instanceof Error ? e.message : "Verification failed"))
            }
            className="mt-3 px-4 py-2 rounded-xl text-xs font-semibold text-[#0B0D12]"
            style={{ background: "var(--oracle-green-gradient)" }}
          >
            Sign Nonce to Verify Wallet Ownership
          </button>
        )}
      </Panel>

      <Panel>
        <h2 className="text-sm font-semibold mb-3">Privacy &amp; Profile Visibility</h2>
        <select
          value={visibility}
          onChange={(e) => {
            setVisibility(e.target.value);
            setSavedMsg(`Profile visibility set to ${e.target.value} (opt-in social disclosure).`);
          }}
          className="px-3 py-2 text-xs font-mono rounded-xl border bg-[var(--oracle-bg)] border-[var(--oracle-border)]"
        >
          <option value="PRIVATE">PRIVATE (Default — wallet activity hidden)</option>
          <option value="PUBLIC">PUBLIC (Opt-in community profile)</option>
        </select>
        {savedMsg && <p className="text-xs font-mono text-[var(--oracle-bright-green)] mt-2">{savedMsg}</p>}
      </Panel>
    </div>
  );
}
