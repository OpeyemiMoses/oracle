"use client";

import React, { useCallback, useEffect, useState } from "react";
import { ShieldCheck, X, Zap } from "lucide-react";
import { oracleApi } from "@/lib/api";
import { useOracleWallet } from "./WalletProvider";
import { useToast } from "./ToastProvider";

interface TapTradingModalProps {
  open: boolean;
  onClose: () => void;
}

export function TapTradingModal({ open, onClose }: TapTradingModalProps) {
  const { activePublicKey, tapSession, armTapSession, revokeTapSession, isBurner } =
    useOracleWallet();
  const { toast } = useToast();
  const [perTap, setPerTap] = useState(String(tapSession?.perTapCapUsdc ?? 5));
  const [dailyCap, setDailyCap] = useState(String(tapSession?.dailyCapUsdc ?? 50));
  const [hours, setHours] = useState("4");
  const [busy, setBusy] = useState(false);
  const [funding, setFunding] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [balances, setBalances] = useState<{ sol: string; musdc: string } | null>(null);

  const loadBalances = useCallback(async () => {
    if (!activePublicKey) return;
    try {
      const summary = await oracleApi.getPortfolioSummary(activePublicKey);
      setBalances({
        sol: summary.balances.solHuman,
        musdc: summary.balances.collateralHuman,
      });
    } catch {
      setBalances(null);
    }
  }, [activePublicKey]);

  useEffect(() => {
    if (open && activePublicKey) {
      loadBalances();
    }
  }, [open, activePublicKey, loadBalances]);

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
      toast("Agent Buying Key armed within your caps.", { title: "Buying Key", tone: "success" });
      onClose();
    } catch (error) {
      setErr(error instanceof Error ? error.message : "Failed to arm buying key");
    } finally {
      setBusy(false);
    }
  };

  const handleFundKey = async () => {
    if (!activePublicKey) return;
    setFunding(true);
    try {
      const res = await oracleApi.requestFaucet(activePublicKey);
      toast(`Funded ${res.amount ?? 1000} mUSDC to Agent Buying Key`, {
        title: "Funded",
        tone: "success",
      });
      await loadBalances();
    } catch (error) {
      toast(error instanceof Error ? error.message : "Faucet rate-limited", {
        title: "Faucet",
        tone: "error",
      });
    } finally {
      setFunding(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A0B0A]/45 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Limited Agent Buying Key"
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
              Fund &amp; Cap Your Agent Key
            </h2>
            <p className="text-xs text-[#5C615B] mt-0.5">
              Agents trade only from this capped Devnet key — never from your main wallet. Fund it
              with SOL + mUSDC and revoke anytime.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="oracle-btn-secondary p-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Live Buying Key Address & Funding Status */}
        {activePublicKey && (
          <div className="rounded-2xl bg-[#F5F4EE] border border-[#0A0B0A]/10 p-3.5 text-xs font-mono space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[#7B807A]">KEY ADDRESS ({isBurner ? "BURNER" : "WALLET"})</span>
              <span className="text-[#0A0B0A]">
                {activePublicKey.slice(0, 6)}…{activePublicKey.slice(-6)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#7B807A]">LIVE BALANCE</span>
              <span className="text-[#146C43] font-semibold">
                {balances ? `${balances.musdc} mUSDC · ${balances.sol} SOL` : "Checking..."}
              </span>
            </div>
            <div className="pt-1 flex justify-end">
              <button
                type="button"
                disabled={funding}
                onClick={handleFundKey}
                className="oracle-btn-secondary text-[11.5px] font-mono text-[#0B7A70]"
              >
                {funding ? "Funding..." : "Fund Key via Devnet Faucet →"}
              </button>
            </div>
          </div>
        )}

        {tapSession?.armed && (
          <div className="rounded-2xl bg-[#7BCB45]/12 border border-[#146C43]/25 p-3.5 text-xs font-mono space-y-1">
            <div className="flex items-center justify-between text-[#146C43] font-semibold">
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" /> KEY ARMED
              </span>
              <span>
                {tapSession.spentTodayUsdc.toFixed(1)}/{tapSession.dailyCapUsdc} mUSDC today
              </span>
            </div>
            <div className="text-[#5C615B]">
              Per-trade cap: {tapSession.perTapCapUsdc} mUSDC · Expires{" "}
              {new Date(tapSession.expiresAt).toLocaleTimeString()}
            </div>
          </div>
        )}

        <form onSubmit={handleArm} className="space-y-3 text-xs">
          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="block text-[#5C615B] mb-1">Per Trade (mUSDC)</label>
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

          <div className="flex items-center gap-3 pt-1">
            <button
              type="submit"
              disabled={busy}
              className="flex-1 py-2.5 rounded-full bg-[#0A0B0A] text-[#F5F4EE] font-semibold hover:bg-[#1A1C1A] disabled:opacity-45"
            >
              {busy ? "Arming..." : tapSession?.armed ? "Update Key Caps" : "Arm Agent Buying Key"}
            </button>
            {tapSession?.armed && (
              <button
                type="button"
                onClick={() => {
                  revokeTapSession();
                  onClose();
                }}
                className="oracle-btn-secondary text-xs text-[#B42318]"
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
