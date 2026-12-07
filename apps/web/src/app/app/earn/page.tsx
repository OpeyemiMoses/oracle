"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { DisclosureBanner, StatusBadge } from "@oracle/ui";
import { useOracleWallet } from "@/components/WalletProvider";
import { useToast } from "@/components/ToastProvider";
import { oracleApi } from "@/lib/api";
import { ReceiptCard } from "@/components/ReceiptCard";
import { AssetIcon } from "@/components/AssetIcon";
import { TableSkeleton } from "@/components/Skeleton";

interface PoolItem {
  poolId: string;
  marketId: string;
  marketTitle: string;
  collateralSymbol: string;
  liquidityMicro: string;
  lEff: number;
  feeBps: number;
  apy: null;
  apyDisclosure: string;
  closeAt: string;
}

interface UserLpPosition {
  marketAddress: string;
  marketTitle: string;
  sharesMicro: string;
  depositedUsdc: string;
  status: string;
  isXKey?: boolean;
  xHandle?: string | null;
  walletLabel?: string | null;
  isCreator?: boolean;
  tradeCount?: number;
  canWithdraw?: boolean;
}

export default function EarnPage() {
  const { activePublicKey, isConnected, signAndSendPreparedTx, setPendingTx } = useOracleWallet();
  const { toast } = useToast();
  const [pools, setPools] = useState<PoolItem[]>([]);
  const [myLp, setMyLp] = useState<UserLpPosition[]>([]);
  const [loadingMyLp, setLoadingMyLp] = useState(false);
  const [withdrawingAddr, setWithdrawingAddr] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [depositAmt, setDepositAmt] = useState("10");
  const [visibleCount, setVisibleCount] = useState(8);

  const loadPools = useCallback(async () => {
    try {
      const r = await fetch("/api/v1/earn/pools");
      const d = await r.json();
      setPools(d.pools ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadMyLp = useCallback(async () => {
    if (!activePublicKey) {
      setMyLp([]);
      return;
    }
    setLoadingMyLp(true);
    try {
      const r = await fetch(`/api/v1/earn/positions?wallet=${encodeURIComponent(activePublicKey)}`);
      const d = await r.json();
      setMyLp(d.positions ?? []);
    } catch {
      // Keep existing positions on transient error
    } finally {
      setLoadingMyLp(false);
    }
  }, [activePublicKey]);

  useEffect(() => {
    void loadPools();
  }, [loadPools]);

  useEffect(() => {
    void loadMyLp();
  }, [loadMyLp]);

  const handleDeposit = async (pool: PoolItem) => {
    if (!activePublicKey) return;
    try {
      const resp = await fetch("/api/v1/markets/liquidity/prepare", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          marketAddress: pool.poolId,
          walletPublicKey: activePublicKey,
          amountMicro: Math.floor(Number(depositAmt) * 1_000_000),
        }),
      });
      const bundle = await resp.json();
      if (!resp.ok) throw new Error(bundle?.error?.message ?? "Failed to prepare LP deposit");
      const sig = await signAndSendPreparedTx(bundle.transactionBase64);
      setPendingTx({
        signature: sig,
        status: "PENDING",
        label: `LP Deposit ${depositAmt} mUSDC into ${pool.marketTitle.slice(0, 28)}`,
      });
      await oracleApi
        .reconcileTransaction({
          signature: sig,
          walletPublicKey: activePublicKey,
          marketAddress: pool.poolId,
          actionType: "PREDICT_ADD_LP",
        })
        .catch(() => {});
      toast(`LP deposit confirmed (${sig.slice(0, 10)}...)`, { title: "Liquidity", tone: "success" });
      await Promise.all([loadPools(), loadMyLp()]);
    } catch (err) {
      toast(err instanceof Error ? err.message : "LP deposit cancelled", {
        title: "Liquidity",
        tone: "error",
      });
    }
  };

  const handleWithdraw = async (pos: UserLpPosition) => {
    if (!activePublicKey) return;
    if (pos.canWithdraw === false) {
      toast("Other traders have already staked in this market. Creator seed is locked until resolution.", {
        title: "Creator Seed Locked",
        tone: "error",
      });
      return;
    }
    setWithdrawingAddr(pos.marketAddress);
    try {
      let sig: string;
      if (pos.isXKey && pos.xHandle) {
        const resp = await fetch("/api/v1/x/withdraw-lp", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            ownerWallet: activePublicKey,
            handle: pos.xHandle,
            marketAddress: pos.marketAddress,
            sharesToBurnMicro: pos.sharesMicro,
          }),
        });
        const data = await resp.json();
        if (!resp.ok) throw new Error(data?.error?.message ?? "Failed to withdraw X Key LP");
        sig = data.signature;
      } else {
        const resp = await fetch("/api/v1/markets/liquidity/withdraw/prepare", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            marketAddress: pos.marketAddress,
            walletPublicKey: activePublicKey,
            sharesToBurnMicro: pos.sharesMicro,
          }),
        });
        const bundle = await resp.json();
        if (!resp.ok) throw new Error(bundle?.error?.message ?? "Failed to prepare LP withdraw");
        sig = await signAndSendPreparedTx(bundle.transactionBase64);
        await oracleApi
          .reconcileTransaction({
            signature: sig,
            walletPublicKey: activePublicKey,
            marketAddress: pos.marketAddress,
            actionType: "PREDICT_REMOVE_LP",
          })
          .catch(() => {});
      }
      setPendingTx({
        signature: sig,
        status: "PENDING",
        label: `Withdraw LP from ${pos.marketTitle.slice(0, 28)}`,
      });
      toast(`Liquidity withdrawn (${sig.slice(0, 10)}...)`, { title: "Liquidity", tone: "success" });
      await Promise.all([loadPools(), loadMyLp()]);
    } catch (err) {
      toast(err instanceof Error ? err.message : "LP withdraw cancelled", {
        title: "Liquidity",
        tone: "error",
      });
    } finally {
      setWithdrawingAddr(null);
    }
  };

  const parsedDeposit = Math.max(0, Number(depositAmt) || 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-3xl font-semibold tracking-[-0.03em] text-[#0A0B0A]">
              Earn &amp; Liquidity Pools
            </h1>
            <StatusBadge status="TESTNET" label="PREDICT DEVNET pm-AMM LP" />
          </div>
          <p className="text-xs text-[#5C615B] mt-1">
            Provide mUSDC liquidity directly into live PREDICT prediction market pools on Solana
            Devnet to earn a share of the 2% swap fee, or withdraw your LP shares anytime.
          </p>
        </div>
        <Link
          href="/app/markets/create"
          className="px-5 py-2.5 rounded-full text-xs font-semibold bg-[#0A0B0A] text-[#F5F4EE]"
        >
          + Create Devnet Market
        </Link>
      </div>

      {/* My Active Liquidity Positions */}
      {isConnected && (
        <ReceiptCard
          variant="dark"
          top={
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-mono text-[#A3E635] font-semibold">
                  MY LIQUIDITY POSITIONS ({myLp.length})
                </div>
                <button
                  type="button"
                  onClick={() => void loadMyLp()}
                  className="text-xs font-mono text-[#F5F4EE]/70 hover:text-[#F5F4EE] underline"
                >
                  Refresh
                </button>
              </div>
              {loadingMyLp ? (
                <TableSkeleton rows={2} cols={3} tone="dark" />
              ) : myLp.length === 0 ? (
                <p className="text-xs text-[#F5F4EE]/60">
                  No active LP positions found on-chain for this wallet yet.
                </p>
              ) : (
                <div className="space-y-2 text-xs font-mono">
                  {myLp.map((pos) => (
                    <div
                      key={pos.marketAddress}
                      className="p-3 rounded-xl bg-[#181B18] border border-[#F5F4EE]/12 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <AssetIcon asset={pos.marketTitle} size={22} />
                        <div>
                          <Link
                            href={`/markets/${pos.marketAddress}`}
                            className="font-sans font-semibold text-[#F5F4EE] underline"
                          >
                            {pos.marketTitle}
                          </Link>
                          <div className="text-[11px] text-[#F5F4EE]/60">
                            Deposited: {pos.depositedUsdc} mUSDC · LP Shares:{" "}
                            {(Number(pos.sharesMicro) / 1_000_000).toFixed(4)}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={withdrawingAddr === pos.marketAddress || pos.canWithdraw === false}
                        title={
                          pos.canWithdraw === false
                            ? "Other traders have staked — creator seed is locked until resolution"
                            : undefined
                        }
                        onClick={() => void handleWithdraw(pos)}
                        className="px-4 py-1.5 rounded-full bg-[#A3E635] text-[#0A0B0A] font-semibold disabled:opacity-45"
                      >
                        {pos.canWithdraw === false
                          ? "Locked (Staked)"
                          : withdrawingAddr === pos.marketAddress
                            ? "Withdrawing..."
                            : pos.isXKey
                              ? "Withdraw 100% (X Key)"
                              : "Withdraw 100%"}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          }
          bottom={
            <div className="text-[11px] font-mono text-[#F5F4EE]/60">
              Withdrawing burns your LP shares on-chain and returns your pool share + accrued residuals
            </div>
          }
        />
      )}

      <DisclosureBanner title="PREDICT pm-AMM Fee & Inventory Disclosure" tone="warn">
        pm-AMM liquidity providers earn from the 2% swap fee split and time-decaying liquidity
        (L_eff), exposed to inventory and outcome-resolution risk. ORACLE reports real pool
        reserves, fee tier, and your live pool share rather than inventing an APY.
      </DisclosureBanner>

      <ReceiptCard
        top={
          <div>
            <div className="flex items-center gap-3 mb-4 text-xs">
              <span className="text-[#5C615B] font-medium">Deposit amount (mUSDC):</span>
              <input
                type="number"
                min="1"
                value={depositAmt}
                onChange={(e) => setDepositAmt(e.target.value)}
                className="w-28 px-3 py-1.5 rounded-xl border border-[#0A0B0A]/14 bg-[#F5F4EE] text-[#0A0B0A] font-mono"
              />
            </div>

            {loading ? (
              <TableSkeleton rows={6} cols={5} />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs font-mono">
                  <thead className="text-left text-[#7B807A] border-b border-[#0A0B0A]/10">
                    <tr>
                      <th className="py-2 pr-3">Pool / Market</th>
                      <th className="py-2 pr-3">Reserves</th>
                      <th className="py-2 pr-3">Swap Fee</th>
                      <th className="py-2 pr-3">Est. Pool Share</th>
                      <th className="py-2">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pools.slice(0, visibleCount).map((p) => {
                      const reserves = Number(p.liquidityMicro) / 1_000_000;
                      const sharePct =
                        parsedDeposit > 0 && reserves + parsedDeposit > 0
                          ? (parsedDeposit / (reserves + parsedDeposit)) * 100
                          : 0;
                      return (
                        <tr
                          key={p.poolId}
                          className="border-b border-[#0A0B0A]/8 hover:bg-[#F5F4EE]"
                        >
                          <td className="py-2.5 pr-3">
                            <Link
                              href={`/markets/${p.poolId}`}
                              className="inline-flex items-center gap-2 underline text-[#0A0B0A] font-medium"
                            >
                              <AssetIcon asset={p.marketTitle} size={20} />
                              <span>{p.marketTitle}</span>
                            </Link>
                          </td>
                          <td className="py-2.5 pr-3 text-[#0A0B0A]">
                            {reserves.toFixed(2)} {p.collateralSymbol}
                          </td>
                          <td className="py-2.5 pr-3 text-[#457A1F] font-semibold">
                            {p.feeBps / 100}%
                          </td>
                          <td className="py-2.5 pr-3 text-[#5C615B]">{sharePct.toFixed(2)}%</td>
                          <td className="py-2.5">
                            <button
                              type="button"
                              disabled={!isConnected}
                              onClick={() => handleDeposit(p)}
                              className="px-3 py-1.5 rounded-full bg-[#0A0B0A] text-[#F5F4EE] disabled:opacity-35"
                            >
                              {isConnected ? `Deposit ${depositAmt} mUSDC` : "Connect Wallet"}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {pools.length > 8 && (
                  <div className="pt-4 flex justify-center">
                    <button
                      type="button"
                      onClick={() => setVisibleCount((v) => (v < pools.length ? v + 10 : 8))}
                      className="oracle-btn-secondary text-xs font-mono"
                    >
                      {visibleCount < pools.length
                        ? `Show More (${pools.length - visibleCount} remaining)`
                        : "Show Less"}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        }
        bottom={
          <div className="text-xs font-mono text-[#5C615B]">
            2% swap fee split 50% protocol DAO / 50% market creator · L_eff decays toward resolution
          </div>
        }
      />
    </div>
  );
}
