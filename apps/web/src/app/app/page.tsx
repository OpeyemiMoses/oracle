"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { DisclosureBanner, StatusBadge } from "@oracle/ui";
import { oracleApi, type PortfolioSummaryResponse } from "@/lib/api";
import { useOracleWallet } from "@/components/WalletProvider";
import { useToast } from "@/components/ToastProvider";
import { ReceiptCard } from "@/components/ReceiptCard";
import { OracleMascot } from "@/components/OracleMascot";

export default function AppOverviewPage() {
  const {
    activePublicKey,
    isConnected,
    isAuthenticated,
    authenticateWalletSession,
    signAndSendPreparedTx,
    setPendingTx,
  } = useOracleWallet();
  const { toast } = useToast();
  const [claimingMarket, setClaimingMarket] = useState<string | null>(null);

  const [portfolio, setPortfolio] = useState<PortfolioSummaryResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const loadPortfolio = useCallback(async () => {
    if (!activePublicKey) {
      setPortfolio(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await oracleApi.getPortfolioSummary(activePublicKey);
      setPortfolio(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load on-chain portfolio");
    } finally {
      setLoading(false);
    }
  }, [activePublicKey]);

  useEffect(() => {
    loadPortfolio();
  }, [loadPortfolio]);

  const handleFaucet = async () => {
    if (!activePublicKey) return;
    setStatusMsg("Requesting devnet mUSDC + SOL drip...");
    try {
      const res = await oracleApi.requestFaucet(activePublicKey);
      setStatusMsg(`Received ${res.amount ?? 1000} mUSDC${res.sol ? ` + ${res.sol} SOL` : ""}.`);
      await loadPortfolio();
    } catch (e) {
      setStatusMsg(e instanceof Error ? e.message : "Faucet failed");
    }
  };

  const handleVerifySession = async () => {
    setStatusMsg("Requesting wallet signature for session verification...");
    try {
      await authenticateWalletSession();
      setStatusMsg("Wallet ownership verified and session created.");
    } catch (e) {
      setStatusMsg(e instanceof Error ? e.message : "Signature verification failed");
    }
  };

  const handleClaimWinnings = async (marketAddress: string, marketTitle: string) => {
    if (!activePublicKey) return;
    setClaimingMarket(marketAddress);
    try {
      const resp = await fetch("/api/v1/markets/claim/prepare", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ marketAddress, walletPublicKey: activePublicKey }),
      });
      const bundle = await resp.json();
      if (!resp.ok) throw new Error(bundle?.error?.message ?? "Failed to prepare claim tx");
      const sig = await signAndSendPreparedTx(bundle.transactionBase64);
      setPendingTx({
        signature: sig,
        status: "PENDING",
        label: `Claim Winnings: ${marketTitle.slice(0, 28)}`,
      });
      toast(`Claim submitted (${sig.slice(0, 10)}...)`, { title: "Claim Winnings", tone: "success" });
      await loadPortfolio();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Claim transaction cancelled", {
        title: "Claim Winnings",
        tone: "error",
      });
    } finally {
      setClaimingMarket(null);
    }
  };

  const handleRedeemPair = async (
    marketAddress: string,
    marketTitle: string,
    pairMicro: string,
  ) => {
    if (!activePublicKey) return;
    setClaimingMarket(marketAddress);
    try {
      const resp = await fetch("/api/v1/markets/redeem-pair/prepare", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          marketAddress,
          walletPublicKey: activePublicKey,
          amountMicro: pairMicro,
        }),
      });
      const bundle = await resp.json();
      if (!resp.ok) throw new Error(bundle?.error?.message ?? "Failed to prepare redeem pair tx");
      const sig = await signAndSendPreparedTx(bundle.transactionBase64);
      setPendingTx({
        signature: sig,
        status: "PENDING",
        label: `Redeem Pair to mUSDC: ${marketTitle.slice(0, 26)}`,
      });
      await oracleApi
        .reconcileTransaction({
          signature: sig,
          walletPublicKey: activePublicKey,
          marketAddress,
          actionType: "PREDICT_CLAIM",
        })
        .catch(() => {});
      toast(`Redeemed YES+NO pair to mUSDC (${sig.slice(0, 10)}...)`, {
        title: "Redeemed",
        tone: "success",
      });
      await loadPortfolio();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Redeem pair cancelled", {
        title: "Redeem Pair",
        tone: "error",
      });
    } finally {
      setClaimingMarket(null);
    }
  };

  const handleManageXPosition = async (
    handle: string,
    marketAddress: string,
    action: "SELL_YES" | "SELL_NO" | "CLAIM" | "REDEEM_PAIR",
    amountMicro?: string,
  ) => {
    if (!activePublicKey) return;
    setClaimingMarket(`${marketAddress}-${action}`);
    try {
      const resp = await fetch("/api/v1/x/manage-position", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          ownerWallet: activePublicKey,
          handle,
          marketAddress,
          action,
          amountMicro,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data?.error?.message ?? "Failed to execute Buying Key action");
      setPendingTx({
        signature: data.signature,
        status: data.status ?? "CONFIRMED",
        label: `${action.replace("_", " ")} via ${handle} Buying Key`,
        explorerUrl: data.explorerUrl,
      });
      toast(`${action.replace("_", " ")} confirmed (${String(data.signature).slice(0, 10)}...)`, {
        title: `${handle} Key`,
        tone: "success",
      });
      await loadPortfolio();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Buying Key action failed", {
        title: "X Buying Key",
        tone: "error",
      });
    } finally {
      setClaimingMarket(null);
    }
  };

  if (!isConnected) {
    return (
      <div className="space-y-6 max-w-3xl">
        <h1 className="text-3xl font-semibold tracking-[-0.03em] text-[#0A0B0A]">
          Unified Portfolio
        </h1>
        <ReceiptCard
          top={
            <div className="flex flex-col sm:flex-row items-center gap-6 py-2">
              <OracleMascot state="curious" size={104} />
              <div className="space-y-2 text-center sm:text-left">
                <div className="text-lg font-semibold text-[#0A0B0A]">Connect a Solana Wallet</div>
                <p className="text-sm text-[#5C615B] leading-relaxed">
                  Connect your Solana Devnet wallet in the navigation bar to view real on-chain
                  balances and reconciled PREDICT positions. ORACLE never displays fabricated
                  zero-value accounts.
                </p>
              </div>
            </div>
          }
          bottom={
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-mono text-[#5C615B]">Non-custodial · Devnet mUSDC</span>
            </div>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-3xl font-semibold tracking-[-0.03em] text-[#0A0B0A]">
              Unified Portfolio
            </h1>
            <StatusBadge status="TESTNET" label="DEVNET ON-CHAIN" />
          </div>
          <p className="text-xs font-mono text-[#5C615B] mt-1">
            Wallet: {activePublicKey}
            {portfolio ? ` · Reconciled ${new Date(portfolio.observedAt).toLocaleTimeString()}` : ""}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          {!isAuthenticated && (
            <button
              type="button"
              onClick={handleVerifySession}
              className="oracle-btn-secondary text-xs"
            >
              Verify Wallet Session
            </button>
          )}
          <button
            type="button"
            onClick={handleFaucet}
            className="px-4 py-2 text-xs font-medium rounded-full bg-[#0A0B0A] text-[#F5F4EE]"
          >
            Faucet: +1,000 mUSDC
          </button>
          <button
            type="button"
            onClick={loadPortfolio}
            disabled={loading}
            className="oracle-btn-secondary text-xs"
          >
            {loading ? "Syncing..." : "Reconcile Chain"}
          </button>
        </div>
      </div>

      {statusMsg && <DisclosureBanner title="Status" tone="info">{statusMsg}</DisclosureBanner>}
      {error && <DisclosureBanner title="Reconciliation Error" tone="danger">{error}</DisclosureBanner>}

      {portfolio && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <ReceiptCard
              top={
                <div>
                  <div className="text-xs text-[#5C615B]">Devnet mUSDC Collateral</div>
                  <div className="text-3xl font-mono font-semibold text-[#0A0B0A] mt-2">
                    {portfolio.balances.collateralHuman}
                  </div>
                </div>
              }
              bottom={<div className="text-xs font-mono text-[#146C43]">SPL Token · 6 decimals</div>}
            />
            <ReceiptCard
              top={
                <div>
                  <div className="text-xs text-[#5C615B]">Devnet SOL (Gas &amp; Rent)</div>
                  <div className="text-3xl font-mono font-semibold text-[#0A0B0A] mt-2">
                    {portfolio.balances.solHuman} SOL
                  </div>
                </div>
              }
              bottom={<div className="text-xs font-mono text-[#5C615B]">Reported separately (unpriced)</div>}
            />
            <ReceiptCard
              variant="dark"
              top={
                <div>
                  <div className="text-xs text-[#F5F4EE]/60">
                    PREDICT Positions ({portfolio.predictions.count})
                  </div>
                  <div className="text-3xl font-mono font-semibold text-[#A3E635] mt-2">
                    {portfolio.predictions.estimatedValueHuman} mUSDC
                  </div>
                </div>
              }
              bottom={<div className="text-xs font-mono text-[#14F1D9]">Authoritative on-chain balances</div>}
            />
          </div>

          <ReceiptCard
            top={
              <div>
                <h2 className="text-base font-semibold text-[#0A0B0A] mb-3">
                  On-Chain Prediction Positions
                </h2>
                {portfolio.predictions.positions.length === 0 ? (
                  <p className="text-sm text-[#5C615B]">
                    No open PREDICT outcome token balances found on-chain for this wallet.{" "}
                    <Link href="/markets" className="underline text-[#146C43] font-medium">
                      Browse active devnet markets →
                    </Link>
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs font-mono">
                      <thead className="text-left text-[#7B807A] border-b border-[#0A0B0A]/10">
                        <tr>
                          <th className="py-2 pr-3">Market</th>
                          <th className="py-2 pr-3">YES Bal</th>
                          <th className="py-2 pr-3">NO Bal</th>
                          <th className="py-2 pr-3">Est. Value</th>
                          <th className="py-2 pr-3">Status</th>
                          <th className="py-2">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {portfolio.predictions.positions.map((pos) => {
                          const yesMicro = BigInt(pos.yesBalanceMicro || "0");
                          const noMicro = BigInt(pos.noBalanceMicro || "0");
                          const pairMicro = yesMicro < noMicro ? yesMicro : noMicro;
                          const xHandle = (pos as { managedByXHandle?: string }).managedByXHandle;
                          return (
                            <tr
                              key={`${pos.marketAddress}-${xHandle ?? "main"}`}
                              className="border-b border-[#0A0B0A]/8"
                            >
                              <td className="py-2.5 pr-3">
                                <Link href={`/markets/${pos.marketAddress}`} className="underline text-[#0A0B0A]">
                                  {pos.marketTitle}
                                </Link>
                              </td>
                              <td className="py-2.5 pr-3">{(Number(pos.yesBalanceMicro) / 1_000_000).toFixed(4)}</td>
                              <td className="py-2.5 pr-3">{(Number(pos.noBalanceMicro) / 1_000_000).toFixed(4)}</td>
                              <td className="py-2.5 pr-3">{(Number(pos.estimatedValueMicro) / 1_000_000).toFixed(2)} mUSDC</td>
                              <td className="py-2.5 pr-3">{pos.status}</td>
                              <td className="py-2.5">
                                <div className="flex flex-wrap items-center gap-2">
                                  {xHandle ? (
                                    <>
                                      {yesMicro > 0n && pos.status === "ACTIVE" && (
                                        <button
                                          type="button"
                                          disabled={claimingMarket === `${pos.marketAddress}-SELL_YES`}
                                          onClick={() =>
                                            handleManageXPosition(
                                              xHandle,
                                              pos.marketAddress,
                                              "SELL_YES",
                                              yesMicro.toString(),
                                            )
                                          }
                                          className="px-3 py-1 rounded-full bg-[#0A0B0A] text-[#F5F4EE] font-semibold disabled:opacity-45"
                                        >
                                          {claimingMarket === `${pos.marketAddress}-SELL_YES`
                                            ? "Selling..."
                                            : "Sell YES (X Key)"}
                                        </button>
                                      )}
                                      {noMicro > 0n && pos.status === "ACTIVE" && (
                                        <button
                                          type="button"
                                          disabled={claimingMarket === `${pos.marketAddress}-SELL_NO`}
                                          onClick={() =>
                                            handleManageXPosition(
                                              xHandle,
                                              pos.marketAddress,
                                              "SELL_NO",
                                              noMicro.toString(),
                                            )
                                          }
                                          className="px-3 py-1 rounded-full bg-[#0A0B0A] text-[#F5F4EE] font-semibold disabled:opacity-45"
                                        >
                                          {claimingMarket === `${pos.marketAddress}-SELL_NO`
                                            ? "Selling..."
                                            : "Sell NO (X Key)"}
                                        </button>
                                      )}
                                      {pairMicro > 0n && (
                                        <button
                                          type="button"
                                          disabled={claimingMarket === `${pos.marketAddress}-REDEEM_PAIR`}
                                          onClick={() =>
                                            handleManageXPosition(
                                              xHandle,
                                              pos.marketAddress,
                                              "REDEEM_PAIR",
                                              pairMicro.toString(),
                                            )
                                          }
                                          className="px-3 py-1 rounded-full bg-[#A3E635] text-[#0A0B0A] font-semibold disabled:opacity-45"
                                        >
                                          {claimingMarket === `${pos.marketAddress}-REDEEM_PAIR`
                                            ? "Redeeming..."
                                            : `Redeem ${(Number(pairMicro) / 1_000_000).toFixed(2)} mUSDC (X Key)`}
                                        </button>
                                      )}
                                      {pos.status === "RESOLVED" && (
                                        <button
                                          type="button"
                                          disabled={claimingMarket === `${pos.marketAddress}-CLAIM`}
                                          onClick={() =>
                                            handleManageXPosition(xHandle, pos.marketAddress, "CLAIM")
                                          }
                                          className="px-3 py-1 rounded-full bg-[#A3E635] text-[#0A0B0A] font-semibold disabled:opacity-45"
                                        >
                                          Claim (X Key)
                                        </button>
                                      )}
                                    </>
                                  ) : (
                                    <>
                                      {pos.status === "RESOLVED" && (
                                        <button
                                          type="button"
                                          disabled={claimingMarket === pos.marketAddress}
                                          onClick={() => handleClaimWinnings(pos.marketAddress, pos.marketTitle)}
                                          className="px-3 py-1 rounded-full bg-[#A3E635] text-[#0A0B0A] font-semibold disabled:opacity-45"
                                        >
                                          {claimingMarket === pos.marketAddress ? "Claiming..." : "Claim Winnings"}
                                        </button>
                                      )}
                                      {pairMicro > 0n && (
                                        <button
                                          type="button"
                                          disabled={claimingMarket === pos.marketAddress}
                                          onClick={() =>
                                            handleRedeemPair(
                                              pos.marketAddress,
                                              pos.marketTitle,
                                              pairMicro.toString(),
                                            )
                                          }
                                          className="px-3 py-1 rounded-full bg-[#0A0B0A] text-[#F5F4EE] font-semibold disabled:opacity-45"
                                        >
                                          {claimingMarket === pos.marketAddress
                                            ? "Redeeming..."
                                            : `Redeem ${(Number(pairMicro) / 1_000_000).toFixed(2)} mUSDC`}
                                        </button>
                                      )}
                                      <Link
                                        href={`/markets/${pos.marketAddress}`}
                                        className="oracle-btn-secondary text-[11px]"
                                      >
                                        Manage
                                      </Link>
                                    </>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            }
            bottom={
              <div className="text-xs font-mono text-[#5C615B]">
                Recent reconciled transactions: {portfolio.recentTransactions.length}
              </div>
            }
          />
        </>
      )}
    </div>
  );
}
