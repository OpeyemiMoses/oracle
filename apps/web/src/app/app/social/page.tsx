"use client";

import React, { useCallback, useEffect, useState } from "react";
import { DisclosureBanner, StatusBadge } from "@oracle/ui";
import { useOracleWallet } from "@/components/WalletProvider";
import { ReceiptCard } from "@/components/ReceiptCard";

interface FeedPost {
  id: string;
  authorName: string;
  body: string;
  marketId: string | null;
  createdAt: string;
}

interface LeaderboardRow {
  rank: number;
  walletAddress: string;
  confirmedTransactions: number;
}

export default function SocialPage() {
  const { activePublicKey } = useOracleWallet();
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardRow[]>([]);
  const [methodology, setMethodology] = useState("");
  const [authorName, setAuthorName] = useState("Oracle Trader");
  const [body, setBody] = useState("");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [f, lb] = await Promise.all([
      fetch("/api/v1/feed").then((r) => r.json()),
      fetch("/api/v1/leaderboard").then((r) => r.json()),
    ]);
    setPosts(f.items ?? []);
    setLeaderboard(lb.items ?? []);
    setMethodology(lb.methodology ?? "");
  }, []);

  useEffect(() => {
    load().catch(() => {});
  }, [load]);

  const handlePost = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    const resp = await fetch("/api/v1/posts", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ authorName, wallet: activePublicKey ?? undefined, body }),
    });
    if (resp.ok) {
      setBody("");
      setStatusMsg("Analysis published to public feed.");
      await load();
    }
  };

  const handleReport = async (postId: string) => {
    await fetch(`/api/v1/posts/${postId}/report`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ reason: "Reported by community member for moderation review" }),
    });
    setStatusMsg("Post reported for moderation review.");
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2.5">
          <h1 className="text-3xl font-semibold tracking-[-0.03em] text-[#0A0B0A]">
            Social Trading &amp; Leaderboard
          </h1>
          <StatusBadge status="LIVE" label="OPT-IN DISCLOSURE" />
        </div>
        <p className="text-xs text-[#5C615B] mt-1">
          Public market analysis with moderation reporting. Private wallet balances are never exposed.
        </p>
      </div>

      {statusMsg && <DisclosureBanner title="Social" tone="info">{statusMsg}</DisclosureBanner>}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-5">
          <ReceiptCard
            top={
              <form onSubmit={handlePost} className="space-y-3 text-xs">
                <div className="font-semibold text-sm text-[#0A0B0A]">Publish Market Analysis</div>
                <input
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  placeholder="Display name"
                  className="w-full sm:w-64 px-3 py-2 rounded-xl border border-[#0A0B0A]/14 bg-[#F5F4EE] text-[#0A0B0A]"
                  required
                />
                <textarea
                  rows={3}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Share evidence-based market analysis..."
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#0A0B0A]/14 bg-[#F5F4EE] text-[#0A0B0A]"
                  required
                />
                <button
                  type="submit"
                  className="px-5 py-2 rounded-full font-semibold bg-[#0A0B0A] text-[#F5F4EE]"
                >
                  Publish Post
                </button>
              </form>
            }
            bottom={<div className="text-xs font-mono text-[#5C615B]">Public opt-in feed · Moderation enabled</div>}
          />

          <div className="space-y-4">
            {posts.length === 0 ? (
              <ReceiptCard
                top={<p className="text-sm text-[#5C615B]">No community posts yet. Publish the first analysis above.</p>}
                bottom={<span className="text-xs font-mono text-[#7B807A]">ORACLE Social</span>}
              />
            ) : (
              posts.map((p) => (
                <ReceiptCard
                  key={p.id}
                  top={<p className="text-sm leading-relaxed text-[#0A0B0A]">{p.body}</p>}
                  bottom={
                    <div className="flex items-center justify-between text-xs font-mono text-[#5C615B]">
                      <span className="font-semibold text-[#0A0B0A]">{p.authorName}</span>
                      <div className="flex items-center gap-3">
                        <span>{new Date(p.createdAt).toLocaleString()}</span>
                        <button
                          type="button"
                          onClick={() => handleReport(p.id)}
                          className="underline hover:text-[#B42318]"
                        >
                          Report
                        </button>
                      </div>
                    </div>
                  }
                />
              ))
            )}
          </div>
        </div>

        <div className="lg:col-span-4">
          <ReceiptCard
            variant="dark"
            top={
              <div className="space-y-3">
                <h2 className="text-sm font-semibold text-[#F5F4EE]">Verified Leaderboard</h2>
                <p className="text-[11.5px] text-[#F5F4EE]/65">{methodology}</p>
                {leaderboard.length === 0 ? (
                  <p className="text-xs text-[#F5F4EE]/60">
                    No confirmed Solana Mainnet transactions recorded yet. ORACLE never fabricates rankings.
                  </p>
                ) : (
                  <div className="space-y-2 text-xs font-mono">
                    {leaderboard.map((row) => (
                      <div
                        key={row.walletAddress}
                        className="flex justify-between p-2.5 rounded-xl bg-[#181B18] border border-[#F5F4EE]/10"
                      >
                        <span>
                          #{row.rank} {row.walletAddress.slice(0, 6)}…{row.walletAddress.slice(-4)}
                        </span>
                        <span className="text-[#A3E635]">{row.confirmedTransactions} tx</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            }
            bottom={<div className="text-xs font-mono text-[#14F1D9]">Verified chain confirmations only</div>}
          />
        </div>
      </div>
    </div>
  );
}
