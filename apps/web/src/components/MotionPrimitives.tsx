"use client";

import React, { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { StatusBadge } from "@oracle/ui";

export function ScrollReveal({
  children,
  delay = 0,
  direction = "up",
  className = "",
}: {
  children: React.ReactNode;
  delay?: number;
  direction?: "up" | "left" | "right" | "scale";
  className?: string;
}) {
  const reduced = useReducedMotion();
  const initial = reduced
    ? { opacity: 1 }
    : direction === "left"
      ? { opacity: 0, x: -28, y: 12 }
      : direction === "right"
        ? { opacity: 0, x: 28, y: 12 }
        : direction === "scale"
          ? { opacity: 0, scale: 0.96, y: 32 }
          : { opacity: 0, y: 38 };

  return (
    <motion.div
      initial={initial}
      whileInView={{ opacity: 1, x: 0, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.65, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Word-by-word bottom-to-top masked scroll reveal for editorial headlines and copy.
 * Each word rises smoothly from below the baseline one after the other as you scroll.
 */
export function TextReveal({
  text,
  delay = 0,
  stagger = 0.05,
  className = "",
}: {
  text: string;
  delay?: number;
  stagger?: number;
  className?: string;
}) {
  const reduced = useReducedMotion();
  const words = text.split(" ");

  if (reduced) {
    return <span className={className}>{text}</span>;
  }

  return (
    <motion.span
      className={className}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.15 }}
      variants={{
        hidden: {},
        visible: {
          transition: {
            delayChildren: delay,
            staggerChildren: stagger,
          },
        },
      }}
    >
      {words.map((word, idx) => (
        <span
          key={`${word}-${idx}`}
          className="inline-block overflow-hidden align-bottom pb-[0.06em] -mb-[0.06em]"
        >
          <motion.span
            className="inline-block"
            variants={{
              hidden: { y: "120%", opacity: 0 },
              visible: {
                y: "0%",
                opacity: 1,
                transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] },
              },
            }}
          >
            {word}
            {idx < words.length - 1 ? "\u00A0" : ""}
          </motion.span>
        </span>
      ))}
    </motion.span>
  );
}

const DEMO_CANDLES = [
  { o: 58, c: 64, h: 68, l: 55 },
  { o: 64, c: 61, h: 67, l: 58 },
  { o: 61, c: 70, h: 73, l: 59 },
  { o: 70, c: 76, h: 80, l: 67 },
  { o: 76, c: 72, h: 79, l: 69 },
  { o: 72, c: 82, h: 86, l: 70 },
  { o: 82, c: 79, h: 85, l: 75 },
  { o: 79, c: 88, h: 92, l: 77 },
  { o: 88, c: 85, h: 91, l: 81 },
  { o: 85, c: 94, h: 97, l: 83 },
  { o: 94, c: 91, h: 96, l: 87 },
  { o: 91, c: 98, h: 102, l: 89 },
];

export function AnimatedCandlestickChart() {
  const reduced = useReducedMotion();
  return (
    <div className="w-full h-44 relative">
      <svg viewBox="0 0 360 130" className="w-full h-full" aria-label="Illustrative candlestick price action chart">
        {[25, 55, 85, 115].map((y) => (
          <line key={y} x1="0" y1={y} x2="360" y2={y} stroke="rgba(245,244,238,0.12)" strokeDasharray="3 4" />
        ))}
        {DEMO_CANDLES.map((c, idx) => {
          const x = 18 + idx * 29;
          const bull = c.c >= c.o;
          const color = bull ? "#7BCB45" : "#F16B70";
          const top = 120 - Math.max(c.o, c.c);
          const height = Math.max(4, Math.abs(c.c - c.o));
          const wickTop = 120 - c.h;
          const wickBottom = 120 - c.l;
          return (
            <motion.g
              key={idx}
              initial={reduced ? undefined : { opacity: 0, scaleY: 0 }}
              whileInView={{ opacity: 1, scaleY: 1 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.45, delay: idx * 0.05, ease: [0.22, 1, 0.36, 1] }}
              style={{ transformOrigin: `${x}px 120px` }}
            >
              <line x1={x} y1={wickTop} x2={x} y2={wickBottom} stroke={color} strokeWidth="2" />
              <rect x={x - 7} y={top} width="14" height={height} rx="3" fill={color} />
            </motion.g>
          );
        })}
      </svg>
    </div>
  );
}

const WORKFLOW_CARDS = [
  {
    step: "01",
    tag: "DISCOVER",
    title: "Find Live Solana Markets",
    body: "Browse on-chain PREDICT pm-AMM markets with real accrued reserves, probabilities, and resolution criteria.",
    accent: "#14F1D9",
  },
  {
    step: "02",
    tag: "RESEARCH",
    title: "Oracle Intelligence Brief",
    body: "Ask Oracle to synthesize external evidence, counter-arguments, and key uncertainties with clickable timestamps.",
    accent: "#9945FF",
  },
  {
    step: "03",
    tag: "QUOTE & RISK",
    title: "Exact pm-AMM Quote",
    body: "Inspect exact curve output, 2% fee split, slippage bounds, and minimum received before touching your wallet.",
    accent: "#7BCB45",
  },
  {
    step: "04",
    tag: "SIGN & RECONCILE",
    title: "Non-Custodial Execution",
    body: "Sign in your Solana wallet, verify confirmation on-chain, and watch the position reconcile in Unified Portfolio.",
    accent: "#A3E635",
  },
];

export function StackedWorkflowCards() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [expanded, setExpanded] = useState(true);
  const reduced = useReducedMotion();

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-mono text-[#14F1D9] uppercase tracking-wider">
            HOW ORACLE CONNECTS
          </span>
          <span className="text-xs text-[#F5F4EE]/60">
            Select a card or toggle Stack / Fan view
          </span>
        </div>
        <button
          type="button"
          onClick={() => setExpanded((e) => !e)}
          className="px-3.5 py-1.5 rounded-full text-xs font-mono border border-[#F5F4EE]/20 bg-[#141614] text-[#F5F4EE] hover:border-[#A3E635] transition-colors"
        >
          {expanded ? "Stack Cards" : "Separate & Fan Cards"}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {WORKFLOW_CARDS.map((card, idx) => {
          const isActive = idx === activeIndex;
          return (
            <motion.button
              key={card.step}
              type="button"
              onClick={() => setActiveIndex(idx)}
              animate={
                reduced
                  ? undefined
                  : expanded
                    ? { x: 0, y: isActive ? -6 : 0, rotate: 0, scale: isActive ? 1.02 : 1 }
                    : {
                        x: (idx - 1.5) * -28,
                        y: idx * 6,
                        rotate: (idx - 1.5) * 4,
                        scale: isActive ? 1.04 : 0.96,
                      }
              }
              transition={{ type: "spring", stiffness: 260, damping: 24 }}
              className="text-left p-5 rounded-2xl border transition-colors relative overflow-hidden bg-[#141614]"
              style={{
                borderColor: isActive ? card.accent : "rgba(245,244,238,0.12)",
                zIndex: isActive ? 10 : idx + 1,
              }}
            >
              <div
                className="absolute inset-x-0 top-0 h-[3px]"
                style={{ backgroundColor: card.accent, opacity: isActive ? 1 : 0.45 }}
              />
              <div className="flex items-center justify-between mb-3 font-mono text-[11px]">
                <span style={{ color: card.accent }}>{card.tag}</span>
                <span className="text-[#F5F4EE]/45">{card.step}</span>
              </div>
              <h3 className="text-[15px] font-semibold mb-2 text-[#F5F4EE]">{card.title}</h3>
              <p className="text-[13px] leading-relaxed text-[#F5F4EE]/65">{card.body}</p>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
