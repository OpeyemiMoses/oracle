"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Check, Copy, Pencil, X } from "lucide-react";
import type { PredictionQuoteDTO, UnsignedTransactionBundleDTO } from "@oracle/validation";
import { DisclosureBanner, StatusBadge } from "@oracle/ui";
import { oracleApi } from "@/lib/api";
import { useOracleWallet } from "@/components/WalletProvider";
import { useToast } from "@/components/ToastProvider";
import { ReceiptCard } from "@/components/ReceiptCard";
import { CardSkeleton } from "@/components/Skeleton";

interface ParsedXResponse {
  parsed: {
    senderHandle: string;
    commandText: string;
    direction: string;
    side: "YES" | "NO";
    amountUsdc: number;
    matchedMarketTitle: string;
    matchedMarketAddress: string;
  };
  quote: PredictionQuoteDTO;
  prepared: UnsignedTransactionBundleDTO | null;
}

interface XStatusResponse {
  handle: string;
  canReadMentions: boolean;
  canPostReplies: boolean;
}

interface LinkedHandleState {
  linked: boolean;
  handle: string;
  buyingKeyPublicKey?: string;
  perTradeCapUsdc?: number;
  dailyCapUsdc?: number;
  expiresAt?: string;
  balances?: { solHuman: string; collateralHuman: string } | null;
}

interface XMentionItem {
  tweetId: string;
  author: string;
  text: string;
  createdAt: string | null;
  deepLink: string;
}

function TradeFromXInner() {
  const searchParams = useSearchParams();
  const { activePublicKey, isConnected, signAndSendPreparedTx } = useOracleWallet();
  const { toast } = useToast();

  const [xStatus, setXStatus] = useState<XStatusResponse | null>(null);
  const [mentions, setMentions] = useState<XMentionItem[]>([]);
  const [syncingMentions, setSyncingMentions] = useState(false);

  // Linked X Handle -> Autonomous Buying Key state (tied strictly to connected wallet)
  const [linkHandleInput, setLinkHandleInput] = useState("");
  const [perTradeCap, setPerTradeCap] = useState("5");
  const [dailyCap, setDailyCap] = useState("25");
  const [linking, setLinking] = useState(false);
  const [fundingKey, setFundingKey] = useState(false);
  const [withdrawingKey, setWithdrawingKey] = useState(false);
  const [copiedKey, setCopiedKey] = useState(false);
  const [editingLink, setEditingLink] = useState(false);
  const [editingSender, setEditingSender] = useState(false);
  const [linkedInfo, setLinkedInfo] = useState<LinkedHandleState | null>(null);

  // Command composer state
  const [senderHandle, setSenderHandle] = useState("");
  const [commandText, setCommandText] = useState("@oracle_fun buy 2 USDC YES on Solana");
  const [parsing, setParsing] = useState(false);
  const [autoRunning, setAutoRunning] = useState(false);
  const [result, setResult] = useState<ParsedXResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [executing, setExecuting] = useState(false);
  const [txReceipt, setTxReceipt] = useState<{
    signature: string;
    status: string;
    explorerUrl: string | null;
  } | null>(null);

  useEffect(() => {
    fetch("/api/v1/x/status")
      .then((r) => r.json())
      .then((d) => {
        const s = d as XStatusResponse;
        setXStatus(s);
        if (!searchParams.get("cmd") && s.handle) {
          setCommandText(`${s.handle} buy 2 USDC YES on Solana`);
        }
      })
      .catch(() => {});
  }, [searchParams]);

  const checkLinkedForWallet = useCallback(async (wallet: string | null) => {
    // Always clear previous wallet's X handle immediately when disconnected or switching wallets
    setLinkedInfo(null);
    setLinkHandleInput("");
    setSenderHandle("");
    setEditingLink(false);
    setEditingSender(false);
    if (!wallet) return;
    try {
      const resp = await fetch(`/api/v1/x/link-handle?wallet=${encodeURIComponent(wallet)}`);
      if (resp.ok) {
        const data = (await resp.json()) as LinkedHandleState;
        if (data.linked && data.handle) {
          setLinkedInfo(data);
          setLinkHandleInput(data.handle);
          setSenderHandle(data.handle);
        }
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    checkLinkedForWallet(activePublicKey);
  }, [activePublicKey, checkLinkedForWallet]);

  const handleLinkXAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isConnected || !activePublicKey) {
      toast("Connect your Solana Mainnet wallet first before linking your X handle.", {
        title: "Wallet Required",
        tone: "error",
      });
      return;
    }
    setLinking(true);
    try {
      const resp = await fetch("/api/v1/x/link-handle", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          handle: linkHandleInput,
          ownerWallet: activePublicKey,
          perTradeCapUsdc: Number(perTradeCap) || 5,
          dailyCapUsdc: Number(dailyCap) || 25,
          expiresInDays: 7,
        }),
      });
      const body = await resp.json();
      if (!resp.ok) throw new Error(body?.error?.message ?? "Failed to link X handle");
      setLinkedInfo({ linked: true, ...body });
      setSenderHandle(body.handle);
      setEditingLink(false);
      toast(`Linked ${body.handle} to a capped Mainnet Buying Key.`, {
        title: "X Account Linked",
        tone: "success",
      });
    } catch (err) {
      toast(err instanceof Error ? err.message : "Link failed", { title: "X Link", tone: "error" });
    } finally {
      setLinking(false);
    }
  };

  const handleRefreshLinkedKey = async () => {
    if (!activePublicKey) return;
    setFundingKey(true);
    try {
      await checkLinkedForWallet(activePublicKey);
      toast("Buying Key balance refreshed from Solana Mainnet.", {
        title: "Balance Updated",
        tone: "success",
      });
    } finally {
      setFundingKey(false);
    }
  };

  const handleWithdrawToMain = async () => {
    if (!activePublicKey || !linkedInfo?.handle) return;
    setWithdrawingKey(true);
    try {
      const resp = await fetch("/api/v1/x/withdraw-to-owner", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          ownerWallet: activePublicKey,
          handle: linkedInfo.handle,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data?.error?.message ?? "Withdraw failed");
      toast(
        `Withdrew ${data.sweptCollateralHuman} USDC + ${data.sweptSolHuman} SOL to your main wallet!`,
        { title: "Withdrawn", tone: "success" },
      );
      await checkLinkedForWallet(activePublicKey);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Withdraw failed", {
        title: "Withdraw",
        tone: "error",
      });
    } finally {
      setWithdrawingKey(false);
    }
  };

  const handleUnlink = async () => {
    if (!linkedInfo?.handle) return;
    await fetch("/api/v1/x/unlink-handle", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ handle: linkedInfo.handle }),
    });
    setLinkedInfo({ linked: false, handle: linkedInfo.handle });
    toast(`Revoked autonomous X Buying Key for ${linkedInfo.handle}.`, {
      title: "Revoked",
      tone: "info",
    });
  };

  const runParse = useCallback(
    async (cmd: string, handle: string) => {
      setParsing(true);
      setError(null);
      setTxReceipt(null);
      try {
        const resp = await fetch("/api/v1/x/parse-command", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            commandText: cmd,
            senderHandle: handle,
            walletPublicKey: activePublicKey ?? undefined,
          }),
        });
        const body = await resp.json();
        if (!resp.ok) throw new Error(body?.error?.message ?? "Failed to parse command");
        setResult(body as ParsedXResponse);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Command parse error");
      } finally {
        setParsing(false);
      }
    },
    [activePublicKey],
  );

  useEffect(() => {
    const cmdParam = searchParams.get("cmd");
    const handleParam = searchParams.get("handle");
    if (handleParam) setSenderHandle(handleParam);
    if (cmdParam) {
      setCommandText(cmdParam);
      runParse(cmdParam, handleParam ?? "@x_trader").catch(() => {});
    }
  }, [searchParams, runParse]);

  const handleSyncMentions = async () => {
    setSyncingMentions(true);
    try {
      const resp = await fetch("/api/v1/x/poll-mentions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ autoReply: false, maxResults: 10 }),
      });
      const body = await resp.json();
      if (!resp.ok) throw new Error(body?.error?.message ?? "Failed to sync mentions");
      setMentions(body.mentions ?? []);
      toast(`Synced ${body.count ?? 0} mention(s) for ${body.handle}.`, {
        title: "X Sync",
        tone: "success",
      });
    } catch (err) {
      toast(err instanceof Error ? err.message : "Unable to sync mentions", {
        title: "X Sync",
        tone: "error",
      });
    } finally {
      setSyncingMentions(false);
    }
  };

  const handleAutonomousExecute = async () => {
    setAutoRunning(true);
    setError(null);
    setTxReceipt(null);
    try {
      const resp = await fetch("/api/v1/x/execute-tweet", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ senderHandle, commandText }),
      });
      const body = await resp.json();
      if (!resp.ok) throw new Error(body?.error?.message ?? "Autonomous execution blocked");
      setTxReceipt({
        signature: body.signature,
        status: body.status,
        explorerUrl: body.explorerUrl,
      });
      toast(`Autonomous tweet swap executed (${body.status})!`, {
        title: "Tweet Executed",
        tone: "success",
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Autonomous execution failed";
      setError(msg);
      toast(msg, { title: "X Execution", tone: "error" });
    } finally {
      setAutoRunning(false);
    }
  };

  const handleSignParsed = async () => {
    if (!result || !activePublicKey) return;
    setExecuting(true);
    setError(null);
    try {
      let bundle = result.prepared;
      if (!bundle) {
        bundle = await oracleApi.prepareTrade({
          marketAddress: result.parsed.matchedMarketAddress,
          direction: result.parsed.direction as "usdcToYes" | "usdcToNo",
          amountInMicro: Math.round(result.parsed.amountUsdc * 1_000_000),
          slippageBps: 150,
          walletPublicKey: activePublicKey,
        });
      }
      const sig = await signAndSendPreparedTx(bundle.transactionBase64);
      const rec = await oracleApi.reconcileTransaction({
        signature: sig,
        walletPublicKey: activePublicKey,
        marketAddress: result.parsed.matchedMarketAddress,
        actionType: "PREDICT_SWAP",
      });
      setTxReceipt({
        signature: sig,
        status: rec.status,
        explorerUrl: rec.explorerUrl,
      });
      toast(`Swap ${rec.status} on Mainnet`, { title: "Trade Confirmed", tone: "success" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Transaction rejected or failed");
    } finally {
      setExecuting(false);
    }
  };

  const botHandle = xStatus?.handle ?? "@oracle_fun";
  const exampleCommands = [
    `${botHandle} buy 2 USDC YES on Solana`,
    `${botHandle} buy 5 USDC NO on Bitcoin`,
    `${botHandle} create market SOL > $200 in 24h with 5 USDC`,
    `${botHandle} create market BTC > $100,000 by Dec 14 20:00 UTC`,
  ];

  const shareReceiptLink =
    txReceipt && result
      ? `https://oracle-web-production-3ab15170.up.railway.app/app/trade-from-x?${new URLSearchParams({
          market: result.parsed.matchedMarketTitle,
          side: result.parsed.side,
          amount: `${result.parsed.amountUsdc} USDC`,
          handle: senderHandle || botHandle,
          tx: txReceipt.signature,
        }).toString()}`
      : null;

  const shareTweetUrl =
    txReceipt && result && shareReceiptLink
      ? `https://x.com/intent/tweet?text=${encodeURIComponent(
          `Position filled: ${result.parsed.amountUsdc} USDC ${result.parsed.side} on "${result.parsed.matchedMarketTitle}" via ${botHandle}.\nTx: ${txReceipt.signature.slice(0, 14)}…\n${shareReceiptLink}`,
        )}`
      : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-3xl font-semibold tracking-[-0.03em] text-[#0A0B0A]">
              Trade from X ({botHandle})
            </h1>
            <StatusBadge
              status={xStatus?.canReadMentions ? "LIVE" : "TESTNET"}
              label={xStatus?.canReadMentions ? `${botHandle} LIVE` : "MAINNET READY"}
            />
          </div>
          <p className="text-xs text-[#5C615B] mt-1 max-w-2xl">
            Link your X handle to a funded, capped Mainnet Buying Key so tweeting{" "}
            <span className="font-mono font-semibold text-[#0A0B0A]">{botHandle}</span> executes
            automatically on-chain and replies with your Solscan receipt, or sign manually below.
          </p>
        </div>
        <button
          type="button"
          onClick={handleSyncMentions}
          disabled={syncingMentions}
          className="oracle-btn-secondary text-xs font-mono"
        >
          {syncingMentions ? "Syncing..." : `Sync ${botHandle} Mentions →`}
        </button>
      </div>

      {/* Step 1: Link X Handle -> Capped Mainnet Buying Key */}
      <ReceiptCard
        top={
          <form onSubmit={handleLinkXAccount} className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-[11px] font-mono uppercase tracking-[0.08em] text-[#146C43] font-semibold">
                  AUTONOMOUS TWEET TRADING · LINK YOUR X HANDLE
                </div>
                <p className="text-xs text-[#5C615B] mt-0.5">
                  Binds your X handle to a dedicated capped Mainnet Buying Key. Tweets from this
                  handle execute directly within your per-trade &amp; daily limits.
                </p>
              </div>
              {linkedInfo?.linked && (
                <div className="flex items-center gap-2.5">
                  <StatusBadge status="LIVE" label={`LINKED: ${linkedInfo.handle}`} />
                  <button
                    type="button"
                    title={editingLink ? "Close edit" : "Edit X handle & caps"}
                    onClick={() => setEditingLink((v) => !v)}
                    className="p-1.5 rounded-full hover:bg-[#0A0B0A]/8 text-[#5C615B] hover:text-[#0A0B0A] transition-colors"
                  >
                    {editingLink ? <X className="w-3.5 h-3.5" /> : <Pencil className="w-3.5 h-3.5" />}
                  </button>
                </div>
              )}
            </div>

            {(!linkedInfo?.linked || editingLink) && (
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs items-end">
                <div>
                  <label className="block text-[#5C615B] mb-1">Your X Handle</label>
                  <input
                    value={linkHandleInput}
                    onChange={(e) => setLinkHandleInput(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#0A0B0A]/14 bg-[#F5F4EE] font-mono text-[#0A0B0A]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[#5C615B] mb-1">Per-Trade Cap (USDC)</label>
                  <input
                    type="number"
                    min="0.5"
                    step="0.5"
                    value={perTradeCap}
                    onChange={(e) => setPerTradeCap(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#0A0B0A]/14 bg-[#F5F4EE] font-mono text-[#0A0B0A]"
                  />
                </div>
                <div>
                  <label className="block text-[#5C615B] mb-1">Daily Cap (USDC)</label>
                  <input
                    type="number"
                    min="1"
                    value={dailyCap}
                    onChange={(e) => setDailyCap(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#0A0B0A]/14 bg-[#F5F4EE] font-mono text-[#0A0B0A]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={linking || !isConnected}
                  className="py-2.5 px-4 rounded-full bg-[#0A0B0A] text-[#F5F4EE] font-semibold hover:bg-[#1A1C1A] disabled:opacity-45"
                >
                  {!isConnected
                    ? "Connect Wallet First"
                    : linking
                      ? "Linking..."
                      : linkedInfo?.linked
                        ? "Save X Caps"
                        : "Link X & Create Key"}
                </button>
              </div>
            )}
          </form>
        }
        bottom={
          linkedInfo?.linked && linkedInfo.buyingKeyPublicKey ? (
            <div className="space-y-3 text-xs font-mono">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-[#0A0B0A]">
                    <span className="text-[#5C615B]">Buying Key:</span>
                    <button
                      type="button"
                      title="Copy full Buying Key address"
                      onClick={() => {
                        if (linkedInfo.buyingKeyPublicKey) {
                          navigator.clipboard.writeText(linkedInfo.buyingKeyPublicKey).catch(() => {});
                          setCopiedKey(true);
                          setTimeout(() => setCopiedKey(false), 1800);
                          toast("Buying Key address copied!", { title: "Copied", tone: "success" });
                        }
                      }}
                      className="inline-flex items-center gap-1.5 text-[#0A0B0A] hover:text-[#146C43] transition-colors"
                    >
                      <span>
                        {linkedInfo.buyingKeyPublicKey.slice(0, 6)}...
                        {linkedInfo.buyingKeyPublicKey.slice(-4)}
                      </span>
                      {copiedKey ? (
                        <Check className="w-3.5 h-3.5 text-[#146C43]" />
                      ) : (
                        <Copy className="w-3.5 h-3.5 text-[#5C615B]" />
                      )}
                    </button>
                    {activePublicKey && (
                      <span className="text-[11px] text-[#7B807A] ml-2">
                        · Owner: {activePublicKey.slice(0, 4)}...{activePublicKey.slice(-4)}
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-[#7B807A]">
                    Balance:{" "}
                    <span className="text-[#146C43] font-semibold">
                      {linkedInfo.balances
                        ? `${linkedInfo.balances.collateralHuman} USDC · ${linkedInfo.balances.solHuman} SOL`
                        : "0.00 USDC"}
                    </span>{" "}
                    · Cap: {linkedInfo.perTradeCapUsdc} USDC/tweet · {linkedInfo.dailyCapUsdc} USDC/day
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    disabled={fundingKey}
                    onClick={handleRefreshLinkedKey}
                    className="oracle-btn-secondary text-xs font-mono text-[#0B7A70]"
                  >
                    {fundingKey ? "Refreshing..." : "Refresh Balance"}
                  </button>
                  <button
                    type="button"
                    disabled={withdrawingKey || !activePublicKey}
                    onClick={handleWithdrawToMain}
                    className="oracle-btn-secondary text-xs font-mono text-[#146C43]"
                  >
                    {withdrawingKey ? "Withdrawing..." : "Withdraw to Main Wallet"}
                  </button>
                  <button
                    type="button"
                    onClick={handleUnlink}
                    className="oracle-btn-secondary text-xs font-mono text-[#B42318]"
                  >
                    Revoke X Key
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-[11.5px] font-mono text-[#7B807A]">
              Link your X handle above to generate a funded Mainnet Buying Key for autonomous tweet
              execution.
            </div>
          )
        }
      />

      {mentions.length > 0 && (
        <DisclosureBanner title={`Synced ${mentions.length} Live Mention(s)`} tone="info">
          <div className="space-y-1.5 mt-1">
            {mentions.slice(0, 4).map((m) => (
              <button
                key={m.tweetId}
                type="button"
                onClick={() => {
                  setSenderHandle(m.author);
                  setCommandText(m.text);
                  runParse(m.text, m.author).catch(() => {});
                }}
                className="block w-full text-left text-xs font-mono hover:underline"
              >
                {m.author}: {m.text}
              </button>
            ))}
          </div>
        </DisclosureBanner>
      )}

      {/* Step 2: Composer & Receipt */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6">
          <ReceiptCard
            top={
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  runParse(commandText, senderHandle);
                }}
                className="space-y-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-mono text-[#7B807A]">TWEET COMMAND COMPOSER</div>
                  {linkedInfo?.linked && (
                    <div className="flex items-center gap-1.5 text-xs font-mono text-[#5C615B]">
                      <span>{senderHandle}</span>
                      <button
                        type="button"
                        title={editingSender ? "Done editing sender" : "Edit sender X handle"}
                        onClick={() => setEditingSender((v) => !v)}
                        className="p-1 rounded-full hover:bg-[#0A0B0A]/8 text-[#5C615B] hover:text-[#0A0B0A] transition-colors"
                      >
                        {editingSender ? <X className="w-3.5 h-3.5" /> : <Pencil className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  )}
                </div>
                <div className="space-y-3 text-xs">
                  {(!linkedInfo?.linked || editingSender) && (
                    <div>
                      <label className="block text-[#5C615B] mb-1">Sender X Handle</label>
                      <input
                        value={senderHandle}
                        onChange={(e) => setSenderHandle(e.target.value)}
                        className="w-full px-3.5 py-2 rounded-xl border border-[#0A0B0A]/14 bg-[#F5F4EE] font-mono text-[#0A0B0A]"
                      />
                    </div>
                  )}
                  <div>
                    <label className="block text-[#5C615B] mb-1">Tweet Text</label>
                    <textarea
                      rows={3}
                      value={commandText}
                      onChange={(e) => setCommandText(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#0A0B0A]/14 bg-[#F5F4EE] text-sm font-mono text-[#0A0B0A]"
                      required
                    />
                  </div>
                  <div className="flex flex-wrap gap-3">
                    {exampleCommands.map((cmd) => (
                      <button
                        key={cmd}
                        type="button"
                        onClick={() => setCommandText(cmd)}
                        className="oracle-btn-secondary text-[11px] font-mono text-[#5C615B]"
                      >
                        {cmd}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="submit"
                    disabled={parsing}
                    className="flex-1 py-2.5 px-4 rounded-full bg-[#0A0B0A] text-[#F5F4EE] text-xs font-semibold hover:bg-[#1A1C1A] disabled:opacity-50"
                  >
                    {parsing ? "Quoting..." : "Preview Quote"}
                  </button>
                  <button
                    type="button"
                    disabled={autoRunning}
                    onClick={handleAutonomousExecute}
                    className="flex-1 py-2.5 px-4 rounded-full bg-[#A3E635] text-[#0A0B0A] text-xs font-semibold hover:bg-[#8fdc5a] disabled:opacity-50"
                  >
                    {autoRunning ? "Executing..." : "Run Autonomous Tweet Swap"}
                  </button>
                </div>
              </form>
            }
            bottom={
              <div className="text-[11px] font-mono text-[#7B807A]">
                Syntax: {botHandle} buy &lt;amount&gt; USDC &lt;YES|NO&gt; on &lt;topic&gt;
              </div>
            }
          />
        </div>

        <div className="lg:col-span-6">
          <ReceiptCard
            variant="dark"
            top={
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono text-[#14F1D9]">EXECUTION RECEIPT</span>
                  {result && (
                    <span className="text-[11px] font-mono text-[#F5F4EE]/60">
                      {result.parsed.senderHandle}
                    </span>
                  )}
                </div>

                {error && <div className="text-xs font-mono text-[#F16B70]">{error}</div>}

                {!result ? (
                  <p className="text-xs text-[#F5F4EE]/60">
                    Click <strong>Preview Quote</strong> to review &amp; sign manually, or{" "}
                    <strong>Run Autonomous Tweet Swap</strong> using your linked X Buying Key.
                  </p>
                ) : (
                  <div className="space-y-3 text-xs">
                    <div>
                      <div className="text-[11px] font-mono text-[#F5F4EE]/55">MATCHED MARKET</div>
                      <div className="text-sm font-semibold text-[#F5F4EE] mt-0.5">
                        {result.parsed.matchedMarketTitle}
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 font-mono">
                      <div className="p-2.5 rounded-xl bg-[#181B18] border border-[#F5F4EE]/12">
                        <div className="text-[10px] text-[#F5F4EE]/55">SIDE</div>
                        <div
                          className={`text-sm font-bold ${
                            result.parsed.side === "YES" ? "text-[#A3E635]" : "text-[#F16B70]"
                          }`}
                        >
                          {result.parsed.side}
                        </div>
                      </div>
                      <div className="p-2.5 rounded-xl bg-[#181B18] border border-[#F5F4EE]/12">
                        <div className="text-[10px] text-[#F5F4EE]/55">SPEND</div>
                        <div className="text-sm font-semibold text-[#F5F4EE]">
                          {result.parsed.amountUsdc} USDC
                        </div>
                      </div>
                      <div className="p-2.5 rounded-xl bg-[#181B18] border border-[#F5F4EE]/12">
                        <div className="text-[10px] text-[#F5F4EE]/55">EST. OUT</div>
                        <div className="text-sm font-semibold text-[#14F1D9]">
                          {(Number(result.quote.expectedOutMicro) / 1_000_000).toFixed(3)}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            }
            bottom={
              <div className="space-y-2.5">
                {result &&
                  (!isConnected ? (
                    <div className="text-xs text-[#F5F4EE]/65">
                      Connect your Solana Mainnet wallet in the header to sign this order.
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={handleSignParsed}
                      disabled={executing}
                      className="w-full py-2.5 rounded-full bg-[#A3E635] text-[#0A0B0A] text-xs font-semibold disabled:opacity-40"
                    >
                      {executing ? "Signing on Mainnet..." : "Sign with Connected Wallet"}
                    </button>
                  ))}

                {txReceipt && (
                  <div className="p-3 rounded-xl bg-[#181B18] border border-[#A3E635]/35 text-xs font-mono space-y-2">
                    <div className="text-[#A3E635] font-semibold">
                      Receipt Status: {txReceipt.status}
                    </div>
                    <div className="text-[#F5F4EE]/70 break-all">{txReceipt.signature}</div>
                    <div className="flex flex-wrap items-center gap-3">
                      {txReceipt.explorerUrl && (
                        <a
                          href={txReceipt.explorerUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="underline text-[#14F1D9]"
                        >
                          Verify on Solscan ↗
                        </a>
                      )}
                      {shareTweetUrl && (
                        <a
                          href={shareTweetUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="px-3 py-1 rounded-full bg-[#F5F4EE] text-[#0A0B0A] font-semibold"
                        >
                          Share Receipt on X ↗
                        </a>
                      )}
                    </div>
                  </div>
                )}
              </div>
            }
          />
        </div>
      </div>
    </div>
  );
}

export default function TradeFromXPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-5xl space-y-6">
          <CardSkeleton lines={4} />
        </div>
      }
    >
      <TradeFromXInner />
    </Suspense>
  );
}
