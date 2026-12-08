"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { DisclosureBanner, StatusBadge } from "@oracle/ui";
import { ReceiptCard } from "@/components/ReceiptCard";
import { LiveDepthChart } from "@/components/LiveDepthChart";
import { AssetIcon } from "@/components/AssetIcon";
import { TableSkeleton } from "@/components/Skeleton";
import { useOracleWallet } from "@/components/WalletProvider";
import { useToast } from "@/components/ToastProvider";
import { oracleApi } from "@/lib/api";

interface OrderbookResponse {
  symbol: string;
  slot: number | null;
  bestBid: number | null;
  bestAsk: number | null;
  midPrice: number | null;
  spreadBps: number | null;
  bids: Array<[number, number]>;
  asks: Array<[number, number]>;
  observedAt: string;
}

const QUICK_SYMBOLS = ["SOL", "BTC", "ETH", "AAVE", "LTC", "COIN", "SPY"];

export default function PerpsSymbolTerminalPage() {
  const params = useParams<{ symbol: string }>();
  const symbol = (params?.symbol ?? "SOL").toUpperCase();
  const { activePublicKey, isConnected, signAndSendPreparedTx, setPendingTx } = useOracleWallet();
  const { toast } = useToast();

  const [book, setBook] = useState<OrderbookResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [ticketTab, setTicketTab] = useState<"ORDER" | "MARGIN">("ORDER");
  const [side, setSide] = useState<"LONG" | "SHORT">("LONG");
  const [orderType, setOrderType] = useState<"MARKET" | "LIMIT">("MARKET");
  const [baseUnits, setBaseUnits] = useState("0.05");
  const [limitPrice, setLimitPrice] = useState("");
  const [marginUsdc, setMarginUsdc] = useState("5");
  const [submitting, setSubmitting] = useState(false);

  const handlePlaceOrder = async () => {
    if (!activePublicKey) {
      toast("Connect your Solana Mainnet wallet first.", { title: "Wallet Required", tone: "error" });
      return;
    }
    setSubmitting(true);
    try {
      const resp = await fetch("/api/v1/perps/order/prepare", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          walletPublicKey: activePublicKey,
          symbol,
          side,
          orderType,
          baseUnits,
          priceUsd: orderType === "LIMIT" && limitPrice ? limitPrice : undefined,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data?.error?.message ?? "Failed to prepare Phoenix order");
      const sig = await signAndSendPreparedTx(data.transactionBase64);
      setPendingTx({
        signature: sig,
        status: "PENDING",
        label: `Phoenix ${side} ${baseUnits} ${symbol}-PERP`,
      });
      await oracleApi
        .reconcileTransaction({
          signature: sig,
          walletPublicKey: activePublicKey,
          actionType: "PHOENIX_PERP_ORDER",
        })
        .catch(() => {});
      toast(`${side} ${baseUnits} ${symbol}-PERP sent (${sig.slice(0, 10)}...)`, {
        title: "Phoenix Mainnet",
        tone: "success",
      });
    } catch (e) {
      toast(e instanceof Error ? e.message : "Order failed or cancelled", {
        title: "Phoenix Perps",
        tone: "error",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleMarginAction = async (kind: "deposit" | "withdraw") => {
    if (!activePublicKey) {
      toast("Connect your Solana Mainnet wallet first.", { title: "Wallet Required", tone: "error" });
      return;
    }
    setSubmitting(true);
    try {
      const resp = await fetch(`/api/v1/perps/${kind}/prepare`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          walletPublicKey: activePublicKey,
          amountUsdc: Number(marginUsdc),
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data?.error?.message ?? `Failed to prepare margin ${kind}`);
      const sig = await signAndSendPreparedTx(data.transactionBase64);
      setPendingTx({
        signature: sig,
        status: "PENDING",
        label: `Phoenix Margin ${kind === "deposit" ? "Deposit" : "Withdraw"} ${marginUsdc} USDC`,
      });
      await oracleApi
        .reconcileTransaction({
          signature: sig,
          walletPublicKey: activePublicKey,
          actionType: kind === "deposit" ? "PHOENIX_PERP_DEPOSIT" : "PHOENIX_PERP_WITHDRAW",
        })
        .catch(() => {});
      toast(`Margin ${kind} sent (${sig.slice(0, 10)}...)`, {
        title: "Phoenix Margin",
        tone: "success",
      });
    } catch (e) {
      toast(e instanceof Error ? e.message : `Margin ${kind} failed`, {
        title: "Phoenix Margin",
        tone: "error",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const loadBook = useCallback(async () => {
    try {
      const resp = await fetch(`/api/v1/perps/orderbook/${encodeURIComponent(symbol)}`);
      const data = await resp.json();
      if (!resp.ok) throw new Error(data?.error?.message ?? "Orderbook unavailable");
      setBook(data as OrderbookResponse);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load Phoenix orderbook");
    } finally {
      setLoading(false);
    }
  }, [symbol]);

  useEffect(() => {
    setLoading(true);
    loadBook();
    const id = setInterval(() => {
      if (document.visibilityState === "visible") loadBook();
    }, 4000);
    return () => clearInterval(id);
  }, [loadBook]);

  const maxDepth = Math.max(
    1,
    ...(book?.bids.map((b) => b[1]) ?? []),
    ...(book?.asks.map((a) => a[1]) ?? []),
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <Link href="/app/perps" className="text-xs font-medium text-[#5C615B] hover:text-[#0A0B0A]">
            ← All Perps
          </Link>
          <div className="flex items-center gap-2.5">
            <AssetIcon asset={symbol} size={32} />
            <h1 className="text-3xl font-semibold tracking-[-0.03em] text-[#0A0B0A]">
              {symbol}-PERP
            </h1>
          </div>
          <StatusBadge status="LIVE" label="PHOENIX L2 · SOLANA MAINNET" />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {QUICK_SYMBOLS.map((s) => (
            <Link
              key={s}
              href={`/app/perps/${s}`}
              className={`px-3 py-1 rounded-full text-xs font-mono transition-colors ${
                s === symbol
                  ? "bg-[#0A0B0A] text-[#F5F4EE]"
                  : "bg-white border border-[#0A0B0A]/12 text-[#5C615B] hover:text-[#0A0B0A]"
              }`}
            >
              {s}
            </Link>
          ))}
        </div>
      </div>

      {error && <DisclosureBanner title="Orderbook Error" tone="danger">{error}</DisclosureBanner>}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 7 cols: Market Stats + Chart + Order Ticket */}
        <div className="lg:col-span-7 space-y-5">
          <ReceiptCard
            variant="dark"
            top={
              <div className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 font-mono text-xs">
                  <div>
                    <div className="text-[#F5F4EE]/55">Mid Price</div>
                    <div className="text-xl font-semibold text-[#F5F4EE] mt-0.5">
                      {book?.midPrice ? `$${book.midPrice.toLocaleString()}` : "--"}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#F5F4EE]/55">Best Bid</div>
                    <div className="text-base font-semibold text-[#A3E635] mt-1">
                      {book?.bestBid ? `$${book.bestBid.toLocaleString()}` : "--"}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#F5F4EE]/55">Best Ask</div>
                    <div className="text-base font-semibold text-[#F16B70] mt-1">
                      {book?.bestAsk ? `$${book.bestAsk.toLocaleString()}` : "--"}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#F5F4EE]/55">Spread</div>
                    <div className="text-base font-semibold text-[#14F1D9] mt-1">
                      {book?.spreadBps !== null && book?.spreadBps !== undefined
                        ? `${book.spreadBps} bps`
                        : "--"}
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-[#F5F4EE]/10">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-mono text-[#F5F4EE]/55">
                      Live L2 Cumulative Depth
                    </span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#181B18] border border-[#14F1D9]/35 text-[#14F1D9]">
                      LIVE PHOENIX CLOB DEPTH
                    </span>
                  </div>
                  <LiveDepthChart
                    symbol={symbol}
                    bids={book?.bids ?? []}
                    asks={book?.asks ?? []}
                    midPrice={book?.midPrice ?? null}
                  />
                </div>
              </div>
            }
            bottom={
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-[#F5F4EE]/65">
                <span>Slot: {book?.slot ?? "--"}</span>
                <span>
                  Auto-refresh 4s · Observed{" "}
                  {book?.observedAt ? new Date(book.observedAt).toLocaleTimeString() : "--"}
                </span>
              </div>
            }
          />

          <ReceiptCard
            top={
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-semibold text-[#0A0B0A]">
                      Phoenix Perpetuals Execution · {symbol}-PERP
                    </h2>
                    <p className="text-xs text-[#5C615B]">
                      Non-custodial Solana Mainnet order entry signed directly by your wallet.
                    </p>
                  </div>
                  <div className="inline-flex rounded-full bg-[#F5F4EE] p-1 text-xs font-mono">
                    <button
                      type="button"
                      onClick={() => setTicketTab("ORDER")}
                      className={`px-3 py-1 rounded-full ${
                        ticketTab === "ORDER" ? "bg-[#0A0B0A] text-[#F5F4EE]" : "text-[#5C615B]"
                      }`}
                    >
                      Trade
                    </button>
                    <button
                      type="button"
                      onClick={() => setTicketTab("MARGIN")}
                      className={`px-3 py-1 rounded-full ${
                        ticketTab === "MARGIN" ? "bg-[#0A0B0A] text-[#F5F4EE]" : "text-[#5C615B]"
                      }`}
                    >
                      USDC Margin
                    </button>
                  </div>
                </div>

                {ticketTab === "ORDER" ? (
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setSide("LONG")}
                        className={`py-2 rounded-full text-xs font-mono font-semibold border ${
                          side === "LONG"
                            ? "bg-[#7BCB45] text-[#0A0B0A] border-[#7BCB45]"
                            : "bg-white text-[#5C615B] border-[#0A0B0A]/12"
                        }`}
                      >
                        LONG / BUY {symbol}
                      </button>
                      <button
                        type="button"
                        onClick={() => setSide("SHORT")}
                        className={`py-2 rounded-full text-xs font-mono font-semibold border ${
                          side === "SHORT"
                            ? "bg-[#F16B70] text-white border-[#F16B70]"
                            : "bg-white text-[#5C615B] border-[#0A0B0A]/12"
                        }`}
                      >
                        SHORT / SELL {symbol}
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-mono">
                      <label className="space-y-1">
                        <span className="text-[#5C615B]">Order Type</span>
                        <select
                          value={orderType}
                          onChange={(e) => setOrderType(e.target.value as "MARKET" | "LIMIT")}
                          className="w-full rounded-xl bg-[#F5F4EE] border border-[#0A0B0A]/12 px-3 py-2 text-[#0A0B0A]"
                        >
                          <option value="MARKET">Market (IOC)</option>
                          <option value="LIMIT">Limit</option>
                        </select>
                      </label>
                      <label className="space-y-1">
                        <span className="text-[#5C615B]">Size ({symbol})</span>
                        <input
                          type="number"
                          step="0.01"
                          min="0.001"
                          value={baseUnits}
                          onChange={(e) => setBaseUnits(e.target.value)}
                          className="w-full rounded-xl bg-[#F5F4EE] border border-[#0A0B0A]/12 px-3 py-2 text-[#0A0B0A]"
                        />
                      </label>
                      {orderType === "LIMIT" ? (
                        <label className="space-y-1">
                          <span className="text-[#5C615B]">Limit Price (USD)</span>
                          <input
                            type="number"
                            step="0.01"
                            placeholder={book?.midPrice ? book.midPrice.toFixed(2) : "0.00"}
                            value={limitPrice}
                            onChange={(e) => setLimitPrice(e.target.value)}
                            className="w-full rounded-xl bg-[#F5F4EE] border border-[#0A0B0A]/12 px-3 py-2 text-[#0A0B0A]"
                          />
                        </label>
                      ) : (
                        <div className="space-y-1">
                          <span className="text-[#5C615B]">Est. Notional</span>
                          <div className="rounded-xl bg-[#F5F4EE] border border-[#0A0B0A]/10 px-3 py-2 text-[#0A0B0A]">
                            {book?.midPrice
                              ? `$${(Number(baseUnits || 0) * book.midPrice).toFixed(2)}`
                              : "--"}
                          </div>
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={submitting || !isConnected}
                      onClick={() => void handlePlaceOrder()}
                      className="w-full py-2.5 rounded-full bg-[#0A0B0A] text-[#F5F4EE] text-xs font-mono font-semibold disabled:opacity-45"
                    >
                      {!isConnected
                        ? "Connect Solana Mainnet Wallet to Trade"
                        : submitting
                          ? "Signing Phoenix Mainnet Transaction..."
                          : `Place ${side} ${orderType} Order on Phoenix Mainnet`}
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3 text-xs font-mono">
                    <label className="block space-y-1">
                      <span className="text-[#5C615B]">USDC Margin Amount</span>
                      <input
                        type="number"
                        step="1"
                        min="1"
                        value={marginUsdc}
                        onChange={(e) => setMarginUsdc(e.target.value)}
                        className="w-full rounded-xl bg-[#F5F4EE] border border-[#0A0B0A]/12 px-3 py-2 text-[#0A0B0A]"
                      />
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        disabled={submitting || !isConnected}
                        onClick={() => void handleMarginAction("deposit")}
                        className="py-2.5 rounded-full bg-[#7BCB45] text-[#0A0B0A] font-semibold disabled:opacity-45"
                      >
                        {submitting ? "Signing..." : `Deposit ${marginUsdc} USDC`}
                      </button>
                      <button
                        type="button"
                        disabled={submitting || !isConnected}
                        onClick={() => void handleMarginAction("withdraw")}
                        className="py-2.5 rounded-full bg-[#0A0B0A] text-[#F5F4EE] font-semibold disabled:opacity-45"
                      >
                        {submitting ? "Signing..." : `Withdraw ${marginUsdc} USDC`}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            }
            bottom={
              <div className="text-[11px] font-mono text-[#5C615B]">
                Requires an onboarded Phoenix Perps trader account (
                <a
                  href="https://phoenix.trade"
                  target="_blank"
                  rel="noreferrer"
                  className="underline text-[#0A0B0A]"
                >
                  phoenix.trade
                </a>{" "}
                invite) and USDC margin · Non-custodial Solana Mainnet execution
              </div>
            }
          />
        </div>

        {/* Right 5 cols: Live L2 Orderbook Receipt */}
        <div className="lg:col-span-5">
          <ReceiptCard
            top={
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-[#0A0B0A]">Live L2 Orderbook</h2>
                  <span className="text-[11px] font-mono text-[#146C43]">LIVE · 4s</span>
                </div>

                {loading && !book ? (
                  <TableSkeleton rows={6} cols={2} />
                ) : (
                  <div className="space-y-3 font-mono text-xs">
                    {/* Asks (reversed so lowest ask is near spread) */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-[10.5px] text-[#7B807A] pb-1 border-b border-[#0A0B0A]/10">
                        <span>Ask Price (USD)</span>
                        <span>Size</span>
                      </div>
                      {[...(book?.asks ?? []).slice(0, 8)].reverse().map(([price, size], idx) => (
                        <div key={`a-${idx}`} className="relative flex justify-between py-0.5 px-1.5 rounded overflow-hidden">
                          <div
                            className="absolute inset-y-0 right-0 bg-[#F16B70]/18"
                            style={{ width: `${Math.min(100, (size / maxDepth) * 100)}%` }}
                          />
                          <span className="relative text-[#B42318] font-medium">${price.toFixed(2)}</span>
                          <span className="relative text-[#0A0B0A]">{size.toFixed(2)}</span>
                        </div>
                      ))}
                    </div>

                    {/* Mid Spread Bar */}
                    <div className="py-1.5 px-2.5 rounded-xl bg-[#F5F4EE] border border-[#0A0B0A]/10 flex justify-between items-center text-[11px]">
                      <span className="font-semibold text-[#0A0B0A]">
                        MID {book?.midPrice ? `$${book.midPrice.toFixed(2)}` : "--"}
                      </span>
                      <span className="text-[#5C615B]">
                        Spread {book?.spreadBps ?? "--"} bps
                      </span>
                    </div>

                    {/* Bids */}
                    <div className="space-y-1">
                      {(book?.bids ?? []).slice(0, 8).map(([price, size], idx) => (
                        <div key={`b-${idx}`} className="relative flex justify-between py-0.5 px-1.5 rounded overflow-hidden">
                          <div
                            className="absolute inset-y-0 right-0 bg-[#7BCB45]/22"
                            style={{ width: `${Math.min(100, (size / maxDepth) * 100)}%` }}
                          />
                          <span className="relative text-[#146C43] font-medium">${price.toFixed(2)}</span>
                          <span className="relative text-[#0A0B0A]">{size.toFixed(2)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            }
            bottom={
              <div className="text-xs font-mono text-[#5C615B]">
                Phoenix Perps Core · EtrnLzgbS7…1cjWih
              </div>
            }
          />
        </div>
      </div>
    </div>
  );
}
