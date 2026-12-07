"use client";

import React, { useEffect, useState } from "react";
import { StatusBadge } from "@oracle/ui";
import { ReceiptCard } from "@/components/ReceiptCard";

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
  const [data, setData] = useState<ActivityPayload | null>(null);

  useEffect(() => {
    fetch("/api/v1/activity")
      .then((r) => r.json())
      .then(setData)
      .catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2.5">
          <h1 className="text-3xl font-semibold tracking-[-0.03em] text-[#0A0B0A]">
            Activity &amp; Audit Trail
          </h1>
          <StatusBadge status="INDEXED" label="APPEND-ONLY AUDIT LOG" />
        </div>
        <p className="text-xs text-[#5C615B] mt-1">
          Transparent record of wallet verifications, reconciled transactions, and sensitive actions.
        </p>
      </div>

      <ReceiptCard
        top={
          <div>
            <h2 className="text-sm font-semibold text-[#0A0B0A] mb-3">Recent Transactions</h2>
            {!data || data.transactions.length === 0 ? (
              <p className="text-xs text-[#5C615B]">No transactions recorded yet.</p>
            ) : (
              <div className="space-y-2 text-xs font-mono">
                {data.transactions.map((t) => (
                  <div
                    key={t.id}
                    className="flex flex-wrap justify-between gap-2 p-2.5 rounded-xl bg-[#F5F4EE] border border-[#0A0B0A]/8"
                  >
                    <span className="text-[#0A0B0A]">
                      [{t.status}] {t.actionType} ({t.network})
                    </span>
                    <span className="text-[#7B807A]">{new Date(t.createdAt).toLocaleString()}</span>
                  </div>
                ))}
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
            {!data || data.auditLogs.length === 0 ? (
              <p className="text-xs text-[#5C615B]">No audit events recorded yet.</p>
            ) : (
              <div className="space-y-2 text-xs font-mono">
                {data.auditLogs.map((a) => (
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
