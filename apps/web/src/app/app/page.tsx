"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { DisclosureBanner, StatusBadge } from "@oracle/ui";
import { oracleApi, type PortfolioSummaryResponse } from "@/lib/api";
import { useOracleWallet } from "@/components/WalletProvider";
import { ReceiptCard } from "@/components/ReceiptCard";
import { OracleMascot } from "@/components/OracleMascot";

export default function AppOverviewPage() {
  const {
    activePublicKey,
    isConnected,
    isBurner,
    isAuthenticated,
    burnerEnabled,
    enableDevnetBurner,
    authenticateWalletSession,
  } = useOracleWallet();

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
              {burnerEnabled && (
                <button
                  type="button"
                  onClick={enableDevnetBurner}
                  className="px-5 py-2.5 rounded-full text-xs font-semibold bg-[#0A0B0A] text-[#F5F4EE] hover:bg-[#1A1C1A]"
                >
                  Launch Devnet Burner Wallet
                </button>
              )}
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
            {isBurner && <StatusBadge status="SIMULATED" label="BURNER WALLET" />}
          </div>
          <p className="text-xs font-mono text-[#5C615B] mt-1">
            Wallet: {activePublicKey}
            {portfolio ? ` · Reconciled ${new Date(portfolio.observedAt).toLocaleTimeString()}` : ""}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {!isAuthenticated && (
            <button
              type="button"
              onClick={handleVerifySession}
              className="px-4 py-2 text-xs font-medium rounded-full border border-[#0A0B0A]/15 bg-white text-[#0A0B0A]"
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
            className="px-4 py-2 text-xs font-medium rounded-full border border-[#0A0B0A]/15 bg-white text-[#0A0B0A]"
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
                          <th className="py-2">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {portfolio.predictions.positions.map((pos) => (
                          <tr key={pos.marketAddress} className="border-b border-[#0A0B0A]/8">
                            <td className="py-2.5 pr-3">
                              <Link href={`/markets/${pos.marketAddress}`} className="underline text-[#0A0B0A]">
                                {pos.marketTitle}
                              </Link>
                            </td>
                            <td className="py-2.5 pr-3">{(Number(pos.yesBalanceMicro) / 1_000_000).toFixed(4)}</td>
                            <td className="py-2.5 pr-3">{(Number(pos.noBalanceMicro) / 1_000_000).toFixed(4)}</td>
                            <td className="py-2.5 pr-3">{(Number(pos.estimatedValueMicro) / 1_000_000).toFixed(2)} mUSDC</td>
                            <td className="py-2.5">{pos.status}</td>
                          </tr>
                        ))}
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
