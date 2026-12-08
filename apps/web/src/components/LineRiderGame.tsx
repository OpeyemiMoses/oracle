"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { playComboPulse, playCrash } from "@/lib/gameFeedback";

interface LineRiderGameProps {
  onFinish: (score: number, ticks: number) => void;
}

/**
 * Real-time 60fps Line Rider arcade:
 * A live scrolling price curve snakes across the canvas. Drag / move pointer / hold ↑↓
 * to keep your glowing rider dot ON the line. Riding grows Score + Combo; drifting off
 * drains your Grip bar. Empty grip ends the run.
 */
export function LineRiderGame({ onFinish }: LineRiderGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<"title" | "playing" | "gameover">("title");
  const [calmer, setCalmer] = useState(false);
  const [hud, setHud] = useState({ score: 0, combo: 1, grip: 100 });
  const [best, setBest] = useState(0);

  const stateRef = useRef({
    running: false,
    calmer: false,
    riderY: 140,
    targetY: 140,
    keys: { up: false, down: false },
    t: 0,
    score: 0,
    combo: 1,
    streakFrames: 0,
    grip: 100,
    frames: 0,
    curve: [] as number[],
  });

  useEffect(() => {
    stateRef.current.calmer = calmer;
  }, [calmer]);

  const sampleLineY = (t: number, calm: boolean) => {
    const amp1 = calm ? 82 : 108;
    const amp2 = calm ? 36 : 56;
    const freq1 = calm ? 0.022 : 0.031;
    const freq2 = calm ? 0.052 : 0.074;
    const y = 230 + Math.sin(t * freq1) * amp1 + Math.cos(t * freq2) * amp2;
    return Math.max(44, Math.min(416, y));
  };

  const startRun = useCallback(() => {
    const s = stateRef.current;
    s.running = true;
    s.t = 0;
    s.score = 0;
    s.combo = 1;
    s.streakFrames = 0;
    s.grip = 100;
    s.frames = 0;
    s.curve = [];
    for (let i = 0; i < 160; i++) {
      s.curve.push(sampleLineY(i * 0.6, s.calmer));
    }
    const startY = s.curve[35] ?? 140;
    s.riderY = startY;
    s.targetY = startY;
    setHud({ score: 0, combo: 1, grip: 100 });
    setPhase("playing");
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === "ArrowUp" || e.code === "KeyW") {
        e.preventDefault();
        stateRef.current.keys.up = true;
      }
      if (e.code === "ArrowDown" || e.code === "KeyS") {
        e.preventDefault();
        stateRef.current.keys.down = true;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === "ArrowUp" || e.code === "KeyW") stateRef.current.keys.up = false;
      if (e.code === "ArrowDown" || e.code === "KeyS") stateRef.current.keys.down = false;
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const relY = ((e.clientY - rect.top) / rect.height) * 460;
    stateRef.current.targetY = Math.max(24, Math.min(436, relY));
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    const W = 960;
    const H = 460;
    const riderIdx = 38;
    const stepX = W / 150;
    const riderX = riderIdx * stepX;

    // Seed initial preview curve
    if (stateRef.current.curve.length === 0) {
      for (let i = 0; i < 160; i++) {
        stateRef.current.curve.push(sampleLineY(i * 0.6, false));
      }
    }

    const loop = () => {
      const s = stateRef.current;

      ctx.fillStyle = "#0F120F";
      ctx.fillRect(0, 0, W, H);

      // Subtle chart grid
      ctx.strokeStyle = "rgba(245,244,238,0.06)";
      ctx.lineWidth = 1;
      for (let y = 40; y < H; y += 40) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
      }

      if (s.running) {
        s.frames += 1;
        const speed = s.calmer ? 0.65 + Math.min(0.45, s.frames * 0.0002) : 0.9 + Math.min(0.85, s.frames * 0.0004);
        s.t += speed;
        s.curve.shift();
        s.curve.push(sampleLineY(160 * 0.6 + s.t, s.calmer));

        // Keyboard movement
        if (s.keys.up) s.targetY = Math.max(24, s.targetY - 7.5);
        if (s.keys.down) s.targetY = Math.min(436, s.targetY + 7.5);

        // Smooth follow
        s.riderY += (s.targetY - s.riderY) * 0.28;

        const lineY = s.curve[riderIdx] ?? 230;
        const dist = Math.abs(s.riderY - lineY);
        const tolerance = s.calmer ? 34 : 27;

        if (dist <= tolerance) {
          s.streakFrames += 1;
          const prevCombo = s.combo;
          s.combo = Math.min(5, 1 + Math.floor(s.streakFrames / 75));
          if (s.combo > prevCombo) playComboPulse();
          s.score += s.combo;
          s.grip = Math.min(100, s.grip + 0.18);
        } else {
          s.streakFrames = 0;
          s.combo = 1;
          const drain = s.calmer ? 0.55 : 0.85;
          s.grip = Math.max(0, s.grip - drain);
        }

        if (s.frames % 4 === 0) {
          setHud({
            score: Math.floor(s.score / 3),
            combo: s.combo,
            grip: Math.round(s.grip),
          });
        }

        if (s.grip <= 0) {
          s.running = false;
          playCrash();
          const finalScore = Math.min(3000, Math.floor(s.score / 3));
          setBest((prev) => Math.max(prev, finalScore));
          setHud({ score: finalScore, combo: 1, grip: 0 });
          setPhase("gameover");
          onFinish(finalScore, s.frames);
        }
      }

      // Draw tolerance corridor ribbon
      ctx.beginPath();
      for (let i = 0; i < s.curve.length; i++) {
        const x = i * stepX;
        const y = (s.curve[i] ?? 140) - 18;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      for (let i = s.curve.length - 1; i >= 0; i--) {
        const x = i * stepX;
        const y = (s.curve[i] ?? 140) + 18;
        ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fillStyle = "rgba(20, 241, 217, 0.08)";
      ctx.fill();

      // Draw scrolling price line
      ctx.beginPath();
      for (let i = 0; i < s.curve.length; i++) {
        const x = i * stepX;
        const y = s.curve[i] ?? 140;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = "#14F1D9";
      ctx.lineWidth = 3;
      ctx.stroke();

      // Rider dot & status glow
      const lineY = s.curve[riderIdx] ?? 140;
      const onLine = Math.abs(s.riderY - lineY) <= (s.calmer ? 24 : 19);

      ctx.beginPath();
      ctx.arc(riderX, s.riderY, 13, 0, Math.PI * 2);
      ctx.fillStyle = onLine ? "rgba(163, 230, 53, 0.25)" : "rgba(241, 107, 112, 0.3)";
      ctx.fill();

      ctx.beginPath();
      ctx.arc(riderX, s.riderY, 7, 0, Math.PI * 2);
      ctx.fillStyle = onLine ? "#A3E635" : "#F16B70";
      ctx.fill();
      ctx.strokeStyle = "#0A0B0A";
      ctx.lineWidth = 2;
      ctx.stroke();

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [onFinish]);

  return (
    <div className="space-y-3">
      {/* Live Score, Combo & Grip Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-mono">
        <div className="flex items-center gap-3">
          <span className="text-[#A3E635] font-semibold">Score: {hud.score}</span>
          <span className="px-2 py-0.5 rounded-full bg-[#14F1D9]/15 text-[#14F1D9]">
            x{hud.combo} Combo
          </span>
          <span className="text-[#F5F4EE]/55">Best: {best}</span>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="text-[#F5F4EE]/65">Grip</span>
            <div className="w-24 h-2 rounded-full bg-[#F5F4EE]/15 overflow-hidden">
              <div
                className="h-full transition-all duration-100"
                style={{
                  width: `${hud.grip}%`,
                  backgroundColor: hud.grip > 40 ? "#A3E635" : hud.grip > 20 ? "#E9B85B" : "#F16B70",
                }}
              />
            </div>
          </div>

          <label className="inline-flex items-center gap-1.5 text-[#F5F4EE]/75 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={calmer}
              onChange={(e) => setCalmer(e.target.checked)}
              className="accent-[#14F1D9]"
            />
            Calmer
          </label>
        </div>
      </div>

      <div className="relative rounded-2xl overflow-hidden border border-[#F5F4EE]/15 bg-[#0F120F]">
        <canvas
          ref={canvasRef}
          width={960}
          height={460}
          onPointerMove={handlePointerMove}
          onPointerDown={handlePointerMove}
          className="w-full h-auto min-h-[380px] max-h-[72vh] object-cover block cursor-ns-resize touch-none select-none"
        />

        {phase !== "playing" && (
          <div className="absolute inset-0 bg-[#0A0B0A]/65 backdrop-blur-[2px] flex flex-col items-center justify-center gap-3 p-4 text-center">
            <div className="text-lg font-semibold text-[#F5F4EE]">
              {phase === "title" ? "Keep your dot on the line" : `Grip empty · ${hud.score} pts`}
            </div>
            <p className="text-xs text-[#F5F4EE]/70 max-w-xs">
              Move your mouse/finger or hold ↑↓ keys to ride the live curve. Stay on to grow your
              combo, drifting off drains Grip.
            </p>
            <button
              type="button"
              onClick={startRun}
              className="px-6 py-2.5 rounded-full bg-[#14F1D9] text-[#0A0B0A] text-xs font-semibold"
            >
              {phase === "title" ? "Play Line Rider" : "Play Again"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
