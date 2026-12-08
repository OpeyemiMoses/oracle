import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";

export const runtime = "edge";

/**
 * Dynamic 1200x630 OpenGraph / X Card Image Generator for all ORACLE links:
 * Uses the exact official ORACLE split-ring + 3-bar logo paths, and renders
 * POSITION FILLED + full market title + tx hash for executed order links.
 */
export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const market = searchParams.get("market")?.slice(0, 110) || null;
  const title =
    market ??
    searchParams.get("title")?.slice(0, 100) ??
    "Call the market. Play the move. Run an agent. Tweet the trade.";
  const subtitle =
    searchParams.get("subtitle")?.slice(0, 120) ??
    "Solana Prediction Markets (PREDICT pm-AMM) · Live Phoenix Perps · Bounded AI Agents";
  const side = searchParams.get("side")?.toUpperCase() || null; // YES | NO
  const amount = searchParams.get("amount") || null; // e.g. "5 USDC"
  const handle = searchParams.get("handle") || null; // e.g. "@trader"
  const tx = searchParams.get("tx") || null; // Solana tx signature
  const badge = searchParams.get("badge")?.slice(0, 36) || null;
  const isCreated = searchParams.get("status")?.toUpperCase() === "CREATED";
  const isFilled =
    !isCreated && (Boolean(tx) || searchParams.get("status")?.toUpperCase() === "FILLED");
  const tag = isCreated
    ? "MARKET CREATED · SOLANA MAINNET"
    : isFilled
      ? "POSITION FILLED · SOLANA MAINNET"
      : searchParams.get("tag") || "SOLANA MAINNET · LIVE";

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
          padding: "48px 56px",
          fontFamily: "sans-serif",
        }}
      >
        {/* Top Brand Row with Exact Official ORACLE Logo */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <svg width="46" height="46" viewBox="0 0 64 64" fill="none">
              <path
                d="M 29.5 14.2 A 20.5 20.5 0 0 0 25.5 54.4 L 25.5 46.8 A 13.2 13.2 0 0 1 24.5 22.0 L 29.5 14.2 Z"
                fill="#0A0B0A"
              />
              <path
                d="M 41.5 16.4 L 41.5 24.3 A 13.2 13.2 0 0 1 35.8 47.4 L 30.8 54.6 A 20.5 20.5 0 0 0 41.5 16.4 Z"
                fill="#0A0B0A"
              />
              <rect x="20.2" y="34.2" width="5.3" height="19.6" rx="0.6" fill="#0A0B0A" />
              <rect x="27.8" y="23.2" width="5.4" height="22.8" rx="0.6" fill="#0A0B0A" />
              <rect x="35.4" y="8.8" width="5.4" height="30.2" rx="0.6" fill="#0A0B0A" />
            </svg>
            <span
              style={{
                fontSize: "28px",
                fontWeight: 800,
                letterSpacing: "0.06em",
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
              letterSpacing: "0.06em",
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

        {/* Center Dark Ink Perforated Receipt Card */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            backgroundColor: "#0A0B0A",
            color: "#F5F4EE",
            borderRadius: "28px",
            padding: "36px 42px",
            justifyContent: "space-between",
            minHeight: "360px",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            {(isCreated || isFilled || side || amount || handle || badge) && (
              <div style={{ display: "flex", alignItems: "center", gap: "14px", fontSize: "18px" }}>
                {(isCreated || isFilled) && (
                  <span
                    style={{
                      backgroundColor: isCreated ? "#14F1D9" : "#A3E635",
                      color: "#0A0B0A",
                      fontWeight: 800,
                      padding: "6px 16px",
                      borderRadius: "999px",
                    }}
                  >
                    {isCreated ? "MARKET CREATED" : "POSITION FILLED"}
                  </span>
                )}
                {!isCreated && !isFilled && badge && (
                  <span
                    style={{
                      backgroundColor: "#A3E635",
                      color: "#0A0B0A",
                      fontWeight: 800,
                      padding: "6px 16px",
                      borderRadius: "999px",
                    }}
                  >
                    {badge}
                  </span>
                )}
                {side && (
                  <span
                    style={{
                      backgroundColor: side === "YES" ? "#146C43" : "#B42318",
                      color: "#F5F4EE",
                      fontWeight: 800,
                      padding: "6px 16px",
                      borderRadius: "999px",
                    }}
                  >
                    {side}
                  </span>
                )}
                {amount && <span style={{ color: "#14F1D9", fontWeight: 700 }}>{amount}</span>}
                {handle && <span style={{ color: "rgba(245,244,238,0.65)" }}>{handle}</span>}
              </div>
            )}

            <div
              style={{
                fontSize: market ? "38px" : "44px",
                fontWeight: 700,
                lineHeight: 1.14,
                letterSpacing: "-0.025em",
                color: "#F5F4EE",
              }}
            >
              {title}
            </div>

            {tx ? (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "12px",
                  backgroundColor: "#181B18",
                  border: "1px solid rgba(163, 230, 53, 0.35)",
                  borderRadius: "14px",
                  padding: "12px 18px",
                  fontSize: "17px",
                  color: "#A3E635",
                  fontFamily: "monospace",
                }}
              >
                <span style={{ color: "rgba(245,244,238,0.55)" }}>TX HASH:</span>
                <span>{tx.length > 48 ? `${tx.slice(0, 24)}…${tx.slice(-18)}` : tx}</span>
              </div>
            ) : (
              <div
                style={{
                  fontSize: "20px",
                  lineHeight: 1.4,
                  color: "rgba(245,244,238,0.7)",
                }}
              >
                {subtitle}
              </div>
            )}
          </div>

          {/* Perforated Divider + Footer */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              borderTop: "2px dashed rgba(245,244,238,0.22)",
              paddingTop: "20px",
              marginTop: "20px",
              fontSize: "16px",
              color: "rgba(245,244,238,0.75)",
            }}
          >
            <span>PREDICT pm-AMM · Phoenix Perps · Solana Mainnet</span>
            <span style={{ color: "#A3E635", fontWeight: 700 }}>@oracle_fun</span>
          </div>
        </div>

        {/* Bottom Strip */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            fontSize: "16px",
            color: "#5C615B",
          }}
        >
          <span>oracle.devhub.forum</span>
          <span style={{ color: "#0A0B0A", fontWeight: 600 }}>
            {tx ? "Verified On-Chain Receipt · Solscan" : "Solana Mainnet"}
          </span>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
    },
  );
}
