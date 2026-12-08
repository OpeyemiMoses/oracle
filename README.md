# ORACLE

**The Consumer Prediction and Perpetuals Layer on Solana**

Solana and PREDICT already built the hard on-chain infrastructure: the markets, the pm-AMM pricing curve, the rules, and the settlement. However, almost every interface on top of them was built for pro traders, not everyday users. **ORACLE** brings live Solana Mainnet prediction markets, perpetual hedging, private friend-group markets, interactive arcade games, and one-tweet trading (`@oracle_fun`) to everyday users who have conviction about crypto and global events and want to act seamlessly from a dashboard or straight from X.com.

| Attribute | Details |
| :--- | :--- |
| **Category** | DeFi / Prediction Markets / Perpetuals / AI Agents (Solana Perps & Prediction Markets Hackathon: Main Track + PREDICT Spark Bounty) |
| **Status** | Production (Live on Solana Mainnet-Beta with native SPL USDC) |
| **Pitch & Story Demo** | [Watch 3-Minute Pitch Demo on YouTube](https://youtu.be/7s9eXBNrQEw) |
| **Technical Walkthrough** | [Watch 3-Minute Technical Demo on YouTube](https://youtu.be/AVqQ65DnD7c) |
| **Live Web App** | https://oracle.devhub.forum |
| **User Guide & Safety Rules** | https://oracle.devhub.forum/guide |
| **Documentation Hub** | https://oracle.devhub.forum/docs |
| **AI & Judge Index** | https://oracle.devhub.forum/llms.txt |
| **Autonomous X Bot** | [@oracle_fun](https://x.com/oracle_fun) |
| **Repository** | https://github.com/OpeyemiMoses/oracle |

### Video Previews (Pitch + Technical Walkthrough)

| Pitch & Product Story Demo (3 min) | Technical Architecture & On-Chain Walkthrough (3 min) |
| :---: | :---: |
| [![Watch ORACLE Pitch Demo on YouTube](https://img.youtube.com/vi/7s9eXBNrQEw/maxresdefault.jpg)](https://youtu.be/7s9eXBNrQEw) | [![Watch ORACLE Technical Demo on YouTube](https://img.youtube.com/vi/AVqQ65DnD7c/maxresdefault.jpg)](https://youtu.be/AVqQ65DnD7c) |
| [Watch Pitch Demo](https://youtu.be/7s9eXBNrQEw) | [Watch Technical Walkthrough](https://youtu.be/AVqQ65DnD7c) |

### Product Preview (Live on Solana Mainnet)

| Live Landing Experience | Solana Mainnet Prediction Markets |
| :---: | :---: |
| ![ORACLE Landing](docs/screenshots/01-landing.png) | ![ORACLE Markets](docs/screenshots/02-markets.png) |
| **Binary Trade + Phoenix Perps Hedge Bridge** | **Autonomous X.com Trading (`@oracle_fun`)** |
| ![ORACLE Market Detail](docs/screenshots/03-market-detail.png) | ![ORACLE Trade from X](docs/screenshots/05-trade-from-x.png) |
| **Earn & Liquidity Pools (`/app/earn`)** | **Games & Arena (`/app/games`)** |
| ![ORACLE Earn Pools](docs/screenshots/07-earn.png) | ![ORACLE Games Arena](docs/screenshots/08-games.png) |

---

## Judges Guide

### Project Summary

- **What ORACLE does:** Turns Solana Mainnet prediction markets (**PREDICT pm-AMM**) and perpetual futures (**Phoenix Perpetuals** via `@ellipsis-labs/rise`) into an accessible consumer product. Users can trade in two clicks on the dashboard, swipe through markets in Market Reels and Arcade Games, create Public or Private (link-only) markets for their community, hedge with live Phoenix Perps, or simply tag `@oracle_fun` on X.com from their phone.
- **The problem it solves:** Prediction markets are live globally, and Solana + PREDICT solved the hard settlement and AMM math, yet existing frontends remain intimidating pro-trader terminals. Everyday users with clear opinions who want to back a call on BTC or SOL without navigating complex orderbooks or staying glued to a desktop dashboard bounce before placing their first trade.
- **Core innovation:** A consumer-grade interface layered over **PREDICT pm-AMM** and **Phoenix Perpetuals**, powered by **wallet-scoped, AES-256-GCM encrypted, per-trade and daily-capped Buying Keys**. Whether a user clicks YES on the dashboard, tweets `@oracle_fun buy 1 yes on SOL above $60 Dec 15` on the go, or launches a public market straight from X (or a private link-only market from the dashboard), ORACLE settles real Solana Mainnet USDC transactions and replies with clickable Solscan receipts and 1200x630 OpenGraph preview cards.
- **Why it matters:** Bridges institutional-grade Solana DeFi primitives (PREDICT pm-AMM + Phoenix CLOB) to mainstream, mobile-first social users without compromising non-custodial security.

### Live Demo

- **Pitch & Story Demo (YouTube):** https://youtu.be/7s9eXBNrQEw
- **Technical Walkthrough (YouTube):** https://youtu.be/AVqQ65DnD7c
- **Production Application:** https://oracle.devhub.forum
- **User Guide & Safety Rules:** https://oracle.devhub.forum/guide
- **Documentation & API Reference:** https://oracle.devhub.forum/docs
- **Machine-Readable Judge Index:** https://oracle.devhub.forum/llms.txt
- **Access:** No account registration or API key is required to inspect live markets, orderbooks, hedge calculations, liquidity pools, arcade games, or AI agent test reads. Connect any Solana Mainnet wallet (Phantom, Solflare, Backpack) with SOL and SPL USDC to sign on-chain transactions.

### How to Evaluate (2-Minute Walkthrough)

#### Part A: Zero-Wallet Evaluation (Immediate)
1. **Live Mainnet Markets & Perps Hedge Bridge:** Open https://oracle.devhub.forum/markets, select any active Solana Mainnet market (such as `SOL above $60 at 20:00 UTC on 15 Dec 2026?`), and inspect the live PREDICT pm-AMM quote alongside the **Phoenix Perps Hedge Calculator** (live mid-price, bid/ask spread, percent move to target, and hedge sizing).
2. **Earn & Liquidity Pools:** Open https://oracle.devhub.forum/app/earn to inspect live Mainnet PREDICT liquidity pools, real reserves, and transparent 2% swap fee shares.
3. **Live Phoenix Perpetuals Terminal:** Open https://oracle.devhub.forum/app/perps and click `SOL`, `BTC`, or `ETH` to view real-time cumulative L2 depth charts, live bid/ask ladders, and the Mainnet order and USDC margin ticket.
4. **AI Trading Agents:** Open https://oracle.devhub.forum/app/agents and click **Run Live Model Test Read** to trigger a live evidence-backed market evaluation returning `BUY_YES`, `BUY_NO`, or `HOLD` with edge bps and citations.
5. **Games & Arena:** Open https://oracle.devhub.forum/app/games to explore **Candle Hop**, **Line Rider**, **Swipe Trade**, **Lucky Draw**, and **On-Chain Duels**, or browse https://oracle.devhub.forum/reels.
6. **Docs & System Status:** Open https://oracle.devhub.forum/docs and https://oracle.devhub.forum/status.

#### Part B: Live Solana Mainnet Wallet Evaluation (Phantom / Solflare on Mainnet)
1. **Binary Swap & Exit (`/markets/[marketId]`):** Connect Phantom on Solana Mainnet, buy `1 USDC` of `YES` or `NO`, view the live position in https://oracle.devhub.forum/app, and sell `MAX` back to USDC.
2. **Liquidity Provision & 1:1 Pair Redemption (`/app/earn` -> `/app`):** Deposit USDC into an active PREDICT Mainnet pool, click `Withdraw 100%`, and click `Redeem` in Portfolio to burn matched `YES + NO` pairs 1:1 back into native USDC.
3. **Permissionless Market Creation (`/app/markets/create`):** Launch a Public or Private (link-only) PREDICT Mainnet market with custom seed liquidity and starting odds. While `Trades: 0`, pull 100% of creator seed LP in `/app/earn` and remove the market; once another trader enters, both creator seed withdrawal and deletion lock until resolution.
4. **Phoenix Perpetuals Execution (`/app/perps/SOL`):** Deposit USDC margin on the **USDC Margin** tab and place a Mainnet Market or Limit order signed directly by your wallet.
5. **Autonomous X.com Trading (`/app/trade-from-x`):** Link an X handle to your connected wallet, fund the dedicated capped Buying Key with Mainnet SOL + USDC, tweet `@oracle_fun buy 1 yes on SOL above $60 Dec 15`, and observe the on-chain fill + `@oracle_fun` reply with clickable Solscan TX and `oracle.devhub.forum` OG preview card. Sweep funds back anytime with `Withdraw to Main Wallet`.

### Key Features to Test

- Full PREDICT pm-AMM instruction lifecycle (Buy, Sell, Create Public/Private Market, Deposit LP, Withdraw LP with creator-seed lock, 1:1 Redeem Pair, Claim Winnings, Bet Vault v2 Duels)
- Live Phoenix Perpetuals Mainnet L2 orderbooks and `@ellipsis-labs/rise` order/margin execution
- Live X.com mention polling (`oracle-worker`), smart market resolution, autonomous Buying Key execution, and auto-replies with clickable Solscan links + dynamic OG cards
- 4-Stage AI Trading Agent Builder with live model test reads, deterministic spending caps, instant revoke/delete controls, and background runner
- Unified Portfolio combining main wallet balances/positions and owner-linked X Buying Key positions

### Technology and Ecosystem Integration

- **PREDICT pm-AMM (`@pm-amm/sdk` v0.2.0):** Live Solana Mainnet binary prediction markets, exact time-decaying liquidity (`L_eff`) quote math, 200 bps swap fee model (50% DAO / 50% creator), LP management, market creation, and Bet Vault v2 duels. Unlike orderbooks that launch empty on brand-new social or tweet-created markets (or constant-product AMMs and LMSR curves that expose LPs to severe inventory loss near expiry), PREDICT's time-decaying `L_eff` curve guarantees live execution from trade #1 while automatically tapering LP exposure as resolution approaches.
- **Phoenix Perpetuals (`@ellipsis-labs/rise` + `perp-api.phoenix.trade`):** Live Solana Mainnet perpetual CLOB orderbooks, L2 cumulative depth, USDC margin deposits/withdrawals, and Market/Limit order instruction building.
- **Solana Web3 & SPL Token (`@solana/web3.js`, `@solana/spl-token`, Wallet Standard):** Non-custodial transaction signing, 1.4M compute unit budgets for complex pm-AMM instructions, and authoritative on-chain signature reconciliation.
- **X API v2 + Railway Worker:** Automated 2-minute mention polling, OAuth 2.0 auto-refresh persisted in Postgres, and automatic tweet replies with Solscan links and dynamic Next.js Edge OG images (`/api/og`).
- **AI Inference Layer:** Low-latency structured probability estimation and edge calculation for autonomous agents and market intelligence.

### Onchain Verification

#### Pinned Solana Mainnet Contracts

| Protocol / Asset | Network | Address | Role |
| :--- | :--- | :--- | :--- |
| **PREDICT pm-AMM Program** | Solana Mainnet-Beta | `GV1FMGHRYBjQLaghE5fnGuYCuCcpdt3GD5xEX3TwN16y` | Binary prediction markets, swaps, LP pools, market creation, claims, Bet Vault v2 |
| **Native SPL USDC** | Solana Mainnet-Beta | `EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v` | 6-decimal collateral mint for all Mainnet markets and Phoenix margin |
| **Phoenix Perps Core** | Solana Mainnet-Beta | `EtrnLzgbS7nMMy5fbD42kXiUzGg8XQzJ972Xtk1cjWih` | On-chain perpetual orderbook execution and margin vaults |

#### Solana Mainnet Transactions (Live Production)

*Every transaction below was executed and finalized on Solana Mainnet-Beta with real SOL and native SPL USDC (`EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v`):*

| Network | Action | Market / Details | Solscan Receipt |
| :--- | :--- | :--- | :--- |
| **Solana Mainnet** | `PREDICT_SWAP` (Buy NO) | `SOL above $60 at 20:00 UTC on 15 Dec 2026?` (`1.00 USDC` -> `1.7473 NO`, Slot `478791647`) | [`4yDgZfPZ...kcJEuydx`](https://solscan.io/tx/4yDgZfPZpRD9ief7ANMRJ4RYU5ADyC9JqBSd9a5gFViU7p4KsT9XkuGBbpX7airC9SwWrq5jwARVXW5xkcJEuydx) |
| **Solana Mainnet** | `PREDICT_SWAP` (Sell NO / Exit `MAX`) | `SOL above $60 at 20:00 UTC on 15 Dec 2026?` (`1.7473 NO` -> `USDC`, Slot `478792855`) | [`4YixLCog...VwmqQqSC`](https://solscan.io/tx/4YixLCog6CMkFeg8fj6iBZ5GM7xVomdwbJ3HuYrDncYVjKywsoi1Bk7erExmLuZLwBGf8MPTHh8VFHeuVwmqQqSC) |
| **Solana Mainnet** | `PREDICT_ADD_LP` | `1.00 USDC` pm-AMM liquidity deposit (`/app/earn`, Slot `478793499`) | [`61NFdPBt...99m1AMQK`](https://solscan.io/tx/61NFdPBtcPnBSmxfo3raTSXnjqb1QykjkQ6VbKrCzWqEAuE6WKRpV2mKmVPqtio7gJ1ira9vBYoNdWqc99m1AMQK) |
| **Solana Mainnet** | `PREDICT_REMOVE_LP` | `100%` on-chain LP share burn & withdrawal (`/app/earn`, Slot `478793687`) | [`3LLtqwLp...ZCM65ARf`](https://solscan.io/tx/3LLtqwLpc1uWXo6jKjnm59hJXeyrxXAgefBnVe8sQ89uVZZiP9LC8d5peWTWSEcvjkjsGyvMgybnqUH5ZCM65ARf) |
| **Solana Mainnet** | `PREDICT_REDEEM_PAIR` | 1:1 `YES + NO -> USDC` pair redemption (`/app`, Slot `478793878`) | [`4BtwE7ek...ZWiCYQZa`](https://solscan.io/tx/4BtwE7ekkwrdKTJkisqvEfSVowYe1zCiihaFm63sV8NKowEHXST5m1S3yDJgqZdxH1iREYFXkgeGFxcZDWiCYQZa) |
| **Solana Mainnet + X.com** | `LIVE X.COM BUY + AUTO-REPLY` | Live tweets by `@yemigraffix` (`1 USDC YES` on `SOL above $60 Dec 15`) picked up automatically by `oracle-worker` + [`@oracle_fun` OG Card Reply](https://x.com/oracle_fun/status/2130107547822780862) · [Reply #1](https://x.com/oracle_fun/status/2130102515685564745) | [`2qPtGQpQ...xQqBRpkA`](https://solscan.io/tx/2qPtGQpQjLx1R2zNLx83Rr6gtw9tNMFJE4XFiCdPZdjHtBvVgcWLEP4MtcDeYsWGgnvPCRu76cUPRNAAxQqBRpkA) · [`5hZv4jga...UzJnbZ1mH`](https://solscan.io/tx/5hZv4jgaWGD9PKnbt1kvwjz31Ydnkvd9tsXKD4iV7TpsxkDUTqL4GSt7JX1TG5EhCMYKa1ETPUavA67UzJnbZ1mH) |
| **Solana Mainnet** | `PREDICT_SWAP` (`Sell YES`, X Key) | Owner-verified position exits via linked `@yemigraffix` Buying Key (`/app`) | [`4rNoChb1...rhF71JcKa`](https://solscan.io/tx/4rNoChb1wuYJ3hQu9jiMvR9tuPhBwxUq7T4Bu3SjpbMhRRxj8nQ1JENVdYJKdNGtsmMuZngv1R4sqj7rhF71JcKa) · [`4gNUKuyu...LybTUo59`](https://solscan.io/tx/4gNUKuyuQDaow5aLEacqNsxNhsGXsvnhix8oBhC68wVzJ2u1zGFkj3mWJhq9ww8SqffMDx3qHjLdsiJTLybTUo59) |
| **Solana Mainnet** | `X_KEY_WITHDRAW` | Owner-verified Buying Key sweeps back to main Phantom wallet | [`4QMn46bt...DswQkQdz`](https://solscan.io/tx/4QMn46btYoHraXbScPGYhi3UNyBRXTh6ugs1TERy8vbprdP5brCc1Q9jFCw27X5JsbkLMdb4pjSWn1x8DswQkQdz) · [`2925V22e...AFkFDY9z`](https://solscan.io/tx/2925V22eWbK7Au3WDZXgzYjpxbkmzGUnFtk3K9fMRZX48fkBnszjCcxkZox3Aqw5WcvCf7ZWqCH88h74AFkFDY9z) |

### Testing Evidence

- **Unit Tests (`pnpm -r test`):** Vitest suites passing across `@oracle/protocol-predict` (4/4 exact pm-AMM quote math tests), `@oracle/intelligence` (2/2 pipeline tests), `@oracle/auth`, and `@oracle/agents`.
- **Typecheck & Production Build:** Full monorepo builds cleanly (`@oracle/solana`, `@oracle/protocol-predict`, `@oracle/agents`, `@oracle/intelligence`, `@oracle/api`, `@oracle/worker`, and `@oracle/web` generating all 27 production Next.js routes with zero TypeScript or lint errors).
- **Live Production Verification:** All 3 Railway services (`oracle-api`, `oracle-web`, `oracle-worker`) deployed and verified `SUCCESS` on `https://oracle.devhub.forum` (`HTTP/2 200` + live `/api/og` `image/png` + 28 active Mainnet PREDICT markets + live Phoenix Perps L2 orderbooks).

### Important Notes

- **Live on Solana Mainnet:** ORACLE runs live in production on Solana Mainnet-Beta with real SOL and native SPL USDC. Every flow (swaps, liquidity pools, market creation, X trading, and withdrawals) is active end-to-end, so users can trade or provide liquidity at any size they choose.
- **PREDICT Market Resolution:** Resolution on PREDICT pm-AMM markets is performed by each market's creator authority (no decentralized oracle or dispute module).
- **Phoenix Perps Onboarding & Margin:** Live L2 orderbooks and the Perps Hedge Bridge work for everyone without login. Submitting Mainnet orders or margin deposits on `/app/perps/[symbol]` requires a wallet onboarded as a Phoenix Perps trader (via `phoenix.trade` invite) plus USDC margin.

---

## Problem Statement

Prediction markets are already live globally, and Solana + PREDICT have already built the hardest infrastructure: on-chain binary markets, time-decaying AMM liquidity, settlement rules, and rewards. Yet the user experience remains built for professional traders, not everyday people:

1. **Built for Pro Traders, Not Everyday Users:** Everyday users have strong views on crypto and world events and want to put small amounts of USDC to work, but existing terminals overwhelm them with fragmented dashboards, orderbook jargon, and multi-step workflows.
2. **Disconnected From Where Conviction Happens:** Breaking news and market debates happen on X.com and mobile feeds. When users are away from their desktop dashboard as a catalyst hits, they miss the move.
3. **No Easy Way to Create Markets With Friends:** Creating a prediction market for a group chat or community (private, link-only) or launching a public market straight from a social thread requires tooling that everyday users do not have.
4. **Unsafe Autonomy & Opaque Venues:** Giving bots full access to a primary wallet is dangerous, and many DeFi frontends obscure real risk behind fabricated APYs or unverified leaderboards.

---

## The Solution

ORACLE is the consumer layer built on top of Solana, PREDICT pm-AMM, and Phoenix Perpetuals to make predicting effortless for everyday users while keeping full non-custodial depth for power traders:

- **Two-Click Dashboard Trading:** Users open `https://oracle.devhub.forum`, connect a Solana wallet, pick a market (for example, `SOL above $60 at 20:00 UTC on 15 Dec 2026?`), click YES or NO, sign once, and their Mainnet position is live.
- **Trade or Launch Markets From X.com (`@oracle_fun`):** Away from a laptop, users tweet `@oracle_fun buy 1 yes on SOL above $60 Dec 15` (or `@oracle_fun create market ...`). Their scoped, capped Buying Key executes on Solana Mainnet and `@oracle_fun` replies right under the tweet with a clickable Solscan link and a live `oracle.devhub.forum` receipt card.
- **Public vs. Private (Link-Only) Markets & Anonymous Trading:** Public markets can be created from either X.com or the dashboard and appear across all feeds. Private markets are created exclusively from the dashboard, stay hidden from public feeds and search, and are shared strictly by invite link with chosen participants. Users can also trade completely anonymously using only a Solana wallet, with no email, signup, or social profile required.
- **Hedge, Play, and Automate in One Place:** Power users get a live **Phoenix Perps Hedge Bridge** and Mainnet CLOB execution (`/app/perps`), while casual users enjoy 60fps Arcade games, Swipe Trade (`/app/games`), and bounded AI Agents (`/app/agents`).

---

## Key Features

### 1. PREDICT pm-AMM Prediction Markets (`/markets`, `/markets/[marketId]`, `/reels`)
- **How it works:** Fetches live Mainnet markets from `GV1FMGHRYBjQLaghE5fnGuYCuCcpdt3GD5xEX3TwN16y`, computes exact time-decaying liquidity (`L_eff`) and 200 bps fee quotes, and builds unsigned Solana transactions (`1.4M` compute units) for all 4 swap directions (`usdcToYes`, `usdcToNo`, `yesToUsdc`, `noToUsdc`).
- **Why it matters:** Live wallet balance detection, 1-click `MAX` exit, auto-refreshing balances, and Solscan reconciliation make binary trading fast and transparent.

### 2. Perps x Prediction Hedge Bridge & Phoenix Perpetuals Terminal (`/app/perps`, `/app/perps/[symbol]`)
- **How it works:** Streams live L2 bids/asks from Phoenix Perpetuals on Solana Mainnet, renders interactive cumulative depth charts, calculates exact delta hedges for prediction markets, and prepares real Mainnet Market/Limit orders and USDC margin deposits/withdrawals via `@ellipsis-labs/rise`.
- **Why it matters:** Traders can size and execute perpetual hedges in the same workspace where they hold binary event exposure.

### 3. Permissionless Public & Private Market Creation (`/app/markets/create`)
- **How it works:** Creators deploy real binary PREDICT pm-AMM market PDAs on Mainnet with custom seed USDC liquidity and starting YES probability, earning 50% of the 2% swap fee. Markets can be marked **Public** (indexed everywhere) or **Private (Link-Only)** (hidden from feeds/search/X, tradable only via direct invite URL), and any participant can trade anonymously with just a Solana wallet.
- **Why it matters:** Includes a **My Created Markets** manager with zero-staker delete guards and a server-enforced **creator-seed LP lock** once external traders enter.

### 4. On-Chain Liquidity Provision & 1:1 Pair Redemption (`/app/earn`, `/app`)
- **How it works:** Lists active PREDICT Mainnet pools with real reserves and honest fee disclosure (no fabricated APY). Supports depositing USDC, withdrawing 100% of LP shares (for both main wallet and X Buying Key positions), and 1-click **Redeem Pair** burning matched `YES + NO` tokens 1:1 back into native USDC with zero slippage.

### 5. Autonomous X.com Trading & Market Creation (`@oracle_fun`, `/app/trade-from-x`)
- **How it works:** Users bind their X handle strictly to their connected Solana wallet, receive a dedicated capped Buying Key, and tweet commands such as `@oracle_fun buy 1 yes on SOL above $60 Dec 15` or `@oracle_fun create market SOL > $75 in 24h with 5 USDC`. `oracle-worker` polls X API v2 mentions every 2 minutes, resolves the target market, executes on Solana Mainnet, and replies with a clickable Solscan link plus an `oracle.devhub.forum` link that unfurls into a dynamic 1200x630 OpenGraph receipt card.
- **Why it matters:** Turns X.com into a live Solana Mainnet trading terminal with instant owner-wallet sweep (`Withdraw to Main Wallet`) and full portfolio visibility.

### 6. Bounded AI Agents & Intelligence (`/app/agents`, `/app/intelligence`)
- **How it works:** 4-stage agent builder with live AI model test reads (`BUY_YES` / `BUY_NO` / `HOLD` with edge bps and citations), deterministic policy guardrails (max trade size, max exposure, daily loss limit, slippage cap), 5-minute background `oracle-worker` evaluation loop, and instant `Revoke` -> `Delete Agent` lifecycle controls.

### 7. Trading Arcade, Swipe Trade & Bet Vault v2 Duels (`/app/games`)
- **How it works:** 60fps HTML5 Canvas games (**Candle Hop**, **Line Rider**, **Lucky Draw**), **Swipe Trade** (Practice or Live Solana Mainnet swaps), and on-chain **PREDICT Bet Vault v2** peer-to-peer duels.

---

## How It Works

1. **Connect Wallet:** Connect Phantom, Solflare, or any Solana Wallet Standard adapter set to Solana Mainnet-Beta.
2. **Inspect & Quote:** Browse live PREDICT Mainnet markets or Phoenix L2 orderbooks; ORACLE quotes exact pm-AMM output using live on-chain reserves and remaining duration.
3. **Prepare & Sign:** `oracle-api` constructs an unsigned Solana Mainnet transaction with optimal compute budgets; the user's wallet signs and broadcasts non-custodially.
4. **Reconcile & Track:** `oracle-api` and `oracle-worker` reconcile the signature on-chain, updating Unified Portfolio (`/app`), Activity (`/app/activity`), and Verified Leaderboard (`/app/social`).
5. **Optional Bounded Delegation:** For X.com or autonomous agent execution, users bind a dedicated capped Buying Key owned by their wallet, fund only what they want to risk, and sweep funds back anytime.

---

## System Architecture

```mermaid
flowchart LR
  User["Browser / Phantom / X (@oracle_fun)"] --> Web["oracle-web (Next.js 15)"]
  Web --> API["oracle-api (Fastify + Prisma)"]
  API --> PG[("Railway Postgres")]
  API --> Redis[("Railway Redis")]
  API --> Predict["PREDICT pm-AMM (Solana Mainnet)"]
  API --> Phoenix["Phoenix Perpetuals (Solana Mainnet)"]
  API --> Groq["Groq Inference API"]
  Worker["oracle-worker (BullMQ + Loops)"] --> Redis
  Worker --> PG
  Worker --> API
  Worker --> XAPI["X API v2 (@oracle_fun)"]
```

- **Frontend (`apps/web`):** Next.js 15 App Router, React 19, Tailwind CSS, Solana Wallet Standard, Edge OG Image generator (`/api/og`), and interactive Canvas/SVG charts.
- **Backend (`apps/api`):** Fastify REST API with Zod schema validation, Prisma ORM, `@pm-amm/sdk` adapter, `@ellipsis-labs/rise` Phoenix Perps builder, Groq intelligence pipeline, and X API v2 OAuth 2.0 auto-refresh + mention processor.
- **Background Worker (`apps/worker`):** Standalone Node.js service running BullMQ transaction reconciliation (`oracle-tx-reconcile`), 5-minute autonomous agent strategy runner, and 2-minute `@oracle_fun` X mention relay.
- **Database & Cache:** Managed PostgreSQL (Prisma schema for users, wallets, transactions, agents, proposals, strategies, game sessions, and audit logs) + Redis for BullMQ queues.

---

## Technology Stack

| Layer | Technologies | Role |
| :--- | :--- | :--- |
| **Frontend** | Next.js 15, React 19, TypeScript, Tailwind CSS, Lucide Icons | App Router UI, SSR metadata, Edge OG cards, responsive terminal |
| **Backend** | Fastify, TypeScript, Zod, Prisma ORM | REST API, validation, transaction preparation, reconciliation |
| **Database & Queue** | PostgreSQL, Redis, BullMQ | Persistent state, audit trail, async reconciliation jobs |
| **Blockchain** | `@solana/web3.js`, `@solana/spl-token`, `@pm-amm/sdk`, `@ellipsis-labs/rise` | Solana Mainnet RPC, PREDICT pm-AMM, Phoenix Perpetuals |
| **AI & Intelligence** | Groq API, `@oracle/intelligence`, `@oracle/agents` | Evidence-backed probability reads and deterministic policy gating |
| **Social Execution** | X API v2 (OAuth 2.0 PKCE + Auto-Refresh, OAuth 1.0a fallback) | Live `@oracle_fun` mention ingestion and receipt replies |
| **Infrastructure** | Railway (3 services + Postgres + Redis), Namecheap DNS | Production hosting on `https://oracle.devhub.forum` |
| **Tooling & Tests** | pnpm Workspaces, Turborepo, Vitest, ESLint | Monorepo builds, typechecking, and unit tests |

---

## Integrations and Ecosystem

| Integration | Type | Network | Usage in ORACLE |
| :--- | :--- | :--- | :--- |
| **PREDICT pm-AMM** | External Deployed Protocol (`@pm-amm/sdk`) | Solana Mainnet-Beta | Binary market discovery, exact quoting, swaps, LP pools, market creation, claims, Bet Vault v2 |
| **Phoenix Perpetuals** | External Deployed Protocol (`@ellipsis-labs/rise`) | Solana Mainnet-Beta | Live L2 orderbooks, cumulative depth charts, Perps Hedge Bridge, USDC margin & Market/Limit orders |
| **Solana Wallet Standard** | Wallet Adapter | Solana Mainnet-Beta | Non-custodial signing with Phantom, Solflare, Backpack |
| **X API v2** | External Social API | Production (`@oracle_fun`) | Mention polling, autonomous trade/market launch triggers, Solscan + OG card replies |
| **Groq** | External LLM API | Production | Structured market research and agent edge evaluation |

---

## Screenshots and Product Walkthrough

### Landing Page (`https://oracle.devhub.forum`)
![ORACLE Landing Page](docs/screenshots/01-landing.png)
*Consumer-first landing experience introducing ORACLE on Solana Mainnet.*

### Live Solana Mainnet Prediction Markets (`/markets`)
![ORACLE Prediction Markets](docs/screenshots/02-markets.png)
*Live Solana Mainnet PREDICT pm-AMM markets with real USDC liquidity pools, vector asset icons, and instant YES/NO odds.*

### Binary Trade Ticket & Phoenix Perps Hedge Bridge (`/markets/[marketId]`)
![ORACLE Market Detail and Perps Hedge Bridge](docs/screenshots/03-market-detail.png)
*Live PREDICT pm-AMM trade ticket (`Buy`/`Sell`/`MAX`) paired side-by-side with the Phoenix Perps Hedge Calculator.*

### Phoenix Perpetuals Mainnet Terminal (`/app/perps/SOL`)
![ORACLE Phoenix Perpetuals Terminal](docs/screenshots/04-perps-sol.png)
*Real-time Phoenix L2 cumulative depth chart, live bid/ask orderbook ladder, and non-custodial Mainnet order and USDC margin execution.*

### Autonomous X.com Trading (`/app/trade-from-x`)
![ORACLE Trade from X](docs/screenshots/05-trade-from-x.png)
*Wallet-scoped `@oracle_fun` X handle binding, capped Buying Key management, and instant owner-wallet withdrawal.*

### Bounded AI Agent Builder (`/app/agents`)
![ORACLE AI Agent Builder](docs/screenshots/06-agents.png)
*4-stage AI agent studio with live model test reads, deterministic risk caps, and instant revoke/delete controls.*

### Earn & Liquidity Pools (`/app/earn`)
![ORACLE Earn and Liquidity Pools](docs/screenshots/07-earn.png)
*Live Solana Mainnet PREDICT liquidity pools with real reserves, 2% swap fee shares, and one-click withdrawal.*

### Games & Arena (`/app/games`)
![ORACLE Games and Arena](docs/screenshots/08-games.png)
*Five interactive games right inside ORACLE: Candle Hop, Line Rider, Swipe Trade, Lucky Draw, and On-Chain Duels.*

### Route Directory

Key production routes live at `https://oracle.devhub.forum`:

| Route | Experience |
| :--- | :--- |
| `/` | Landing page with live Mainnet metrics, interactive Perps depth preview, and product overview |
| `/markets` | Live Solana Mainnet PREDICT pm-AMM directory with search, category filter, and sorting |
| `/markets/[marketId]` | Binary trade ticket (`Buy`/`Sell`/`MAX`), live wallet balances, and **Phoenix Perps Hedge Bridge** |
| `/app/perps` & `/app/perps/[symbol]` | Live Phoenix Perpetuals markets, cumulative L2 depth chart, orderbook ladder, and Mainnet Trade + USDC Margin ticket |
| `/app/markets/create` | Permissionless Public & Private market creator + **My Created Markets** panel with zero-staker delete guard |
| `/app/earn` | PREDICT Mainnet LP pools + **My Liquidity Positions** with `Withdraw 100%` (Wallet & X-Key) and creator-seed lock |
| `/app` | Unified Portfolio showing Mainnet SOL/USDC balances, main wallet + X Buying Key positions, `Sell`, `Claim`, and 1:1 `Redeem` |
| `/app/trade-from-x` | Wallet-scoped X handle binding, capped Buying Key management, `Withdraw to Main Wallet`, and live `@oracle_fun` composer |
| `/app/agents` | 4-Stage AI Agent Builder, live test reads, bounded caps, and `Revoke` -> `Delete Agent` controls |
| `/app/games` | 60fps Arcade (Candle Hop, Line Rider, Lucky Draw), Swipe Trade, and Bet Vault v2 Duels |
| `/app/activity` | Reconciled Solana Mainnet transaction receipts with Copy Hash and Copy All Solscan Links |
| `/docs` & `/llms.txt` | Full technical documentation hub and machine-readable index |

---

## Getting Started

### Prerequisites

- Node.js `>= 20.0.0`
- `pnpm@9.15.4`
- PostgreSQL 15+ and Redis 7+
- A Solana Mainnet wallet (Phantom or Solflare) for live transaction signing

### Installation

```bash
git clone https://github.com/OpeyemiMoses/oracle.git
cd oracle
pnpm install
```

### Environment Configuration

Create a `.env` file in the repository root using safe values (never commit real secrets):

```bash
# Database & Queue
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/oracle"
REDIS_URL="redis://localhost:6379"

# Solana Mainnet & Protocols
SOLANA_NETWORK="mainnet-beta"
SOLANA_RPC_URL="https://api.mainnet-beta.solana.com"
NEXT_PUBLIC_SOLANA_NETWORK="mainnet-beta"
NEXT_PUBLIC_SOLANA_RPC_URL="https://api.mainnet-beta.solana.com"
PREDICT_NETWORK="mainnet-beta"
PREDICT_PROGRAM_ID="GV1FMGHRYBjQLaghE5fnGuYCuCcpdt3GD5xEX3TwN16y"
PREDICT_COLLATERAL_MINT="EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v"
PERPS_NETWORK="mainnet-beta"
PERPS_API_URL="https://perp-api.phoenix.trade"

# App URLs & Security
API_PORT="4000"
PUBLIC_WEB_URL="https://oracle.devhub.forum"
NEXT_PUBLIC_SITE_URL="https://oracle.devhub.forum"
AUTH_SECRET="replace-with-32-byte-random-secret"

# Optional: Groq AI & X API v2 (@oracle_fun)
GROQ_API_KEY="gsk_..."
X_HANDLE="@oracle_fun"
X_BOT_USER_ID=""
X_BEARER_TOKEN=""
X_CLIENT_ID=""
X_CLIENT_SECRET=""
X_OAUTH2_ACCESS_TOKEN=""
X_OAUTH2_REFRESH_TOKEN=""
```

### Database Setup

```bash
pnpm db:generate
pnpm db:push
```

### Running Locally

```bash
pnpm dev
```

### Production Build

```bash
pnpm build
pnpm test
```

---

## Live Deployment and Infrastructure

ORACLE runs in production on **Railway** across three dedicated services backed by managed PostgreSQL and Redis:

| Service | Runtime | Public Endpoint / Role |
| :--- | :--- | :--- |
| **`oracle-web`** | Next.js 15 Production Server | https://oracle.devhub.forum (Custom domain via Namecheap CNAME + Railway TLS) |
| **`oracle-api`** | Fastify + Prisma API | https://oracle-api-production-3361c714.up.railway.app |
| **`oracle-worker`** | Node.js Background Worker | BullMQ transaction reconciliation, 5-min agent runner, 2-min X mention relay |
| **PostgreSQL & Redis** | Managed Railway Add-ons | Internal private network persistence and job queues |

---

## Security and Trust

- **Non-Custodial Mainnet Execution:** Standard swaps, LP deposits/withdrawals, market creation, Phoenix Perps orders, and claims are built as unsigned transactions and signed exclusively by the user's wallet.
- **Encrypted, Capped Buying Keys:** Autonomous X and agent Buying Keys are isolated from the user's primary wallet, encrypted at rest using **AES-256-GCM**, strictly enforced by per-trade and daily USDC caps, and bound to the verified `ownerWallet`.
- **Owner-Only Withdrawal & Instant Revocation:** Only the verified `ownerWallet` can sweep Buying Key funds (`POST /api/v1/x/withdraw-to-owner`), manage X-Key positions (`POST /api/v1/x/manage-position`), or revoke/delete keys and agents.
- **Creator-Seed Lock & Zero-Staker Delete Guard:** Once any external trader stakes in a created market (`tradeCount > 0`), both creator seed LP withdrawal and market deletion return `409 Conflict` until resolution.
- **Strict Input Validation & Secret Hygiene:** All API payloads are validated with Zod (`@oracle/validation`), wallet bindings are cleared immediately on disconnect/wallet switch, and no private keys or API secrets are exposed to the client.

---

## Testing and Verification

Verified workspace test and build commands:

```bash
pnpm -r test   # Vitest suites across @oracle/protocol-predict, @oracle/intelligence, @oracle/auth, @oracle/agents
pnpm build     # Full Turborepo TypeScript + Next.js 15 production build (27 routes)
```

- `@oracle/protocol-predict`: 4/4 quote-math unit tests passing (`src/quote-math.test.ts`).
- `@oracle/intelligence`: 2/2 research pipeline unit tests passing (`src/index.test.ts`).
- `@oracle/web`: 27/27 Next.js 15 production routes compiled and typechecked cleanly.

---

## Roadmap

### Completed
- Full Solana Mainnet-Beta deployment across API, Worker, Web, and native SPL USDC (`EPjFWdd5...TDt1v`).
- Complete PREDICT pm-AMM instruction coverage (Swaps, LP Deposit/Withdraw, Creator-Seed Lock, 1:1 Redeem Pair, Public & Private Market Creation, Claims, Bet Vault v2 Duels) backed by 11 finalized Solana Mainnet Solscan proofs.
- Live Phoenix Perpetuals L2 orderbooks, cumulative depth charts, Perps Hedge Bridge, and `@ellipsis-labs/rise` Mainnet order + USDC margin execution.
- Live X.com `@oracle_fun` mention ingestion, autonomous Buying Key execution, OAuth 2.0 auto-refresh, and replies with clickable Solscan links + dynamic 1200x630 OG cards.
- 4-Stage AI Agent Builder, bounded spending caps, revoke/delete lifecycle, 5 interactive arcade games, and custom production domain (`https://oracle.devhub.forum`).

### Planned
- Dedicated RPC failover and WebSocket streaming for sub-second orderbook and position updates.
- Cross-margin portfolio PnL attribution combining PREDICT binary legs and Phoenix perpetual hedges.
- Decentralized oracle resolution adapters as PREDICT expands resolution modules.

---

## Limitations and Known Issues

- **Public Solana RPC Rate Limits:** Default deployments using `https://api.mainnet-beta.solana.com` may experience occasional latency spikes under heavy concurrent traffic; setting a dedicated Helius or QuickNode `SOLANA_RPC_URL` is recommended for high-throughput production use.
- **PREDICT Creator Resolution:** Binary market resolution on PREDICT pm-AMM is controlled by each market's creator authority without an on-chain dispute mechanism.
- **X Mention Polling Interval:** `oracle-worker` polls `@oracle_fun` mentions every 2 minutes to conserve X API v2 credits, so live tweet replies typically arrive within 1 to 2 minutes of posting.

---

## API and Developer Documentation

Full interactive documentation is hosted at https://oracle.devhub.forum/docs and https://oracle.devhub.forum/llms.txt. Key endpoints on `https://oracle-api-production-3361c714.up.railway.app`:

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/v1/markets` | List live Solana Mainnet PREDICT pm-AMM markets |
| `POST` | `/api/v1/markets/quote` | Exact pm-AMM quote with `L_eff` decay and 200 bps fee breakdown |
| `POST` | `/api/v1/markets/trade/prepare` | Build unsigned Mainnet swap transaction (`usdcToYes`, `usdcToNo`, `yesToUsdc`, `noToUsdc`) |
| `POST` | `/api/v1/markets/create/prepare` | Build unsigned Mainnet market creation transaction (Public or Private) |
| `POST` | `/api/v1/markets/liquidity/prepare` | Build unsigned Mainnet LP deposit transaction |
| `POST` | `/api/v1/markets/liquidity/withdraw/prepare` | Build unsigned Mainnet LP withdrawal (enforces creator-seed lock) |
| `POST` | `/api/v1/markets/redeem-pair/prepare` | Build unsigned 1:1 `YES + NO -> USDC` redemption transaction |
| `GET` | `/api/v1/perps/orderbook/:symbol` | Live Phoenix Perpetuals L2 orderbook snapshot |
| `POST` | `/api/v1/perps/deposit/prepare` | Build unsigned Phoenix Perps USDC margin deposit transaction |
| `POST` | `/api/v1/perps/order/prepare` | Build unsigned Phoenix Perps Market or Limit order transaction |
| `POST` | `/api/v1/x/poll-mentions` | Poll `@oracle_fun` mentions, execute bounded Mainnet commands, and post X replies |
| `POST` | `/api/v1/x/withdraw-to-owner` | Sweep USDC and excess SOL from a linked X Buying Key back to the verified owner wallet |
| `GET` | `/api/v1/portfolio/summary?wallet=<pubkey>` | Unified Mainnet balances, positions (Wallet + X Key), and reconciled transactions |
| `DELETE` | `/api/v1/agents/:id` | Permanently delete a revoked agent and its proposals/permissions |

---

## Contributing

Contributions are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) and abide by our [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md). Use the issue and pull request templates in `.github/` when reporting bugs or submitting changes.

---

## License

ORACLE is licensed under the **MIT License**. See [LICENSE](LICENSE) for full details.

---

## Contact and Community

- **Live App:** https://oracle.devhub.forum
- **Documentation:** https://oracle.devhub.forum/docs
- **GitHub:** https://github.com/OpeyemiMoses/oracle
- **X (Twitter):** [@oracle_fun](https://x.com/oracle_fun)
