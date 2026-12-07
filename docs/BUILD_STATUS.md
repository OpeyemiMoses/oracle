# ORACLE — Build Status

**Last Updated:** 2026-12-07  
**Current Phase:** Complete 4-Batch Product, Visual Direction & Masayume-Grade Experience Built & Verified (Ready for Railway Deployment)

| Module | Implemented | Tested | Verified Against Provider | Testnet Verified | Mainnet Read-Only Verified | Mainnet Execution Authorized | Outstanding Issues / Notes |
|---|---|---|---|---|---|---|---|
| **Workspace & Protocol Audit** | Yes | N/A | Yes | Yes | Yes | No | Complete (`BUILD_AUDIT.md`, `PROTOCOL_CAPABILITIES.md`, `DECISIONS.md`) |
| **Monorepo Foundation (`config`, `validation`, `observability`)** | Yes | Yes (`vitest`) | N/A | Yes | N/A | No | 14/14 packages build, typecheck & pass 15/15 unit tests cleanly |
| **Database & Persistence (`packages/database`, Prisma)** | Yes | Yes (live E2E) | Yes (Railway Postgres) | Yes | N/A | No | All 30 models pushed to Railway Postgres (`oracle` project) |
| **Visual Identity & Navigation (`apps/web`)** | Yes | Yes (`next build`, 28 routes) | N/A | Yes | N/A | No | Veyra `#F5F4EE` / `#FFFFFF` / `#0A0B0A` + Solana×CoinGecko accents, official split-ring logo, Green Candlestick Mascot, fixed full-width → centered pill navbar, perforated `ReceiptCard`, live ticker tape, contextual `SenseiDrawer` |
| **Auth & Wallet Connection (`packages/solana`, `packages/auth`)** | Yes | Yes (`vitest` + live E2E) | Yes (Solana Devnet RPC) | Yes | N/A | No | Wallet Standard + devnet-only burner + nonce-signed ed25519 auth |
| **PREDICT pm-AMM Read, Quote, Trade, Parlay & Reels (`packages/protocols/predict`)** | Yes | Yes (4 unit + live E2E) | Yes (1,388 live devnet markets) | Quote + unsigned swap/LP/create/Bet Vault v2 tx verified | No | No | Includes `/markets`, `/reels`, `/app/parlay`, `/app/markets/create`; devnet faucet retries cleanly on `429` |
| **Oracle Intelligence & Contextual Drawer (`packages/intelligence`, `/app/intelligence`)** | Yes | Yes (2 unit + live E2E) | Groq configured + RSS/Tavily pluggable | Yes | N/A | N/A | SSRF protection, prompt-injection stripping, provenance stored in Postgres, contextual `SenseiDrawer` on markets & reels |
| **4-Stage Agent Studio & Strategy Catalogue (`packages/agents`, `/app/agents`)** | Yes | Yes (4 unit + live E2E) | Yes (live PREDICT + Groq test read) | Paper mode, live `BUY_YES`/`BUY_NO`/`HOLD` test read, public catalogue & follower copy consent | N/A | No | Deterministic policy engine, separate per-follower budget/cap/expiry consent, instant revoke |
| **Trade from X (`/app/trade-from-x`)** | Yes | Yes (`next build` + API) | Yes (`POST /api/v1/x/parse-command`) | Non-custodial intent parsing + quote + unsigned swap tx | N/A | No | Never auto-moves funds; explicit wallet signing only |
| **Phoenix Perps (`apps/api` + `/app/perps`)** | Read-Only | Yes (live E2E) | Yes (115 live markets) | N/A (mainnet-only) | Yes | No (`gated: true`) | Honestly labeled `LIVE · MAINNET READ-ONLY · TRADING GATED` |
| **Earn / Liquidity (`apps/api` + `/app/earn`)** | Yes | Yes (live E2E) | Yes (real PREDICT pools) | Unsigned LP deposit verified | No | No | `apy: null` (never fabricates APY) |
| **Social Trading (`/app/social`)** | Yes | Yes (live E2E) | N/A | Yes | N/A | N/A | Public analysis feed, moderation reporting, verified confirmed-tx leaderboard |
| **Games & Arena (`packages/games`, `/app/games`)** | Yes | Yes (3 unit + live E2E) | N/A | Candle Hop + Server-Seeded Line Rider + On-Chain Bet Vault v2 Duels | N/A | N/A | Deterministic `seed` issuance & server-side replay scoring (`LINE_RIDER` + `CANDLE_HOP`) |
| **Live Proof & Stats (`/demo`, `/stats`, `/app/activity`)** | Yes | Yes (live E2E) | Yes (Railway Postgres + RPC) | Yes | N/A | N/A | Pinned PREDICT & Phoenix IDs, clickable Solscan tx proofs, real DB/RPC counts |
| **Background Worker (`apps/worker`, BullMQ)** | Skeleton | Build verified | Yes (Railway Redis) | Ready | N/A | No | `oracle-tx-reconcile` worker wired to Railway Redis |
