"use client";

import React from "react";
import { Panel, StatusBadge } from "@oracle/ui";
import { OracleMascot } from "@/components/OracleMascot";

export default function NotificationsPage() {
  return (
    <div className="space-y-5 max-w-3xl">
      <div className="flex items-center gap-2">
        <h1 className="font-display text-2xl font-bold">Notifications</h1>
        <StatusBadge status="LIVE" label="IN-APP FIRST" />
      </div>
      <Panel>
        <div className="flex flex-col sm:flex-row items-center gap-5 py-4">
          <OracleMascot state="idle" size={88} />
          <div className="space-y-1 text-center sm:text-left">
            <div className="text-sm font-semibold text-white">All caught up</div>
            <p className="text-xs text-[var(--oracle-text-muted)]">
              Transaction confirmations, agent risk blocks, and market resolution alerts will appear
              here automatically.
            </p>
          </div>
        </div>
      </Panel>
    </div>
  );
}
