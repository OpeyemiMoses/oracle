"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Maximize2, Minimize2 } from "lucide-react";
import { StatusBadge } from "@oracle/ui";
import { useOracleWallet } from "@/components/WalletProvider";
import { useToast } from "@/components/ToastProvider";
import { ReceiptCard } from "@/components/ReceiptCard";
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
  commitEndAt?: string;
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
  const { toast } = useToast();
  const [tab, setTab] = useState<GameTab>("candle-hop");
  const [fullscreen, setFullscreen] = useState(false);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [vaults, setVaults] = useState<BetVaultItem[]>([]);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [duelTitle, setDuelTitle] = useState("SOL > $180 in 1h");
  const [creatingDuel, setCreatingDuel] = useState(false);
  const [visibleDuels, setVisibleDuels] = useState(6);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && fullscreen) setFullscreen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [fullscreen]);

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
        toast(`Score saved to leaderboard: ${body.score} pts`, {
          title: "Arena",
          tone: "success",
        });
        await load();
      }
      await startArcadeSession(gameType);
    },
    [load, sessionId, startArcadeSession, toast],
  );

  const handleCreateDuel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePublicKey) return;
    setCreatingDuel(true);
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
      if (!resp.ok) throw new Error(bundle?.error?.message ?? "Failed to build duel tx");
      const sig = await signAndSendPreparedTx(bundle.transactionBase64);
      setPendingTx({
        signature: sig,
        status: "PENDING",
        label: `Create PREDICT Duel "${duelTitle}"`,
      });
      toast(`On-chain duel submitted (${sig.slice(0, 10)}…)`, { title: "Duel", tone: "success" });
      await load();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Duel creation cancelled", {
        title: "Duel",
        tone: "error",
      });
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
      toast(`Committed 5 mUSDC ${side.toUpperCase()}`, { title: "Duel", tone: "success" });
    } catch (err) {
      toast(err instanceof Error ? err.message : "Commit failed", {
        title: "Duel",
        tone: "error",
      });
    }
  };

  const tabs: Array<{ id: GameTab; label: string }> = [
    { id: "candle-hop", label: "Candle Hop" },
    { id: "line-rider", label: "Line Rider" },
    { id: "practice", label: "Swipe Trade" },
    { id: "lucky-draw", label: "Lucky Draw" },
    { id: "duels", label: "On-Chain Duels" },
  ];

  const activeTitle = tabs.find((t) => t.id === tab)?.label ?? "Arcade";

  return (
    <div className="space-y-6">
      {/* Compact Top Bar: Title + Game Tabs */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.03em] text-[#0A0B0A]">
            Games &amp; Arena
          </h1>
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
      </div>

      {tab !== "duels" ? (
        <div className="space-y-6">
          {/* Full-Width / True Fullscreen Game Stage */}
          <div
            className={
              fullscreen
                ? "fixed inset-0 z-50 bg-[#0A0B0A] text-[#F5F4EE] p-4 sm:p-6 flex flex-col justify-between overflow-y-auto"
                : "rounded-3xl bg-[#0A0B0A] text-[#F5F4EE] border border-[#0A0B0A] p-5 sm:p-6 shadow-[0_24px_48px_-24px_rgba(10,11,10,0.45)] space-y-4"
            }
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <h2 className="text-base sm:text-lg font-semibold text-[#F5F4EE]">{activeTitle}</h2>
                {fullscreen && (
                  <div className="hidden sm:flex items-center gap-1.5">
                    {tabs
                      .filter((t) => t.id !== "duels")
                      .map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setTab(t.id)}
                          className={`px-3 py-1 rounded-full text-[11px] font-medium ${
                            tab === t.id
                              ? "bg-[#A3E635] text-[#0A0B0A]"
                              : "bg-[#181B18] text-[#F5F4EE]/70 hover:text-[#F5F4EE]"
                          }`}
                        >
                          {t.label}
                        </button>
                      ))}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => setFullscreen((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#181B18] border border-[#F5F4EE]/15 text-xs font-mono text-[#F5F4EE] hover:border-[#A3E635] transition-colors"
              >
                {fullscreen ? (
                  <>
                    <Minimize2 className="w-3.5 h-3.5" />
                    <span>Exit Fullscreen</span>
                  </>
                ) : (
                  <>
                    <Maximize2 className="w-3.5 h-3.5" />
                    <span>Fullscreen</span>
                  </>
                )}
              </button>
            </div>

            <div className={fullscreen ? "flex-1 flex flex-col justify-center max-w-5xl w-full mx-auto" : "w-full"}>
              {tab === "candle-hop" ? (
                <CandleHopGame
                  onFinish={(score, jumps) => recordArcadeScore("CANDLE_HOP", score, jumps)}
                />
              ) : tab === "line-rider" ? (
                <LineRiderGame
                  onFinish={(score, ticks) => recordArcadeScore("LINE_RIDER", score, ticks)}
                />
              ) : tab === "practice" ? (
                <div className="max-w-xl mx-auto w-full py-2">
                  <PracticeSwipeGame
                    onFinish={(score, swipes) => recordArcadeScore("PRACTICE", score, swipes)}
                  />
                </div>
              ) : (
                <div className="max-w-2xl mx-auto w-full py-2">
                  <LuckyDrawGame />
                </div>
              )}
            </div>

            <div className="text-[11px] font-mono text-[#F5F4EE]/45 flex items-center justify-between pt-1">
              <span>
                {tab === "lucky-draw"
                  ? "Spin draws a live PREDICT market · you decide whether to place the order"
                  : "Free to play · scores verified server-side"}
              </span>
              {fullscreen && <span>Press Esc to exit</span>}
            </div>
          </div>

          {/* Leaderboard cleanly below the widescreen game stage */}
          <ReceiptCard
            top={
              <div>
                <h2 className="text-sm font-semibold text-[#0A0B0A] mb-3">Top Arcade Scores</h2>
                {leaderboard.length === 0 ? (
                  <p className="text-xs text-[#5C615B]">
                    Finish a run in Candle Hop, Line Rider, or Practice to claim #1.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-xs font-mono">
                    {leaderboard.slice(0, 8).map((e, i) => (
                      <div
                        key={e.id}
                        className="flex justify-between p-2.5 rounded-xl bg-[#F5F4EE] border border-[#0A0B0A]/8"
                      >
                        <span className="truncate">
                          #{i + 1} {e.gameType.replace("_", " ")}
                        </span>
                        <span className="font-semibold text-[#146C43] shrink-0">{e.score} pts</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            }
            bottom={<div className="text-xs font-mono text-[#7B807A]">Verified points leaderboard</div>}
          />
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
            {[...vaults]
              .sort((a, b) => {
                const aOpen =
                  !a.settled &&
                  !a.launched &&
                  (!a.commitEndAt || new Date(a.commitEndAt).getTime() > Date.now());
                const bOpen =
                  !b.settled &&
                  !b.launched &&
                  (!b.commitEndAt || new Date(b.commitEndAt).getTime() > Date.now());
                return Number(bOpen) - Number(aOpen);
              })
              .slice(0, visibleDuels)
              .map((v) => {
                const isExpired =
                  !v.settled &&
                  !v.launched &&
                  Boolean(v.commitEndAt && new Date(v.commitEndAt).getTime() <= Date.now());
                const isClosed = v.settled || v.launched || isExpired;
                const badgeLabel = v.settled
                  ? "SETTLED"
                  : v.launched
                    ? "LAUNCHED"
                    : isExpired
                      ? "EXPIRED"
                      : "OPEN";
                return (
                  <ReceiptCard
                    key={v.address}
                    top={
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-mono text-[#7B807A]">Duel #{v.vaultId}</span>
                          <StatusBadge
                            status={isExpired ? "CACHED" : "TESTNET"}
                            label={badgeLabel}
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
                      isClosed ? (
                        <div className="text-xs font-mono text-[#7B807A] py-1">
                          {isExpired
                            ? "Commit window ended · create a fresh Duel above to play"
                            : v.settled
                              ? "Duel settled"
                              : "Duel launched into AMM"}
                        </div>
                      ) : (
                        <div className="flex gap-2">
                          <button
                            type="button"
                            disabled={!isConnected}
                            onClick={() => handleCommitDuel(v.address, "yes")}
                            className="flex-1 py-2 rounded-full text-xs font-semibold bg-[#7BCB45] text-[#0A0B0A] disabled:opacity-40"
                          >
                            Commit 5 YES
                          </button>
                          <button
                            type="button"
                            disabled={!isConnected}
                            onClick={() => handleCommitDuel(v.address, "no")}
                            className="flex-1 py-2 rounded-full text-xs font-semibold bg-[#F16B70] text-white disabled:opacity-40"
                          >
                            Commit 5 NO
                          </button>
                        </div>
                      )
                    }
                  />
                );
              })}
          </div>
          {vaults.length > 6 && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={() => setVisibleDuels((c) => (c < vaults.length ? c + 6 : 6))}
                className="oracle-btn-secondary text-xs font-mono"
              >
                {visibleDuels < vaults.length
                  ? `Show More (${vaults.length - visibleDuels} remaining)`
                  : "Show Less"}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
