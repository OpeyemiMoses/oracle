import React from "react";

interface OracleLogoMarkProps {
  className?: string;
  size?: number;
}

/**
 * Official ORACLE Logo Mark -- traced faithfully from the user's brand mark:
 * Split geometric circular ring framing three ascending vertical chart bars,
 * with the tallest bar breaking cleanly above the top arc.
 */
export function OracleLogoMark({ className = "", size = 34 }: OracleLogoMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Left C-arc of the split ring */}
      <path
        d="M 29.5 14.2 A 20.5 20.5 0 0 0 25.5 54.4 L 25.5 46.8 A 13.2 13.2 0 0 1 24.5 22.0 L 29.5 14.2 Z"
        fill="currentColor"
      />
      {/* Right arc of the split ring (with crisp diagonal break at bottom-left) */}
      <path
        d="M 41.5 16.4 L 41.5 24.3 A 13.2 13.2 0 0 1 35.8 47.4 L 30.8 54.6 A 20.5 20.5 0 0 0 41.5 16.4 Z"
        fill="currentColor"
      />
      {/* Three ascending vertical chart bars inside the ring */}
      {/* Bar 1 (Left, shortest) */}
      <rect x="20.2" y="34.2" width="5.3" height="19.6" rx="0.6" fill="currentColor" />
      {/* Bar 2 (Middle, medium) */}
      <rect x="27.8" y="23.2" width="5.4" height="22.8" rx="0.6" fill="currentColor" />
      {/* Bar 3 (Right, tallest -- breaks cleanly above the top of the circle) */}
      <rect x="35.4" y="8.8" width="5.4" height="30.2" rx="0.6" fill="currentColor" />
    </svg>
  );
}

export function OracleLogo({
  size = "md",
  showWordmark = true,
  className = "",
}: {
  size?: "sm" | "md" | "lg";
  showWordmark?: boolean;
  className?: string;
}) {
  const iconSize = size === "sm" ? 28 : size === "lg" ? 42 : 34;
  const textClass =
    size === "sm"
      ? "text-[16px] tracking-[0.06em]"
      : size === "lg"
        ? "text-[24px] tracking-[0.06em]"
        : "text-[18px] tracking-[0.06em]";

  return (
    <span className={`inline-flex items-center gap-2 text-[#0A0B0A] ${className}`}>
      <OracleLogoMark size={iconSize} />
      {showWordmark && (
        <span className={`font-bold uppercase leading-none ${textClass}`}>ORACLE</span>
      )}
    </span>
  );
}
