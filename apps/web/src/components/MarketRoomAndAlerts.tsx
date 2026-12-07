"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Bell, MessageSquare, Trash2 } from "lucide-react";
import { useOracleWallet } from "./WalletProvider";
import { ReceiptCard } from "./ReceiptCard";

interface RoomMessage {
  id: string;
  authorName: string;
  title: string;
  body: string;
  createdAt: string;
}

interface LocalPriceAlert {
  id: string;
  marketAddress: string;
  condition: "ABOVE" | "BELOW";
  thresholdPct: number;
  createdAt: string;
}

const ALERTS_STORAGE_KEY = "oracle_local_price_alerts_v1";

export function MarketRoomAndAlerts({
  marketAddress,
  currentYesPct,
}: {
  marketAddress: string;
  currentYesPct: number;
}) {
  const { activePublicKey, isConnected } = useOracleWallet();
  const [tab, setTab] = useState<"room" | "alerts">("room");

  // Room state
  const [messages, setMessages] = useState<RoomMessage[]>([]);
  const [body, setBody] = useState("");
  const [stance, setStance] = useState<"YES" | "NO" | "NEUTRAL">("YES");
  const [posting, setPosting] = useState(false);

  // Browser-local alerts state
  const [alerts, setAlerts] = useState<LocalPriceAlert[]>([]);
  const [condition, setCondition] = useState<"ABOVE" | "BELOW">("ABOVE");
  const [thresholdPct, setThresholdPct] = useState("65");

  const loadRoom = useCallback(async () => {
    try {
      const resp = await fetch(`/api/v1/markets/${encodeURIComponent(marketAddress)}/room`);
      if (!resp.ok) return;
      const data = await resp.json();
      setMessages(data.items ?? []);
    } catch {
      // Non-fatal
    }
  }, [marketAddress]);

  useEffect(() => {
    loadRoom();
  }, [loadRoom]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem(ALERTS_STORAGE_KEY);
      if (raw) {
        const all = JSON.parse(raw) as LocalPriceAlert[];
        setAlerts(all.filter((a) => a.marketAddress === marketAddress));
      }
    } catch {
      // ignore
    }
  }, [marketAddress]);

  const saveAlerts = (nextForMarket: LocalPriceAlert[]) => {
    setAlerts(nextForMarket);
    if (typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem(ALERTS_STORAGE_KEY);
      const all = raw ? (JSON.parse(raw) as LocalPriceAlert[]) : [];
      const others = all.filter((a) => a.marketAddress !== marketAddress);
      window.localStorage.setItem(ALERTS_STORAGE_KEY, JSON.stringify([...others, ...nextForMarket]));
    } catch {
      // ignore
    }
  };

  const handlePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!body.trim()) return;
    setPosting(true);
    try {
      const resp = await fetch(`/api/v1/markets/${encodeURIComponent(marketAddress)}/room`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          wallet: activePublicKey ?? undefined,
          body: body.trim(),
          stance,
        }),
      });
      if (resp.ok) {
        setBody("");
        await loadRoom();
      }
    } finally {
      setPosting(false);
    }
  };

  const handleAddAlert = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Math.max(1, Math.min(99, Number(thresholdPct) || 50));
    const item: LocalPriceAlert = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      marketAddress,
      condition,
      thresholdPct: num,
      createdAt: new Date().toISOString(),
    };
    saveAlerts([item, ...alerts]);
  };

  const triggeredAlerts = alerts.filter((a) =>
    a.condition === "ABOVE" ? currentYesPct >= a.thresholdPct : currentYesPct <= a.thresholdPct,
  );

  return (
    <ReceiptCard
      top={
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-full border border-[#0A0B0A]/12 bg-[#F5F4EE] p-1 text-xs font-medium">
              <button
                type="button"
                onClick={() => setTab("room")}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full transition-colors ${
                  tab === "room" ? "bg-[#0A0B0A] text-[#F5F4EE]" : "text-[#5C615B]"
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                Market Room ({messages.length})
              </button>
              <button
                type="button"
                onClick={() => setTab("alerts")}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full transition-colors ${
                  tab === "alerts" ? "bg-[#0A0B0A] text-[#F5F4EE]" : "text-[#5C615B]"
                }`}
              >
                <Bell className="w-3.5 h-3.5" />
                Price Alerts ({alerts.length})
              </button>
            </div>
            {triggeredAlerts.length > 0 && (
              <span className="px-2.5 py-1 rounded-full bg-[#A3E635] text-[#0A0B0A] text-[11px] font-mono font-bold">
                {triggeredAlerts.length} ALERT TRIGGERED
              </span>
            )}
          </div>

          {tab === "room" ? (
            <div className="space-y-3">
              <form onSubmit={handlePost} className="space-y-2.5">
                <div className="flex items-center gap-2 text-xs">
                  {(["YES", "NO", "NEUTRAL"] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setStance(s)}
                      className={`px-3 py-1 rounded-full font-mono text-[11px] font-semibold border ${
                        stance === s
                          ? s === "YES"
                            ? "bg-[#146C43] text-white border-[#146C43]"
                            : s === "NO"
                              ? "bg-[#B42318] text-white border-[#B42318]"
                              : "bg-[#0A0B0A] text-white border-[#0A0B0A]"
                          : "bg-[#F5F4EE] text-[#5C615B] border-[#0A0B0A]/12"
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                  <span className="text-[11px] font-mono text-[#7B807A] ml-auto">
                    {isConnected && activePublicKey
                      ? `Posting as ${activePublicKey.slice(0, 4)}…${activePublicKey.slice(-4)}`
                      : "Posting as Mainnet Guest"}
                  </span>
                </div>
                <div className="flex gap-2">
                  <input
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    placeholder="Share catalyst, orderflow note, or resolution check..."
                    className="flex-1 px-3.5 py-2 rounded-xl border border-[#0A0B0A]/14 bg-[#F5F4EE] text-xs text-[#0A0B0A]"
                    required
                  />
                  <button
                    type="submit"
                    disabled={posting}
                    className="px-4 py-2 rounded-full bg-[#0A0B0A] text-[#F5F4EE] text-xs font-semibold shrink-0 disabled:opacity-45"
                  >
                    {posting ? "Sending..." : "Post"}
                  </button>
                </div>
              </form>

              {messages.length === 0 ? (
                <p className="text-xs text-[#7B807A]">
                  No notes in this Market Room yet. Start the discussion above.
                </p>
              ) : (
                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  {messages.map((m) => (
                    <div
                      key={m.id}
                      className="p-3 rounded-xl bg-[#F5F4EE] border border-[#0A0B0A]/8 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between font-mono text-[10.5px] text-[#7B807A]">
                        <span className="font-semibold text-[#0A0B0A]">
                          {m.authorName} · {m.title}
                        </span>
                        <span>{new Date(m.createdAt).toLocaleTimeString()}</span>
                      </div>
                      <p className="text-[#0A0B0A] leading-relaxed">{m.body}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-3 text-xs">
              <form onSubmit={handleAddAlert} className="flex flex-wrap items-center gap-2">
                <span className="text-[#5C615B]">Alert when YES is</span>
                <select
                  value={condition}
                  onChange={(e) => setCondition(e.target.value as "ABOVE" | "BELOW")}
                  className="px-3 py-1.5 rounded-xl border border-[#0A0B0A]/14 bg-[#F5F4EE] font-mono text-[#0A0B0A]"
                >
                  <option value="ABOVE">≥ (At or Above)</option>
                  <option value="BELOW">≤ (At or Below)</option>
                </select>
                <input
                  type="number"
                  min={1}
                  max={99}
                  value={thresholdPct}
                  onChange={(e) => setThresholdPct(e.target.value)}
                  className="w-20 px-3 py-1.5 rounded-xl border border-[#0A0B0A]/14 bg-[#F5F4EE] font-mono text-[#0A0B0A]"
                />
                <span className="font-mono text-[#5C615B]">%</span>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-full bg-[#0A0B0A] text-[#F5F4EE] font-semibold"
                >
                  Save Local Alert
                </button>
              </form>

              {alerts.length === 0 ? (
                <p className="text-[#7B807A]">
                  No browser-local alerts set for this market. Current YES: {currentYesPct.toFixed(1)}%.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {alerts.map((a) => {
                    const hit =
                      a.condition === "ABOVE"
                        ? currentYesPct >= a.thresholdPct
                        : currentYesPct <= a.thresholdPct;
                    return (
                      <div
                        key={a.id}
                        className={`p-2.5 rounded-xl border font-mono flex items-center justify-between ${
                          hit
                            ? "bg-[#7BCB45]/15 border-[#146C43]/35 text-[#146C43]"
                            : "bg-[#F5F4EE] border-[#0A0B0A]/8 text-[#0A0B0A]"
                        }`}
                      >
                        <span>
                          YES {a.condition === "ABOVE" ? "≥" : "≤"} {a.thresholdPct}%{" "}
                          {hit ? "· TRIGGERED" : `· Watching (now ${currentYesPct.toFixed(1)}%)`}
                        </span>
                        <button
                          type="button"
                          onClick={() => saveAlerts(alerts.filter((x) => x.id !== a.id))}
                          aria-label="Delete alert"
                          className="p-1 hover:text-[#B42318]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      }
      bottom={
        <div className="text-[11px] font-mono text-[#7B807A]">
          Rooms persist in PostgreSQL · Price alerts stay private in your browser
        </div>
      }
    />
  );
}
