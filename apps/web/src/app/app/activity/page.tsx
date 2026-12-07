"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Check, Copy, ArrowUpRight } from "lucide-react";
import { StatusBadge } from "@oracle/ui";
import { useOracleWallet } from "@/components/WalletProvider";
import { useToast } from "@/components/ToastProvider";
import { ReceiptCard } from "@/components/ReceiptCard";
import { TableSkeleton } from "@/components/Skeleton";

interface ActivityPayload {
  auditLogs: Array<{
    id: string;
    actorType: string;
    actorId: string;
    action: string;
    resourceType: string;
    createdAt: string;
  }>;
  transactions: Array<{
    id: string;
    walletAddress: string;
    actionType: string;
    status: string;
    network: string;
    signature: string | null;
    createdAt: string;
  }>;
}

export default function ActivityPage() {
  const { activePublicKey } = useOracleWallet();
  const { toast } = useToast();
  const [data, setData] = useState<ActivityPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [onlyMine, setOnlyMine] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const resp = await fetch("/api/v1/activity");
      const json = await resp.json();
      setData(json);
    } catch {
      // Keep previous data
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const allTxs = data?.transactions ?? [];
  const filteredTxs =
    onlyMine && activePublicKey
      ? allTxs.filter((t) => t.walletAddress === activePublicKey)
      : allTxs;

  const copyText = (text: string, id: string, label: string) => {
    navigator.clipboard.writeText(text).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    toast(label, { title: "Copied", tone: "success" });
  };

  const copyAllLinks = () => {
    const lines = filteredTxs
      .filter((t) => t.signature)
      .map((t) => {
        const cluster = t.network === "devnet" ? "?cluster=devnet" : "";
        return `${t.actionType} (${t.network}): https://solscan.io/tx/${t.signature}${cluster}`;
      });
    if (lines.length === 0) return;
    copyText(lines.join("\n"), "ALL", `Copied ${lines.length} Solscan link(s)!`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-3xl font-semibold tracking-[-0.03em] text-[#0A0B0A]">
              Activity &amp; Transaction Hashes
            </h1>
            <StatusBadge status="INDEXED" label="ON-CHAIN RECEIPT LEDGER" />
          </div>
          <p className="text-xs text-[#5C615B] mt-1">
            All reconciled Solana transactions with 1-click hash copying and Solscan verification.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {activePublicKey && (
            <button
              type="button"
              onClick={() => setOnlyMine((v) => !v)}
              className="oracle-btn-secondary text-xs font-mono"
            >
              {onlyMine ? "Showing: My Wallet" : "Showing: All Wallets"}
            </button>
          )}
          {filteredTxs.some((t) => t.signature) && (
            <button
              type="button"
              onClick={copyAllLinks}
              className="px-4 py-2 rounded-full bg-[#0A0B0A] text-[#F5F4EE] text-xs font-semibold"
            >
              Copy All Solscan Links
            </button>
          )}
          <button
            type="button"
            onClick={() => void load()}
            className="oracle-btn-secondary text-xs font-mono"
          >
            Refresh
          </button>
        </div>
      </div>

      <ReceiptCard
        top={
          <div>
            <h2 className="text-sm font-semibold text-[#0A0B0A] mb-3">
              Transactions ({filteredTxs.length})
            </h2>
            {loading ? (
              <TableSkeleton rows={4} cols={3} />
            ) : filteredTxs.length === 0 ? (
              <p className="text-xs text-[#5C615B]">
                No transactions recorded yet for this view.
              </p>
            ) : (
              <div className="space-y-2 text-xs font-mono">
                {filteredTxs.map((t) => {
                  const cluster = t.network === "devnet" ? "?cluster=devnet" : "";
                  const solscanUrl = t.signature
                    ? `https://solscan.io/tx/${t.signature}${cluster}`
                    : null;
                  return (
                    <div
                      key={t.id}
                      className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-[#F5F4EE] border border-[#0A0B0A]/8"
                    >
                      <div className="space-y-0.5">
                        <div className="text-[#0A0B0A] font-semibold">
                          <span
                            className={
                              t.status === "CONFIRMED"
                                ? "text-[#146C43]"
                                : t.status === "FAILED"
                                  ? "text-[#B42318]"
                                  : "text-[#0B7A70]"
                            }
                          >
                            [{t.status}]
                          </span>{" "}
                          {t.actionType} ({t.network})
                        </div>
                        <div className="text-[11px] text-[#7B807A]">
                          {new Date(t.createdAt).toLocaleString()}
                        </div>
                      </div>

                      {t.signature && solscanUrl && (
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            title="Copy transaction hash"
                            onClick={() => copyText(t.signature!, t.id, "Transaction hash copied!")}
                            className="inline-flex items-center gap-1.5 text-[#0A0B0A] hover:text-[#146C43]"
                          >
                            <span>
                              {t.signature.slice(0, 8)}...{t.signature.slice(-6)}
                            </span>
                            {copiedId === t.id ? (
                              <Check className="w-3.5 h-3.5 text-[#146C43]" />
                            ) : (
                              <Copy className="w-3.5 h-3.5 text-[#5C615B]" />
                            )}
                          </button>
                          <a
                            href={solscanUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-0.5 text-[#0B7A70] hover:underline"
                          >
                            <span>Solscan</span>
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </a>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        }
        bottom={<div className="text-xs font-mono text-[#5C615B]">Authoritative Solana signature ledger</div>}
      />

      <ReceiptCard
        top={
          <div>
            <h2 className="text-sm font-semibold text-[#0A0B0A] mb-3">
              Security &amp; Action Audit Log
            </h2>
            {loading ? (
              <TableSkeleton rows={3} cols={2} />
            ) : !data || data.auditLogs.length === 0 ? (
              <p className="text-xs text-[#5C615B]">No audit events recorded yet.</p>
            ) : (
              <div className="space-y-2 text-xs font-mono">
                {data.auditLogs.slice(0, 15).map((a) => (
                  <div
                    key={a.id}
                    className="flex flex-wrap justify-between gap-2 p-2.5 rounded-xl bg-[#F5F4EE] border border-[#0A0B0A]/8"
                  >
                    <span className="text-[#0A0B0A]">
                      {a.action} · {a.resourceType} ({a.actorType})
                    </span>
                    <span className="text-[#7B807A]">{new Date(a.createdAt).toLocaleString()}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        }
        bottom={<div className="text-xs font-mono text-[#5C615B]">Append-only PostgreSQL AuditLog</div>}
      />
    </div>
  );
}
