import { NextResponse } from "next/server";

export async function GET() {
  const origin =
    process.env.NEXT_PUBLIC_APP_URL ?? "https://oracle-web-production-3ab15170.up.railway.app";

  const body = `# ORACLE — Solana Prediction Markets, Perpetuals, AI Intelligence & Bounded Agents

> Live Web App: ${origin}
> Docs: ${origin}/docs
> X Handle: @oracle_fun

## Pinned Protocol Contracts & Endpoints
- PREDICT pm-AMM Program (Solana Mainnet): GV1FMGHRYBjQLaghE5fnGuYCuCcpdt3GD5xEX3TwN16y
- PREDICT Mainnet USDC Mint (6 decimals): EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v
- Phoenix on Solana Perpetuals (Mainnet Read-Only): https://perp-api.phoenix.trade

## Core Routes
- /markets — Live PREDICT pm-AMM Mainnet markets with quick buy & search
- /markets/[marketId] — Exact pm-AMM quote, Phoenix Perps Hedge Panel, Market Room, Price Alerts, Ask Oracle drawer
- /reels — Swipe-ready vertical market feed
- /app/parlay — Multi-leg PREDICT Mainnet combo builder
- /app/perps — Live Phoenix on Solana mainnet perpetuals & L2 depth charts (read-only)
- /app/intelligence — Cited Groq market research with SSRF & prompt-injection guards
- /app/agents — 4-Stage Agent Studio, live Groq BUY_YES/BUY_NO/HOLD test read, Public Strategy Catalogue, Memory & Playbook inspector
- /app/trade-from-x — Wallet-bound @oracle_fun X trading with capped Buying Keys & dynamic /api/og receipt cards
- /app/games — Fullscreen 60fps Candle Hop, Line Rider, Practice Swipe, Lucky Draw & PREDICT Bet Vault v2 Duels
- /app/earn — PREDICT pm-AMM liquidity pools (no fabricated APY)
- /app — Unified Solana Mainnet portfolio & reconciliation
`;

  return new NextResponse(body, {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
}
