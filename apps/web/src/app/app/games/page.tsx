"use client";

import React, { useCallback, useEffect, useState } from "react";
import { DisclosureBanner, StatusBadge } from "@oracle/ui";
import { useOracleWallet } from "@/components/WalletProvider";
import { ReceiptCard } from "@/components/ReceiptCard";
import { OracleMascot } from "@/components/OracleMascot";
import { CandleHopGame } from "@/components/CandleHopGame";
import { LineRiderGame } from "@/components/LineRiderGame";
import { MoonshotAndRangeGames } from "@/components/MoonshotAndRangeGames";

interface BetVaultItem {
  address: string;
  vaultId: string;
  name: string;
  yesTotalMicro: string;
  noTotalMicro: string;
  commitCount: number;
  launched: boolean;
  settled: boolean;
}

interface LeaderboardEntry {
  id: string;
  gameType: string;
  score: number;
  wallet: string | null;
  completedAt: string;
}

export default function GamesPage() {
  const { activePublicKey, isConnected, signAndSendPreparedTx, setPendingTx } = useOracleWallet();
  const [tab, setTab] = useState<"candle-hop" | "line-rider" | "moonshot" | "range" | "duels">("candle-hop");
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [vaults, setVaults] = useState<BetVaultItem[]>([]);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [lineRiderSession, setLineRiderSession] = useState<{ id: string; seed: number } | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  // Create Bet Vault v2 form
  const [duelTitle, setDuelTitle] = useState("SOL > $180 in 1h");
  const [creatingDuel, setCreatingDuel] = useState(false);

  const load = useCallback(async () => {
    const [lb, bv] = await Promise.all([
      fetch("/api/v1/games/leaderboard").then((r) => r.json()).catch(() => ({ items: [] })),
      fetch("/api/v1/bet-vaults").then((r) => r.json()).catch(() => ({ vaults: [] })),
    ]);
    setLeaderboard(lb.items ?? []);
    setVaults(bv.vaults ?? []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const ensureCandleHopSession = useCallback(async (): Promise<string | null> => {
    if (sessionId) return sessionId;
    const resp = await fetch("/api/v1/games/CANDLE_HOP/sessions", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ wallet: activePublicKey ?? undefined }),
    });
    if (!resp.ok) return null;
    const sess = await resp.json();
    setSessionId(sess.id);
    return sess.id as string;
  }, [activePublicKey, sessionId]);

  const ensureLineRiderSession = useCallback(async () => {
    if (lineRiderSession) return lineRiderSession;
    const resp = await fetch("/api/v1/games/LINE_RIDER/sessions", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ wallet: activePublicKey ?? undefined }),
    });
    if (!resp.ok) return null;
    const sess = await resp.json();
    const created = { id: sess.id as string, seed: Number(sess.seed) };
    setLineRiderSession(created);
    return created;
  }, [activePublicKey, lineRiderSession]);

  useEffect(() => {
    if (tab === "candle-hop" && !sessionId) {
      ensureCandleHopSession().catch(() => {});
    }
    if (tab === "line-rider" && !lineRiderSession) {
      ensureLineRiderSession().catch(() => {});
    }
  }, [tab, sessionId, lineRiderSession, ensureCandleHopSession, ensureLineRiderSession]);

  const handleLineRiderSubmit = useCallback(
    async (checkpoints: number[]) => {
      const sess = await ensureLineRiderSession();
      if (!sess) return null;
      const resp = await fetch(`/api/v1/games/sessions/${sess.id}/complete`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          claimedScore: 0,
          eventsCount: checkpoints.length,
          replayTrace: { checkpoints },
        }),
      });
      const body = await resp.json();
      if (resp.ok) {
        setMsg(
          `Server-replayed Line Rider score: ${body.score} pts (MAE ${body.meanAbsError ?? "—"}).`,
        );
        await load();
        return {
          verifiedScore: Number(body.score),
          curve: (body.curve as number[] | null) ?? null,
          meanAbsError: typeof body.meanAbsError === "number" ? body.meanAbsError : null,
        };
      }
      setMsg(body?.error?.message ?? "Wait 2 seconds before locking forecast.");
      return null;
    },
    [ensureLineRiderSession, load],
  );

  const handleCandleHopFinish = useCallback(
    async (score: number, jumps: number) => {
      const sid = await ensureCandleHopSession();
      if (!sid) return;
      const resp = await fetch(`/api/v1/games/sessions/${sid}/complete`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ claimedScore: score, eventsCount: jumps }),
      });
      const body = await resp.json();
      if (resp.ok) {
        setMsg(`Verified Candle Hop score recorded: ${body.score} pts!`);
        setSessionId(null);
        await load();
      } else {
        setMsg(`Run ended (${score} pts): ${body?.error?.message ?? "score not recorded"}`);
        setSessionId(null);
      }
    },
    [ensureCandleHopSession, load],
  );

  const handleCreateDuel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePublicKey) return;
    setCreatingDuel(true);
    setMsg(null);
    try {
      const resp = await fetch("/api/v1/bet-vaults/create/prepare", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          walletPublicKey: activePublicKey,
          name: duelTitle,
          commitDurationSecs: 300,
          marketDurationSecs: 3600,
          minTotalMicro: 10_000_000,
        }),
      });
      const bundle = await resp.json();
      if (!resp.ok) throw new Error(bundle?.error?.message ?? "Failed to build Bet Vault tx");
      const sig = await signAndSendPreparedTx(bundle.transactionBase64);
      setPendingTx({
        signature: sig,
        status: "PENDING",
        label: `Create PREDICT Bet Vault Duel "${duelTitle}"`,
      });
      setMsg(`On-chain Bet Vault v2 creation submitted: ${sig}`);
      await load();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Duel creation cancelled");
    } finally {
      setCreatingDuel(false);
    }
  };

  const handleCommitDuel = async (vaultAddress: string, side: "yes" | "no") => {
    if (!activePublicKey) return;
    try {
      const resp = await fetch("/api/v1/bet-vaults/commit/prepare", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          walletPublicKey: activePublicKey,
          betVaultAddress: vaultAddress,
          side,
          amountMicro: 5_000_000,
        }),
      });
      const bundle = await resp.json();
      if (!resp.ok) throw new Error(bundle?.error?.message ?? "Failed to build commit tx");
      const sig = await signAndSendPreparedTx(bundle.transactionBase64);
      setPendingTx({
        signature: sig,
        status: "PENDING",
        label: `Commit 5 mUSDC ${side.toUpperCase()} to Bet Vault`,
      });
      setMsg(`Committed 5 mUSDC ${side.toUpperCase()}: ${sig}`);
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Commit failed");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-3xl font-semibold tracking-[-0.03em] text-[#0A0B0A]">
              Games &amp; On-Chain Duels
            </h1>
            <StatusBadge
              status={tab === "duels" ? "TESTNET" : "SIMULATED"}
              label={tab === "duels" ? "PREDICT BET VAULT V2" : "SIMULATED · POINTS ONLY"}
            />
          </div>
          <p className="text-xs text-[#5C615B] mt-1">
            Playable Candle Hop arcade runner (virtual points) alongside real Solana Devnet PREDICT
            Bet Vault v2 Duels.
          </p>
        </div>
        <OracleMascot state="excited" size={76} />
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTab("candle-hop")}
          className={`px-4 py-2 rounded-full text-xs font-semibold transition-colors ${
            tab === "candle-hop"
              ? "bg-[#0A0B0A] text-[#F5F4EE]"
              : "bg-white border border-[#0A0B0A]/14 text-[#5C615B]"
          }`}
        >
          Candle Hop Arcade (Simulated)
        </button>
        <button
          type="button"
          onClick={() => setTab("line-rider")}
          className={`px-4 py-2 rounded-full text-xs font-semibold transition-colors ${
            tab === "line-rider"
              ? "bg-[#0A0B0A] text-[#F5F4EE]"
              : "bg-white border border-[#0A0B0A]/14 text-[#5C615B]"
          }`}
        >
          Line Rider (Seeded)
        </button>
        <button
          type="button"
          onClick={() => setTab("moonshot")}
          className={`px-4 py-2 rounded-full text-xs font-semibold transition-colors ${
            tab === "moonshot"
              ? "bg-[#0A0B0A] text-[#F5F4EE]"
              : "bg-white border border-[#0A0B0A]/14 text-[#5C615B]"
          }`}
        >
          Moonshot Target
        </button>
        <button
          type="button"
          onClick={() => setTab("range")}
          className={`px-4 py-2 rounded-full text-xs font-semibold transition-colors ${
            tab === "range"
              ? "bg-[#0A0B0A] text-[#F5F4EE]"
              : "bg-white border border-[#0A0B0A]/14 text-[#5C615B]"
          }`}
        >
          Price Range
        </button>
        <button
          type="button"
          onClick={() => setTab("duels")}
          className={`px-4 py-2 rounded-full text-xs font-semibold transition-colors ${
            tab === "duels"
              ? "bg-[#0A0B0A] text-[#F5F4EE]"
              : "bg-white border border-[#0A0B0A]/14 text-[#5C615B]"
          }`}
        >
          PREDICT Bet Vault Duels (Devnet On-Chain)
        </button>
      </div>

      {msg && <DisclosureBanner title="Status" tone="info">{msg}</DisclosureBanner>}

      {tab !== "duels" ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7">
            <ReceiptCard
              variant="dark"
              top={
                tab === "candle-hop" ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h2 className="text-base font-semibold text-[#F5F4EE]">Candle Hop</h2>
                      <span className="text-[11px] font-mono text-[#E9B85B]">SIMULATED · NO REAL MONEY</span>
                    </div>
                    <CandleHopGame onFinish={handleCandleHopFinish} />
                  </div>
                ) : tab === "line-rider" ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h2 className="text-base font-semibold text-[#F5F4EE]">Line Rider Forecaster</h2>
                      <span className="text-[11px] font-mono text-[#14F1D9]">SERVER-SEEDED REPLAY</span>
                    </div>
                    <LineRiderGame
                      seed={lineRiderSession?.seed ?? null}
                      onSubmitForecast={handleLineRiderSubmit}
                      onResetSession={() => setLineRiderSession(null)}
                    />
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h2 className="text-base font-semibold text-[#F5F4EE]">
                        {tab === "moonshot" ? "Moonshot Target" : "Price Range"}
                      </h2>
                      <span className="text-[11px] font-mono text-[#A3E635]">
                        PHOENIX REF · POINTS ONLY
                      </span>
                    </div>
                    <MoonshotAndRangeGames
                      mode={tab}
                      onRecorded={(m) => {
                        setMsg(m);
                        load().catch(() => {});
                      }}
                    />
                  </div>
                )
              }
              bottom={
                <div className="text-xs font-mono text-[#F5F4EE]/65">
                  Server-issued session:{" "}
                  {tab === "candle-hop"
                    ? sessionId
                      ? `${sessionId.slice(0, 12)}…`
                      : "initializing"
                    : lineRiderSession
                      ? `${lineRiderSession.id.slice(0, 12)}… (seed ${lineRiderSession.seed})`
                      : "initializing"}
                </div>
              }
            />
          </div>

          <div className="lg:col-span-5">
            <ReceiptCard
              top={
                <div>
                  <h2 className="text-sm font-semibold text-[#0A0B0A] mb-3">
                    Verified Simulated Leaderboard
                  </h2>
                  {leaderboard.length === 0 ? (
                    <p className="text-xs text-[#5C615B]">Complete a Candle Hop run to post your first verified score.</p>
                  ) : (
                    <div className="space-y-2 text-xs font-mono">
                      {leaderboard.slice(0, 8).map((e, i) => (
                        <div
                          key={e.id}
                          className="flex justify-between p-2.5 rounded-xl bg-[#F5F4EE] border border-[#0A0B0A]/8"
                        >
                          <span>
                            #{i + 1} {e.gameType} · {e.wallet ? `${e.wallet.slice(0, 5)}…` : "Guest"}
                          </span>
                          <span className="font-semibold text-[#146C43]">{e.score} pts</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              }
              bottom={<div className="text-xs font-mono text-[#5C615B]">Anti-cheat duration &amp; cap validated</div>}
            />
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          <ReceiptCard
            top={
              <form onSubmit={handleCreateDuel} className="flex flex-wrap items-end gap-3">
                <div className="flex-1 min-w-[240px]">
                  <label className="block text-xs text-[#5C615B] mb-1">
                    Create On-Chain PREDICT Bet Vault v2 Duel (Devnet mUSDC)
                  </label>
                  <input
                    maxLength={64}
                    value={duelTitle}
                    onChange={(e) => setDuelTitle(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#0A0B0A]/14 bg-[#F5F4EE] text-[#0A0B0A]"
                    required
                  />
                </div>
                <button
                  type="submit"
                  disabled={!isConnected || creatingDuel}
                  className="px-5 py-2.5 rounded-full text-xs font-semibold bg-[#0A0B0A] text-[#F5F4EE] disabled:opacity-40"
                >
                  {!isConnected
                    ? "Connect Wallet"
                    : creatingDuel
                      ? "Preparing..."
                      : "Create On-Chain Duel"}
                </button>
              </form>
            }
            bottom={
              <div className="text-xs font-mono text-[#5C615B]">
                Winner takes the pot; pot becomes AMM liquidity on launch · PREDICT Bet Vault v2
              </div>
            }
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {vaults.map((v) => (
              <ReceiptCard
                key={v.address}
                top={
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono text-[#7B807A]">Vault #{v.vaultId}</span>
                      <StatusBadge status="TESTNET" label={v.settled ? "SETTLED" : v.launched ? "LAUNCHED" : "OPEN"} />
                    </div>
                    <div className="text-base font-semibold text-[#0A0B0A]">{v.name}</div>
                    <div className="text-xs font-mono text-[#5C615B]">
                      YES Pool: {(Number(v.yesTotalMicro) / 1_000_000).toFixed(2)} mUSDC · NO Pool:{" "}
                      {(Number(v.noTotalMicro) / 1_000_000).toFixed(2)} mUSDC
                    </div>
                  </div>
                }
                bottom={
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={!isConnected || v.launched}
                      onClick={() => handleCommitDuel(v.address, "yes")}
                      className="flex-1 py-2 rounded-full text-xs font-semibold bg-[#7BCB45] text-[#0A0B0A] disabled:opacity-40"
                    >
                      Commit 5 YES
                    </button>
                    <button
                      type="button"
                      disabled={!isConnected || v.launched}
                      onClick={() => handleCommitDuel(v.address, "no")}
                      className="flex-1 py-2 rounded-full text-xs font-semibold bg-[#F16B70] text-white disabled:opacity-40"
                    >
                      Commit 5 NO
                    </button>
                  </div>
                }
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
