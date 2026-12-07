"use client";

import React, { useState } from "react";
import { ShieldCheck, X, Zap } from "lucide-react";
import { useOracleWallet } from "./WalletProvider";

interface TapTradingModalProps {
  open: boolean;
  onClose: () => void;
}

export function TapTradingModal({ open, onClose }: TapTradingModalProps) {
  const { tapSession, armTapSession, revokeTapSession, isBurner } = useOracleWallet();
  const [perTap, setPerTap] = useState(String(tapSession?.perTapCapUsdc ?? 5));
  const [dailyCap, setDailyCap] = useState(String(tapSession?.dailyCapUsdc ?? 50));
  const [hours, setHours] = useState("4");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  if (!open) return null;

  const handleArm = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      await armTapSession({
        perTapCapUsdc: Number(perTap) || 5,
        dailyCapUsdc: Number(dailyCap) || 50,
        expiresInHours: Number(hours) || 4,
      });
      onClose();
    } catch (error) {
      setErr(error instanceof Error ? error.message : "Failed to arm tap-trading");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A0B0A]/45 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Tap-Trading Session Controls"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-3xl bg-white border border-[#0A0B0A]/14 p-6 shadow-[0_28px_60px_-24px_rgba(10,11,10,0.3)] space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-[#146C43]">
              <Zap className="w-3.5 h-3.5" /> AGENT BUYING KEY · DEVNET
            </div>
            <h2 className="text-lg font-semibold text-[#0A0B0A] mt-1">
              Limited Browser Buying Key
            </h2>
            <p className="text-xs text-[#5C615B] mt-0.5">
              Authorize a capped Devnet key for your trading agent. It can only place trades within
              your per-trade, daily, and expiry limits — and you can revoke it in one click.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-2 rounded-full bg-[#F5F4EE] text-[#0A0B0A]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {tapSession?.armed && (
          <div className="rounded-2xl bg-[#7BCB45]/12 border border-[#146C43]/25 p-3.5 text-xs font-mono space-y-1">
            <div className="flex items-center justify-between text-[#146C43] font-semibold">
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" /> SESSION ARMED
              </span>
              <span>{isBurner ? "DEVNET BURNER" : "CONNECTED WALLET"}</span>
            </div>
            <div className="text-[#0A0B0A]">
              Per-tap: {tapSession.perTapCapUsdc} mUSDC · Daily: {tapSession.spentTodayUsdc.toFixed(1)}/
              {tapSession.dailyCapUsdc} mUSDC
            </div>
            <div className="text-[#5C615B]">
              Expires: {new Date(tapSession.expiresAt).toLocaleString()}
            </div>
          </div>
        )}

        <form onSubmit={handleArm} className="space-y-3 text-xs">
          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="block text-[#5C615B] mb-1">Per Tap (mUSDC)</label>
              <input
                type="number"
                min="0.5"
                step="0.5"
                value={perTap}
                onChange={(e) => setPerTap(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#0A0B0A]/14 bg-[#F5F4EE] font-mono text-[#0A0B0A]"
                required
              />
            </div>
            <div>
              <label className="block text-[#5C615B] mb-1">Daily Cap</label>
              <input
                type="number"
                min="1"
                step="1"
                value={dailyCap}
                onChange={(e) => setDailyCap(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#0A0B0A]/14 bg-[#F5F4EE] font-mono text-[#0A0B0A]"
                required
              />
            </div>
            <div>
              <label className="block text-[#5C615B] mb-1">Expires (hrs)</label>
              <select
                value={hours}
                onChange={(e) => setHours(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#0A0B0A]/14 bg-[#F5F4EE] font-mono text-[#0A0B0A]"
              >
                <option value="1">1h</option>
                <option value="4">4h</option>
                <option value="12">12h</option>
                <option value="24">24h</option>
              </select>
            </div>
          </div>

          {err && <div className="text-xs font-mono text-[#B42318]">{err}</div>}

          <div className="flex gap-2 pt-1">
            <button
              type="submit"
              disabled={busy}
              className="flex-1 py-2.5 rounded-full bg-[#0A0B0A] text-[#F5F4EE] font-semibold hover:bg-[#1A1C1A] disabled:opacity-45"
            >
              {busy ? "Arming..." : tapSession?.armed ? "Update Session Caps" : "Arm Tap-Trading"}
            </button>
            {tapSession?.armed && (
              <button
                type="button"
                onClick={() => {
                  revokeTapSession();
                  onClose();
                }}
                className="px-4 py-2.5 rounded-full border border-[#B42318]/30 bg-[#F16B70]/12 text-[#B42318] font-semibold"
              >
                Revoke
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
