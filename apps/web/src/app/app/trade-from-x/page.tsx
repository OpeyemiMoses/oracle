"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { PredictionQuoteDTO, UnsignedTransactionBundleDTO } from "@oracle/validation";
import { DisclosureBanner, StatusBadge } from "@oracle/ui";
import { oracleApi } from "@/lib/api";
import { useOracleWallet } from "@/components/WalletProvider";
import { ReceiptCard } from "@/components/ReceiptCard";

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
  username: string;
  botUserId: string | null;
  canReadMentions: boolean;
  canPostReplies: boolean;
  webhookConfigured: boolean;
  publicUrl: string;
  webhookUrl: string;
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
  const { activePublicKey, isConnected, burnerEnabled, enableDevnetBurner, signAndSendPreparedTx } =
    useOracleWallet();

  const [xStatus, setXStatus] = useState<XStatusResponse | null>(null);
  const [mentions, setMentions] = useState<XMentionItem[]>([]);
  const [syncingMentions, setSyncingMentions] = useState(false);
  const [syncMsg, setSyncMsg] = useState<string | null>(null);

  const [senderHandle, setSenderHandle] = useState("@oracle_trader");
  const [commandText, setCommandText] = useState("@oracle_fun buy 5 mUSDC YES on Solana");
  const [parsing, setParsing] = useState(false);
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
          setCommandText(`${s.handle} buy 5 mUSDC YES on Solana`);
        }
      })
      .catch(() => {});
  }, [searchParams]);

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

  // Auto-populate & parse deep links (?cmd=...&handle=...) from X replies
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
    setSyncMsg(null);
    try {
      const resp = await fetch("/api/v1/x/poll-mentions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ autoReply: false, maxResults: 10 }),
      });
      const body = await resp.json();
      if (!resp.ok) throw new Error(body?.error?.message ?? "Failed to sync X mentions");
      setMentions(body.mentions ?? []);
      setSyncMsg(`Synced ${body.count ?? 0} live mention(s) for ${body.handle}.`);
    } catch (err) {
      setSyncMsg(err instanceof Error ? err.message : "Unable to sync mentions");
    } finally {
      setSyncingMentions(false);
    }
  };

  const handleParse = async (e: React.FormEvent) => {
    e.preventDefault();
    await runParse(commandText, senderHandle);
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
    } catch (err) {
      setError(err instanceof Error ? err.message : "Transaction rejected or failed");
    } finally {
      setExecuting(false);
    }
  };

  const botHandle = xStatus?.handle ?? "@oracle_fun";
  const exampleCommands = [
    `${botHandle} buy 5 mUSDC YES on Solana`,
    `${botHandle} buy 10 mUSDC NO on Bitcoin`,
    `${botHandle} buy 3 mUSDC YES on ETH`,
  ];

  const shareTweetUrl =
    txReceipt && result
      ? `https://x.com/intent/tweet?text=${encodeURIComponent(
          `Just traded ${result.parsed.amountUsdc} mUSDC ${result.parsed.side} on "${result.parsed.matchedMarketTitle}" via ${botHandle} on Solana Devnet.\nReceipt: ${txReceipt.explorerUrl ?? txReceipt.signature}`,
        )}`
      : null;

  return (
    <div className="space-y-6">
      <div>
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-3xl font-semibold tracking-[-0.03em] text-[#0A0B0A]">
            Trade from X ({botHandle})
          </h1>
          <StatusBadge
            status={xStatus?.canReadMentions ? "LIVE" : "TESTNET"}
            label={xStatus?.canReadMentions ? "X API V2 CONNECTED" : "NON-CUSTODIAL INTENT PARSER"}
          />
        </div>
        <p className="text-xs text-[#5C615B] mt-1 max-w-2xl">
          Mention <span className="font-mono font-semibold text-[#0A0B0A]">{botHandle}</span> on X
          with a plain-English trade intent. ORACLE matches the live PREDICT Devnet market, computes
          an exact pm-AMM quote, and generates a non-custodial deep link so only your wallet signs.
        </p>
      </div>

      {/* Live X Account Connection Card */}
      <ReceiptCard
        top={
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="text-[11px] font-mono uppercase tracking-[0.08em] text-[#7B807A]">
                X ACCOUNT CONNECTION · {botHandle}
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                <StatusBadge
                  status={xStatus?.canReadMentions ? "LIVE" : "UNAVAILABLE"}
                  label={xStatus?.canReadMentions ? "MENTIONS READ: LIVE" : "SET X_BEARER_TOKEN"}
                />
                <StatusBadge
                  status={xStatus?.canPostReplies ? "LIVE" : "SIMULATED"}
                  label={xStatus?.canPostReplies ? "AUTO-REPLY: LIVE" : "AUTO-REPLY: OAUTH KEYS"}
                />
                <StatusBadge
                  status={xStatus?.webhookConfigured ? "LIVE" : "SIMULATED"}
                  label={xStatus?.webhookConfigured ? "CRC WEBHOOK: READY" : "CRC WEBHOOK: SET SECRET"}
                />
              </div>
            </div>
            <button
              type="button"
              onClick={handleSyncMentions}
              disabled={syncingMentions}
              className="px-4 py-2 rounded-full bg-[#0A0B0A] text-[#F5F4EE] text-xs font-semibold hover:bg-[#1A1C1A] disabled:opacity-45 shrink-0 self-start md:self-auto"
            >
              {syncingMentions ? "Syncing X API v2..." : `Sync Live ${botHandle} Mentions`}
            </button>
          </div>
        }
        bottom={
          <div className="space-y-2 text-[11.5px] font-mono text-[#5C615B]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>Webhook CRC Endpoint: {xStatus?.webhookUrl ?? "/api/v1/x/webhook"}</span>
              {syncMsg && <span className="text-[#0A0B0A] font-semibold">{syncMsg}</span>}
            </div>
            {mentions.length > 0 && (
              <div className="pt-2 border-t border-[#0A0B0A]/10 space-y-1.5">
                {mentions.slice(0, 5).map((m) => (
                  <button
                    key={m.tweetId}
                    type="button"
                    onClick={() => {
                      setSenderHandle(m.author);
                      setCommandText(m.text);
                      runParse(m.text, m.author).catch(() => {});
                    }}
                    className="w-full text-left p-2.5 rounded-xl bg-[#F5F4EE] hover:bg-[#EAE8DF] transition-colors flex items-center justify-between gap-2"
                  >
                    <span className="truncate text-[#0A0B0A]">
                      <strong>{m.author}:</strong> {m.text}
                    </span>
                    <span className="text-[#146C43] shrink-0">Load →</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        }
      />

      <DisclosureBanner title="Non-Custodial X Execution" tone="info">
        Parsing a social mention never moves funds automatically. Every parsed intent produces a
        transparent quote and unsigned Solana transaction for explicit wallet confirmation.
      </DisclosureBanner>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6">
          <ReceiptCard
            top={
              <form onSubmit={handleParse} className="space-y-4">
                <div className="text-xs font-mono text-[#7B807A]">COMPOSER · X COMMAND PARSER</div>
                <div className="space-y-3 text-xs">
                  <div>
                    <label className="block text-[#5C615B] mb-1">Sender X Handle</label>
                    <input
                      value={senderHandle}
                      onChange={(e) => setSenderHandle(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-[#0A0B0A]/14 bg-[#F5F4EE] font-mono text-[#0A0B0A]"
                    />
                  </div>
                  <div>
                    <label className="block text-[#5C615B] mb-1">Mention Command</label>
                    <textarea
                      rows={3}
                      value={commandText}
                      onChange={(e) => setCommandText(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#0A0B0A]/14 bg-[#F5F4EE] text-sm font-mono text-[#0A0B0A]"
                      required
                    />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {exampleCommands.map((cmd) => (
                      <button
                        key={cmd}
                        type="button"
                        onClick={() => setCommandText(cmd)}
                        className="px-2.5 py-1 rounded-full bg-[#F5F4EE] border border-[#0A0B0A]/12 text-[11px] font-mono text-[#5C615B] hover:text-[#0A0B0A]"
                      >
                        {cmd}
                      </button>
                    ))}
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={parsing}
                  className="w-full py-2.5 rounded-full bg-[#0A0B0A] text-[#F5F4EE] text-xs font-semibold hover:bg-[#1A1C1A] disabled:opacity-50"
                >
                  {parsing ? "Matching PREDICT Market & Quoting..." : "Parse Command & Build Quote"}
                </button>
              </form>
            }
            bottom={
              <div className="text-[11px] font-mono text-[#7B807A]">
                Syntax: {botHandle} buy &lt;amount&gt; mUSDC &lt;YES|NO&gt; on &lt;topic&gt;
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
                  <span className="text-xs font-mono text-[#14F1D9]">PARSED INTENT RECEIPT</span>
                  {result && (
                    <span className="text-[11px] font-mono text-[#F5F4EE]/60">
                      {result.parsed.senderHandle}
                    </span>
                  )}
                </div>

                {error && <div className="text-xs font-mono text-[#F16B70]">{error}</div>}

                {!result ? (
                  <p className="text-xs text-[#F5F4EE]/60">
                    Submit a command on the left — or click a synced mention above — to match a live
                    Devnet market and preview the exact on-chain quote.
                  </p>
                ) : (
                  <div className="space-y-3 text-xs">
                    <div>
                      <div className="text-[11px] font-mono text-[#F5F4EE]/55">MATCHED MARKET</div>
                      <div className="text-sm font-semibold text-[#F5F4EE] mt-0.5">
                        {result.parsed.matchedMarketTitle}
                      </div>
                      <div className="text-[10.5px] font-mono text-[#F5F4EE]/45 break-all mt-0.5">
                        {result.parsed.matchedMarketAddress}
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
                          {result.parsed.amountUsdc} mUSDC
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
                {!result ? (
                  <div className="text-[11px] font-mono text-[#F5F4EE]/45">
                    Awaiting parsed intent...
                  </div>
                ) : !isConnected ? (
                  burnerEnabled ? (
                    <button
                      type="button"
                      onClick={enableDevnetBurner}
                      className="w-full py-2.5 rounded-full bg-[#9945FF] text-white text-xs font-semibold"
                    >
                      Launch Devnet Burner to Sign
                    </button>
                  ) : (
                    <div className="text-xs text-[#F5F4EE]/65">
                      Connect a Solana Devnet wallet above to sign this intent.
                    </div>
                  )
                ) : (
                  <button
                    type="button"
                    onClick={handleSignParsed}
                    disabled={executing}
                    className="w-full py-2.5 rounded-full bg-[#A3E635] text-[#0A0B0A] text-xs font-semibold disabled:opacity-40"
                  >
                    {executing ? "Signing on Devnet..." : "Sign & Execute on Solana Devnet"}
                  </button>
                )}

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
        <div className="text-xs font-mono text-[#5C615B]">Loading Trade-from-X workspace...</div>
      }
    >
      <TradeFromXInner />
    </Suspense>
  );
}
