"use client";

import React, { useCallback, useEffect, useState } from "react";
import type { PredictionMarketDTO } from "@oracle/validation";
import { DisclosureBanner, StatusBadge } from "@oracle/ui";
import { oracleApi } from "@/lib/api";
import { useOracleWallet } from "@/components/WalletProvider";
import { useToast } from "@/components/ToastProvider";
import { ReceiptCard } from "@/components/ReceiptCard";
import { CardSkeleton } from "@/components/Skeleton";
import { OracleMascot } from "@/components/OracleMascot";
import { TapTradingModal } from "@/components/TapTradingModal";

interface AgentRecord {
  id: string;
  name: string;
  description: string | null;
  status: string;
  strategyType: string;
  permissions: Array<{
    venue: string;
    maxTradeSize: string;
    maxExposure: string;
    dailyLossLimit: string;
    maxTradesPerDay: number;
    maxSlippageBps: number;
    approvalMode: string;
    expiresAt: string;
    revokedAt: string | null;
  }>;
  proposals: Array<{
    id: string;
    status: string;
    reasoningSummary: string;
    createdAt: string;
  }>;
}

interface StrategyRecord {
  id: string;
  name: string;
  description: string | null;
  visibility: string;
  configuration: {
    strategyType?: string;
    maxTradeSize?: number;
    minEdgeBps?: number;
  };
  createdAt: string;
  subscriptions: Array<{
    id: string;
    status: string;
    riskLimits: {
      totalBudgetUsdc?: number;
      perTradeCapUsdc?: number;
      expiresAt?: string;
    };
  }>;
}

interface TestReadResult {
  decision: "BUY_YES" | "BUY_NO" | "HOLD";
  edgeBps: number;
  minEdgeBps: number;
  marketYesPrice: number;
  modelEstimateYes: number;
  marketTitle: string;
  marketAddress: string;
  reasoning: string;
  sourcesCount: number;
  degradedFallback?: boolean;
  evaluatedAt: string;
}

type StudioTab = "builder" | "catalogue" | "my-agents";

export default function AgentsPage() {
  const {
    activePublicKey,
    tapSession,
    revokeTapSession,
    recordTapSpend,
    signAndSendPreparedTx,
    setPendingTx,
  } = useOracleWallet();
  const { toast } = useToast();
  const [tab, setTab] = useState<StudioTab>("builder");
  const [stage, setStage] = useState<1 | 2 | 3 | 4>(1);
  const [buyingKeyModalOpen, setBuyingKeyModalOpen] = useState(false);
  const [liveExecutingId, setLiveExecutingId] = useState<string | null>(null);

  const [agents, setAgents] = useState<AgentRecord[]>([]);
  const [strategies, setStrategies] = useState<StrategyRecord[]>([]);
  const [markets, setMarkets] = useState<PredictionMarketDTO[]>([]);

  // 4-Stage Builder state
  const [name, setName] = useState("Solana Catalyst Divergence Bot");
  const [description, setDescription] = useState(
    "Scans active PREDICT Devnet markets for probability mispricings vs cited news catalysts.",
  );
  const [strategyType, setStrategyType] = useState("PROBABILITY_DIVERGENCE");
  const [approvalMode, setApprovalMode] = useState("PAPER");
  const [maxTradeSize, setMaxTradeSize] = useState("10");
  const [maxExposure, setMaxExposure] = useState("50");
  const [dailyLossLimit, setDailyLossLimit] = useState("20");
  const [minEdgeBps, setMinEdgeBps] = useState("250");
  const [selectedMarketAddress, setSelectedMarketAddress] = useState("");

  // Stage 3 live model test read
  const [testReading, setTestReading] = useState(false);
  const [testRead, setTestRead] = useState<TestReadResult | null>(null);

  // Publish & create states
  const [creating, setCreating] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const setStatusMsg = useCallback(
    (msg: string | null) => {
      if (msg) toast(msg, { title: "Agent Studio", tone: "info" });
    },
    [toast],
  );

  // Follower copy consent form state (keyed by strategy id)
  const [copyStrategyId, setCopyStrategyId] = useState<string | null>(null);
  const [copyBudget, setCopyBudget] = useState("25");
  const [copyPerTrade, setCopyPerTrade] = useState("5");
  const [copyDays, setCopyDays] = useState("14");
  const [copyBusy, setCopyBusy] = useState(false);

  // Strategy Memory & Playbook Inspector drawer state
  const [memoryLoading, setMemoryLoading] = useState(false);
  const [memoryData, setMemoryData] = useState<{
    strategy: {
      id: string;
      name: string;
      description: string | null;
      configuration: Record<string, unknown>;
      activeFollowers: number;
    };
    decisions: Array<{
      id: string;
      status: string;
      reasoningSummary: string;
      createdAt: string;
    }>;
    workerTicks?: Array<{
      id: string;
      createdAt: string;
      metadata: {
        scannedMarket?: string;
        yesPct?: string;
        modelEstimateYesPct?: string;
        decision?: string;
        edgeBps?: number;
        reasoning?: string;
        execution?: { executed?: boolean; signature?: string; reason?: string } | null;
      };
    }>;
    recentReports: Array<{
      id: string;
      query: string;
      summary: string;
      createdAt: string;
    }>;
    boundaryNote: string;
  } | null>(null);

  const handleInspectMemory = async (strategyId: string) => {
    setMemoryLoading(true);
    setMemoryData(null);
    try {
      const resp = await fetch(`/api/v1/strategies/${strategyId}/memory`);
      if (resp.ok) {
        setMemoryData(await resp.json());
      }
    } finally {
      setMemoryLoading(false);
    }
  };

  const loadAll = useCallback(async () => {
    const [ag, st, mk] = await Promise.all([
      fetch("/api/v1/agents").then((r) => r.json()).catch(() => ({ items: [] })),
      fetch("/api/v1/strategies").then((r) => r.json()).catch(() => ({ items: [] })),
      oracleApi.listMarkets({ status: "ACTIVE", sort: "liquidity", limit: 15 }),
    ]);
    setAgents(ag.items ?? []);
    setStrategies(st.items ?? []);
    const activeMarkets = mk.items ?? [];
    setMarkets(activeMarkets);
    if (!selectedMarketAddress && activeMarkets[0]) {
      setSelectedMarketAddress(activeMarkets[0].address);
    }
  }, [selectedMarketAddress]);

  useEffect(() => {
    loadAll().catch(() => {});
  }, [loadAll]);

  const handleRunTestRead = async () => {
    const targetAddr = selectedMarketAddress || markets[0]?.address;
    if (!targetAddr) {
      setStatusMsg("No active PREDICT Devnet market loaded yet.");
      return;
    }
    setTestReading(true);
    setTestRead(null);
    setStatusMsg(null);
    try {
      const resp = await fetch("/api/v1/agents/test-read", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          marketAddress: targetAddr,
          strategyType,
          minEdgeBps: Number(minEdgeBps) || 250,
        }),
      });
      const body = await resp.json();
      if (!resp.ok) throw new Error(body?.error?.message ?? "Test read failed");
      setTestRead(body as TestReadResult);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : "Live model test read failed");
    } finally {
      setTestReading(false);
    }
  };

  const handleDeployAgent = async () => {
    setCreating(true);
    setStatusMsg(null);
    try {
      const resp = await fetch("/api/v1/agents", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          wallet: activePublicKey ?? undefined,
          name,
          description,
          strategyType,
          approvalMode,
          maxTradeSize: Number(maxTradeSize),
          maxExposure: Number(maxExposure),
          dailyLossLimit: Number(dailyLossLimit),
        }),
      });
      const body = await resp.json();
      if (!resp.ok) throw new Error(body?.error?.message ?? "Failed to create agent");
      setStatusMsg(`Deployed bounded agent "${body.name}" in ${approvalMode} mode.`);
      await loadAll();
      setTab("my-agents");
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : "Error creating agent");
    } finally {
      setCreating(false);
    }
  };

  const handlePublishStrategy = async () => {
    setPublishing(true);
    setStatusMsg(null);
    try {
      const resp = await fetch("/api/v1/strategies", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          wallet: activePublicKey ?? undefined,
          name,
          description,
          strategyType,
          maxTradeSize: Number(maxTradeSize),
          minEdgeBps: Number(minEdgeBps),
        }),
      });
      const body = await resp.json();
      if (!resp.ok) throw new Error(body?.error?.message ?? "Failed to publish strategy");
      setStatusMsg(`Published "${body.name}" to the Public Strategy Catalogue.`);
      setStage(1);
      setName("");
      setDescription("");
      setTestRead(null);
      await loadAll();
      setTab("catalogue");
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : "Error publishing strategy");
    } finally {
      setPublishing(false);
    }
  };

  const handleSubscribeCopy = async (strategyId: string) => {
    setCopyBusy(true);
    setStatusMsg(null);
    try {
      const resp = await fetch(`/api/v1/strategies/${strategyId}/subscribe`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          wallet: activePublicKey ?? undefined,
          totalBudgetUsdc: Number(copyBudget),
          perTradeCapUsdc: Number(copyPerTrade),
          expiresInDays: Number(copyDays),
        }),
      });
      const body = await resp.json();
      if (!resp.ok) throw new Error(body?.error?.message ?? "Copy consent failed");
      setStatusMsg(
        `Copy consent active: ${copyBudget} mUSDC budget, ${copyPerTrade} mUSDC max/trade, ${copyDays}d expiry.`,
      );
      setCopyStrategyId(null);
      await loadAll();
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : "Error creating copy consent");
    } finally {
      setCopyBusy(false);
    }
  };

  const handleRevokeCopy = async (strategyId: string) => {
    await fetch(`/api/v1/strategies/${strategyId}/revoke`, { method: "POST" });
    setStatusMsg("Follower copy consent revoked immediately.");
    await loadAll();
  };

  const handleTestProposal = async (agentId: string, sizeUsdc: number) => {
    const targetMarket = markets[0];
    if (!targetMarket) return;
    const resp = await fetch(`/api/v1/agents/${agentId}/propose`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        marketAddress: targetMarket.address,
        direction: "usdcToYes",
        tradeSizeUsdc: sizeUsdc,
        slippageBps: 100,
        reasoningSummary: `Policy engine test proposal (${sizeUsdc} mUSDC) on ${targetMarket.title}`,
      }),
    });
    const body = await resp.json();
    setStatusMsg(
      body?.evaluation?.allowed
        ? `Proposal ${body.proposal.status}: passed all deterministic risk checks.`
        : `Proposal BLOCKED by policy engine: ${(body?.evaluation?.reasons ?? []).join("; ")}`,
    );
    await loadAll();
  };

  const handleAction = async (agentId: string, action: "pause" | "revoke") => {
    await fetch(`/api/v1/agents/${agentId}/${action}`, { method: "POST" });
    setStatusMsg(`Agent ${action === "pause" ? "paused" : "revoked immediately"}.`);
    await loadAll();
  };

  /**
   * Autonomous Capped Execution via Armed Buying Key:
   * Live Groq Read -> Buying Key Cap Check -> Server Policy Gate -> Real PREDICT Devnet Swap -> Solscan Proof
   */
  const handleRunLiveCappedTrade = async (ag: AgentRecord) => {
    if (!tapSession?.armed) {
      setBuyingKeyModalOpen(true);
      toast("Arm your Limited Buying Key first to let this agent sign Devnet swaps.", {
        title: "Buying Key Required",
        tone: "info",
      });
      return;
    }
    if (!activePublicKey) {
      toast("Connect your Solana Devnet wallet first.", { title: "Wallet Required", tone: "error" });
      return;
    }
    const targetMarket = markets[0];
    if (!targetMarket) {
      toast("No active PREDICT market loaded yet.", { title: "Agent", tone: "error" });
      return;
    }

    const tradeSize = Math.min(2, tapSession.perTapCapUsdc);
    if (tapSession.spentTodayUsdc + tradeSize > tapSession.dailyCapUsdc) {
      toast("Blocked by Buying Key daily cap.", { title: "Risk Gate", tone: "error" });
      return;
    }

    setLiveExecutingId(ag.id);
    try {
      // 1. Live Groq decision read
      const readResp = await fetch("/api/v1/agents/test-read", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          marketAddress: targetMarket.address,
          strategyType: ag.strategyType,
          minEdgeBps: 50,
        }),
      });
      const readBody = (await readResp.json()) as TestReadResult;
      const side: "usdcToYes" | "usdcToNo" =
        readBody.decision === "BUY_NO" ? "usdcToNo" : "usdcToYes";

      // 2. Server-side deterministic policy gate
      const propResp = await fetch(`/api/v1/agents/${ag.id}/propose`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          marketAddress: targetMarket.address,
          direction: side,
          tradeSizeUsdc: tradeSize,
          slippageBps: 150,
          reasoningSummary: `Buying Key live run (${readBody.decision}, ${readBody.edgeBps} bps) on ${targetMarket.title}`,
        }),
      });
      const propBody = await propResp.json();
      if (!propBody?.evaluation?.allowed) {
        toast(
          `Blocked by policy gate: ${(propBody?.evaluation?.reasons ?? ["Limit exceeded"]).join("; ")}`,
          { title: "Policy Gate", tone: "error" },
        );
        await loadAll();
        return;
      }

      // 3. Prepare, sign & reconcile real PREDICT Devnet swap
      const bundle = await oracleApi.prepareTrade({
        marketAddress: targetMarket.address,
        direction: side,
        amountInMicro: Math.round(tradeSize * 1_000_000),
        slippageBps: 150,
        walletPublicKey: activePublicKey,
      });
      const sig = await signAndSendPreparedTx(bundle.transactionBase64);
      const rec = await oracleApi.reconcileTransaction({
        signature: sig,
        walletPublicKey: activePublicKey,
        marketAddress: targetMarket.address,
        actionType: "PREDICT_SWAP",
      });

      recordTapSpend(tradeSize);
      setPendingTx({
        signature: sig,
        status: rec.status,
        label: `Agent "${ag.name}" executed ${tradeSize} mUSDC on Devnet`,
        explorerUrl: rec.explorerUrl,
      });
      toast(`Agent executed ${tradeSize} mUSDC swap (${rec.status})`, {
        title: "Live Devnet Execution",
        tone: "success",
      });
      await loadAll();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Live agent trade cancelled", {
        title: "Agent Execution",
        tone: "error",
      });
    } finally {
      setLiveExecutingId(null);
    }
  };

  const mascotState = testReading
    ? "thinking"
    : testRead?.decision === "BUY_YES"
      ? "excited"
      : testRead?.decision === "BUY_NO"
        ? "concerned"
        : testRead?.decision === "HOLD"
          ? "explaining"
          : "curious";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-[-0.03em] text-[#0A0B0A]">
            Agent Studio &amp; Strategy Catalogue
          </h1>
          <p className="text-xs text-[#5C615B] mt-1 max-w-2xl">
            Build an AI trading agent, arm a bounded buying key, test it live against PREDICT
            markets, or copy published strategies with your own hard limits.
          </p>
        </div>

        {/* Studio Tabs */}
        <div className="inline-flex rounded-full border border-[#0A0B0A]/14 bg-white p-1 text-xs font-medium self-start">
          {(
            [
              { id: "builder", label: "4-Stage Builder" },
              { id: "catalogue", label: `Strategy Catalogue (${strategies.length})` },
              { id: "my-agents", label: `My Agents (${agents.length})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-4 py-1.5 rounded-full transition-colors ${
                tab === t.id ? "bg-[#0A0B0A] text-[#F5F4EE]" : "text-[#5C615B] hover:text-[#0A0B0A]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: 4-STAGE AGENT BUILDER */}
      {tab === "builder" && (
        <div className="space-y-5">
          {/* Stepper Bar */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
            {(
              [
                { n: 1, title: "1. Identity", sub: "Name & thesis" },
                { n: 2, title: "2. Behavior", sub: "Risk & edge limits" },
                { n: 3, title: "3. Live Test Read", sub: "Groq vs Devnet odds" },
                { n: 4, title: "4. Publish / Deploy", sub: "Bounded or Public" },
              ] as const
            ).map((s) => {
              const active = stage === s.n;
              const done = stage > s.n;
              return (
                <button
                  key={s.n}
                  type="button"
                  onClick={() => setStage(s.n)}
                  className={`text-left p-3.5 rounded-2xl border transition-all ${
                    active
                      ? "bg-[#0A0B0A] text-[#F5F4EE] border-[#0A0B0A]"
                      : done
                        ? "bg-white text-[#0A0B0A] border-[#146C43]/35"
                        : "bg-white text-[#5C615B] border-[#0A0B0A]/12 hover:border-[#0A0B0A]/30"
                  }`}
                >
                  <div className="text-xs font-semibold flex items-center justify-between">
                    <span>{s.title}</span>
                    {done && <span className="text-[#146C43] font-mono">OK</span>}
                  </div>
                  <div
                    className={`text-[11px] mt-0.5 ${
                      active ? "text-[#F5F4EE]/65" : "text-[#7B807A]"
                    }`}
                  >
                    {s.sub}
                  </div>
                </button>
              );
            })}
          </div>

          <ReceiptCard
            top={
              <div className="space-y-5">
                {stage === 1 && (
                  <div className="space-y-4">
                    <h2 className="text-lg font-semibold text-[#0A0B0A]">
                      Stage 1 · Agent Identity &amp; Thesis
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                      <div>
                        <label className="block text-[#5C615B] mb-1">Agent Name</label>
                        <input
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-[#0A0B0A]/14 bg-[#F5F4EE] text-[#0A0B0A] text-sm"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-[#5C615B] mb-1">Strategy Archetype</label>
                        <select
                          value={strategyType}
                          onChange={(e) => setStrategyType(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-[#0A0B0A]/14 bg-[#F5F4EE] text-[#0A0B0A] text-sm"
                        >
                          <option value="PROBABILITY_DIVERGENCE">Probability Divergence</option>
                          <option value="TREND_FOLLOWING">Trend Following</option>
                          <option value="MEAN_REVERSION">Mean Reversion</option>
                          <option value="NEWS_EVENT_MONITOR">News Event Monitor</option>
                          <option value="FUNDING_RATE_MONITOR">Funding Rate Monitor</option>
                          <option value="PORTFOLIO_EXPOSURE_MONITOR">Portfolio Exposure Monitor</option>
                        </select>
                      </div>
                    </div>
                    <div className="text-xs">
                      <label className="block text-[#5C615B] mb-1">Strategy Thesis (shown if published)</label>
                      <textarea
                        rows={2}
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#0A0B0A]/14 bg-[#F5F4EE] text-[#0A0B0A] text-sm"
                      />
                    </div>
                  </div>
                )}

                {stage === 2 && (
                  <div className="space-y-4">
                    <h2 className="text-lg font-semibold text-[#0A0B0A]">
                      Stage 2 · Deterministic Risk Caps &amp; Edge Threshold
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                      <div>
                        <label className="block text-[#5C615B] mb-1">Execution Mode</label>
                        <select
                          value={approvalMode}
                          onChange={(e) => setApprovalMode(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-[#0A0B0A]/14 bg-[#F5F4EE] text-[#0A0B0A]"
                        >
                          <option value="PAPER">Paper Trading (Default)</option>
                          <option value="RESEARCH_ONLY">Research Only</option>
                          <option value="APPROVAL_REQUIRED">Propose &amp; User Approve</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[#5C615B] mb-1">Min Edge to Act (bps)</label>
                        <input
                          type="number"
                          min={10}
                          max={5000}
                          value={minEdgeBps}
                          onChange={(e) => setMinEdgeBps(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-[#0A0B0A]/14 bg-[#F5F4EE] text-[#0A0B0A] font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-[#5C615B] mb-1">Max Trade Size (mUSDC)</label>
                        <input
                          type="number"
                          value={maxTradeSize}
                          onChange={(e) => setMaxTradeSize(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-[#0A0B0A]/14 bg-[#F5F4EE] text-[#0A0B0A] font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-[#5C615B] mb-1">Max Total Exposure (mUSDC)</label>
                        <input
                          type="number"
                          value={maxExposure}
                          onChange={(e) => setMaxExposure(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-[#0A0B0A]/14 bg-[#F5F4EE] text-[#0A0B0A] font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-[#5C615B] mb-1">Daily Loss Limit (mUSDC)</label>
                        <input
                          type="number"
                          value={dailyLossLimit}
                          onChange={(e) => setDailyLossLimit(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-[#0A0B0A]/14 bg-[#F5F4EE] text-[#0A0B0A] font-mono"
                        />
                      </div>
                    </div>

                    {/* Bounded Agent Buying Key */}
                    <div className="rounded-2xl bg-[#F5F4EE] border border-[#0A0B0A]/12 p-4 flex flex-wrap items-center justify-between gap-3">
                      <div className="space-y-0.5">
                        <div className="text-xs font-semibold text-[#0A0B0A]">
                          Limited Agent Buying Key
                        </div>
                        <div className="text-[11.5px] text-[#5C615B]">
                          {tapSession?.armed
                            ? `Armed: up to ${tapSession.perTapCapUsdc} mUSDC/trade · ${tapSession.dailyCapUsdc} mUSDC/day · expires ${new Date(tapSession.expiresAt).toLocaleTimeString()}`
                            : "Optional: authorize a capped browser key so your agent can execute within your limits without holding your main wallet."}
                        </div>
                      </div>
                      <div className="flex gap-2 text-xs">
                        <button
                          type="button"
                          onClick={() => setBuyingKeyModalOpen(true)}
                          className="px-4 py-2 rounded-full bg-[#0A0B0A] text-[#F5F4EE] font-semibold"
                        >
                          {tapSession?.armed ? "Update Buying Key" : "Arm Buying Key"}
                        </button>
                        {tapSession?.armed && (
                          <button
                            type="button"
                            onClick={revokeTapSession}
                            className="px-3.5 py-2 rounded-full border border-[#B42318]/30 bg-[#F16B70]/12 text-[#B42318] font-medium"
                          >
                            Revoke
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {stage === 3 && (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <OracleMascot state={mascotState} size={56} />
                        <div>
                          <h2 className="text-lg font-semibold text-[#0A0B0A]">
                            Stage 3 · Live Model Test Read
                          </h2>
                          <p className="text-xs text-[#5C615B]">
                            Run your strategy live against an active PREDICT Devnet market. Choosing{" "}
                            <span className="font-mono font-semibold text-[#0A0B0A]">HOLD</span> when edge is
                            below {minEdgeBps} bps is a valid risk-managed output.
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3">
                      <select
                        value={selectedMarketAddress}
                        onChange={(e) => setSelectedMarketAddress(e.target.value)}
                        className="flex-1 px-3.5 py-2.5 rounded-xl border border-[#0A0B0A]/14 bg-[#F5F4EE] text-[#0A0B0A] text-xs font-mono"
                      >
                        {markets.map((m) => (
                          <option key={m.address} value={m.address}>
                            #{m.marketId} · YES {(m.outcomes[0].price * 100).toFixed(1)}% · {m.title}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={handleRunTestRead}
                        disabled={testReading || markets.length === 0}
                        className="px-6 py-2.5 rounded-full bg-[#0A0B0A] text-[#F5F4EE] text-xs font-semibold hover:bg-[#1A1C1A] disabled:opacity-50 shrink-0"
                      >
                        {testReading ? "Evaluating Live Odds..." : "Run Live Test Read"}
                      </button>
                    </div>

                    {testRead && (
                      <div className="rounded-2xl bg-[#111311] text-[#F5F4EE] p-5 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <span
                              className={`px-3 py-1 rounded-full text-xs font-mono font-bold ${
                                testRead.decision === "BUY_YES"
                                  ? "bg-[#A3E635] text-[#0A0B0A]"
                                  : testRead.decision === "BUY_NO"
                                    ? "bg-[#F16B70] text-[#0A0B0A]"
                                    : "bg-[#14F1D9]/20 text-[#14F1D9] border border-[#14F1D9]/40"
                              }`}
                            >
                              {testRead.decision}
                            </span>
                            <span className="text-xs font-mono text-[#F5F4EE]/80">
                              Edge: {testRead.edgeBps >= 0 ? "+" : ""}
                              {testRead.edgeBps} bps (min {testRead.minEdgeBps} bps)
                            </span>
                          </div>
                          <span className="text-[11px] font-mono text-[#F5F4EE]/50">
                            {testRead.sourcesCount} sources ·{" "}
                            {testRead.degradedFallback ? "FALLBACK" : "GROQ LIVE"}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-3 text-xs font-mono">
                          <div className="p-3 rounded-xl bg-[#181B18] border border-[#F5F4EE]/10">
                            <div className="text-[#F5F4EE]/55">Devnet Market YES</div>
                            <div className="text-lg font-semibold text-[#F5F4EE] mt-0.5">
                              {(testRead.marketYesPrice * 100).toFixed(2)}%
                            </div>
                          </div>
                          <div className="p-3 rounded-xl bg-[#181B18] border border-[#F5F4EE]/10">
                            <div className="text-[#F5F4EE]/55">Model Estimate YES</div>
                            <div className="text-lg font-semibold text-[#14F1D9] mt-0.5">
                              {(testRead.modelEstimateYes * 100).toFixed(2)}%
                            </div>
                          </div>
                        </div>

                        <p className="text-xs leading-relaxed text-[#F5F4EE]/80">
                          {testRead.reasoning}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {stage === 4 && (
                  <div className="space-y-4">
                    <h2 className="text-lg font-semibold text-[#0A0B0A]">
                      Stage 4 · Deploy Bounded Agent or Publish to Catalogue
                    </h2>
                    <div className="rounded-2xl bg-[#F5F4EE] border border-[#0A0B0A]/10 p-4 grid grid-cols-2 md:grid-cols-4 gap-3 text-xs font-mono">
                      <div>
                        <div className="text-[#7B807A]">Name</div>
                        <div className="text-[#0A0B0A] font-semibold mt-0.5 truncate">{name}</div>
                      </div>
                      <div>
                        <div className="text-[#7B807A]">Archetype</div>
                        <div className="text-[#0A0B0A] mt-0.5 truncate">{strategyType}</div>
                      </div>
                      <div>
                        <div className="text-[#7B807A]">Caps</div>
                        <div className="text-[#0A0B0A] mt-0.5">
                          {maxTradeSize} / {maxExposure} mUSDC
                        </div>
                      </div>
                      <div>
                        <div className="text-[#7B807A]">Min Edge</div>
                        <div className="text-[#146C43] font-semibold mt-0.5">{minEdgeBps} bps</div>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={handleDeployAgent}
                        disabled={creating}
                        className="px-6 py-2.5 rounded-full bg-[#0A0B0A] text-[#F5F4EE] text-xs font-semibold hover:bg-[#1A1C1A] disabled:opacity-50"
                      >
                        {creating ? "Deploying..." : `Deploy Bounded Agent (${approvalMode})`}
                      </button>
                      <button
                        type="button"
                        onClick={handlePublishStrategy}
                        disabled={publishing}
                        className="px-6 py-2.5 rounded-full bg-[#A3E635] text-[#0A0B0A] text-xs font-semibold hover:bg-[#8fdc5a] disabled:opacity-50"
                      >
                        {publishing ? "Publishing..." : "Publish to Public Strategy Catalogue"}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            }
            bottom={
              <div className="flex items-center justify-between text-xs">
                <button
                  type="button"
                  disabled={stage === 1}
                  onClick={() => setStage((s) => Math.max(1, s - 1) as 1 | 2 | 3 | 4)}
                  className="oracle-btn-secondary text-xs"
                >
                  ← Previous Stage
                </button>
                <span className="font-mono text-[#7B807A]">Stage {stage} of 4</span>
                <button
                  type="button"
                  disabled={stage === 4}
                  onClick={() => setStage((s) => Math.min(4, s + 1) as 1 | 2 | 3 | 4)}
                  className="px-4 py-1.5 rounded-full bg-[#0A0B0A] text-[#F5F4EE] disabled:opacity-35"
                >
                  Next Stage →
                </button>
              </div>
            }
          />
        </div>
      )}

      {/* TAB 2: PUBLIC STRATEGY CATALOGUE + SEPARATE FOLLOWER COPY CONSENT */}
      {tab === "catalogue" && (
        <div className="space-y-4">
          <DisclosureBanner title="Separate Follower Copy Consent" tone="info">
            Subscribing to a published strategy never grants unrestricted wallet access. Each
            follower sets their own total mUSDC budget, per-trade cap, and expiry, and can revoke
            immediately in one click.
          </DisclosureBanner>

          {strategies.length === 0 ? (
            <ReceiptCard
              top={
                <div className="text-sm text-[#5C615B]">
                  No public strategies published yet. Use the 4-Stage Builder to test and publish
                  the first strategy.
                </div>
              }
              bottom={
                <button
                  type="button"
                  onClick={() => {
                    setTab("builder");
                    setStage(4);
                  }}
                  className="px-4 py-1.5 rounded-full bg-[#0A0B0A] text-[#F5F4EE] text-xs font-semibold"
                >
                  Open Builder →
                </button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {strategies.map((st) => {
                const activeSub = st.subscriptions.find((s) => s.status === "ACTIVE");
                const isConfiguring = copyStrategyId === st.id;
                return (
                  <ReceiptCard
                    key={st.id}
                    top={
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="text-base font-semibold text-[#0A0B0A]">{st.name}</h3>
                            <div className="text-[11px] font-mono text-[#7B807A] mt-0.5">
                              {st.configuration?.strategyType ?? "CUSTOM"} · Min Edge{" "}
                              {st.configuration?.minEdgeBps ?? 250} bps · Ref Size{" "}
                              {st.configuration?.maxTradeSize ?? 10} mUSDC
                            </div>
                          </div>
                          <StatusBadge
                            status={activeSub ? "LIVE" : "TESTNET"}
                            label={activeSub ? "COPY ACTIVE" : "PUBLIC"}
                          />
                        </div>
                        {st.description && (
                          <p className="text-xs text-[#5C615B] leading-relaxed">{st.description}</p>
                        )}
                      </div>
                    }
                    bottom={
                      <div className="space-y-3">
                        {activeSub && (
                          <div className="text-[11px] font-mono text-[#146C43] bg-[#7BCB45]/12 border border-[#146C43]/25 rounded-xl px-3 py-2">
                            Active Consent: {activeSub.riskLimits?.totalBudgetUsdc ?? 25} mUSDC
                            budget · {activeSub.riskLimits?.perTradeCapUsdc ?? 5} mUSDC/trade
                          </div>
                        )}

                        {isConfiguring ? (
                          <div className="space-y-2.5 text-xs">
                            <div className="grid grid-cols-3 gap-2">
                              <div>
                                <label className="block text-[10.5px] text-[#5C615B] mb-1">
                                  Budget (mUSDC)
                                </label>
                                <input
                                  type="number"
                                  value={copyBudget}
                                  onChange={(e) => setCopyBudget(e.target.value)}
                                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#0A0B0A]/15 bg-[#F5F4EE] font-mono"
                                />
                              </div>
                              <div>
                                <label className="block text-[10.5px] text-[#5C615B] mb-1">
                                  Max/Trade
                                </label>
                                <input
                                  type="number"
                                  value={copyPerTrade}
                                  onChange={(e) => setCopyPerTrade(e.target.value)}
                                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#0A0B0A]/15 bg-[#F5F4EE] font-mono"
                                />
                              </div>
                              <div>
                                <label className="block text-[10.5px] text-[#5C615B] mb-1">
                                  Expiry (days)
                                </label>
                                <input
                                  type="number"
                                  value={copyDays}
                                  onChange={(e) => setCopyDays(e.target.value)}
                                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#0A0B0A]/15 bg-[#F5F4EE] font-mono"
                                />
                              </div>
                            </div>
                            <div className="flex gap-2">
                              <button
                                type="button"
                                disabled={copyBusy}
                                onClick={() => handleSubscribeCopy(st.id)}
                                className="flex-1 py-2 rounded-full bg-[#0A0B0A] text-[#F5F4EE] font-semibold"
                              >
                                {copyBusy ? "Saving..." : "Confirm Copy Consent"}
                              </button>
                              <button
                                type="button"
                                onClick={() => setCopyStrategyId(null)}
                                className="px-3 py-2 rounded-full border border-[#0A0B0A]/15 text-[#5C615B]"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-mono text-[#7B807A]">
                              {st.subscriptions.filter((s) => s.status === "ACTIVE").length} active
                              followers
                            </span>
                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                onClick={() => handleInspectMemory(st.id)}
                                className="oracle-btn-secondary text-xs"
                              >
                                Memory &amp; Playbook
                              </button>
                              <button
                                type="button"
                                onClick={() => setCopyStrategyId(st.id)}
                                className="px-3.5 py-1.5 rounded-full bg-[#0A0B0A] text-[#F5F4EE] font-semibold"
                              >
                                {activeSub ? "Update Limits" : "Copy Strategy"}
                              </button>
                              {activeSub && (
                                <button
                                  type="button"
                                  onClick={() => handleRevokeCopy(st.id)}
                                  className="px-3 py-1.5 rounded-full border border-[#B42318]/30 bg-[#F16B70]/12 text-[#B42318] font-medium"
                                >
                                  Revoke
                                </button>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    }
                  />
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: MY BOUNDED AGENTS */}
      {tab === "my-agents" && (
        <div className="space-y-4">
          {agents.length === 0 ? (
            <ReceiptCard
              top={
                <div className="text-sm text-[#5C615B]">
                  No bounded agents deployed yet. Create one in the 4-Stage Builder.
                </div>
              }
              bottom={
                <button
                  type="button"
                  onClick={() => setTab("builder")}
                  className="px-4 py-1.5 rounded-full bg-[#0A0B0A] text-[#F5F4EE] text-xs font-semibold"
                >
                  Open Builder →
                </button>
              }
            />
          ) : (
            agents.map((ag) => {
              const perm = ag.permissions[0];
              return (
                <ReceiptCard
                  key={ag.id}
                  top={
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span className="font-semibold text-base text-[#0A0B0A]">{ag.name}</span>
                          <StatusBadge
                            status={
                              ag.status === "REVOKED"
                                ? "UNAVAILABLE"
                                : ag.status === "PAPER"
                                  ? "SIMULATED"
                                  : "TESTNET"
                            }
                            label={ag.status}
                          />
                        </div>
                        <div className="flex flex-wrap gap-2 text-xs">
                          <button
                            type="button"
                            disabled={liveExecutingId === ag.id || ag.status === "REVOKED"}
                            onClick={() => handleRunLiveCappedTrade(ag)}
                            className="px-3.5 py-1.5 rounded-full bg-[#A3E635] text-[#0A0B0A] font-semibold disabled:opacity-40"
                          >
                            {liveExecutingId === ag.id
                              ? "Executing..."
                              : "Run Live Swap (Buying Key)"}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleTestProposal(ag.id, 5)}
                            className="px-3 py-1.5 rounded-full bg-[#0A0B0A] text-[#F5F4EE] font-medium"
                          >
                            Paper Test (5 mUSDC)
                          </button>
                          <button
                            type="button"
                            onClick={() => handleTestProposal(ag.id, 999)}
                            className="px-3 py-1.5 rounded-full border border-[#9A6700]/35 bg-[#E9B85B]/15 text-[#9A6700] font-medium"
                          >
                            Test Over-Limit Block
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAction(ag.id, "pause")}
                            className="oracle-btn-secondary text-xs"
                          >
                            Pause
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAction(ag.id, "revoke")}
                            className="px-3 py-1.5 rounded-full border border-[#B42318]/30 bg-[#F16B70]/12 text-[#B42318] font-medium"
                          >
                            Emergency Revoke
                          </button>
                        </div>
                      </div>

                      {perm && (
                        <div className="text-[11.5px] font-mono text-[#5C615B]">
                          Mode: {perm.approvalMode} · MaxTrade: {perm.maxTradeSize} · MaxExposure:{" "}
                          {perm.maxExposure} · DailyLoss: {perm.dailyLossLimit} · Slippage:{" "}
                          {perm.maxSlippageBps}bps
                        </div>
                      )}
                    </div>
                  }
                  bottom={
                    ag.proposals.length > 0 ? (
                      <div className="space-y-1.5 text-xs font-mono text-[#0A0B0A]">
                        {ag.proposals.slice(0, 3).map((p) => (
                          <div key={p.id} className="flex justify-between gap-2">
                            <span>
                              [{p.status}] {p.reasoningSummary}
                            </span>
                            <span className="text-[#7B807A]">
                              {new Date(p.createdAt).toLocaleTimeString()}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-xs font-mono text-[#7B807A]">
                        No proposals recorded yet.
                      </div>
                    )
                  }
                />
              );
            })
          )}
        </div>
      )}

      {/* Strategy Memory & Playbook Inspector Modal */}
      {(memoryLoading || memoryData) && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[#0A0B0A]/45 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Strategy Memory and Playbook"
          onClick={() => setMemoryData(null)}
        >
          <div
            className="w-full max-w-lg h-full bg-[#F5F4EE] border-l border-[#0A0B0A]/14 p-5 overflow-y-auto space-y-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#0A0B0A]/10 pb-3">
              <div>
                <div className="text-[11px] font-mono uppercase text-[#146C43] font-semibold">
                  STRATEGY MEMORY &amp; PLAYBOOK
                </div>
                <h3 className="text-base font-semibold text-[#0A0B0A]">
                  {memoryData?.strategy.name ?? "Loading memory..."}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setMemoryData(null)}
                className="px-3 py-1 rounded-full bg-white border border-[#0A0B0A]/14 text-xs font-medium"
              >
                Close
              </button>
            </div>

            {memoryLoading && (
              <div className="py-2">
                <CardSkeleton lines={4} />
              </div>
            )}

            {memoryData && (
              <>
                <div className="rounded-2xl bg-white border border-[#0A0B0A]/10 p-4 space-y-2 text-xs">
                  <div className="font-mono text-[10.5px] uppercase text-[#7B807A]">Playbook</div>
                  <p className="text-[#0A0B0A] leading-relaxed">
                    {memoryData.strategy.description || "No custom playbook notes provided."}
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1 text-[11px] font-mono">
                    <span className="px-2.5 py-1 rounded-full bg-[#F5F4EE] text-[#0A0B0A]">
                      {memoryData.strategy.activeFollowers} followers
                    </span>
                    {Boolean(memoryData.strategy.configuration?.strategyType) && (
                      <span className="px-2.5 py-1 rounded-full bg-[#F5F4EE] text-[#5C615B]">
                        {String(memoryData.strategy.configuration.strategyType).replace(/_/g, " ")}
                      </span>
                    )}
                    {Boolean(memoryData.strategy.configuration?.minEdgeBps) && (
                      <span className="px-2.5 py-1 rounded-full bg-[#7BCB45]/15 text-[#146C43]">
                        Min Edge {String(memoryData.strategy.configuration.minEdgeBps)} bps
                      </span>
                    )}
                    {Boolean(memoryData.strategy.configuration?.maxTradeSize) && (
                      <span className="px-2.5 py-1 rounded-full bg-[#F5F4EE] text-[#0A0B0A]">
                        Ref Size {String(memoryData.strategy.configuration.maxTradeSize)} mUSDC
                      </span>
                    )}
                  </div>
                </div>

                <div className="rounded-2xl bg-[#111311] text-[#F5F4EE] p-4 space-y-2.5 text-xs">
                  <div className="font-mono text-[10.5px] text-[#14F1D9]">
                    DECISION MEMORY ({memoryData.decisions.length} RECORDED)
                  </div>
                  {memoryData.decisions.length === 0 ? (
                    <p className="text-[#F5F4EE]/60">
                      No policy-evaluated proposals recorded for this strategy&apos;s agents yet.
                    </p>
                  ) : (
                    <div className="space-y-2 font-mono">
                      {memoryData.decisions.map((d) => (
                        <div
                          key={d.id}
                          className="p-2.5 rounded-xl bg-[#181B18] border border-[#F5F4EE]/10 space-y-1"
                        >
                          <div className="flex justify-between text-[10.5px]">
                            <span
                              className={
                                d.status === "REJECTED" ? "text-[#F16B70]" : "text-[#A3E635]"
                              }
                            >
                              [{d.status}]
                            </span>
                            <span className="text-[#F5F4EE]/50">
                              {new Date(d.createdAt).toLocaleString()}
                            </span>
                          </div>
                          <div className="text-[#F5F4EE]/85">{d.reasoningSummary}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="rounded-2xl bg-[#111311] text-[#F5F4EE] p-4 space-y-2.5 text-xs">
                  <div className="font-mono text-[10.5px] text-[#A3E635]">
                    AUTONOMOUS WORKER EVALUATIONS ({memoryData.workerTicks?.length ?? 0} TICKS)
                  </div>
                  {!memoryData.workerTicks || memoryData.workerTicks.length === 0 ? (
                    <p className="text-[#F5F4EE]/60">
                      No autonomous worker ticks recorded yet. oracle-worker scans public strategies
                      every 5 minutes.
                    </p>
                  ) : (
                    <div className="space-y-2 font-mono">
                      {memoryData.workerTicks.map((t) => {
                        const m = t.metadata ?? {};
                        const dec = m.decision ?? "HOLD";
                        return (
                          <div
                            key={t.id}
                            className="p-2.5 rounded-xl bg-[#181B18] border border-[#F5F4EE]/10 space-y-1"
                          >
                            <div className="flex flex-wrap justify-between gap-2 text-[10.5px]">
                              <span
                                className={
                                  dec === "BUY_YES"
                                    ? "text-[#A3E635]"
                                    : dec === "BUY_NO"
                                      ? "text-[#F16B70]"
                                      : "text-[#14F1D9]"
                                }
                              >
                                [{dec}] {m.scannedMarket ?? "Market"}
                              </span>
                              <span className="text-[#F5F4EE]/50">
                                {new Date(t.createdAt).toLocaleString()}
                              </span>
                            </div>
                            <div className="text-[11px] text-[#F5F4EE]/75">
                              Market YES {m.yesPct ?? "--"}% · Model {m.modelEstimateYesPct ?? "--"}% ·
                              Edge {m.edgeBps ?? 0} bps
                            </div>
                            {m.reasoning && (
                              <div className="text-[11px] text-[#F5F4EE]/80">{m.reasoning}</div>
                            )}
                            {m.execution?.signature && (
                              <a
                                href={`https://solscan.io/tx/${m.execution.signature}?cluster=devnet`}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-block text-[10.5px] text-[#A3E635] underline"
                              >
                                Executed on Devnet: {m.execution.signature.slice(0, 14)}... ↗
                              </a>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="text-[11px] font-mono text-[#5C615B] leading-relaxed">
                  {memoryData.boundaryNote}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      <TapTradingModal
        open={buyingKeyModalOpen}
        onClose={() => setBuyingKeyModalOpen(false)}
      />
    </div>
  );
}
