# ORACLE — Architecture Decision Records (ADRs)

**Last Updated:** 2026-12-07

---

## ADR-001: Project Root & Monorepo Tooling
- **Status:** Proposed
- **Context:** No existing ORACLE workspace was present. `node v20.18.0`, `npm 10.8.2`, and `corepack 0.29.3` are installed; `pnpm` is not yet activated.
- **Decision:** Initialize the monorepo at `/Users/user/.gemini/antigravity/scratch/oracle` using `pnpm` workspaces (activated via `corepack`) + Turborepo (`turbo.json`).
- **Consequences:** Clean workspace isolation, fast incremental builds, strict package boundaries for parallel multi-agent development.

---

## ADR-002: Strict SDK Isolation Between PREDICT (`web3.js` v1) and Phoenix (`@solana/kit` v8)
- **Status:** Accepted
- **Context:** Protocol audit revealed incompatible dependency trees:
  - `@pm-amm/sdk@0.2.0` requires `@solana/web3.js@^1.98.4`, `@anchor-lang/core@^1.0.1`, `@solana/spl-token@^0.4.14` (and requires a single copy of `@solana/web3.js` to preserve `PublicKey instanceof`).
  - `@ellipsis-labs/rise@0.13.0` requires `@solana/kit@^8.4.0`, `zod@4.6.7`, and declares `"engines": { "bun": ">=1.4.4" }`.
- **Decision:**
  1. Keep `packages/protocols/predict` on the Solana Web3.js v1 stack (`@pm-amm/sdk@0.2.0`).
  2. Implement `packages/protocols/perps` behind the capability-driven `PerpsProvider` interface. For Phase 1 read-only market data (markets, L2 orderbooks, funding rates, trades, candles), use a direct typed HTTP + WebSocket client against `https://perp-api.phoenix.trade` and `wss://perp-api.phoenix.trade/v1/ws` so `apps/web` and `apps/api` do not pull in Bun-targeted `@solana/kit` or Zod v4.
  3. Isolate `@ellipsis-labs/rise` behind a dedicated sub-adapter or worker boundary only when gated Phoenix trading is enabled.
- **Consequences:** Prevents dependency conflicts and bundler failures in Next.js while keeping Phoenix data 100% live and authoritative.

---

## ADR-003: Phoenix Perps Read-Only First (Gated Mainnet Venue)
- **Status:** Accepted
- **Context:** `GET https://perp-api.phoenix.trade/v1/view/exchange/status` confirms `gated: true` on Mainnet-Beta, and no public Phoenix Perps devnet endpoint is available.
- **Decision:** Expose Phoenix Perps as `LIVE · MAINNET READ-ONLY` (115 markets, orderbooks, funding, candles, trades) in the initial vertical slices. Disable order submission with an explicit capability/gating notice until trader onboarding and mainnet security sign-off are complete.
- **Consequences:** Fully complies with spec rules (no fake perps execution, no `phoenixperpsfunding.com` simulation confusion, honest capability display).

---

## ADR-004: PREDICT pm-AMM Exact Quote Calculation & Unsigned Transaction Flow
- **Status:** Accepted
- **Context:** `math.estimateSwapOutput` in `@pm-amm/sdk` is fee-unaware and ignores time-decay accrual (`L_eff = L_0 * sqrt(T - t)`), causing `SlippageExceeded (6007)` errors. `ix.swap` also requires both YES and NO ATAs to exist.
- **Decision:**
  1. Vendor/adapt the official `pm-amm-helpers.ts` (`marketState`, `quoteSwap`, `minOutput`) inside `packages/protocols/predict` for exact quotes including the 2% USDC-leg fee.
  2. Build unsigned transactions server-side or in the adapter using `ix.*` with idempotent YES/NO ATA creation + compute budget instructions, returning a structured `UnsignedTransactionBundle` with quote expiry.
  3. Sign exclusively in the user's connected wallet (or explicitly labeled devnet-only burner wallet for hackathon demos), then verify and reconcile transaction signatures on-chain before updating indexed positions.
- **Consequences:** Reliable devnet swaps with zero custody risk and accurate slippage protection.

---

## ADR-005: PostgreSQL & Redis Provisioning on Railway
- **Status:** Accepted & Provisioned
- **Context:** PostgreSQL, Redis, Docker, and Homebrew are not installed on the local machine.
- **Decision:** Provisioned managed PostgreSQL (`ce761fa6-32f4-49cf-8c85-a1730dd9a81e`) and Redis (`25a5264b-9fb4-464f-8fd3-a97897fee5f8`) in Railway project `oracle` (`a740d216-bcc3-4230-ae5f-d394d1ef54a3`) with TCP proxies enabled, wired into `.env`, and pushed all 22 Prisma tables. `docker-compose.yml` is also committed for local Docker contributors.
- **Consequences:** Immediate end-to-end persistence, session auth, audit logging, and BullMQ worker support.

---

## ADR-006: Replaceable Temporary Design System
- **Status:** Accepted
- **Context:** Spec Section 4 defers final brand identity, logo, and color palette until separate owner review.
- **Decision:** Centralize all design tokens (colors, spacing, typography, radii, elevation, status badges for `LIVE`/`INDEXED`/`CACHED`/`STALE`/`TESTNET`/`SIMULATED`/`UNAVAILABLE`) as CSS custom properties in `packages/ui`. Use clean neutral functional styling with accessible primitives and `prefers-reduced-motion` support so visual identity can be swapped centrally without touching feature code.
- **Consequences:** Fast, accessible, dense trading UI now; zero rework when final art direction is approved.

---

## ADR-007: Backend API Topology
- **Status:** Proposed
- **Context:** Spec shows `apps/web`, `apps/api`, `apps/worker`, `apps/admin`.
- **Decision:** Implement a dedicated `apps/api` service (Fastify + Zod + OpenAPI/typed contracts) exposing `/api/v1/*`, with `apps/web` consuming it via a typed client (and proxying `/api/v1/*` in Next.js config for same-origin cookies/CSRF). This cleanly supports separate deployment (Vercel for `apps/web`, Railway for `apps/api` + `apps/worker` + Postgres + Redis) and parallel agent development.
- **Consequences:** Clean separation of concerns, independent scaling for WebSockets/workers, and easy Railway/Vercel deployment.
