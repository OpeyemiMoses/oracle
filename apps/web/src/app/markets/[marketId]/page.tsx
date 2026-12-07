"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import type {
  PredictionMarketDTO,
  PredictionQuoteDTO,
  SwapDirection,
  UnsignedTransactionBundleDTO,
} from "@oracle/validation";
import { DisclosureBanner, StatusBadge } from "@oracle/ui";
import { Sparkles } from "lucide-react";
import { oracleApi } from "@/lib/api";
import { useOracleWallet } from "@/components/WalletProvider";
import { ReceiptCard } from "@/components/ReceiptCard";
import { SenseiDrawer } from "@/components/SenseiDrawer";
import { MarketRoomAndAlerts } from "@/components/MarketRoomAndAlerts";
import { PhoenixHedgePanel } from "@/components/PhoenixHedgePanel";
import { AssetIcon } from "@/components/AssetIcon";
import { CardSkeleton, Skeleton } from "@/components/Skeleton";

const DIRECTIONS: Array<{ value: SwapDirection; label: string; inputSymbol: string; outputSymbol: string }> = [
  { value: "usdcToYes", label: "Buy YES (mUSDC → YES)", inputSymbol: "mUSDC", outputSymbol: "YES" },
  { value: "usdcToNo", label: "Buy NO (mUSDC → NO)", inputSymbol: "mUSDC", outputSymbol: "NO" },
  { value: "yesToUsdc", label: "Sell YES (YES → mUSDC)", inputSymbol: "YES", outputSymbol: "mUSDC" },
  { value: "noToUsdc", label: "Sell NO (NO → mUSDC)", inputSymbol: "NO", outputSymbol: "mUSDC" },
  { value: "yesToNo", label: "Swap YES → NO (0% fee)", inputSymbol: "YES", outputSymbol: "NO" },
  { value: "noToYes", label: "Swap NO → YES (0% fee)", inputSymbol: "NO", outputSymbol: "YES" },
];

export default function MarketDetailPage() {
  const params = useParams<{ marketId: string }>();
  const marketId = params?.marketId ?? "";

  const {
    activePublicKey,
    isConnected,
    isBurner,
    burnerEnabled,
    enableDevnetBurner,
    signAndSendPreparedTx,
    setPendingTx,
  } = useOracleWallet();

  const [market, setMarket] = useState<PredictionMarketDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [direction, setDirection] = useState<SwapDirection>("usdcToYes");
  const [amountHuman, setAmountHuman] = useState("5");
  const [slippageBps, setSlippageBps] = useState(100);
  const [quote, setQuote] = useState<PredictionQuoteDTO | null>(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [quoteError, setQuoteError] = useState<string | null>(null);

  const [prepared, setPrepared] = useState<UnsignedTransactionBundleDTO | null>(null);
  const [executing, setExecuting] = useState(false);
  const [tradeMessage, setTradeMessage] = useState<string | null>(null);
  const [faucetMsg, setFaucetMsg] = useState<string | null>(null);
  const [senseiOpen, setSenseiOpen] = useState(false);
  const [userBalances, setUserBalances] = useState<{
    usdc: number;
    yesShares: number;
    noShares: number;
  }>({ usdc: 0, yesShares: 0, noShares: 0 });

  const loadBalances = useCallback(async () => {
    if (!activePublicKey || !market?.address) {
      setUserBalances({ usdc: 0, yesShares: 0, noShares: 0 });
      return;
    }
    try {
      const p = await oracleApi.getPortfolioSummary(activePublicKey);
      const pos = p.predictions.positions.find((x) => x.marketAddress === market.address);
      setUserBalances({
        usdc: Number(p.balances.collateralMicro) / 1_000_000,
        yesShares: pos ? Number(pos.yesBalanceMicro) / 1_000_000 : 0,
        noShares: pos ? Number(pos.noBalanceMicro) / 1_000_000 : 0,
      });
    } catch {
      // Keep previous balances on transient RPC error
    }
  }, [activePublicKey, market?.address]);

  useEffect(() => {
    void loadBalances();
  }, [loadBalances]);

  const loadMarket = useCallback(async () => {
    if (!marketId) return;
    setLoading(true);
    setError(null);
    try {
      const m = await oracleApi.getMarket(marketId);
      setMarket(m);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load market");
    } finally {
      setLoading(false);
    }
  }, [marketId]);

  useEffect(() => {
    loadMarket();
  }, [loadMarket]);

  useEffect(() => {
    if (!market || market.status !== "ACTIVE") {
      setQuote(null);
      return;
    }
    const num = Number(amountHuman);
    if (!Number.isFinite(num) || num <= 0) {
      setQuote(null);
      setQuoteError("Enter a positive amount.");
      return;
    }
    const amountInMicro = Math.floor(num * 1_000_000);
    if (amountInMicro <= 0) return;

    const timer = setTimeout(async () => {
      setQuoteLoading(true);
      setQuoteError(null);
      setPrepared(null);
      try {
        const q = await oracleApi.getQuote({
          marketAddress: market.address,
          direction,
          amountInMicro,
          slippageBps,
        });
        setQuote(q);
      } catch (e) {
        setQuote(null);
        setQuoteError(e instanceof Error ? e.message : "Quote unavailable");
      } finally {
        setQuoteLoading(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [amountHuman, direction, market, slippageBps]);

  const handlePrepare = async () => {
    if (!market || !activePublicKey) return;
    const amountInMicro = Math.floor(Number(amountHuman) * 1_000_000);
    setExecuting(true);
    setTradeMessage(null);
    try {
      const bundle = await oracleApi.prepareTrade({
        marketAddress: market.address,
        direction,
        amountInMicro,
        slippageBps,
        walletPublicKey: activePublicKey,
      });
      setPrepared(bundle);
    } catch (e) {
      setTradeMessage(e instanceof Error ? e.message : "Failed to prepare transaction");
    } finally {
      setExecuting(false);
    }
  };

  const handleSignAndSubmit = async () => {
    if (!prepared || !market || !activePublicKey) return;
    setExecuting(true);
    setTradeMessage(null);
    setPendingTx({
      status: "SIGNING",
      label: `${prepared.summary.direction} on ${market.title.slice(0, 32)}`,
    });

    try {
      const signature = await signAndSendPreparedTx(prepared.transactionBase64);
      setPendingTx({
        signature,
        status: "PENDING",
        label: "Submitted to Solana Devnet, verifying on-chain...",
      });

      let finalStatus: "PENDING" | "CONFIRMED" | "FAILED" | "UNKNOWN" = "PENDING";
      let explorerUrl: string | null = null;
      let errMsg: string | null = null;

      for (let i = 0; i < 6; i++) {
        await new Promise((r) => setTimeout(r, 2000));
        const rec = await oracleApi.reconcileTransaction({
          signature,
          walletPublicKey: activePublicKey,
          marketAddress: market.address,
          actionType: "PREDICT_SWAP",
        });
        finalStatus = rec.status;
        explorerUrl = rec.explorerUrl;
        errMsg = rec.error;
        if (finalStatus === "CONFIRMED" || finalStatus === "FAILED") break;
      }

      setPendingTx({
        signature,
        status: finalStatus,
        label:
          finalStatus === "CONFIRMED"
            ? "Swap confirmed on Solana Devnet"
            : finalStatus === "FAILED"
              ? "Transaction failed on-chain"
              : "Transaction status still pending/unknown, verify on explorer",
        explorerUrl,
        error: errMsg,
      });

      setPrepared(null);
      if (finalStatus === "CONFIRMED") {
        setTradeMessage("Trade confirmed on-chain and reconciled.");
        await loadMarket();
        await loadBalances();
        setTimeout(() => {
          void loadBalances();
        }, 1500);
      } else if (finalStatus === "FAILED") {
        setTradeMessage(`Transaction failed on-chain: ${errMsg ?? "unknown error"}`);
      } else {
        setTradeMessage("Transaction submitted; verify confirmation on Solscan before retrying.");
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Transaction rejected or failed";
      setPendingTx({ status: "FAILED", label: "Swap cancelled or failed", error: msg });
      setTradeMessage(msg);
    } finally {
      setExecuting(false);
    }
  };

  const handleFaucet = async () => {
    if (!activePublicKey) return;
    setFaucetMsg("Requesting 1,000 mUSDC + devnet SOL drip...");
    try {
      const res = await oracleApi.requestFaucet(activePublicKey);
      setFaucetMsg(`Funded ${res.amount ?? 1000} mUSDC${res.sol ? ` + ${res.sol} SOL` : ""}.`);
    } catch (e) {
      setFaucetMsg(e instanceof Error ? e.message : "Faucet rate-limited or unavailable");
    }
  };

  if (loading) {
    return (
      <ReceiptCard
        top={<CardSkeleton lines={5} />}
        bottom={<div className="text-xs font-mono text-[#7B807A]">PREDICT pm-AMM</div>}
      />
    );
  }

  if (error || !market) {
    return (
      <div className="space-y-4">
        <DisclosureBanner title="Market Unavailable" tone="danger">
          {error ?? "Market not found."}
        </DisclosureBanner>
        <Link href="/markets" className="text-sm underline text-[#0A0B0A]">
          ← Back to Prediction Markets
        </Link>
      </div>
    );
  }

  const yesPct = (market.outcomes[0].price * 100).toFixed(2);
  const noPct = (market.outcomes[1].price * 100).toFixed(2);
  const activeDirMeta = DIRECTIONS.find((d) => d.value === direction) ?? DIRECTIONS[0]!;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/markets" className="text-xs font-medium text-[#5C615B] hover:text-[#0A0B0A]">
          ← Back to Prediction Markets
        </Link>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setSenseiOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#0A0B0A] text-[#F5F4EE] text-xs font-semibold hover:bg-[#1A1C1A] transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#A3E635]" />
            Ask Oracle
          </button>
          {(market as { visibility?: string }).visibility === "PRIVATE" && (
            <>
              <StatusBadge status="CACHED" label="PRIVATE · LINK ONLY" />
              <button
                type="button"
                onClick={() => {
                  if (typeof window !== "undefined") {
                    navigator.clipboard.writeText(window.location.href).catch(() => {});
                  }
                }}
                className="oracle-btn-secondary text-xs font-mono"
              >
                Copy Invite Link
              </button>
            </>
          )}
          <StatusBadge status={market.freshness} label={`${market.network.toUpperCase()} · ${market.status}`} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 7 cols: Light Receipt Card */}
        <div className="lg:col-span-7 space-y-5">
          <ReceiptCard
            top={
              <div className="space-y-5">
                <div className="text-xs font-mono text-[#7B807A]">
                  {market.category} · Market #{market.marketId} · PREDICT pm-AMM
                </div>
                <div className="flex items-start gap-3">
                  <AssetIcon asset={market.title} size={36} className="mt-0.5" />
                  <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.03em] text-[#0A0B0A] leading-tight">
                    {market.title}
                  </h1>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="p-4 rounded-2xl bg-[#7BCB45]/12 border border-[#146C43]/25">
                    <div className="text-xs font-mono text-[#146C43] font-semibold">YES Probability</div>
                    <div className="text-3xl font-mono font-semibold text-[#0A0B0A] mt-1">{yesPct}%</div>
                  </div>
                  <div className="p-4 rounded-2xl bg-[#F16B70]/12 border border-[#B42318]/25">
                    <div className="text-xs font-mono text-[#B42318] font-semibold">NO Probability</div>
                    <div className="text-3xl font-mono font-semibold text-[#0A0B0A] mt-1">{noPct}%</div>
                  </div>
                </div>
              </div>
            }
            bottom={
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-mono">
                <div>
                  <dt className="text-[#7B807A]">Market PDA</dt>
                  <dd className="break-all text-[#0A0B0A] mt-0.5">{market.address}</dd>
                </div>
                <div>
                  <dt className="text-[#7B807A]">Closes At (UTC)</dt>
                  <dd className="text-[#0A0B0A] mt-0.5">{new Date(market.closeAt).toUTCString()}</dd>
                </div>
                <div>
                  <dt className="text-[#7B807A]">Pool Reserves (Accrued)</dt>
                  <dd className="text-[#0A0B0A] mt-0.5">
                    {(Number(market.liquidityMicro) / 1_000_000).toFixed(2)} {market.collateralSymbol}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#7B807A]">Resolution Authority</dt>
                  <dd className="break-all text-[#0A0B0A] mt-0.5">{market.resolutionAuthority}</dd>
                </div>
              </dl>
            }
          />

          <PhoenixHedgePanel
            marketTitle={market.title}
            yesPrice={market.outcomes[0].price}
            ticketStakeUsdc={Number(amountHuman) || 5}
          />

          <DisclosureBanner title="Resolution Rules & Protocol Risk Disclosure" tone="warn">
            {market.resolutionDisclosure}
          </DisclosureBanner>

          <MarketRoomAndAlerts
            marketAddress={market.address}
            currentYesPct={market.outcomes[0].price * 100}
          />
        </div>

        {/* Right 5 cols: Dark Ink Receipt Trade Ticket */}
        <div className="lg:col-span-5">
          <ReceiptCard
            variant="dark"
            top={
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-[#F5F4EE]">Trade Ticket · PREDICT</h2>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono bg-[#181B18] border border-[#A3E635]/40 text-[#A3E635]">
                    DEVNET mUSDC
                  </span>
                </div>

                {market.status !== "ACTIVE" ? (
                  <p className="text-xs text-[#F5F4EE]/70">
                    This market is <strong>{market.status}</strong>. Swaps are closed.
                    {market.winningSide ? ` Winning side: ${market.winningSide.toUpperCase()}.` : ""}
                  </p>
                ) : (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-[11.5px] text-[#F5F4EE]/60 mb-1">Direction</label>
                      <select
                        value={direction}
                        onChange={(e) => setDirection(e.target.value as SwapDirection)}
                        className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-[#F5F4EE]/15 bg-[#181B18] text-[#F5F4EE]"
                      >
                        {DIRECTIONS.map((d) => (
                          <option key={d.value} value={d.value}>
                            {d.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <label className="text-[11.5px] text-[#F5F4EE]/60">
                            Amount ({activeDirMeta.inputSymbol})
                          </label>
                          {isConnected && (
                            <button
                              type="button"
                              onClick={() => {
                                const avail =
                                  direction === "yesToUsdc"
                                    ? userBalances.yesShares
                                    : direction === "noToUsdc"
                                      ? userBalances.noShares
                                      : userBalances.usdc;
                                if (avail > 0) {
                                  // Floor to 6 decimals so we never exceed on-chain micro balance
                                  const floored = Math.floor(avail * 1_000_000) / 1_000_000;
                                  setAmountHuman(String(floored));
                                }
                              }}
                              className="inline-flex items-center gap-1 text-[10.5px] font-mono text-[#A3E635] hover:underline"
                            >
                              <span>
                                Bal:{" "}
                                {(direction === "yesToUsdc"
                                  ? userBalances.yesShares
                                  : direction === "noToUsdc"
                                    ? userBalances.noShares
                                    : userBalances.usdc
                                ).toFixed(direction === "yesToUsdc" || direction === "noToUsdc" ? 4 : 2)}
                              </span>
                              <span className="px-1.5 py-0.5 rounded bg-[#A3E635]/15 text-[#A3E635] font-bold">
                                MAX
                              </span>
                            </button>
                          )}
                        </div>
                        <input
                          type="number"
                          min="0.0001"
                          step="any"
                          value={amountHuman}
                          onChange={(e) => setAmountHuman(e.target.value)}
                          className="w-full px-3 py-2 text-sm font-mono rounded-xl border border-[#F5F4EE]/15 bg-[#181B18] text-[#F5F4EE]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11.5px] text-[#F5F4EE]/60 mb-1">Slippage</label>
                        <select
                          value={slippageBps}
                          onChange={(e) => setSlippageBps(Number(e.target.value))}
                          className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-[#F5F4EE]/15 bg-[#181B18] text-[#F5F4EE]"
                        >
                          <option value={50}>0.5%</option>
                          <option value={100}>1.0%</option>
                          <option value={200}>2.0%</option>
                          <option value={500}>5.0%</option>
                        </select>
                      </div>
                    </div>

                    <div className="p-3.5 rounded-2xl border border-[#F5F4EE]/12 bg-[#181B18] text-xs font-mono space-y-1.5">
                      {quoteLoading && (
                        <div className="space-y-2">
                          <Skeleton tone="dark" className="h-4 w-2/3" />
                          <Skeleton tone="dark" className="h-4 w-1/2" />
                        </div>
                      )}
                      {quoteError && <div className="text-[#F16B70]">{quoteError}</div>}
                      {quote && !quoteLoading && (
                        <>
                          <div className="flex justify-between">
                            <span className="text-[#F5F4EE]/60">Expected output</span>
                            <span className="text-[#A3E635] font-semibold">
                              {(Number(quote.expectedOutMicro) / 1_000_000).toFixed(4)} {activeDirMeta.outputSymbol}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#F5F4EE]/60">Min received</span>
                            <span>
                              {(Number(quote.minOutMicro) / 1_000_000).toFixed(4)} {activeDirMeta.outputSymbol}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#F5F4EE]/60">Fee ({quote.feeBps / 100}%)</span>
                            <span>{(Number(quote.feeMicro) / 1_000_000).toFixed(4)} mUSDC</span>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                )}
              </div>
            }
            bottom={
              <div className="space-y-3">
                {market.status === "ACTIVE" && (
                  <>
                    {!isConnected ? (
                      <p className="text-xs text-[#F5F4EE]/65">
                        Connect your Solana Devnet wallet in the header to sign trades.
                      </p>
                    ) : !prepared ? (
                      <button
                        type="button"
                        onClick={handlePrepare}
                        disabled={!quote || executing}
                        className="w-full py-3 px-4 rounded-full text-sm font-semibold bg-[#A3E635] text-[#0A0B0A] hover:bg-[#8fdc5a] disabled:opacity-40 transition-colors"
                      >
                        {executing ? "Building Transaction..." : "Preview Transaction"}
                      </button>
                    ) : (
                      <div className="space-y-2.5 text-xs">
                        <div className="font-semibold text-[#14F1D9]">Confirm Devnet Signature</div>
                        <div className="font-mono text-[#F5F4EE]/75 space-y-1">
                          <div>Spend: {prepared.summary.inputAmountHuman} {prepared.summary.inputSymbol}</div>
                          <div>Est. Receive: {prepared.summary.expectedOutputHuman} {prepared.summary.outputSymbol}</div>
                          <div>Signer: {isBurner ? "Devnet Burner" : "Connected Wallet"}</div>
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={handleSignAndSubmit}
                            disabled={executing}
                            className="flex-1 py-2.5 px-4 rounded-full font-semibold bg-[#A3E635] text-[#0A0B0A]"
                          >
                            {executing ? "Signing..." : "Sign & Submit"}
                          </button>
                          <button
                            type="button"
                            onClick={() => setPrepared(null)}
                            disabled={executing}
                            className="px-4 py-2.5 rounded-full border border-[#F5F4EE]/20 text-[#F5F4EE]"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}

                    {isConnected && (
                      <div className="pt-2 border-t border-[#F5F4EE]/12">
                        <button
                          type="button"
                          onClick={handleFaucet}
                          className="text-xs underline text-[#14F1D9] hover:text-white"
                        >
                          Request 1,000 Devnet mUSDC Faucet
                        </button>
                        {faucetMsg && <p className="text-xs font-mono text-[#F5F4EE]/75 mt-1">{faucetMsg}</p>}
                      </div>
                    )}

                    {tradeMessage && (
                      <p className="text-xs font-mono text-[#A3E635]">{tradeMessage}</p>
                    )}
                  </>
                )}
              </div>
            }
          />
        </div>
      </div>

      <SenseiDrawer open={senseiOpen} onClose={() => setSenseiOpen(false)} market={market} />
    </div>
  );
}
