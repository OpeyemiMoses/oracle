# ORACLE — Build Audit

**Audit Date:** 2026-12-07  
**Specification Source:** [ORACLE_MASTER_SPEC.md](./ORACLE_MASTER_SPEC.md) (v1.0)  
**Target Workspace Root:** `/Users/user/.gemini/antigravity/scratch/oracle`

---

## 1. Existing Workspace Inspection

- **Active workspace:** None was configured at session start.
- **Existing ORACLE codebase:** None found in `/Users/user/.gemini/antigravity/scratch/`, `~/oracle`, `~/Projects/oracle`, `~/Developer/oracle`, or `~/Desktop/oracle`.
- **Preserved work:** Created `/Users/user/.gemini/antigravity/scratch/oracle` cleanly without touching any sibling projects in `/Users/user/.gemini/antigravity/scratch/`. Copied the specification to `docs/ORACLE_MASTER_SPEC.md`.
- **Recommendation:** Set `/Users/user/.gemini/antigravity/scratch/oracle` as the active workspace in Antigravity IDE.

---

## 2. Local Environment & Toolchain Audit

| Tool / Service | Status | Version / Path | Impact |
|---|---|---|---|
| **Node.js** | Installed | `v20.18.0` (`/Users/user/.gemini/antigravity-ide/scratch/node_bin/bin/node`) | Ready for Next.js, TypeScript, Prisma, Vitest |
| **npm** | Installed | `10.8.2` | Available; supports workspaces |
| **corepack** | Installed | `0.29.3` | Can activate `pnpm` (`corepack prepare pnpm@latest --activate`) |
| **Git** | Installed | `2.54.0` | Ready for repo init and parallel branches |
| **pnpm** | **Not installed** | — | Activate via `corepack` or install locally before monorepo bootstrap |
| **PostgreSQL** | **Not installed** | — | **Action required:** Provision via Railway/Neon or install locally (Docker/Homebrew) |
| **Redis** | **Not installed** | — | **Action required:** Provision via Railway/Upstash or install locally (Docker/Homebrew) |
| **Docker / OrbStack** | **Not installed** | — | `docker-compose.yml` will be provided, but cannot run locally without Docker/OrbStack |
| **Homebrew** | **Not installed** | — | Cannot `brew install` without installing Homebrew first |
| **Solana CLI / Anchor** | **Not installed** | — | Not required for TypeScript SDK integration (`@pm-amm/sdk` wraps all on-chain instructions) |
| **Network Access** | Verified | `api.devnet.solana.com` (200), `pm-amm-devnet.vercel.app` (200), `perp-api.phoenix.trade` (200), `registry.npmjs.org` (200) | Live devnet RPC and Phoenix REST API reachable |

### Infrastructure Gap to Resolve Before Sprint 1 DB/Queue Implementation
Because Docker, PostgreSQL, and Redis are not installed locally on this machine, we need one of two paths for Sprint 1:
1. **Cloud-backed dev services (Fastest, zero local installs):** Provision PostgreSQL + Redis on Railway (or Neon Postgres + Upstash Redis) and place connection strings in `.env.local`.
2. **Local services:** Install Docker Desktop / OrbStack (to run `docker compose up -d` for Postgres 16 + Redis 7) or Homebrew (`postgresql@16` + `redis`).

---

## 3. Specification Module & Dependency Map

| # | Module | Target Package / App | External Dependencies | Vertical Slice Priority |
|---|---|---|---|---|
| 1 | **Shared Config & Validation** | `packages/config`, `packages/validation` | TypeScript strict, Zod | P0 (Foundation) |
| 2 | **Database & Persistence** | `packages/database`, `prisma/` | PostgreSQL, Prisma | P0 (Foundation) |
| 3 | **Temporary Design System** | `packages/ui` | Tailwind CSS, accessible primitives (Radix/shadcn), centralized CSS tokens | P0 (Foundation) |
| 4 | **Solana Core & Wallet** | `packages/solana`, `packages/auth` | `@solana/web3.js@^1.98.4`, Wallet Standard (`@solana/wallet-adapter-*`), nonce-signed wallet auth | P0 (Slice 1) |
| 5 | **PREDICT pm-AMM Adapter** | `packages/protocols/predict` | `@pm-amm/sdk@0.2.0`, `@anchor-lang/core@^1.0.1`, `@solana/spl-token@^0.4.14`, `pm-amm-helpers` | P0 (Slice 1) |
| 6 | **Web App & Backend API** | `apps/web`, `apps/api` | Next.js App Router, REST `/api/v1/*`, Zod validation, rate limits | P0 (Slice 1) |
| 7 | **Workers & Realtime** | `apps/worker`, `packages/notifications` | Redis, BullMQ, market indexer, tx confirmation watcher, reconciler | P1 (Slice 2) |
| 8 | **Unified Portfolio** | `packages/portfolio` | On-chain SPL/SOL balances, PREDICT positions, Phoenix positions, cost-basis accounting | P1 (Slice 2) |
| 9 | **Oracle Intelligence** | `packages/intelligence` | OpenRouter / configurable LLM, news/source retrieval, citation provenance, prompt-injection defense | P1 (Slice 3) |
| 10 | **Trading Agents** | `packages/agents` | Deterministic policy engine, risk limits, paper mode, proposal/approval flow, audit trail | P1 (Slice 3) |
| 11 | **Phoenix Perps Adapter** | `packages/protocols/perps` | Phoenix REST/WS (`perp-api.phoenix.trade`) + isolated `@ellipsis-labs/rise@0.13.0` | P2 (Slice 4) |
| 12 | **Earn / Liquidity** | `packages/protocols/liquidity` | PREDICT pm-AMM LP deposit/withdraw/claim residuals (no fabricated APY) | P2 (Slice 4) |
| 13 | **Social Trading** | `packages/social` | Profiles, feed, follows, verified leaderboards, revocable strategy subscriptions | P2 (Slice 5) |
| 14 | **Games** | `packages/games` | Practice, Duel, Candle Hop, Line Rider, Moonshot, Prediction Arena (server-issued sessions, virtual/points only) | P2 (Slice 5) |
| 15 | **Operations & Observability** | `apps/admin`, `packages/observability` | Role-gated `/ops/*`, structured JSON logging, health checks, circuit breakers | P2 (Cross-cutting) |

---

## 4. Proposed Architecture & Dependency Order

### Monorepo Layout
```text
oracle/
├── apps/
│   ├── web/                     # Next.js App Router (user app + public routes)
│   ├── api/                     # Fastify/Express or Next.js BFF API (/api/v1/*)
│   ├── worker/                  # BullMQ workers (indexer, tx watcher, reconciler, agents)
│   └── admin/                   # Role-gated operations console (/ops/*)
├── packages/
│   ├── config/                  # Shared tsconfig, eslint, prettier
│   ├── validation/              # Shared Zod schemas & API DTOs
│   ├── database/                # Prisma schema, migrations, typed client
│   ├── observability/           # Structured JSON logger, metrics, trace IDs
│   ├── ui/                      # Replaceable temporary design system & tokens
│   ├── solana/                  # RPC client (backoff/circuit breaker), wallet utils
│   ├── auth/                    # Sessions, nonce-signed wallet verification, RBAC
│   ├── protocols/
│   │   ├── predict/             # PREDICT pm-AMM adapter (@pm-amm/sdk@0.2.0)
│   │   ├── perps/               # Phoenix Perps adapter (REST/WS + isolated Rise SDK)
│   │   └── liquidity/           # LP adapter over verified PREDICT pools
│   ├── market-data/             # Normalized snapshots + freshness labels (LIVE/INDEXED/CACHED/STALE)
│   ├── portfolio/               # Unified positions, decimal-safe accounting, reconciliation
│   ├── intelligence/            # Evidence-backed AI research pipeline + provenance
│   ├── agents/                  # Deterministic policy engine, risk engine, paper trading
│   ├── social/                  # Profiles, feed, verified leaderboards, copy subscriptions
│   ├── games/                   # Deterministic game engines & server-validated sessions
│   └── notifications/           # In-app + optional channel dispatcher
├── docker-compose.yml           # Local PostgreSQL 16 + Redis 7 definition
├── docs/                        # Spec, audits, protocol capabilities, ADRs, status
├── .env.example
├── package.json
├── pnpm-workspace.yaml
└── turbo.json
```

### Dependency & Build Order (Parallel-Ready)

```text
Phase 0 (Complete): Workspace Audit & Protocol Verification
   │
Phase 1 (Lead Agent — Contracts & Foundation):
   ├── Monorepo setup (pnpm + Turborepo + strict TS)
   ├── packages/config, packages/validation, packages/observability
   ├── packages/database (Prisma schema for core entities + Postgres/Redis wiring)
   ├── packages/ui (replaceable token-based temporary design system + app shell)
   └── packages/solana + packages/auth (Wallet Standard devnet + nonce auth)
   │
Phase 2 (First Real Vertical Slice — PREDICT End-to-End on Devnet):
   ├── packages/protocols/predict (PmAmmClient + exact quoteSwap + devnet faucet helper)
   ├── apps/api (/api/v1/markets, /quote, /trade/prepare, /positions, tx reconciliation)
   ├── apps/web (/markets, /markets/[id], trade panel, wallet connect, tx status)
   └── Vitest unit + devnet integration tests
   │
Phase 3 (Parallelizable on Stable Contracts):
   ├── Stream A: apps/worker + packages/portfolio (reconciliation, BullMQ jobs)
   ├── Stream B: packages/intelligence (evidence retrieval + OpenRouter synthesis + citations)
   ├── Stream C: packages/agents (policy engine + risk limits + paper trading + audit log)
   └── Stream D: packages/protocols/perps (Phoenix read-only market data/orderbook/WS + capability gating)
   │
Phase 4 (Parallelizable Secondary Domains):
   ├── Stream E: packages/protocols/liquidity (Earn / PREDICT LP flows)
   ├── Stream F: packages/social (Profiles, Feed, Verified Leaderboards, Copy limits)
   ├── Stream G: packages/games (Practice, Candle Hop, Line Rider, Moonshot, Duel, Arena)
   └── Stream H: apps/admin + packages/notifications + full E2E Playwright regression
```

### Parallel Multi-Agent Coordination Rules
- **Lead Agent owns:** root `package.json`, `pnpm-workspace.yaml`, `turbo.json`, `packages/database/prisma/schema.prisma`, `packages/validation` API contracts, and `packages/ui` design tokens.
- **Feature Agents own:** isolated package directories (`packages/intelligence`, `packages/agents`, `packages/protocols/perps`, `packages/social`, `packages/games`) and their dedicated route groups in `apps/web/src/app/app/<module>/`.
- No two agents edit `schema.prisma` or shared route/type contracts concurrently.
