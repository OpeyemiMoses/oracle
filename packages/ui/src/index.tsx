import React from "react";
import type { DataFreshness } from "@oracle/validation";

export type ExtendedStatus =
  | DataFreshness
  | "DEMO DATA"
  | "PENDING"
  | "CONFIRMED"
  | "FAILED"
  | "UNKNOWN";

const STATUS_STYLES: Record<ExtendedStatus, { bg: string; fg: string; border: string; dot: string }> = {
  LIVE: {
    bg: "rgba(123, 203, 69, 0.16)",
    fg: "#146C43",
    border: "rgba(20, 108, 67, 0.28)",
    dot: "#7BCB45",
  },
  CONFIRMED: {
    bg: "rgba(123, 203, 69, 0.16)",
    fg: "#146C43",
    border: "rgba(20, 108, 67, 0.28)",
    dot: "#7BCB45",
  },
  INDEXED: {
    bg: "rgba(20, 241, 217, 0.14)",
    fg: "#0B7A70",
    border: "rgba(11, 122, 112, 0.28)",
    dot: "#14F1D9",
  },
  CACHED: {
    bg: "#F0EFEA",
    fg: "#5C615B",
    border: "rgba(10, 11, 10, 0.14)",
    dot: "#7B807A",
  },
  STALE: {
    bg: "rgba(233, 184, 91, 0.2)",
    fg: "#9A6700",
    border: "rgba(154, 103, 0, 0.3)",
    dot: "#E9B85B",
  },
  PENDING: {
    bg: "rgba(233, 184, 91, 0.2)",
    fg: "#9A6700",
    border: "rgba(154, 103, 0, 0.3)",
    dot: "#E9B85B",
  },
  TESTNET: {
    bg: "rgba(153, 69, 255, 0.12)",
    fg: "#6B21C8",
    border: "rgba(153, 69, 255, 0.3)",
    dot: "#9945FF",
  },
  SIMULATED: {
    bg: "rgba(233, 184, 91, 0.18)",
    fg: "#9A6700",
    border: "rgba(154, 103, 0, 0.28)",
    dot: "#E9B85B",
  },
  "DEMO DATA": {
    bg: "rgba(20, 241, 217, 0.14)",
    fg: "#0B7A70",
    border: "rgba(11, 122, 112, 0.25)",
    dot: "#14F1D9",
  },
  UNAVAILABLE: {
    bg: "rgba(180, 35, 24, 0.1)",
    fg: "#B42318",
    border: "rgba(180, 35, 24, 0.28)",
    dot: "#F16B70",
  },
  FAILED: {
    bg: "rgba(180, 35, 24, 0.1)",
    fg: "#B42318",
    border: "rgba(180, 35, 24, 0.28)",
    dot: "#F16B70",
  },
  UNKNOWN: {
    bg: "#F0EFEA",
    fg: "#5C615B",
    border: "rgba(10, 11, 10, 0.14)",
    dot: "#7B807A",
  },
};

export function StatusBadge({
  status,
  label,
}: {
  status: ExtendedStatus;
  label?: string;
}) {
  const s = STATUS_STYLES[status] ?? STATUS_STYLES.UNKNOWN;
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "6px",
        padding: "3px 10px",
        borderRadius: "999px",
        fontSize: "10.5px",
        fontWeight: 600,
        letterSpacing: "0.04em",
        fontFamily: "var(--oracle-font-mono)",
        backgroundColor: s.bg,
        color: s.fg,
        border: `1px solid ${s.border}`,
        whiteSpace: "nowrap",
      }}
    >
      <span
        aria-hidden="true"
        style={{
          width: "6px",
          height: "6px",
          borderRadius: "999px",
          backgroundColor: s.dot,
        }}
      />
      {label ?? status}
    </span>
  );
}

export function Panel({
  children,
  className = "",
  style,
}: {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <div
      className={className}
      style={{
        backgroundColor: "var(--oracle-surface)",
        border: "1px solid var(--oracle-border)",
        borderRadius: "var(--oracle-radius-lg)",
        padding: "20px",
        ...style,
      }}
    >
      {children}
    </div>
  );
}

export function DisclosureBanner({
  tone = "warn",
  title,
  children,
}: {
  tone?: "warn" | "info" | "danger";
  title: string;
  children: React.ReactNode;
}) {
  const palette = {
    warn: { bg: "rgba(233, 184, 91, 0.12)", border: "rgba(154, 103, 0, 0.28)", fg: "#9A6700" },
    info: { bg: "rgba(20, 241, 217, 0.10)", border: "rgba(11, 122, 112, 0.26)", fg: "#0B7A70" },
    danger: { bg: "rgba(180, 35, 24, 0.08)", border: "rgba(180, 35, 24, 0.28)", fg: "#B42318" },
  }[tone];

  return (
    <div
      role="note"
      style={{
        backgroundColor: palette.bg,
        border: `1px solid ${palette.border}`,
        borderRadius: "var(--oracle-radius-md)",
        padding: "13px 16px",
        fontSize: "13px",
        lineHeight: 1.55,
      }}
    >
      <div style={{ fontWeight: 600, color: palette.fg, marginBottom: "3px" }}>{title}</div>
      <div style={{ color: "var(--oracle-text-muted)" }}>{children}</div>
    </div>
  );
}
