"use client";

import React, { useEffect, useRef, useState } from "react";

interface CandleHopGameProps {
  onFinish: (score: number, jumps: number) => void;
}

/**
 * Playable HTML5 Canvas Candle Hop Arcade Game:
 * Jump the Green Candlestick Mascot over oncoming red liquidation candles.
 * Keyboard (Space / Up Arrow) and pointer/touch supported.
 */
export function CandleHopGame({ onFinish }: CandleHopGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [running, setRunning] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const stateRef = useRef({
    y: 140,
    vy: 0,
    jumps: 0,
    score: 0,
    speed: 4.2,
    obstacles: [] as Array<{ x: number; w: number; h: number; passed: boolean }>,
    frame: 0,
    alive: false,
  });

  const jump = () => {
    const s = stateRef.current;
    if (!s.alive) return;
    if (s.y >= 139) {
      s.vy = -10.8;
      s.jumps += 1;
    }
  };

  const start = () => {
    stateRef.current = {
      y: 140,
      vy: 0,
      jumps: 0,
      score: 0,
      speed: 4.2,
      obstacles: [{ x: 520, w: 22, h: 36, passed: false }],
      frame: 0,
      alive: true,
    };
    setScore(0);
    setGameOver(false);
    setRunning(true);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.code === "ArrowUp") {
        e.preventDefault();
        if (stateRef.current.alive) jump();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!running) return;
    let raf = 0;
    const loop = () => {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d");
      const s = stateRef.current;
      if (!canvas || !ctx || !s.alive) return;

      s.frame += 1;
      s.vy += 0.58;
      s.y = Math.min(140, s.y + s.vy);
      if (s.y === 140) s.vy = 0;

      // Spawn red liquidation candles
      if (s.frame % 78 === 0) {
        const h = 28 + Math.floor(Math.random() * 28);
        s.obstacles.push({ x: 560, w: 20, h, passed: false });
        s.speed = Math.min(7.8, s.speed + 0.12);
      }

      // Update obstacles & collision
      for (const ob of s.obstacles) {
        ob.x -= s.speed;
        if (!ob.passed && ob.x + ob.w < 68) {
          ob.passed = true;
          s.score += 50;
          setScore(s.score);
        }
        const playerBox = { x: 64, y: s.y, w: 26, h: 36 };
        const obBox = { x: ob.x, y: 176 - ob.h, w: ob.w, h: ob.h };
        if (
          playerBox.x < obBox.x + obBox.w &&
          playerBox.x + playerBox.w > obBox.x &&
          playerBox.y < obBox.y + obBox.h &&
          playerBox.y + playerBox.h > obBox.y
        ) {
          s.alive = false;
          setRunning(false);
          setGameOver(true);
          onFinish(Math.max(50, s.score), s.jumps);
          return;
        }
      }
      s.obstacles = s.obstacles.filter((o) => o.x + o.w > -20);

      // Draw
      ctx.fillStyle = "#0A0B0A";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Ground line
      ctx.strokeStyle = "rgba(245,244,238,0.2)";
      ctx.beginPath();
      ctx.moveTo(0, 178);
      ctx.lineTo(canvas.width, 178);
      ctx.stroke();

      // Player: Green Candlestick Mascot with glasses
      ctx.fillStyle = "#14F1D9";
      ctx.fillRect(75, s.y - 8, 4, 50); // wick
      ctx.fillStyle = "#7BCB45";
      ctx.fillRect(64, s.y, 26, 36); // body
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(72, s.y + 14, 5, 0, Math.PI * 2);
      ctx.arc(82, s.y + 14, 5, 0, Math.PI * 2);
      ctx.stroke();

      // Obstacles: Red liquidation candles
      for (const ob of s.obstacles) {
        ctx.fillStyle = "#F16B70";
        ctx.fillRect(ob.x + ob.w / 2 - 1.5, 176 - ob.h - 8, 3, ob.h + 10);
        ctx.fillRect(ob.x, 176 - ob.h, ob.w, ob.h);
      }

      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [running, onFinish]);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-xs font-mono">
        <span className="text-[#A3E635]">Score: {score} pts</span>
        <span className="text-[#F5F4EE]/65">Space / Up Arrow / Tap Canvas to Jump</span>
      </div>
      <canvas
        ref={canvasRef}
        width={560}
        height={200}
        onClick={jump}
        className="w-full max-w-[560px] rounded-2xl border border-[#F5F4EE]/15 cursor-pointer touch-none bg-[#0A0B0A]"
      />
      <div className="flex gap-2">
        <button
          type="button"
          onClick={start}
          className="px-5 py-2 rounded-full text-xs font-semibold bg-[#A3E635] text-[#0A0B0A]"
        >
          {gameOver ? "Play Again" : running ? "Restart Run" : "Start Candle Hop"}
        </button>
      </div>
    </div>
  );
}
