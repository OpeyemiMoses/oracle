"use client";

import React, { useState } from "react";
import { Sparkles, X } from "lucide-react";
import type { PredictionMarketDTO } from "@oracle/validation";
import { OracleMascot } from "./OracleMascot";

interface SenseiDrawerProps {
  open: boolean;
  onClose: () => void;
  market: PredictionMarketDTO | null;
}

/**
 * Contextual Oracle Intelligence Drawer -- opens right over any live market or Reel card,
 * reading the exact same on-chain market state and running cited Groq + evidence synthesis.
 */
export function SenseiDrawer({ open, onClose, market }: SenseiDrawerProps) {
  const [question, setQuestion] = useState(
    "Analyze the current implied odds, key catalysts, and resolution risks for this market.",
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<{
    summary: string;
    degradedFallback?: boolean;
    modelProvider: string;
    sources: Array<{ url: string; title: string; publisher: string }>;
    structuredResult: {
      whatIsKnown: string[];
      counterEvidence: string[];
      keyUncertainties: string[];
    };
  } | null>(null);

  if (!open || !market) return null;

  const handleAsk = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const resp = await fetch("/api/v1/intelligence/research", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          question,
          marketAddress: market.address,
          includeModelEstimate: true,
        }),
      });
      const body = await resp.json();
      if (!resp.ok) throw new Error(body?.error?.message ?? "Research failed");
      setReport(body);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to run Oracle Intelligence");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#0A0B0A]/45 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Contextual Oracle Intelligence"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg h-full bg-[#F5F4EE] border-l border-[#0A0B0A]/14 p-5 overflow-y-auto flex flex-col gap-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#0A0B0A]/10 pb-3">
          <div className="flex items-center gap-2.5">
            <OracleMascot state={loading ? "thinking" : report ? "explaining" : "curious"} size={48} />
            <div>
              <div className="text-sm font-semibold text-[#0A0B0A] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#146C43]" /> Oracle Intelligence
              </div>
              <div className="text-[11px] font-mono text-[#5C615B]">
                Reading live market #{market.marketId}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="p-2 rounded-full hover:bg-[#0A0B0A]/10 text-[#0A0B0A]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Bound Market Snapshot */}
        <div className="rounded-2xl bg-white border border-[#0A0B0A]/10 p-4 space-y-2">
          <div className="text-sm font-semibold text-[#0A0B0A]">{market.title}</div>
          <div className="flex items-center gap-4 text-xs font-mono">
            <span className="text-[#146C43] font-semibold">
              YES {(market.outcomes[0].price * 100).toFixed(1)}%
            </span>
            <span className="text-[#B42318] font-semibold">
              NO {(market.outcomes[1].price * 100).toFixed(1)}%
            </span>
            <span className="text-[#5C615B]">
              Pool {(Number(market.liquidityMicro) / 1_000_000).toFixed(1)} mUSDC
            </span>
          </div>
        </div>

        <form onSubmit={handleAsk} className="space-y-3">
          <textarea
            rows={2}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#0A0B0A]/14 bg-white text-[#0A0B0A]"
            required
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-full text-xs font-semibold bg-[#0A0B0A] text-[#F5F4EE] disabled:opacity-50"
          >
            {loading ? "Analyzing Live Odds & Sources..." : "Ask Oracle About This Market"}
          </button>
        </form>

        {error && <div className="text-xs text-[#B42318] font-mono">{error}</div>}

        {report && (
          <div className="rounded-2xl bg-[#111311] text-[#F5F4EE] p-4 space-y-3 text-xs">
            <div className="flex items-center justify-between font-mono text-[10.5px] text-[#14F1D9]">
              <span>{report.modelProvider.toUpperCase()} BRIEF</span>
              {report.degradedFallback && <span className="text-[#E9B85B]">FALLBACK</span>}
            </div>
            <p className="text-sm leading-relaxed text-[#F5F4EE]">{report.summary}</p>
            <div className="space-y-1">
              <div className="font-semibold text-[#A3E635]">Known Facts</div>
              <ul className="list-disc pl-4 space-y-1 text-[#F5F4EE]/75">
                {report.structuredResult.whatIsKnown.map((k, i) => (
                  <li key={i}>{k}</li>
                ))}
              </ul>
            </div>
            <div className="space-y-1">
              <div className="font-semibold text-[#E9B85B]">Counter-Evidence &amp; Risks</div>
              <ul className="list-disc pl-4 space-y-1 text-[#F5F4EE]/75">
                {report.structuredResult.counterEvidence.map((k, i) => (
                  <li key={i}>{k}</li>
                ))}
              </ul>
            </div>
            {report.sources.length > 0 && (
              <div className="pt-2 border-t border-[#F5F4EE]/12 space-y-1">
                <div className="font-semibold text-[#14F1D9]">Sources ({report.sources.length})</div>
                {report.sources.slice(0, 4).map((s) => (
                  <a
                    key={s.url}
                    href={s.url}
                    target="_blank"
                    rel="noreferrer"
                    className="block truncate underline text-[#14F1D9] font-mono"
                  >
                    [{s.publisher}] {s.title}
                  </a>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
