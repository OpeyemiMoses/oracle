"use client";

import React, { useEffect, useState } from "react";
import type { PredictionMarketDTO } from "@oracle/validation";
import { DisclosureBanner, StatusBadge } from "@oracle/ui";
import { oracleApi } from "@/lib/api";
import { ReceiptCard } from "@/components/ReceiptCard";
import { OracleMascot } from "@/components/OracleMascot";

interface ResearchResponse {
  id: string;
  summary: string;
  modelProvider: string;
  modelName: string;
  promptVersion: string;
  generatedAt: string;
  degradedFallback?: boolean;
  structuredResult: {
    shortAnswer: string;
    whatIsKnown: string[];
    supportingEvidence: string[];
    counterEvidence: string[];
    marketImpliedProbability: { yesPrice: number | null; source: string; observedAt: string } | null;
    modelEstimate: { probability: number | null; methodology: string } | null;
    keyUncertainties: string[];
    riskConsiderations: string[];
    disclaimer: string;
  };
  sources: Array<{
    url: string;
    title: string;
    publisher: string;
    publishedAt: string | null;
    retrievedAt: string;
    excerpt: string;
  }>;
}

export default function IntelligencePage() {
  const [markets, setMarkets] = useState<PredictionMarketDTO[]>([]);
  const [selectedMarket, setSelectedMarket] = useState("");
  const [question, setQuestion] = useState(
    "What are the key drivers, counter-arguments, and resolution risks for this market?",
  );
  const [includeEstimate, setIncludeEstimate] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ResearchResponse | null>(null);
  const [history, setHistory] = useState<
    Array<{ id: string; question: string; summary: string; modelProvider: string; createdAt: string }>
  >([]);

  useEffect(() => {
    oracleApi
      .listMarkets({ status: "ACTIVE", sort: "liquidity", limit: 20 })
      .then((r) => {
        setMarkets(r.items);
        if (r.items[0]) setSelectedMarket(r.items[0].address);
      })
      .catch(() => {});

    fetch("/api/v1/intelligence/research")
      .then((r) => r.json())
      .then((d) => setHistory(d.items ?? []))
      .catch(() => {});
  }, []);

  const handleRun = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const resp = await fetch("/api/v1/intelligence/research", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          question,
          marketAddress: selectedMarket || undefined,
          includeModelEstimate: includeEstimate,
        }),
      });
      const body = await resp.json();
      if (!resp.ok) throw new Error(body?.error?.message ?? "Research request failed");
      setResult(body as ResearchResponse);
      const hist = await fetch("/api/v1/intelligence/research").then((r) => r.json());
      setHistory(hist.items ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to run research");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-3xl font-semibold tracking-[-0.03em] text-[#0A0B0A]">
              Oracle Intelligence
            </h1>
            <StatusBadge status="LIVE" label="GROQ + EVIDENCE PIPELINE" />
          </div>
          <p className="text-xs text-[#5C615B] mt-1">
            Evidence-backed market research with source provenance, SSRF protection, and
            prompt-injection defenses. Never executes trades directly.
          </p>
        </div>
        <OracleMascot
          state={loading ? "thinking" : error ? "concerned" : result ? "explaining" : "curious"}
          size={78}
        />
      </div>

      <ReceiptCard
        top={
          <form onSubmit={handleRun} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#5C615B] mb-1">
                  Bind On-Chain PREDICT Market (Optional)
                </label>
                <select
                  value={selectedMarket}
                  onChange={(e) => setSelectedMarket(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-[#0A0B0A]/14 bg-[#F5F4EE] text-[#0A0B0A]"
                >
                  <option value="">General market question (no bound market)</option>
                  {markets.map((m) => (
                    <option key={m.address} value={m.address}>
                      {m.title} (YES {(m.outcomes[0].price * 100).toFixed(1)}%)
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-end pb-1">
                <label className="flex items-center gap-2 text-xs text-[#5C615B]">
                  <input
                    type="checkbox"
                    checked={includeEstimate}
                    onChange={(e) => setIncludeEstimate(e.target.checked)}
                  />
                  Include separate model probability estimate (disclosed methodology)
                </label>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5C615B] mb-1">
                Research Question
              </label>
              <textarea
                rows={2}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#0A0B0A]/14 bg-[#F5F4EE] text-[#0A0B0A] outline-none focus:border-[#0A0B0A]"
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2.5 rounded-full text-sm font-medium bg-[#0A0B0A] text-[#F5F4EE] hover:bg-[#1A1C1A] disabled:opacity-50 transition-colors"
            >
              {loading ? "Retrieving Evidence & Synthesizing..." : "Generate Research Brief"}
            </button>
          </form>
        }
        bottom={
          <div className="text-xs font-mono text-[#5C615B]">
            Model: Groq llama-3.3-70b-versatile · Untrusted external snippets are sanitized before synthesis
          </div>
        }
      />

      {error && <DisclosureBanner title="Research Error" tone="danger">{error}</DisclosureBanner>}

      {result && (
        <ReceiptCard
          variant="dark"
          top={
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-semibold text-[#F5F4EE]">Research Brief</h2>
                <div className="flex items-center gap-2">
                  {result.degradedFallback && (
                    <span className="px-2.5 py-0.5 rounded-full text-[10.5px] font-mono bg-[#181B18] border border-[#E9B85B]/40 text-[#E9B85B]">
                      FALLBACK (NO LLM)
                    </span>
                  )}
                  <span className="text-[11px] font-mono text-[#F5F4EE]/60">
                    {result.modelProvider}/{result.modelName} · {new Date(result.generatedAt).toLocaleTimeString()}
                  </span>
                </div>
              </div>

              <p className="text-sm leading-relaxed text-[#F5F4EE]/95">
                {result.structuredResult.shortAnswer}
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="space-y-1.5">
                  <div className="font-semibold text-[#A3E635]">What Is Known &amp; Supporting Evidence</div>
                  <ul className="list-disc pl-4 space-y-1 text-[#F5F4EE]/75">
                    {[
                      ...result.structuredResult.whatIsKnown,
                      ...result.structuredResult.supportingEvidence,
                    ].map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>
                <div className="space-y-1.5">
                  <div className="font-semibold text-[#E9B85B]">Counter-Evidence &amp; Uncertainties</div>
                  <ul className="list-disc pl-4 space-y-1 text-[#F5F4EE]/75">
                    {[
                      ...result.structuredResult.counterEvidence,
                      ...result.structuredResult.keyUncertainties,
                    ].map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          }
          bottom={
            <div className="space-y-2">
              {result.sources.length > 0 && (
                <div className="space-y-1">
                  <div className="text-xs font-semibold text-[#14F1D9]">
                    Retrieved Sources ({result.sources.length})
                  </div>
                  {result.sources.map((s) => (
                    <div key={s.url} className="text-xs font-mono text-[#F5F4EE]/70">
                      <a href={s.url} target="_blank" rel="noreferrer" className="underline text-[#14F1D9]">
                        [{s.publisher}] {s.title}
                      </a>{" "}
                      · retrieved {new Date(s.retrievedAt).toLocaleTimeString()}
                    </div>
                  ))}
                </div>
              )}
              <div className="text-[11px] text-[#F5F4EE]/55">{result.structuredResult.disclaimer}</div>
            </div>
          }
        />
      )}

      {history.length > 0 && (
        <ReceiptCard
          top={
            <div className="space-y-3">
              <h2 className="text-sm font-semibold text-[#0A0B0A]">Saved Research Provenance Log</h2>
              <div className="space-y-2.5 text-xs">
                {history.map((h) => (
                  <div key={h.id} className="p-3 rounded-xl border border-[#0A0B0A]/10 bg-[#F5F4EE]">
                    <div className="font-semibold text-[#0A0B0A]">{h.question}</div>
                    <div className="text-[#5C615B] mt-1">{h.summary}</div>
                    <div className="font-mono text-[11px] text-[#7B807A] mt-1">
                      {h.modelProvider} · {new Date(h.createdAt).toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          }
          bottom={
            <div className="text-xs font-mono text-[#5C615B]">
              Persisted in PostgreSQL · ResearchReport + ResearchSource
            </div>
          }
        />
      )}
    </div>
  );
}
