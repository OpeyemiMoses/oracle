"use client";

import React, { useCallback, useEffect, useState } from "react";
import { DisclosureBanner, StatusBadge } from "@oracle/ui";
import { useOracleWallet } from "@/components/WalletProvider";
import { ReceiptCard } from "@/components/ReceiptCard";
import { OracleMascot } from "@/components/OracleMascot";
import { CandleHopGame } from "@/components/CandleHopGame";
import { LineRiderGame } from "@/components/LineRiderGame";
import { PracticeSwipeGame } from "@/components/PracticeSwipeGame";
import { LuckyDrawGame } from "@/components/LuckyDrawGame";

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

type GameTab = "candle-hop" | "line-rider" | "practice" | "lucky-draw" | "duels";

export default function GamesPage() {
  const { activePublicKey, isConnected, signAndSendPreparedTx, setPendingTx } = useOracleWallet();
  const [tab, setTab] = useState<GameTab>("candle-hop");
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [vaults, setVaults] = useState<BetVaultItem[]>([]);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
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

  const startArcadeSession = useCallback(
    async (gameType: "CANDLE_HOP" | "LINE_RIDER" | "PRACTICE") => {
      const resp = await fetch(`/api/v1/games/${gameType}/sessions`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ wallet: activePublicKey ?? undefined }),
      });
      if (!resp.ok) return null;
      const sess = await resp.json();
      setSessionId(sess.id as string);
      return sess.id as string;
    },
    [activePublicKey],
  );

  useEffect(() => {
    if (tab === "candle-hop") startArcadeSession("CANDLE_HOP").catch(() => {});
    else if (tab === "line-rider") startArcadeSession("LINE_RIDER").catch(() => {});
    else if (tab === "practice") startArcadeSession("PRACTICE").catch(() => {});
  }, [tab, startArcadeSession]);

  const recordArcadeScore = useCallback(
    async (gameType: "CANDLE_HOP" | "LINE_RIDER" | "PRACTICE", score: number, events: number) => {
      const sid = sessionId ?? (await startArcadeSession(gameType));
      if (!sid) return;
      const resp = await fetch(`/api/v1/games/sessions/${sid}/complete`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ claimedScore: score, eventsCount: events }),
      });
      const body = await resp.json();
      if (resp.ok) {
        setMsg(`Score saved to leaderboard: ${body.score} pts`);
        await load();
      }
      await startArcadeSession(gameType);
    },
    [load, sessionId, startArcadeSession],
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
        label: `Create PREDICT Duel "${duelTitle}"`,
      });
      setMsg(`On-chain duel submitted (${sig.slice(0, 10)}…)`);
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
        label: `Commit 5 mUSDC ${side.toUpperCase()} to Duel`,
      });
      setMsg(`Committed 5 mUSDC ${side.toUpperCase()} (${sig.slice(0, 10)}…)`);
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Commit failed");
    }
  };

  const tabs: Array<{ id: GameTab; label: string }> = [
    { id: "candle-hop", label: "Candle Hop" },
    { id: "line-rider", label: "Line Rider" },
    { id: "practice", label: "Practice Swipe" },
    { id: "lucky-draw", label: "Lucky Draw" },
    { id: "duels", label: "On-Chain Duels" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-[-0.03em] text-[#0A0B0A]">
            Games &amp; Arena
          </h1>
          <p className="text-xs text-[#5C615B] mt-1">
            Play Candle Hop, ride the live curve in Line Rider, swipe live markets in Practice, spin
            Lucky Draw, or enter on-chain PREDICT Duels.
          </p>
        </div>
        <OracleMascot state="excited" size={72} />
      </div>

      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-full text-xs font-semibold transition-colors ${
              tab === t.id
                ? "bg-[#0A0B0A] text-[#F5F4EE]"
                : "bg-white border border-[#0A0B0A]/14 text-[#5C615B] hover:text-[#0A0B0A]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {msg && (
        <DisclosureBanner title="Arena Update" tone="info">
          {msg}
        </DisclosureBanner>
      )}

      {tab !== "duels" ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7">
            <ReceiptCard
              variant="dark"
              top={
                tab === "candle-hop" ? (
                  <div className="space-y-3">
                    <h2 className="text-base font-semibold text-[#F5F4EE]">Candle Hop</h2>
                    <CandleHopGame
                      onFinish={(score, jumps) => recordArcadeScore("CANDLE_HOP", score, jumps)}
                    />
                  </div>
                ) : tab === "line-rider" ? (
                  <div className="space-y-3">
                    <h2 className="text-base font-semibold text-[#F5F4EE]">Line Rider</h2>
                    <LineRiderGame
                      onFinish={(score, ticks) => recordArcadeScore("LINE_RIDER", score, ticks)}
                    />
                  </div>
                ) : tab === "practice" ? (
                  <div className="space-y-3">
                    <h2 className="text-base font-semibold text-[#F5F4EE]">Practice Swipe</h2>
                    <PracticeSwipeGame
                      onFinish={(score, swipes) => recordArcadeScore("PRACTICE", score, swipes)}
                    />
                  </div>
                ) : (
                  <div className="space-y-3">
                    <h2 className="text-base font-semibold text-[#F5F4EE]">Lucky Draw</h2>
                    <LuckyDrawGame />
                  </div>
                )
              }
              bottom={
                <div className="text-xs font-mono text-[#F5F4EE]/55">
                  {tab === "lucky-draw"
                    ? "Spin draws a live PREDICT market · you decide whether to place the order"
                    : "Free to play · no wallet required · scores verified server-side"}
                </div>
              }
            />
          </div>

          <div className="lg:col-span-5">
            <ReceiptCard
              top={
                <div>
                  <h2 className="text-sm font-semibold text-[#0A0B0A] mb-3">Top Arcade Scores</h2>
                  {leaderboard.length === 0 ? (
                    <p className="text-xs text-[#5C615B]">
                      Finish a run in Candle Hop, Line Rider, or Practice to claim #1.
                    </p>
                  ) : (
                    <div className="space-y-2 text-xs font-mono">
                      {leaderboard.slice(0, 8).map((e, i) => (
                        <div
                          key={e.id}
                          className="flex justify-between p-2.5 rounded-xl bg-[#F5F4EE] border border-[#0A0B0A]/8"
                        >
                          <span>
                            #{i + 1} {e.gameType.replace("_", " ")} ·{" "}
                            {e.wallet ? `${e.wallet.slice(0, 5)}…` : "Player"}
                          </span>
                          <span className="font-semibold text-[#146C43]">{e.score} pts</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              }
              bottom={<div className="text-xs font-mono text-[#7B807A]">Points leaderboard</div>}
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
                    Create On-Chain PREDICT Duel (Devnet mUSDC)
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
                Winner takes the pot · pot converts to AMM liquidity on launch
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
                      <span className="text-xs font-mono text-[#7B807A]">Duel #{v.vaultId}</span>
                      <StatusBadge
                        status="TESTNET"
                        label={v.settled ? "SETTLED" : v.launched ? "LAUNCHED" : "OPEN"}
                      />
                    </div>
                    <div className="text-base font-semibold text-[#0A0B0A]">{v.name}</div>
                    <div className="text-xs font-mono text-[#5C615B]">
                      YES: {(Number(v.yesTotalMicro) / 1_000_000).toFixed(2)} mUSDC · NO:{" "}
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
