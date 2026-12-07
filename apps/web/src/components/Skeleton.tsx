"use client";

import React from "react";

export function Skeleton({
  className = "",
  tone = "light",
}: {
  className?: string;
  tone?: "light" | "dark";
}) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-xl ${
        tone === "dark" ? "bg-[#F5F4EE]/10" : "bg-[#0A0B0A]/8"
      } ${className}`}
    />
  );
}

export function TableSkeleton({
  rows = 6,
  cols = 5,
  tone = "light",
}: {
  rows?: number;
  cols?: number;
  tone?: "light" | "dark";
}) {
  return (
    <div className="space-y-2.5 py-1" aria-busy="true">
      <div className="grid gap-3" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
        {Array.from({ length: cols }).map((_, i) => (
          <Skeleton key={`h-${i}`} tone={tone} className="h-3 w-2/3" />
        ))}
      </div>
      <div className="space-y-2 pt-1">
        {Array.from({ length: rows }).map((_, r) => (
          <div
            key={`r-${r}`}
            className="grid gap-3 py-2 border-b border-[#0A0B0A]/6"
            style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: cols }).map((__, c) => (
              <Skeleton
                key={`c-${r}-${c}`}
                tone={tone}
                className={c === 0 ? "h-4 w-11/12" : "h-4 w-3/4"}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function CardSkeleton({
  lines = 3,
  tone = "light",
}: {
  lines?: number;
  tone?: "light" | "dark";
}) {
  return (
    <div className="space-y-3 py-1" aria-busy="true">
      <Skeleton tone={tone} className="h-4 w-1/3" />
      <Skeleton tone={tone} className="h-7 w-4/5" />
      <div className="space-y-2 pt-1">
        {Array.from({ length: lines }).map((_, i) => (
          <Skeleton
            key={i}
            tone={tone}
            className={i === lines - 1 ? "h-3.5 w-2/3" : "h-3.5 w-full"}
          />
        ))}
      </div>
    </div>
  );
}
