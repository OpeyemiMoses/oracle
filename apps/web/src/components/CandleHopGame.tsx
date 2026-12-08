"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { playCrash, playHop, playScore } from "@/lib/gameFeedback";

interface CandleHopGameProps {
  onFinish: (score: number, jumps: number) => void;
}

interface CandleGate {
  x: number;
  gapY: number;
  gapH: number;
  passed: boolean;
  isGreen: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}

/**
 * True one-button Flappy-style Candle Hop arcade:
 * Tap / Space to lift the ORACLE candlestick mascot through upper & lower candle gaps.
 */
export function CandleHopGame({ onFinish }: CandleHopGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<"title" | "playing" | "gameover">("title");
  const [calmer, setCalmer] = useState(false);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);

  const stateRef = useRef({
    running: false,
    y: 130,
    vy: 0,
    score: 0,
    jumps: 0,
    frame: 0,
    gates: [] as CandleGate[],
    particles: [] as Particle[],
    calmer: false,
  });

  useEffect(() => {
    stateRef.current.calmer = calmer;
  }, [calmer]);

  const spawnBurst = (x: number, y: number, color: string, count = 8) => {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 1.4 + Math.random() * 2.4;
      stateRef.current.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 1,
        color,
      });
    }
  };

  const startRun = useCallback(() => {
    const s = stateRef.current;
    s.running = true;
    s.y = 135;
    s.vy = -4.2;
    s.score = 0;
    s.jumps = 1;
    s.frame = 0;
    s.gates = [];
    s.particles = [];
    setScore(0);
    setPhase("playing");
  }, []);

  const hop = useCallback(() => {
    const s = stateRef.current;
    if (!s.running) {
      startRun();
      return;
    }
    s.vy = s.calmer ? -4.9 : -5.6;
    s.jumps += 1;
    playHop();
    spawnBurst(92, s.y + 12, "#A3E635", 5);
  }, [startRun]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.code === "ArrowUp") {
        e.preventDefault();
        hop();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [hop]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    const W = 960;
    const H = 460;
    const playerX = 160;
    const playerR = 16;

    const loop = () => {
      const s = stateRef.current;
      s.frame += 1;

      // Dark chart background
      ctx.fillStyle = "#0F120F";
      ctx.fillRect(0, 0, W, H);

      // Subtle grid
      ctx.strokeStyle = "rgba(245,244,238,0.06)";
      ctx.lineWidth = 1;
      for (let y = 40; y < H; y += 40) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
      }
      const gridOffset = (s.frame * (s.running ? 1.5 : 0.4)) % 48;
      for (let x = -gridOffset; x < W; x += 48) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, H);
        ctx.stroke();
      }

      if (s.running) {
        const gravity = s.calmer ? 0.24 : 0.31;
        const speed = s.calmer
          ? 2.4 + Math.min(1.4, s.score * 0.05)
          : 3.1 + Math.min(2.4, s.score * 0.09);
        const spawnEvery = s.calmer ? 98 : 78;

        s.vy += gravity;
        s.y += s.vy;

        if (s.frame % spawnEvery === 0) {
          const gapH = s.calmer ? 156 : Math.max(118, 146 - s.score * 1.1);
          const gapY = 64 + Math.random() * (H - gapH - 128);
          s.gates.push({
            x: W + 32,
            gapY,
            gapH,
            passed: false,
            isGreen: Math.random() > 0.65,
          });
        }

        let crashed = s.y - playerR < 2 || s.y + playerR > H - 2;

        for (const g of s.gates) {
          g.x -= speed;
          if (!g.passed && g.x + 22 < playerX) {
            g.passed = true;
            s.score += 1;
            setScore(s.score);
            playScore();
            spawnBurst(playerX, s.y, "#14F1D9", 9);
          }

          // Collision against upper or lower candle body
          const inX = playerX + playerR - 3 > g.x && playerX - playerR + 3 < g.x + 28;
          if (inX && (s.y - playerR + 2 < g.gapY || s.y + playerR - 2 > g.gapY + g.gapH)) {
            crashed = true;
          }
        }
        s.gates = s.gates.filter((g) => g.x > -40);

        if (crashed) {
          s.running = false;
          playCrash();
          spawnBurst(playerX, s.y, "#F16B70", 16);
          setBest((prev) => Math.max(prev, s.score));
          setPhase("gameover");
          onFinish(Math.max(10, s.score * 25), s.jumps);
        }
      } else if (phase === "title") {
        s.y = 225 + Math.sin(s.frame * 0.06) * 14;
      }

      // Draw candlestick gates (upper + lower with wicks)
      for (const g of s.gates) {
        const bodyColor = g.isGreen ? "#7BCB45" : "#F16B70";
        const wickX = g.x + 14;

        // Upper candle
        ctx.fillStyle = bodyColor;
        ctx.fillRect(g.x, 0, 28, Math.max(0, g.gapY - 8));
        ctx.fillRect(wickX - 1.5, Math.max(0, g.gapY - 8), 3, 8);

        // Lower candle
        const lowerTop = g.gapY + g.gapH;
        ctx.fillRect(wickX - 1.5, lowerTop, 3, 8);
        ctx.fillRect(g.x, lowerTop + 8, 28, Math.max(0, H - lowerTop - 8));
      }

      // Particles
      for (const p of s.particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.life -= 0.04;
        if (p.life > 0) {
          ctx.globalAlpha = p.life;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      s.particles = s.particles.filter((p) => p.life > 0);

      // Draw ORACLE Green Candlestick Mascot with oversized rounded glasses
      const tilt = s.running ? Math.max(-0.45, Math.min(0.55, s.vy * 0.07)) : 0;
      ctx.save();
      ctx.translate(playerX, s.y);
      ctx.rotate(tilt);

      // Wick top & bottom
      ctx.fillStyle = "#A3E635";
      ctx.fillRect(-1.5, -20, 3, 8);
      ctx.fillRect(-1.5, 12, 3, 8);

      // Green candle body
      ctx.fillStyle = "#7BCB45";
      ctx.beginPath();
      ctx.roundRect(-11, -12, 22, 24, 6);
      ctx.fill();

      // Oversized rounded glasses
      ctx.strokeStyle = "#0A0B0A";
      ctx.lineWidth = 2.2;
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.arc(-5, -2, 5.2, 0, Math.PI * 2);
      ctx.arc(5, -2, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Pupils
      ctx.fillStyle = "#0A0B0A";
      ctx.beginPath();
      ctx.arc(-3.5, -2, 1.8, 0, Math.PI * 2);
      ctx.arc(6.5, -2, 1.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      // HUD
      ctx.fillStyle = "#F5F4EE";
      ctx.font = "bold 20px monospace";
      ctx.fillText(`${s.score}`, W / 2 - 6, 32);

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [onFinish, phase]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
        <div className="flex items-center gap-3">
          <span className="text-[#A3E635] font-semibold">Gaps: {score}</span>
          <span className="text-[#F5F4EE]/60">Best: {best}</span>
        </div>
        <label className="inline-flex items-center gap-2 text-[#F5F4EE]/75 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={calmer}
            onChange={(e) => setCalmer(e.target.checked)}
            className="accent-[#A3E635]"
          />
          Calmer ramp
        </label>
      </div>

      <div className="relative rounded-2xl overflow-hidden border border-[#F5F4EE]/15 bg-[#0F120F]">
        <canvas
          ref={canvasRef}
          width={960}
          height={460}
          onPointerDown={hop}
          className="w-full h-auto min-h-[380px] max-h-[72vh] object-cover block cursor-pointer touch-none select-none"
        />

        {phase !== "playing" && (
          <div className="absolute inset-0 bg-[#0A0B0A]/65 backdrop-blur-[2px] flex flex-col items-center justify-center gap-3 p-4 text-center">
            <div className="text-lg font-semibold text-[#F5F4EE]">
              {phase === "title" ? "Tap through the candle gaps" : `Run ended · ${score} gaps`}
            </div>
            <p className="text-xs text-[#F5F4EE]/70 max-w-xs">
              Tap the canvas or press Space to lift. Pass between red &amp; green candles without
              clipping.
            </p>
            <button
              type="button"
              onClick={startRun}
              className="px-6 py-2.5 rounded-full bg-[#A3E635] text-[#0A0B0A] text-xs font-semibold hover:bg-[#8fdc5a]"
            >
              {phase === "title" ? "Play Candle Hop" : "Play Again"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
