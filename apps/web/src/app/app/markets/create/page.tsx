"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { DisclosureBanner, StatusBadge } from "@oracle/ui";
import { useOracleWallet } from "@/components/WalletProvider";
import { useToast } from "@/components/ToastProvider";
import { ReceiptCard } from "@/components/ReceiptCard";
import { TableSkeleton } from "@/components/Skeleton";

interface CreatedMarketItem {
  marketAddress: string;
  name: string;
  visibility: "PUBLIC" | "PRIVATE";
  status: string;
  liquidityUsdc: string;
  tradeCount: number;
  hasStakers: boolean;
  canDelete: boolean;
  createdAt: string;
}

export default function CreateMarketPage() {
  const { activePublicKey, isConnected, signAndSendPreparedTx, setPendingTx } = useOracleWallet();
  const { toast } = useToast();
  const [name, setName] = useState("");
  const [visibility, setVisibility] = useState<"PUBLIC" | "PRIVATE">("PUBLIC");
  const [durationHours, setDurationHours] = useState("24");
  const [initialPricePct, setInitialPricePct] = useState("50");
  const [initialLiquidity, setInitialLiquidity] = useState("50");
  const [submitting, setSubmitting] = useState(false);
  const [myMarkets, setMyMarkets] = useState<CreatedMarketItem[]>([]);
  const [loadingMyMarkets, setLoadingMyMarkets] = useState(false);
  const [visibleMyMarkets, setVisibleMyMarkets] = useState(4);
  const [deletingAddr, setDeletingAddr] = useState<string | null>(null);
  const [createdResult, setCreatedResult] = useState<{
    signature: string;
    marketAddress: string;
    visibility: "PUBLIC" | "PRIVATE";
    name: string;
  } | null>(null);

  const loadMyMarkets = useCallback(async () => {
    if (!activePublicKey) {
      setMyMarkets([]);
      return;
    }
    setLoadingMyMarkets(true);
    try {
      const resp = await fetch(`/api/v1/markets/created?wallet=${encodeURIComponent(activePublicKey)}`);
      const data = await resp.json();
      setMyMarkets(data.items ?? []);
    } catch {
      // Keep existing list on error
    } finally {
      setLoadingMyMarkets(false);
    }
  }, [activePublicKey]);

  useEffect(() => {
    void loadMyMarkets();
  }, [loadMyMarkets]);

  const handleDeleteMarket = async (item: CreatedMarketItem) => {
    if (!activePublicKey || !item.canDelete) return;
    setDeletingAddr(item.marketAddress);
    try {
      const resp = await fetch(
        `/api/v1/markets/${encodeURIComponent(item.marketAddress)}?wallet=${encodeURIComponent(activePublicKey)}`,
        { method: "DELETE" },
      );
      const data = await resp.json();
      if (!resp.ok) throw new Error(data?.error?.message ?? "Could not delete market");
      toast(`Removed "${item.name}" from ORACLE.`, { title: "Deleted", tone: "success" });
      await loadMyMarkets();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Delete failed", {
        title: "Cannot Delete",
        tone: "error",
      });
    } finally {
      setDeletingAddr(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePublicKey) return;
    setSubmitting(true);
    setCreatedResult(null);
    try {
      const resp = await fetch("/api/v1/markets/create/prepare", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          walletPublicKey: activePublicKey,
          name,
          visibility,
          durationSecs: Math.max(300, Math.round(Number(durationHours) * 3600)),
          initialPriceBps: Math.round(Number(initialPricePct) * 100),
          initialLiquidityMicro: Math.round(Number(initialLiquidity) * 1_000_000),
        }),
      });
      const bundle = await resp.json();
      if (!resp.ok) throw new Error(bundle?.error?.message ?? "Failed to prepare market creation");
      const sig = await signAndSendPreparedTx(bundle.transactionBase64);
      setPendingTx({ signature: sig, status: "PENDING", label: `Create market "${name}"` });
      setCreatedResult({
        signature: sig,
        marketAddress: bundle.marketAddress,
        visibility,
        name,
      });
      void loadMyMarkets();
      toast(
        visibility === "PRIVATE"
          ? "Private market created. Share the invite link below."
          : "Public market created on Solana Devnet.",
        { title: "Create Market", tone: "success" },
      );
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to create market", {
        title: "Create Market",
        tone: "error",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const shareUrl =
    createdResult && typeof window !== "undefined"
      ? `${window.location.origin}/markets/${createdResult.marketAddress}`
      : createdResult
        ? `https://oracle-web-production-3ab15170.up.railway.app/markets/${createdResult.marketAddress}`
        : null;

  return (
    <div className="space-y-6">
      <div>
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-3xl font-semibold tracking-[-0.03em] text-[#0A0B0A]">
            Create Prediction Market
          </h1>
          <StatusBadge status="TESTNET" label="PREDICT DEVNET BINARY" />
        </div>
        <p className="text-xs text-[#5C615B] mt-1">
          Launch a public market (listed across ORACLE &amp; X) or a private market (unlisted,
          accessible only to people you share the link with). Private markets can only be created
          from this dashboard.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-5">
          <DisclosureBanner title="Creator Resolution Responsibility" tone="warn">
            In PREDICT pm-AMM, the wallet that creates the market is its manual resolution authority
            after expiry. There is no automated oracle or dispute mechanism.
          </DisclosureBanner>

      {createdResult && shareUrl && (
        <ReceiptCard
          variant="dark"
          top={
            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[#A3E635] font-semibold">
                  {createdResult.visibility === "PRIVATE"
                    ? "PRIVATE MARKET CREATED (LINK ONLY)"
                    : "PUBLIC MARKET CREATED"}
                </span>
                <a
                  href={`https://solscan.io/tx/${createdResult.signature}?cluster=devnet`}
                  target="_blank"
                  rel="noreferrer"
                  className="font-mono text-[#14F1D9] underline"
                >
                  Solscan TX ↗
                </a>
              </div>
              <div className="text-sm font-semibold text-[#F5F4EE]">{createdResult.name}</div>
              <div className="p-2.5 rounded-xl bg-[#181B18] border border-[#F5F4EE]/12 font-mono text-[11px] text-[#F5F4EE]/85 break-all">
                {shareUrl}
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(shareUrl).catch(() => {});
                    toast("Shareable market link copied!", { title: "Copied", tone: "success" });
                  }}
                  className="px-4 py-2 rounded-full bg-[#A3E635] text-[#0A0B0A] font-semibold"
                >
                  Copy Invite Link
                </button>
                <Link
                  href={`/markets/${createdResult.marketAddress}`}
                  className="px-4 py-2 rounded-full bg-[#F5F4EE] text-[#0A0B0A] font-semibold"
                >
                  Open Market →
                </Link>
              </div>
            </div>
          }
          bottom={
            <div className="text-[11px] font-mono text-[#F5F4EE]/60">
              {createdResult.visibility === "PRIVATE"
                ? "Hidden from /markets, /reels, /app/earn, and X search. Only link holders can trade."
                : "Visible across /markets, /reels, and tradeable via @oracle_fun on X."}
            </div>
          }
        />
      )}

      <ReceiptCard
        top={
          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block text-[#5C615B] mb-1.5 font-medium">Market Visibility</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setVisibility("PUBLIC")}
                  className={`p-3 rounded-xl border text-left transition-colors ${
                    visibility === "PUBLIC"
                      ? "bg-[#0A0B0A] text-[#F5F4EE] border-[#0A0B0A]"
                      : "bg-[#F5F4EE] text-[#0A0B0A] border-[#0A0B0A]/12 hover:border-[#0A0B0A]/30"
                  }`}
                >
                  <div className="font-semibold">Public Market</div>
                  <div
                    className={`text-[11px] mt-0.5 ${
                      visibility === "PUBLIC" ? "text-[#F5F4EE]/70" : "text-[#5C615B]"
                    }`}
                  >
                    Listed on /markets, Reels, Earn &amp; tradable via @oracle_fun on X.
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setVisibility("PRIVATE")}
                  className={`p-3 rounded-xl border text-left transition-colors ${
                    visibility === "PRIVATE"
                      ? "bg-[#0A0B0A] text-[#F5F4EE] border-[#0A0B0A]"
                      : "bg-[#F5F4EE] text-[#0A0B0A] border-[#0A0B0A]/12 hover:border-[#0A0B0A]/30"
                  }`}
                >
                  <div className="font-semibold">Private Market (Link Only)</div>
                  <div
                    className={`text-[11px] mt-0.5 ${
                      visibility === "PRIVATE" ? "text-[#F5F4EE]/70" : "text-[#5C615B]"
                    }`}
                  >
                    Unlisted. Only people you share the direct link with can open &amp; trade it.
                  </div>
                </button>
              </div>
            </div>

            <div>
              <label className="block text-[#5C615B] mb-1">Market Question (1–64 bytes UTF-8)</label>
              <input
                maxLength={64}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Will SOL close above $200 this week?"
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#0A0B0A]/14 bg-[#F5F4EE] text-[#0A0B0A]"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[#5C615B] mb-1">Duration (hours)</label>
                <input
                  type="number"
                  min="0.1"
                  step="0.5"
                  value={durationHours}
                  onChange={(e) => setDurationHours(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#0A0B0A]/14 bg-[#F5F4EE] text-[#0A0B0A] font-mono"
                />
              </div>
              <div>
                <label className="block text-[#5C615B] mb-1">Initial YES % (1–99)</label>
                <input
                  type="number"
                  min="1"
                  max="99"
                  value={initialPricePct}
                  onChange={(e) => setInitialPricePct(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#0A0B0A]/14 bg-[#F5F4EE] text-[#0A0B0A] font-mono"
                />
              </div>
              <div>
                <label className="block text-[#5C615B] mb-1">Seed Liquidity (mUSDC)</label>
                <input
                  type="number"
                  min="0"
                  value={initialLiquidity}
                  onChange={(e) => setInitialLiquidity(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#0A0B0A]/14 bg-[#F5F4EE] text-[#0A0B0A] font-mono"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={!isConnected || submitting}
              className="px-6 py-2.5 rounded-full text-sm font-medium bg-[#0A0B0A] text-[#F5F4EE] disabled:opacity-40"
            >
              {!isConnected
                ? "Connect Devnet Wallet to Create"
                : submitting
                  ? "Preparing & Signing..."
                  : visibility === "PRIVATE"
                    ? "Create Private Market on Devnet"
                    : "Create Public Market on Devnet"}
            </button>
          </form>
        }
        bottom={
          <div className="text-xs font-mono text-[#5C615B]">
            Program: GV1FMGHRYBjQLaghE5fnGuYCuCcpdt3GD5xEX3TwN16y · Min duration 300s
          </div>
        }
      />
        </div>

        {/* Right 5 cols: My Created Markets */}
        <div className="lg:col-span-5">
          <ReceiptCard
            top={
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-semibold text-[#0A0B0A]">
                      My Created Markets ({myMarkets.length})
                    </h2>
                    <p className="text-xs text-[#5C615B]">
                      Delete is allowed only before anyone else stakes or trades.
                    </p>
                  </div>
                  {isConnected && (
                    <button
                      type="button"
                      onClick={() => void loadMyMarkets()}
                      className="oracle-btn-secondary text-xs font-mono"
                    >
                      Refresh
                    </button>
                  )}
                </div>

                {!isConnected ? (
                  <p className="text-xs text-[#5C615B]">
                    Connect your Solana Devnet wallet to view and manage markets you have created.
                  </p>
                ) : loadingMyMarkets ? (
                  <TableSkeleton rows={3} cols={2} />
                ) : myMarkets.length === 0 ? (
                  <p className="text-xs text-[#5C615B]">
                    No markets created by this wallet yet. Create a Public or Private market on the
                    left and it will appear here.
                  </p>
                ) : (
                  <div className="space-y-2.5 text-xs font-mono">
                    {myMarkets.slice(0, visibleMyMarkets).map((m) => (
                      <div
                        key={m.marketAddress}
                        className="p-3.5 rounded-2xl bg-[#F5F4EE] border border-[#0A0B0A]/10 space-y-2.5"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <Link
                              href={`/markets/${m.marketAddress}`}
                              className="font-sans font-semibold text-sm text-[#0A0B0A] underline hover:text-[#146C43] line-clamp-2"
                            >
                              {m.name}
                            </Link>
                            <StatusBadge
                              status={m.visibility === "PRIVATE" ? "CACHED" : "LIVE"}
                              label={m.visibility === "PRIVATE" ? "PRIVATE" : "PUBLIC"}
                            />
                          </div>
                          <div className="text-[11px] text-[#5C615B]">
                            Reserves: {m.liquidityUsdc} mUSDC · Trades: {m.tradeCount} · {m.status}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-[#0A0B0A]/8">
                          <button
                            type="button"
                            onClick={() => {
                              const url =
                                typeof window !== "undefined"
                                  ? `${window.location.origin}/markets/${m.marketAddress}`
                                  : `https://oracle-web-production-3ab15170.up.railway.app/markets/${m.marketAddress}`;
                              navigator.clipboard.writeText(url).catch(() => {});
                              toast("Market link copied!", { title: "Copied", tone: "success" });
                            }}
                            className="oracle-btn-secondary text-xs"
                          >
                            Copy Link
                          </button>

                          {m.canDelete ? (
                            <button
                              type="button"
                              disabled={deletingAddr === m.marketAddress}
                              onClick={() => void handleDeleteMarket(m)}
                              className="oracle-btn-secondary text-xs text-[#B42318]"
                            >
                              {deletingAddr === m.marketAddress ? "Deleting..." : "Delete"}
                            </button>
                          ) : (
                            <span
                              title="Locked because traders have already staked in this market"
                              className="text-[11px] text-[#7B807A]"
                            >
                              Locked (Staked)
                            </span>
                          )}
                        </div>
                      </div>
                    ))}

                    {myMarkets.length > 4 && (
                      <div className="pt-2 flex justify-center">
                        <button
                          type="button"
                          onClick={() =>
                            setVisibleMyMarkets((v) => (v < myMarkets.length ? v + 5 : 4))
                          }
                          className="oracle-btn-secondary text-xs font-mono"
                        >
                          {visibleMyMarkets < myMarkets.length
                            ? `Show More (${myMarkets.length - visibleMyMarkets} remaining)`
                            : "Show Less"}
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            }
            bottom={
              <div className="text-[11px] font-mono text-[#5C615B]">
                Creator fee: 50% of 2% swap fee · Resolution authority: your wallet
              </div>
            }
          />
        </div>
      </div>
    </div>
  );
}
