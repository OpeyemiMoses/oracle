import React from "react";

interface ReceiptCardProps {
  top: React.ReactNode;
  bottom: React.ReactNode;
  variant?: "light" | "dark";
  notchBgClass?: string;
  className?: string;
}

/**
 * Perforated receipt / ticket card:
 * - Crisp rounded-[24px] corners with 1px hairline border
 * - Clean white top body (or deep ink #111311 on dark variant)
 * - Perforated dashed tear-line with semicircular side ticket notches
 * - Subtle warm paper-tinted bottom stub for metadata & actions
 */
export function ReceiptCard({
  top,
  bottom,
  variant = "light",
  notchBgClass = "bg-[#F5F4EE]",
  className = "",
}: ReceiptCardProps) {
  const isDark = variant === "dark";

  return (
    <div
      className={`relative w-full max-w-full min-w-0 rounded-[24px] overflow-hidden border transition-all duration-300 flex flex-col justify-between ${
        isDark
          ? "bg-[#111311] text-[#F5F4EE] border-[#F5F4EE]/14 shadow-[0_28px_60px_-28px_rgba(0,0,0,0.55)]"
          : "bg-white text-[#0A0B0A] border-[#0A0B0A]/10 shadow-[0_26px_60px_-30px_rgba(10,11,10,0.16)]"
      } ${className}`}
    >
      {/* Top Paper Body */}
      <div className="p-5 sm:p-6 min-w-0 flex-1">{top}</div>

      {/* Perforated Tear-Line + Side Semi-Circle Ticket Notches */}
      <div className="relative flex items-center">
        <span
          aria-hidden="true"
          className={`-ml-3 w-6 h-6 rounded-full border shrink-0 ${notchBgClass} ${
            isDark ? "border-[#F5F4EE]/14" : "border-[#0A0B0A]/10"
          }`}
        />
        <div
          aria-hidden="true"
          className={`flex-1 border-t-2 border-dashed mx-1 ${
            isDark ? "border-[#F5F4EE]/16" : "border-[#0A0B0A]/12"
          }`}
        />
        <span
          aria-hidden="true"
          className={`-mr-3 w-6 h-6 rounded-full border shrink-0 ${notchBgClass} ${
            isDark ? "border-[#F5F4EE]/14" : "border-[#0A0B0A]/10"
          }`}
        />
      </div>

      {/* Bottom Tinted Receipt Stub */}
      <div
        className={`p-5 sm:p-6 min-w-0 ${
          isDark ? "bg-[#181B18]" : "bg-[#F4F3EE]/85"
        }`}
      >
        {bottom}
      </div>
    </div>
  );
}
