"use client";

import React from "react";

export type KnownAssetKey =
  | "BTC"
  | "SOL"
  | "ETH"
  | "GOLD"
  | "USDC"
  | "JUP"
  | "BONK"
  | "WIF"
  | "DOGE"
  | "XRP"
  | "SUI"
  | "AVAX"
  | "LINK"
  | "PYTH"
  | "HYPE"
  | "FED"
  | "PREDICT"
  | "GENERIC";

export function detectAssetKey(input: string): { key: KnownAssetKey; label: string } {
  const clean = input.trim();
  const upper = clean.toUpperCase().replace(/-PERP$|\/USD$|\/USDC$/i, "");

  if (/\b(BTC|BITCOIN|WBTC)\b/.test(upper)) return { key: "BTC", label: "BTC" };
  if (/\b(SOL|SOLANA|JITOSOL|MSOL|DSOL)\b/.test(upper)) return { key: "SOL", label: "SOL" };
  if (/\b(ETH|ETHEREUM|WETH)\b/.test(upper)) return { key: "ETH", label: "ETH" };
  if (/\b(GOLD|XAU|PAXG)\b/.test(upper)) return { key: "GOLD", label: "XAU" };
  if (/\b(USDC|MUSDC|USDT)\b/.test(upper)) return { key: "USDC", label: "USDC" };
  if (/\b(JUP|JUPITER)\b/.test(upper)) return { key: "JUP", label: "JUP" };
  if (/\bBONK\b/.test(upper)) return { key: "BONK", label: "BONK" };
  if (/\bWIF\b/.test(upper)) return { key: "WIF", label: "WIF" };
  if (/\b(DOGE|DOGECOIN)\b/.test(upper)) return { key: "DOGE", label: "DOGE" };
  if (/\b(XRP|RIPPLE)\b/.test(upper)) return { key: "XRP", label: "XRP" };
  if (/\bSUI\b/.test(upper)) return { key: "SUI", label: "SUI" };
  if (/\b(AVAX|AVALANCHE)\b/.test(upper)) return { key: "AVAX", label: "AVAX" };
  if (/\b(LINK|CHAINLINK)\b/.test(upper)) return { key: "LINK", label: "LINK" };
  if (/\bPYTH\b/.test(upper)) return { key: "PYTH", label: "PYTH" };
  if (/\b(HYPE|HYPERLIQUID)\b/.test(upper)) return { key: "HYPE", label: "HYPE" };
  if (/\b(FED|FOMC|RATE|RATES|CPI|INFLATION|ELECTION|GDP)\b/.test(upper))
    return { key: "FED", label: "FED" };
  if (/\b(PREDICT|ORACLE|HACKATHON)\b/.test(upper)) return { key: "PREDICT", label: "PRD" };

  const firstToken = upper.replace(/[^A-Z0-9]/g, "").slice(0, 3) || "MKT";
  return { key: "GENERIC", label: firstToken };
}

interface AssetIconProps {
  /** Market title or asset symbol (e.g. "BTC > $56,000", "SOL-PERP", "ETH") */
  asset: string;
  size?: number;
  className?: string;
}

export function AssetIcon({ asset, size = 24, className = "" }: AssetIconProps) {
  const { key, label } = detectAssetKey(asset);
  const gradId = `sol-grad-${size}-${key}`;

  return (
    <span
      title={label}
      className={`inline-flex items-center justify-center shrink-0 rounded-full overflow-hidden select-none ${className}`}
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label={label}
      >
        {key === "BTC" && (
          <>
            <circle cx="16" cy="16" r="16" fill="#F7931A" />
            <path
              d="M21.4 13.9c.3-2.1-1.3-3.2-3.5-4l.7-2.9-1.7-.4-.7 2.8c-.5-.1-.9-.2-1.4-.3l.7-2.8-1.7-.4-.7 2.9c-.4-.1-.7-.2-1.1-.3l-2.4-.6-.5 1.9s1.3.3 1.3.3c.7.2.8.6.8 1l-.8 3.3c0 0 .1 0 .2.1h-.2l-1.2 4.7c-.1.2-.3.6-.8.4 0 0-1.3-.3-1.3-.3l-.9 2 2.3.6c.4.1.8.2 1.2.3l-.7 2.9 1.7.4.7-2.9c.5.1.9.2 1.4.4l-.7 2.9 1.7.4.7-2.9c3 .6 5.2.3 6.2-2.4.8-2.2 0-3.4-1.6-4.2 1.1-.3 2-1 2.2-2.6zm-4 5.6c-.5 2.2-4.2 1-5.4.7l1-3.9c1.2.3 5 .9 4.4 3.2zm.6-5.6c-.5 2-3.6 1-4.6.7l.9-3.5c1 .2 4.2.7 3.7 2.8z"
              fill="#FFFFFF"
            />
          </>
        )}

        {key === "SOL" && (
          <>
            <defs>
              <linearGradient id={gradId} x1="4" y1="28" x2="28" y2="4" gradientUnits="userSpaceOnUse">
                <stop stopColor="#9945FF" />
                <stop offset="0.55" stopColor="#14F1D9" />
                <stop offset="1" stopColor="#14F195" />
              </linearGradient>
            </defs>
            <circle cx="16" cy="16" r="16" fill="#0B0D0C" />
            <path
              d="M9.5 20.6c.2-.2.5-.3.8-.3h13.1c.5 0 .7.6.4.9l-2.3 2.3c-.2.2-.5.3-.8.3H7.6c-.5 0-.7-.6-.4-.9l2.3-2.3z"
              fill={`url(#${gradId})`}
            />
            <path
              d="M9.5 8.5c.2-.2.5-.3.8-.3h13.1c.5 0 .7.6.4.9l-2.3 2.3c-.2.2-.5.3-.8.3H7.6c-.5 0-.7-.6-.4-.9l2.3-2.3z"
              fill={`url(#${gradId})`}
            />
            <path
              d="M21.5 14.5c-.2-.2-.5-.3-.8-.3H7.6c-.5 0-.7.6-.4.9l2.3 2.3c.2.2.5.3.8.3h13.1c.5 0 .7-.6.4-.9l-2.3-2.3z"
              fill={`url(#${gradId})`}
            />
          </>
        )}

        {key === "ETH" && (
          <>
            <circle cx="16" cy="16" r="16" fill="#627EEA" />
            <path d="M16 5.5v7.7l6.5 2.9L16 5.5z" fill="#FFFFFF" fillOpacity="0.65" />
            <path d="M16 5.5L9.5 16.1l6.5-2.9V5.5z" fill="#FFFFFF" />
            <path d="M16 21.2v5.3l6.5-9L16 21.2z" fill="#FFFFFF" fillOpacity="0.65" />
            <path d="M16 26.5v-5.3l-6.5-3.7 6.5 9z" fill="#FFFFFF" />
            <path d="M16 19.9l6.5-3.8L16 13.2v6.7z" fill="#FFFFFF" fillOpacity="0.25" />
            <path d="M9.5 16.1l6.5 3.8v-6.7l-6.5 2.9z" fill="#FFFFFF" fillOpacity="0.6" />
          </>
        )}

        {key === "GOLD" && (
          <>
            <circle cx="16" cy="16" r="16" fill="#C99A2E" />
            <circle cx="16" cy="16" r="13" stroke="#FDE68A" strokeWidth="1.2" strokeOpacity="0.65" />
            <path d="M10 20.5L12.5 12h7L22 20.5H10z" fill="#FEF3C7" />
            <path d="M12.5 12h7l1 3.2h-9l1-3.2z" fill="#F59E0B" fillOpacity="0.55" />
          </>
        )}

        {key === "USDC" && (
          <>
            <circle cx="16" cy="16" r="16" fill="#2775CA" />
            <path
              d="M12.2 8.8A8.2 8.2 0 0 0 12.2 23.2M19.8 8.8A8.2 8.2 0 0 1 19.8 23.2"
              stroke="#FFFFFF"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            <text
              x="16"
              y="20.5"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="13"
              fontWeight="700"
              fontFamily="monospace"
            >
              $
            </text>
          </>
        )}

        {key === "JUP" && (
          <>
            <circle cx="16" cy="16" r="16" fill="#0F1D1A" />
            <path d="M7.5 13.5c4.5-3 12.5-3 17 0" stroke="#C7F284" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M6.5 17.5c5-2.8 14-2.8 19 0" stroke="#18C98F" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M9 21.5c3.8-2 10.2-2 14 0" stroke="#14F1D9" strokeWidth="2.2" strokeLinecap="round" />
          </>
        )}

        {key === "BONK" && (
          <>
            <circle cx="16" cy="16" r="16" fill="#F97316" />
            <circle cx="16" cy="17.5" r="5.5" fill="#FEF08A" />
            <path d="M10.5 14L12.5 8.5L15.5 12.5" fill="#FEF08A" />
            <path d="M21.5 14L19.5 8.5L16.5 12.5" fill="#FEF08A" />
            <circle cx="14" cy="16.5" r="1.1" fill="#0A0B0A" />
            <circle cx="18" cy="16.5" r="1.1" fill="#0A0B0A" />
            <circle cx="16" cy="19" r="1.2" fill="#0A0B0A" />
          </>
        )}

        {key === "WIF" && (
          <>
            <circle cx="16" cy="16" r="16" fill="#A16207" />
            <path d="M9 19c0-4.5 3.1-8 7-8s7 3.5 7 8H9z" fill="#EC4899" />
            <rect x="8" y="18.5" width="16" height="3.2" rx="1.6" fill="#F472B6" />
            <circle cx="16" cy="9.5" r="2.2" fill="#FBCFE8" />
          </>
        )}

        {key === "DOGE" && (
          <>
            <circle cx="16" cy="16" r="16" fill="#C2A633" />
            <text
              x="16"
              y="21"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="15"
              fontWeight="800"
              fontFamily="sans-serif"
            >
              Ð
            </text>
          </>
        )}

        {key === "XRP" && (
          <>
            <circle cx="16" cy="16" r="16" fill="#111827" />
            <path
              d="M9.5 10l4.7 4.6a2.6 2.6 0 0 0 3.6 0L22.5 10M9.5 22l4.7-4.6a2.6 2.6 0 0 1 3.6 0L22.5 22"
              stroke="#FFFFFF"
              strokeWidth="2.3"
              strokeLinecap="round"
            />
          </>
        )}

        {key === "SUI" && (
          <>
            <circle cx="16" cy="16" r="16" fill="#4DA2FF" />
            <path
              d="M16 7.5c3.5 4.4 6 7.5 6 10.6a6 6 0 1 1-12 0c0-3.1 2.5-6.2 6-10.6z"
              fill="#FFFFFF"
            />
          </>
        )}

        {key === "AVAX" && (
          <>
            <circle cx="16" cy="16" r="16" fill="#E84142" />
            <path d="M16 8.5l7.2 13h-4.1l-3.1-5.8-3.2 5.8H8.8L16 8.5z" fill="#FFFFFF" />
            <circle cx="21.2" cy="19.5" r="2" fill="#FFFFFF" />
          </>
        )}

        {key === "LINK" && (
          <>
            <circle cx="16" cy="16" r="16" fill="#375BD2" />
            <polygon
              points="16,7.5 23,11.7 23,20.3 16,24.5 9,20.3 9,11.7"
              stroke="#FFFFFF"
              strokeWidth="2.6"
              fill="none"
            />
          </>
        )}

        {key === "PYTH" && (
          <>
            <circle cx="16" cy="16" r="16" fill="#5B21B6" />
            <path
              d="M16 8l6.5 8-6.5 8-6.5-8L16 8z"
              stroke="#E9D5FF"
              strokeWidth="2.2"
              fill="none"
            />
            <circle cx="16" cy="16" r="2.5" fill="#E9D5FF" />
          </>
        )}

        {key === "HYPE" && (
          <>
            <circle cx="16" cy="16" r="16" fill="#0F172A" />
            <path
              d="M8.5 16c2.5-5 5.5-5 7.5 0s5 5 7.5 0"
              stroke="#97FCE4"
              strokeWidth="2.6"
              strokeLinecap="round"
              fill="none"
            />
          </>
        )}

        {key === "FED" && (
          <>
            <circle cx="16" cy="16" r="16" fill="#1E293B" />
            <path d="M8.5 13L16 8.5 23.5 13H8.5z" fill="#F8FAFC" />
            <rect x="10.5" y="14.5" width="2" height="6.5" fill="#CBD5E1" />
            <rect x="15" y="14.5" width="2" height="6.5" fill="#CBD5E1" />
            <rect x="19.5" y="14.5" width="2" height="6.5" fill="#CBD5E1" />
            <rect x="8.5" y="21.5" width="15" height="2" rx="0.8" fill="#F8FAFC" />
          </>
        )}

        {key === "PREDICT" && (
          <>
            <circle cx="16" cy="16" r="16" fill="#0A0B0A" />
            <rect x="9.5" y="16.5" width="3" height="6.5" rx="1.2" fill="#14F1D9" />
            <rect x="14.5" y="12.5" width="3" height="10.5" rx="1.2" fill="#A3E635" />
            <rect x="19.5" y="9" width="3" height="14" rx="1.2" fill="#9945FF" />
          </>
        )}

        {key === "GENERIC" && (
          <>
            <circle cx="16" cy="16" r="16" fill="#141714" />
            <text
              x="16"
              y="19.8"
              textAnchor="middle"
              fill="#A3E635"
              fontSize="9.5"
              fontWeight="700"
              fontFamily="monospace"
            >
              {label}
            </text>
          </>
        )}
      </svg>
    </span>
  );
}
