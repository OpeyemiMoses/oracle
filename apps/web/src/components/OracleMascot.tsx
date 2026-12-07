"use client";

import React, { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

export type MascotState =
  | "idle"
  | "curious"
  | "thinking"
  | "observing"
  | "explaining"
  | "excited"
  | "concerned"
  | "success"
  | "error"
  | "sleeping";

interface OracleMascotProps {
  state?: MascotState;
  size?: number;
  className?: string;
  trackPointer?: boolean;
  label?: string;
}

/**
 * Consistent ORACLE Mascot: Green financial candlestick with visible top & bottom wick,
 * expressive eyes, and oversized rounded glasses. Supports all 10 named expression states
 * and respects prefers-reduced-motion.
 */
export function OracleMascot({
  state = "idle",
  size = 140,
  className = "",
  trackPointer = false,
  label,
}: OracleMascotProps) {
  const reducedMotion = useReducedMotion();
  const [gaze, setGaze] = useState({ x: 0, y: 0 });
  const [blinking, setBlinking] = useState(false);

  // Occasional natural blink in non-sleeping states
  useEffect(() => {
    if (reducedMotion || state === "sleeping") return;
    const id = setInterval(() => {
      setBlinking(true);
      const t = setTimeout(() => setBlinking(false), 150);
      return () => clearTimeout(t);
    }, 4200);
    return () => clearInterval(id);
  }, [reducedMotion, state]);

  // Optional subtle eye tracking behind the oversized rounded glasses
  useEffect(() => {
    if (!trackPointer || reducedMotion || state === "sleeping") return;
    const onMove = (e: MouseEvent) => {
      const nx = (e.clientX / window.innerWidth - 0.5) * 6;
      const ny = (e.clientY / window.innerHeight - 0.5) * 4;
      setGaze({ x: nx, y: ny });
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => window.removeEventListener("mousemove", onMove);
  }, [trackPointer, reducedMotion, state]);

  // State-driven eye & body offsets
  const stateGaze = {
    idle: { x: 0, y: 0 },
    curious: { x: 2.5, y: -1.5 },
    thinking: { x: 3.5, y: -3 },
    observing: { x: 3, y: 1.5 },
    explaining: { x: -2.5, y: 0 },
    excited: { x: 0, y: -1 },
    concerned: { x: 0, y: 1.5 },
    success: { x: 0, y: -0.5 },
    error: { x: 0, y: 2 },
    sleeping: { x: 0, y: 2 },
  }[state];

  const px = trackPointer ? gaze.x : stateGaze.x;
  const py = trackPointer ? gaze.y : stateGaze.y;

  const bodyTilt =
    state === "curious"
      ? -4
      : state === "explaining"
        ? 3
        : state === "concerned" || state === "error"
          ? -2
          : 0;

  const mouthPath = {
    idle: "M 88 124 Q 100 132 112 124",
    curious: "M 92 125 Q 100 129 109 124",
    thinking: "M 91 126 Q 100 124 109 126",
    observing: "M 90 125 Q 100 130 110 125",
    explaining: "M 89 124 Q 100 134 111 124",
    excited: "M 86 122 Q 100 137 114 122",
    concerned: "M 90 130 Q 100 123 110 130",
    success: "M 86 122 Q 100 136 114 122",
    error: "M 89 131 Q 100 122 111 131",
    sleeping: "M 94 126 Q 100 128 106 126",
  }[state];

  const auraColor =
    state === "error" || state === "concerned"
      ? "rgba(241, 107, 112, 0.25)"
      : state === "thinking"
        ? "rgba(153, 69, 255, 0.28)"
        : "rgba(123, 203, 69, 0.24)";

  const floatAnim = reducedMotion
    ? undefined
    : state === "excited"
      ? { y: [0, -8, 0], rotate: [0, 2, -2, 0] }
      : state === "sleeping"
        ? { y: [0, 2, 0] }
        : { y: [0, -5, 0], rotate: bodyTilt };

  return (
    <div
      className={`inline-flex flex-col items-center select-none ${className}`}
      role="img"
      aria-label={label ?? `ORACLE green candlestick mascot (${state})`}
    >
      <motion.div
        animate={floatAnim}
        transition={{
          duration: state === "excited" ? 1.4 : 3.6,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        style={{ width: size, height: size * 1.15 }}
      >
        <svg
          viewBox="0 0 200 230"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-full drop-shadow-[0_14px_28px_rgba(0,0,0,0.55)]"
        >
          <defs>
            <linearGradient id="candleBodyGrad" x1="52" y1="44" x2="148" y2="178" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#A3E635" />
              <stop offset="48%" stopColor="#7BCB45" />
              <stop offset="100%" stopColor="#3E8E2A" />
            </linearGradient>
            <linearGradient id="wickGrad" x1="100" y1="12" x2="100" y2="218" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#14F1D9" />
              <stop offset="50%" stopColor="#A3E635" />
              <stop offset="100%" stopColor="#9945FF" />
            </linearGradient>
            <linearGradient id="glassRim" x1="42" y1="74" x2="158" y2="118" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#14F1D9" />
              <stop offset="50%" stopColor="#E2E8F0" />
              <stop offset="100%" stopColor="#9945FF" />
            </linearGradient>
            <radialGradient id="lensFill" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.28" />
              <stop offset="60%" stopColor="#14F1D9" stopOpacity="0.08" />
              <stop offset="100%" stopColor="#0B0D12" stopOpacity="0.25" />
            </radialGradient>
            <radialGradient id="mascotGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={auraColor} />
              <stop offset="100%" stopColor="rgba(11,13,18,0)" />
            </radialGradient>
          </defs>

          {/* Subtle ambient aura */}
          <circle cx="100" cy="115" r="88" fill="url(#mascotGlow)" />

          {/* Top Candlestick Wick */}
          <rect x="95" y="14" width="10" height="36" rx="5" fill="url(#wickGrad)" />
          <circle cx="100" cy="16" r="5" fill="#14F1D9" opacity="0.85" />

          {/* Bottom Candlestick Wick */}
          <rect x="95" y="176" width="10" height="38" rx="5" fill="url(#wickGrad)" opacity="0.9" />

          {/* Main 3D Glossy Green Candlestick Body */}
          <rect
            x="52"
            y="46"
            width="96"
            height="134"
            rx="24"
            fill="url(#candleBodyGrad)"
            stroke="rgba(255,255,255,0.22)"
            strokeWidth="1.5"
          />

          {/* Specular 3D Highlight Strip (Left) */}
          <rect
            x="61"
            y="56"
            width="12"
            height="112"
            rx="6"
            fill="#FFFFFF"
            opacity="0.22"
          />
          {/* Solana Violet Rim Accent (Right Edge) */}
          <path
            d="M 142 64 C 145 85 145 140 142 162"
            stroke="#9945FF"
            strokeWidth="3"
            strokeLinecap="round"
            opacity="0.55"
          />

          {/* Expressive Eyes (visible through oversized rounded lenses) */}
          <g>
            {state === "sleeping" || blinking ? (
              <>
                <path d="M 67 98 Q 78 103 89 98" stroke="#0B0D12" strokeWidth="3.5" strokeLinecap="round" />
                <path d="M 111 98 Q 122 103 133 98" stroke="#0B0D12" strokeWidth="3.5" strokeLinecap="round" />
              </>
            ) : (
              <>
                {/* Left Eye */}
                <circle cx="78" cy="96" r="11" fill="#0B0D12" />
                <circle cx={78 + px} cy={96 + py} r="5.5" fill="#FFFFFF" />
                <circle cx={79 + px} cy={96 + py} r="2.6" fill="#0B0D12" />
                <circle cx={75 + px * 0.5} cy={92 + py * 0.5} r="2.2" fill="#14F1D9" />

                {/* Right Eye */}
                <circle cx="122" cy="96" r="11" fill="#0B0D12" />
                <circle cx={122 + px} cy={96 + py} r="5.5" fill="#FFFFFF" />
                <circle cx={123 + px} cy={96 + py} r="2.6" fill="#0B0D12" />
                <circle cx={119 + px * 0.5} cy={92 + py * 0.5} r="2.2" fill="#14F1D9" />
              </>
            )}
          </g>

          {/* Oversized Rounded Signature Glasses */}
          <g>
            {/* Left Lens */}
            <circle
              cx="75"
              cy="96"
              r="25"
              fill="url(#lensFill)"
              stroke="#121722"
              strokeWidth="6"
            />
            <circle
              cx="75"
              cy="96"
              r="25"
              stroke="url(#glassRim)"
              strokeWidth="1.8"
              opacity="0.9"
            />
            {/* Right Lens */}
            <circle
              cx="125"
              cy="96"
              r="25"
              fill="url(#lensFill)"
              stroke="#121722"
              strokeWidth="6"
            />
            <circle
              cx="125"
              cy="96"
              r="25"
              stroke="url(#glassRim)"
              strokeWidth="1.8"
              opacity="0.9"
            />
            {/* Bridge */}
            <path
              d="M 99 95 Q 100 91 101 95"
              stroke="#121722"
              strokeWidth="5"
              strokeLinecap="round"
            />
            {/* Specular Lens Glints */}
            <path d="M 61 84 Q 68 78 76 79" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" opacity="0.65" />
            <path d="M 111 84 Q 118 78 126 79" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" opacity="0.65" />
          </g>

          {/* Friendly Intelligent Expression Mouth */}
          <path
            d={mouthPath}
            stroke="#0B0D12"
            strokeWidth="3.5"
            strokeLinecap="round"
            fill="none"
          />

          {/* Thinking / Success / Error Contextual Accent */}
          {state === "thinking" && (
            <g opacity="0.9">
              <circle cx="158" cy="54" r="4" fill="#14F1D9" />
              <circle cx="168" cy="42" r="5.5" fill="#9945FF" />
              <circle cx="180" cy="30" r="7" fill="#A3E635" />
            </g>
          )}
          {state === "success" && (
            <path
              d="M 156 54 L 164 62 L 178 44"
              stroke="#A3E635"
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
          {(state === "concerned" || state === "error") && (
            <g>
              <circle cx="166" cy="52" r="11" fill="rgba(241,107,112,0.2)" stroke="#F16B70" strokeWidth="2" />
              <path d="M 166 46 V 53" stroke="#F16B70" strokeWidth="2.5" strokeLinecap="round" />
              <circle cx="166" cy="57" r="1.4" fill="#F16B70" />
            </g>
          )}
        </svg>
      </motion.div>
    </div>
  );
}
