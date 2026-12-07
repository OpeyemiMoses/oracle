# ORACLE: Solana Prediction Markets, Perpetuals, AI Intelligence & Bounded Agents

Built for the **Solana Perps and Prediction Markets Hackathon** (Main Track + PREDICT Spark Bounty).

| Resource | Live URL |
| :--- | :--- |
| **Live Web App** | https://oracle-web-production-3ab15170.up.railway.app |
| **Documentation Hub** | https://oracle-web-production-3ab15170.up.railway.app/docs |
| **AI / Judge Index** | https://oracle-web-production-3ab15170.up.railway.app/llms.txt |
| **Live API** | https://oracle-api-production-3361c714.up.railway.app |
| **Autonomous X Handle** | `@oracle_fun` |

---

## Why Solana?

ORACLE combines high-frequency prediction market UX, live perpetual orderbooks, autonomous AI agents, and social tweet execution in one unified workspace. This requires:

1. **Sub-second finality & sub-cent fees:** Micro-swipes (`1–5 mUSDC`), 1-tap Swipe Trade rounds, and autonomous agent ticks are economically viable only on Solana.
2. **Composable binary + perpetual liquidity:** Traders inspect live **Phoenix on Solana** perpetual CLOB orderbooks right next to **PREDICT pm-AMM** binary markets to size delta hedges and spot mispricing across venues.
3. **Real non-custodial + bounded delegation:** Every standard trade, LP deposit, Bet Vault duel, and market creation is signed directly by the user's Solana wallet (Phantom/Solflare), while autonomous X and agent flows use separate, AES-256-GCM encrypted, per-trade and daily-capped Devnet Buying Keys.

---

## Pinned On-Chain Contracts & Live Venues

| Protocol / Venue | Network | Address / Endpoint | Integration Depth |
| :--- | :--- | :--- | :--- |
| **PREDICT pm-AMM Program** | Solana Devnet | `GV1FMGHRYBjQLaghE5fnGuYCuCcpdt3GD5xEX3TwN16y` | Live 1,390+ markets, exact accrual + 2% fee quote math, Swap, LP Deposit, Create Market, Claim Winnings, Bet Vault v2 Duels |
| **PREDICT Collateral (`mUSDC`)** | Solana Devnet | `3WQ8hCqTNwjrh8WzE2XyoZoUrd1miPcwWfMkmFPUMEWZ` | 6-decimal SPL collateral token + balance reconciliation |
| **Phoenix Perpetuals** | Solana Mainnet (Read-Only) | `https://perp-api.phoenix.trade` | 115+ live perpetual markets, real-time L2 cumulative bid/ask depth charts, Perps x Prediction Hedge Bridge |

---

## 30-Second Judge Quick-Test Guide (No Wallet Required)

Judges can test ORACLE's core engines immediately without needing Devnet tokens:

1. **Live Markets + Perps Hedge Bridge:** Open `/markets`, click any BTC/SOL/ETH market, and inspect the live PREDICT pm-AMM quote alongside the **Phoenix Perps Hedge Calculator** (live mid-price, spread, % move to target, and exact perp hedge sizing).
2. **Live Phoenix Perpetuals & L2 Depth:** Open `/app/perps` and click `SOL`, `BTC`, or `ETH` to view real-time cumulative bid/ask depth curves from `perp-api.phoenix.trade`.
3. **Live Groq Agent Test Read:** Open `/app/agents` and click **Run Live Model Test Read** to trigger a real Groq + external evidence read returning `BUY_YES`, `BUY_NO`, or `HOLD` with edge bps and citations.
4. **60fps Fullscreen Arcade & Swipe Trade:** Open `/app/games` to play **Candle Hop**, **Line Rider**, **Swipe Trade** (Practice or Live Devnet Mode), **Lucky Draw**, and inspect live **PREDICT Bet Vault v2 Duels**.
5. **Flow-Style Docs & Index:** Open `/docs` and `/llms.txt`.

---

## Verified On-Chain Transactions (Solana Devnet Solscan Receipts)

> **Network Note:** All transactions below are live, verified **Solana Devnet** on-chain transactions (`?cluster=devnet`) executed through ORACLE against the pinned PREDICT pm-AMM program (`GV1FMGHRYBjQLaghE5fnGuYCuCcpdt3GD5xEX3TwN16y`).

| Network | Action | Market / Details | Solscan Receipt (Devnet) |
| :--- | :--- | :--- | :--- |
| **Solana Devnet** | `PREDICT_SWAP` (Buy YES) | `BTC > $56,000 on Dec 14 20:00 UTC` (Phantom wallet) | [`5zBKcvrW...vfFYbj4`](https://solscan.io/tx/5zBKcvrWYJG65gg33ZjFTabJmLMUQVBoiUkimjrsHwXokfYXvJdzeaVgn5cNS6Rr2cFbLYXCk86dZP2gyvfFYbj4?cluster=devnet) · [`2He2Qnbg...pUrkHSKQ3Sx`](https://solscan.io/tx/2He2Qnbgp6aHiS2cJTtMrtr89UXcyT6TZKk1swWQaVVuGmBoz6qm1r86PqgJCHpeJ39CYP8cUJWpypUrkHSKQ3Sx?cluster=devnet) |
| **Solana Devnet** | `PREDICT_SWAP` (Buy / Sell) | Additional live binary swap (`HLkumhYA...`) | [`4gEMg8ys...f7AmwL1H`](https://solscan.io/tx/4gEMg8yswRikAGuvuQMQiDGvXuLXGS4EmY39QUoF93K7cAKDu4HRUBxAsxfvVubwB63Jz5aWfkcPMBwwf7AmwL1H?cluster=devnet) |
| **Solana Devnet** | `PREDICT_SWAP` (Sell / Exit) | Position exit back to `mUSDC` (`MAX`) | [`4gYKbmGY...kfwXTgs`](https://solscan.io/tx/4gYKbmGYRHEATQ7abzvcfjK3DqDvwSmB1UPWKJQyrPAgMtGsb4EP8HeBddwcNc7UQty6u1NNV7wGko9mTKfwXTgs?cluster=devnet) |
| **Solana Devnet** | `PREDICT_CREATE_MARKET` | Permissionless binary market PDA creation (`/app/markets/create`) | [`5yxX3aTz...1kpEGAKkJ`](https://solscan.io/tx/5yxX3aTzvbZycaLLwJC4zsWRbgXcRtu6TUaPf2hykFjubQ6r4TGQVB2VxbvjNUvgqAtNkh4Efiqo9PV1kpEGAKkJ?cluster=devnet) |
| **Solana Devnet** | `PREDICT_ADD_LP` | pm-AMM liquidity pool deposit (`/app/earn`) | [`548j4Ksp...iYfbpzei`](https://solscan.io/tx/548j4Kspzv9hwu9MzqMVZo6KMqMvr7nmNeAWV3uno5LFkJ8XHLcfESBrRQv61p6Et9iCQbfkE2uU2vETiYfbpzei?cluster=devnet) |
| **Solana Devnet** | `PREDICT_REMOVE_LP` (Wallet) | On-chain LP share burn & seed withdrawal (`/app/earn`) | [`2t3af5X2...oLpB8cZ1`](https://solscan.io/tx/2t3af5X2Zm3AxZtptmvKg9iLhahRgcZKHr1vmpkkNsMXtRQkKrErjPcvPMtkvFwbf8EGkZV1t3JzsezboLpB8cZ1?cluster=devnet) · [`2UeQ8ruM...FZqgfhJs`](https://solscan.io/tx/2UeQ8ruMQvgPipYFA6ks3bTwibqorSE5bX3C8u3SawewMkWHTvphJftLP8rYwqpRVSqxsY8vS9pVS6JfFZqgfhJs?cluster=devnet) |
| **Solana Devnet** | `PREDICT_REMOVE_LP` (X Key) | Creator seed LP withdrawal from X-launched market (`SOL > $210 in 24h`) | [`3jRSogYi...f3noH85X`](https://solscan.io/tx/3jRSogYiecpZG9BZHf6tCKxyY2W5xT91GwNB8M2EsAWzVcAuj2JBycjN6eNPL8QFUTq1tqi6cedZevhRf3noH85X?cluster=devnet) |
| **Solana Devnet** | `PREDICT_REDEEM_PAIR` (Wallet) | 1:1 YES+NO pair redemption back to `mUSDC` (`/app`) | [`3isSFVrw...8igLmUM1f`](https://solscan.io/tx/3isSFVrwStHYohkJXbSvAX75ySGK89upaxkowtaPE6dipg5N7Ke5jiwdZDBcs25G5xpT1sBuuk9VZng8igLmUM1f?cluster=devnet) · [`4Ycmea1x...3XMZHpT6`](https://solscan.io/tx/4Ycmea1xZR4Fpzz3YejjrzKV7sFPZ6bP4f6DDmgQTnVHN6armPcSEXrpsP2N9jDgr2MNZHJwJKKH8o7x3XMZHpT6?cluster=devnet) |
| **Solana Devnet** | `PREDICT_REDEEM_PAIR` (X Key) | 1:1 YES+NO pair redemption via X Buying Key (`5.00 mUSDC`) | [`4DXi5AXo...Aqa5PwtR`](https://solscan.io/tx/4DXi5AXoc69j2ufKZRTsKrQLmdesAY8vbmu66FhnSLKLG6ddDoZrt1CiWKFTbVp3SbgfUUTwfb8Bd5seAqa5PwtR?cluster=devnet) |
| **Solana Devnet** | `PREDICT_SWAP` (Swipe Trade) | Live Devnet Swipe Trade execution (`/app/games`) | [`5oWYFMzH...i3GcWBGd`](https://solscan.io/tx/5oWYFMzHwgrn3Cf8JLhVw2CAFZTdZAAmaheuEUkQ7g64dLPdL8182JsWbwoDBdUcBaW6kqR6yKVcvsC6i3GcWBGd?cluster=devnet) · [`pdwyQhW9...ZGdrx3NH`](https://solscan.io/tx/pdwyQhW9MRR1M3KTJoWFUWpTjt8QFWj4AiV5s2utUy7XMaJ2rNG2RUQdNNMyeXP1d2LAE4PMkDyWC9yZGdrx3NH?cluster=devnet) |
| **Solana Devnet** | `X_AUTONOMOUS_SWAP` | Autonomous `@oracle_fun` tweet swap via capped Buying Key | [`2W8QQdcT...zCAfagr3`](https://solscan.io/tx/2W8QQdcTqAGEXz9D5y2WySVjUaa8Xh3gjEFB7DEnU6UPRTDeAzy1awtSFMeYXkBekwqYvy5nyePmnx7qzCAfagr3?cluster=devnet) |
| **Solana Devnet** | `X_AUTONOMOUS_CREATE_MARKET` | Autonomous `@oracle_fun` tweet market launch + 5 mUSDC seed LP | [`5ikyR9Zm...nc1Tt8dJ`](https://solscan.io/tx/5ikyR9ZmRgPV9oMBvAXWS8yNyuQSfFBPPVGbGXPiZAMJwgGiqA2xcGT7JLFrSmJ2VZhGsXtkZ7Ex6kLXnc1Tt8dJ?cluster=devnet) · [`5KTEgHER...TibXfGf4`](https://solscan.io/tx/5KTEgHERcffvNJEbC4HqKbRZvopyYpgZXGU9WMaqm6QP2DLfLbM5pXdNpQZgobv6ueJZ9DDxvH3iyCgNTibXfGf4?cluster=devnet) |
| **Solana Devnet + X.com** | `LIVE X.COM BUY + AUTO-REPLY` | Live tweet by `@yemigraffix` executed on Devnet + `@oracle_fun` reply ([View Reply on X](https://x.com/oracle_fun/status/2130061534575341619)) | [`3ohcStX7...Znfxd1P2`](https://solscan.io/tx/3ohcStX7n1bXotaUv1EoSiQcbdfH3CFucbJoDyiinML4uab9soa1auhmc3ukssPg1jmLg7LF5KR735FkZnfxd1P2?cluster=devnet) |
| **Solana Devnet + X.com** | `LIVE X.COM CREATE + AUTO-REPLY` | Live tweet by `@yemigraffix` launched `SOL > $210 in 24h` + `@oracle_fun` reply ([View Reply on X](https://x.com/oracle_fun/status/2130061532054602178)) | [`5Pgj1g5y...SXVzsjdQ`](https://solscan.io/tx/5Pgj1g5yQAJJQVEwCqAnCgrprW5UwytpRpG4ApKeKELgEqfQCkSWQttAfRf5SGqbf1HTijgxguU8Ju6hSXVzsjdQ?cluster=devnet) |

*(Connect any Solana Devnet wallet like Phantom or Solflare to execute live PREDICT swaps, LP deposits on `/app/earn`, permissionless market creation on `/app/markets/create`, Bet Vault duels, and wallet-bound `@oracle_fun` X trading on `/app/trade-from-x`.)*

---

## PREDICT Spark Bounty: Full Instruction Coverage

ORACLE wires the complete PREDICT pm-AMM lifecycle on Solana Devnet:

- **Market Discovery & Exact Quoting:** `GET /api/v1/markets`, `POST /api/v1/markets/quote` (exact time-decaying `L_eff` + 2% swap fee split).
- **Binary Swaps & Position Exits (YES/NO):** `POST /api/v1/markets/trade/prepare` supports all 4 pm-AMM swap directions (`usdcToYes`, `usdcToNo`, `yesToUsdc`, `noToUsdc`), verified live on Devnet for both buying and selling positions with live balance detection, 1-click `MAX` exit, auto-refreshing balances, and Solscan reconciliation (`POST /api/v1/transactions/reconcile`).
- **Multi-Leg Parlays:** `/app/parlay` combo builder across active Devnet markets.
- **Liquidity Provision (`/app/earn`):** `POST /api/v1/markets/liquidity/prepare` with live pool share calculation and honest fee-model disclosure (zero fabricated APY).
- **Permissionless Market Creation (`/app/markets/create` & `@oracle_fun`):** `POST /api/v1/markets/create/prepare` deploys a real binary PREDICT pm-AMM market PDA on Solana Devnet with its own `YES` and `NO` SPL token mints and `mUSDC` vault:
  - **Seed Liquidity & Starting Odds:** Creators choose initial `mUSDC` seed liquidity and starting `YES %` probability so traders can swap immediately.
  - **Creator Fee Share:** Every swap charges a `2%` fee split **50% protocol DAO / 50% creator wallet**.
  - **Public vs. Private (Link-Only) Markets:** Public markets appear across `/markets`, `/reels`, `/app/earn`, and `@oracle_fun` on X. Private markets can only be created from the dashboard (`/app/markets/create`), stay hidden from all public feeds and search, and are tradable only via their direct invite link (`/markets/<marketAddress>`).
  - **My Created Markets & Delete Guard:** Creators can view their created markets in the right-hand panel on `/app/markets/create` and delete a market only before any external user stakes or trades in it (`409 Conflict` once staked).
  - **Resolution Authority:** The creating wallet acts as manual resolution authority after expiry (`closeAt`), after which winning share holders claim `1.00 mUSDC` per winning share in `/app` Portfolio.
- **Claim Winnings (`/app`):** `POST /api/v1/markets/claim/prepare` directly from the Unified Portfolio positions table.
- **Bet Vault v2 On-Chain Duels (`/app/games`):** `GET /api/v1/bet-vaults`, `POST /api/v1/bet-vaults/create/prepare`, `POST /api/v1/bet-vaults/commit/prepare`.

---

## Production Architecture (3 Railway Services + Postgres + Redis)

```mermaid
flowchart LR
  User["Browser / Phantom / X (@oracle_fun)"] --> Web["oracle-web (Next.js 15)"]
  Web --> API["oracle-api (Fastify + Prisma)"]
  API --> PG[("Railway Postgres")]
  API --> Redis[("Railway Redis")]
  Worker["oracle-worker (tx-reconcile + strategy-runner + x-relay)"] --> PG
  Worker --> Redis
  Worker --> API
  API --> Predict["PREDICT pm-AMM (Solana Devnet)"]
  API --> Phoenix["Phoenix Perps API (Mainnet Read-Only)"]
  API --> Groq["Groq + Evidence Pipeline"]
  API --> XAPI["X API v2 + OAuth 2.0 (@oracle_fun)"]
```

### Monorepo Structure

- `apps/web`: Next.js 15 App Router frontend + dynamic `/api/og` X receipt cards + `/docs` + `/llms.txt` + PWA manifest
- `apps/api`: Fastify TypeScript API server (markets, perps, intelligence, agents, X relay, earn, bet vaults)
- `apps/worker`: Background worker running `tx-reconcile` (BullMQ), `strategy-runner` (5-min autonomous Groq evaluation + capped Devnet execution), and `x-relay` (2-min `@oracle_fun` mention sync)
- `packages/protocols/predict`: PREDICT pm-AMM SDK integration & exact quote math
- `packages/intelligence`: Groq research pipeline with SSRF & prompt-injection guards
- `packages/agents`: Deterministic risk policy engine
- `packages/games`: Server-seeded arcade session validation
- `packages/database`: Prisma schema & PostgreSQL client
- `packages/solana`, `packages/auth`, `packages/ui`, `packages/validation`, `packages/observability`, `packages/config`

---

## Local Development

```bash
pnpm install
cp .env.example .env
pnpm build
pnpm typecheck
pnpm test
```
