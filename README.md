# ORACLE — Solana Prediction Markets, Perpetuals, AI Intelligence & Bounded Agents

Built for the **Solana Perps and Prediction Markets Hackathon**.

- **Live Web App:** https://oracle-web-production-3ab15170.up.railway.app
- **Live API:** https://oracle-api-production-3361c714.up.railway.app
- **X Handle:** `@oracle_fun`

## What ORACLE Brings Together

- **PREDICT pm-AMM Prediction Markets (Solana Devnet):** 1,390+ live on-chain markets (`GV1FMGHRYBjQLaghE5fnGuYCuCcpdt3GD5xEX3TwN16y`, `mUSDC` mint `3WQ8hCqTNwjrh8WzE2XyoZoUrd1miPcwWfMkmFPUMEWZ`), exact accrual + 2% fee quoting, non-custodial wallet & Devnet burner signing, Solscan reconciliation, Parlay combos, Market Reels, Market Rooms, and local Price Alerts.
- **Phoenix on Solana Perpetuals (Mainnet Read-Only):** 115+ live mainnet perpetual markets and real-time orderbooks from `perp-api.phoenix.trade`, honestly labeled read-only while trader onboarding is gated.
- **Oracle Intelligence & Contextual Drawer:** Cited Groq research synthesis with external source retrieval, SSRF & prompt-injection guards, and a contextual "Ask Oracle" drawer over every market and reel.
- **4-Stage Agent Studio & Strategy Catalogue:** Live Groq `BUY_YES` / `BUY_NO` / `HOLD` test reads against Devnet odds, deterministic server-side policy limits, public Strategy Catalogue with separate per-follower copy consent, and Strategy Memory & Playbook inspection.
- **Trade from X (`@oracle_fun`):** X API v2 + OAuth 2.0 + webhook CRC + non-custodial deep links + Share Receipt on X.
- **Games & On-Chain Duels:** Playable arcade games alongside live PREDICT Bet Vault v2 on-chain Duels.
- **Unified Portfolio & Live Proof:** Real on-chain balances, reconciled Solscan transaction receipts (`/demo`), and live DB/RPC telemetry (`/stats`).

## Local Development

```bash
pnpm install
cp .env.example .env
pnpm build
pnpm test
```

## Architecture

- `apps/web` — Next.js 15 App Router frontend
- `apps/api` — Fastify TypeScript API server
- `apps/worker` — BullMQ reconciliation worker (Railway Redis)
- `packages/protocols/predict` — PREDICT pm-AMM SDK integration & exact quote math
- `packages/intelligence` — Groq research pipeline, SSRF & prompt-injection guards
- `packages/agents` — Deterministic risk policy engine & paper fill simulator
- `packages/games` — Server-seeded arcade validation
- `packages/database` — Prisma schema & PostgreSQL client (Railway Postgres)
- `packages/solana`, `packages/auth`, `packages/ui`, `packages/validation`, `packages/observability`, `packages/config`
