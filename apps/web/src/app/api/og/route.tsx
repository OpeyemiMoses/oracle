import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";

export const runtime = "edge";

/**
 * Dynamic 1200x630 OpenGraph / X Card Image Generator for all ORACLE links
 * (including Trade-from-X execution order links, receipts, and market previews).
 */
export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const title =
    searchParams.get("title")?.slice(0, 96) ??
    "Call the market. Play the move. Run an agent. Tweet the trade.";
  const subtitle =
    searchParams.get("subtitle")?.slice(0, 120) ??
    "Solana Prediction Markets (PREDICT pm-AMM) · Live Phoenix Perps · Bounded AI Agents · @oracle_fun";
  const side = searchParams.get("side")?.toUpperCase() || null; // YES | NO
  const amount = searchParams.get("amount") || null; // e.g. "5 mUSDC"
  const handle = searchParams.get("handle") || null; // e.g. "@trader"
  const tag = searchParams.get("tag") || "SOLANA DEVNET · LIVE";

  return new ImageResponse(
    (
      <div
        style={{
          width: "1200px",
          height: "630px",
          backgroundColor: "#F5F4EE",
          color: "#0A0B0A",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "52px 60px",
          fontFamily: "sans-serif",
        }}
      >
        {/* Top Brand Row */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            {/* Official ORACLE Split-Ring + 3-Bar Logo */}
            <svg width="46" height="46" viewBox="0 0 64 64">
              <path
                d="M27 11 C15 11 7 20 7 32 C7 44 15 53 27 53 L27 45 C19 45 15 39 15 32 C15 25 19 19 27 19 Z"
                fill="#0A0B0A"
              />
              <path
                d="M37 11 C49 11 57 20 57 32 C57 44 49 53 37 53 L37 45 C45 45 49 39 49 32 C49 25 45 19 37 19 Z"
                fill="#0A0B0A"
              />
              <rect x="21" y="34" width="6" height="16" rx="2" fill="#7BCB45" />
              <rect x="29" y="24" width="6" height="26" rx="2" fill="#14F1D9" />
              <rect x="37" y="14" width="6" height="36" rx="2" fill="#9945FF" />
            </svg>
            <span
              style={{
                fontSize: "30px",
                fontWeight: 800,
                letterSpacing: "-0.03em",
                color: "#0A0B0A",
              }}
            >
              ORACLE
            </span>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              fontSize: "16px",
              fontWeight: 700,
              letterSpacing: "0.08em",
              color: "#146C43",
            }}
          >
            <div
              style={{
                width: "10px",
                height: "10px",
                borderRadius: "999px",
                backgroundColor: "#7BCB45",
              }}
            />
            <span>{tag}</span>
          </div>
        </div>

        {/* Center Perforated Dark Ink Receipt Card */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            backgroundColor: "#0A0B0A",
            color: "#F5F4EE",
            borderRadius: "28px",
            padding: "40px 44px",
            justifyContent: "space-between",
            minHeight: "340px",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
            {(side || amount || handle) && (
              <div style={{ display: "flex", alignItems: "center", gap: "16px", fontSize: "18px" }}>
                {side && (
                  <span
                    style={{
                      backgroundColor: side === "YES" ? "#A3E635" : "#F16B70",
                      color: "#0A0B0A",
                      fontWeight: 800,
                      padding: "6px 16px",
                      borderRadius: "999px",
                    }}
                  >
                    {side}
                  </span>
                )}
                {amount && (
                  <span style={{ color: "#14F1D9", fontWeight: 700 }}>{amount}</span>
                )}
                {handle && (
                  <span style={{ color: "rgba(245,244,238,0.65)" }}>{handle}</span>
                )}
              </div>
            )}

            <div
              style={{
                fontSize: side ? "40px" : "46px",
                fontWeight: 700,
                lineHeight: 1.12,
                letterSpacing: "-0.03em",
                color: "#F5F4EE",
              }}
            >
              {title}
            </div>

            <div
              style={{
                fontSize: "20px",
                lineHeight: 1.4,
                color: "rgba(245,244,238,0.7)",
              }}
            >
              {subtitle}
            </div>
          </div>

          {/* Perforated Divider + Footer */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              borderTop: "2px dashed rgba(245,244,238,0.22)",
              paddingTop: "22px",
              marginTop: "24px",
              fontSize: "17px",
              color: "rgba(245,244,238,0.75)",
            }}
          >
            <span>PREDICT pm-AMM · Phoenix Perps · Non-Custodial Solana</span>
            <span style={{ color: "#A3E635", fontWeight: 700 }}>@oracle_fun</span>
          </div>
        </div>

        {/* Bottom Strip */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            fontSize: "17px",
            color: "#5C615B",
          }}
        >
          <span>oracle-web-production-3ab15170.up.railway.app</span>
          <span style={{ color: "#0A0B0A", fontWeight: 600 }}>Verify on Solscan · Devnet</span>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
    },
  );
}
