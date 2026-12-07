# ORACLE — Protocol Capabilities Audit

**Verified Date:** 2026-12-07  
**Verification Method:** Live npm registry inspection, official documentation fetches, live Solana Devnet JSON-RPC queries, and live Phoenix REST API queries.

---

## 1. PREDICT pm-AMM (Prediction Markets)

**Official Docs:** https://predict-pm-amm.dev/  
**Hackathon Builder Kit:** https://predict-pm-amm.dev/hackathon.md  
**Agent SDK Reference:** https://predict-pm-amm.dev/llms.txt  
**Reference Devnet App:** https://pm-amm-devnet.vercel.app

### 1.1 Verified Package & Versions

| Package | Verified Version | License | Notes |
|---|---|---|---|
| `@pm-amm/sdk` | `0.2.0` (published 2026-09-24) | MIT | Exports `.`, `./math`, `./idl/pm_amm.json` |
| `@solana/web3.js` | `^1.98.4` (peer dep) | MIT | Must be a **single copy** across workspace (`PublicKey instanceof` check) |
| `@anchor-lang/core` | `^1.0.1` (peer dep) | Apache-2.0 | CJS package; in raw Node ESM use CJS or bundler (Next.js/tsup) |
| `@solana/spl-token` | `^0.4.14` (peer dep) | Apache-2.0 | Required for ATA creation & token balances |

### 1.2 Verified On-Chain Deployments (Live RPC Checked)

| Parameter | Devnet (Primary Hackathon Target) | Mainnet-Beta (Gated / Read-Only First) |
|---|---|---|
| **Program ID** | `GV1FMGHRYBjQLaghE5fnGuYCuCcpdt3GD5xEX3TwN16y` | `GV1FMGHRYBjQLaghE5fnGuYCuCcpdt3GD5xEX3TwN16y` |
| **On-Chain Status** | **Verified LIVE & Executable** (slot `530428683`, `BPFLoaderUpgradeab1e11111111111111111111111`, programData `4wBVEijk6s6F9NuYmTRxbMWPfAaFXRsNq54haAf88piF`) | Live per official docs (not authorized for execution in ORACLE v1) |
| **Collateral Mint** | `3WQ8hCqTNwjrh8WzE2XyoZoUrd1miPcwWfMkmFPUMEWZ` (`mUSDC`, 6 decimals, SPL Token `Tokenkeg...`, **Verified LIVE** at slot `530428684`) | `EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v` (Circle USDC, 6 decimals) |
| **Devnet Faucet** | `POST https://pm-amm-devnet.vercel.app/api/faucet` (`{"wallet":"<pubkey>"}`) → 1,000 mUSDC + devnet SOL drip (1/wallet/hr, CORS enabled) | N/A |

### 1.3 Verified Primitives & Capabilities

1. **Binary Markets:** `createMarket`, `swap` (`usdcToYes`, `usdcToNo`, `yesToUsdc`, `noToUsdc`, `yesToNo`, `noToYes`), `depositLiquidity`, `withdrawLiquidity`, `redeemPair`, `resolveMarket`, `claimWinnings`, `claimLpResiduals`, `accrue`.
2. **Custom-Seeded Binary Markets:** `initialPriceBps` between `100` (1%) and `9900` (99%).
3. **Multi-Outcome Groups:** `client.flows.createGroup` (2..32 legs), `resolveGroup`, `findClaimableLegs`, `claimAllGroupWinnings`.
4. **Binary Commitment Vaults:** `createVault`, `vaultCommit`, `launchVaultMarket`, `claimCommitter`, `refundCommit`.
5. **Multi-Outcome Commitment Vaults:** `createVaultGroup` (2..8 legs), `vaultCommitGroup`, `launchVaultGroupMarket`, `launchVaultGroupLeg`, `claimCommitterGroup`, `refundCommitGroup`.
6. **Bet Vault v2:** `createBetVault`, `betCommit`, `launchBetVault`, `resolveBetVault`, `settleBetVault`, `voidBetVault`, `claimBet`, `refundBet`.

### 1.4 Critical Implementation Gotchas (Verified from Official Docs)

- **Exact Quote Math:** Do NOT use `math.estimateSwapOutput` (it is fee-unaware and ignores time-decay accrual). Use the official `pm-amm-helpers.ts` (`marketState()` + `quoteSwap()` + `minOutput()`) which rescales reserves via `L_eff = L_0 * sqrt(T - t)` and includes the **2% swap fee** (200 bps on USDC leg, split 50% DAO / 50% creator; `yesToNo`/`noToYes` are free). Otherwise swaps fail with `SlippageExceeded (6007)`.
- **Units:** `send.*` takes **human** USDC (`50` = 50 mUSDC) EXCEPT `send.swap` and `send.redeemPair` which take **raw 6-dp micro-units** (`5_000_000` = 5 mUSDC). `ix.*` builders ALWAYS take raw units.
- **Required Token Accounts:** `ix.swap` requires **BOTH** the user's YES and NO ATAs to exist regardless of direction (otherwise `AccountNotInitialized 3012`). When building unsigned transactions via `ix.*`, always prepend `createAssociatedTokenAccountIdempotentInstruction` for both YES and NO mints + compute budget instructions.
- **Listing Markets:** Call `client.fetchAllMarkets(443)` (443 bytes = current account layout) to skip legacy accounts, and filter expired/resolved test markets explicitly. Batch reads with `fetchMarkets(client, pdas)` (`fetchMultiple`) to avoid devnet RPC 429 rate limits.
- **Constraints:** Market names 1..64 bytes; market duration >= 300s; vault commit window >= 60s. `market.winningSide`: `0` = unresolved, `1` = YES, `2` = NO.
- **Browser Polyfill:** Client bundles require `Buffer` polyfill.

### 1.5 Mandatory Protocol Risk Disclosures (Must Surface in UI)

Per official PREDICT documentation:
- **Centralized Resolution:** Market creator is the resolution authority (`resolveMarket`). There is no decentralized oracle, timelock, or on-chain dispute process.
- **Upgrade Authority:** Single-key upgrade authority on the program.
- **Audit Status:** No third-party security audit; mainnet is a trust-based proof of concept.
- **Multi-Outcome Drift:** Multi-outcome leg probabilities can drift from summing to 1 between trades.
- **ORACLE Policy:** Default and demonstrate on **Solana Devnet with mock USDC (`mUSDC`)**. Mainnet execution remains gated off.

---

## 2. Phoenix on Solana (Perpetuals — `phoenix.trade`)

**Official Docs:** https://docs.phoenix.trade/  
**Developer Guide:** https://www.phoenix.trade/learn/trade-perps-with-api  
**Public Repo:** https://github.com/Ellipsis-Labs/rise-public  
**CRITICAL EXCLUSION:** `phoenixperpsfunding.com` is an unrelated simulated trading-evaluation product and is **explicitly excluded**.

### 2.1 Verified Package & Versions

| Package | Verified Version | License | Notes |
|---|---|---|---|
| `@ellipsis-labs/rise` | `0.13.0` (published 2026-12-04) | MIT | Official TypeScript Rise SDK |
| Key dependencies of `@ellipsis-labs/rise` | `@solana/kit@^8.4.0`, `zod@4.6.7`, `xstate@^5.28.0`, `zustand@^5.0.12`, `fzstd@^0.1.1` | — | Declares `"engines": { "bun": ">=1.4.4" }` |

### 2.2 Verified Live Endpoints & Exchange State (Checked 2026-12-07)

| Endpoint | Verified Response |
|---|---|
| **REST Base URL** | `https://perp-api.phoenix.trade` |
| **WebSocket URL** | `wss://perp-api.phoenix.trade/v1/ws` |
| `GET /v1/view/exchange/status` | `{"active":true,"runningState":"active","gated":true,"withdrawalsAvailable":true}` |
| `GET /v1/view/exchange/keys` | `globalConfig`: `2zskx2iyCvb6Stg7RBZkt1f6MrF4dpYtMG3yMvKwqtUZ`, `canonicalMint`: `PhUsd11YkbjSaWjFncfAAmatntsjx3MgDR9B6g1ks3A`, `globalVault`: `csZXgw2G58hbiWc9ndxaxrQVYVvqdXgQzYLuznEzHJu` |
| `GET /v1/view/exchange` | **115 active perpetual markets** (crypto + equity/RWA perps, e.g., SOL, BTC, ETH, AAVE, LTC, COIN, SPY, CRWD, CRM, BABA) |
| `GET /v1/view/orderbook/SOL` | Live L2 bids/asks with slot (`478548883`) |
| **WebSocket Channels** | `orderbook`, `market`, `trades`, `candles`, `fundingRate`, `exchange`, `allMids` |

### 2.3 Verified Program IDs & Account Architecture

- **Phoenix Perps Core Program (Mainnet):** `EtrnLzgbS7nMMy5fbD42kXiUzGg8XQzJ972Xtk1cjWih`
- **Ember Margin/Vault Program (Mainnet):** `EMBERpYNE6ehWmXymZZS2skiFmCa9V5dp14e1iduM5qy`
- **Phoenix Spot CLOB (Legacy/Separate):** `PhoeNiXZ8ByJGLkxNfZRnkUfjvmuYqLR89jjFHGqdXY`
- **Account Model:** Wallet authority → PDA subaccounts (`portfolio_index`, `subaccount_index`) supporting Cross & Isolated margin, delegate position authorities, and USDC/SOL/cbBTC collateral (PnL/funding settled hourly in USDC).
- **Onboarding Gate (`"gated": true`):** Trading requires trader registration via either:
  - Referral activation (`POST /v1/referral/activate-tx`, user-signed), OR
  - Builder onboarding (`POST /v1/exchange/build-register-ixs` + `POST /v1/exchange/send-register-ixs`, requires builder fee-payer + backend onboarder signature).

### 2.4 Critical Compatibility & Network Findings

1. **SDK Isolation Required:** `@ellipsis-labs/rise@0.13.0` depends on `@solana/kit@^8.4.0` and `zod@4.6.7` (Zod v4) and targets Bun (`>=1.4.4`), whereas `@pm-amm/sdk@0.2.0` depends on `@solana/web3.js@^1.98.4` and `@anchor-lang/core@^1.0.1` (Web3.js v1). They **must live in separate workspace packages** (`packages/protocols/predict` vs `packages/protocols/perps`), and the Phoenix read-only integration (REST + WebSocket market data, orderbooks, candles, funding rates) should use a lightweight typed HTTP/WS client inside `packages/protocols/perps` without forcing `@solana/kit` or Bun into `apps/web`.
2. **Mainnet-Only & Gated Trading:** `perp-api.phoenix.trade` is Mainnet-Beta and currently reports `"gated": true`. No public Phoenix Perps devnet endpoint is exposed.
3. **ORACLE Policy for Perps:**
   - **Phase 1 / Hackathon Default:** Ship **LIVE Mainnet Read-Only** Phoenix Perps market data (115 markets, real-time L2 orderbooks, funding rates, trades, candles via REST + WebSocket) clearly labeled `LIVE · MAINNET READ-ONLY · TRADING GATED`.
   - **Execution Gate:** Do not enable mainnet order submission until trader onboarding/eligibility, `@ellipsis-labs/rise` Node/browser compatibility, and explicit mainnet security authorization are completed.

---

## 3. Solana Wallet & RPC Layer

- **Wallet Standard:** Use `@solana/wallet-adapter-react` + `@solana/wallet-adapter-base` (Wallet Standard auto-discovery for Phantom, Solflare, Backpack, etc.).
- **Optional Devnet Burner Wallet (Hackathon UX):** PREDICT's builder kit provides a devnet-only burner wallet (`localStorage` keypair auto-funded via `POST https://pm-amm-devnet.vercel.app/api/faucet` with 1,000 mUSDC + 0.02 SOL). If offered, it must be **strictly devnet-only**, clearly labeled `DEVNET BURNER WALLET — NO REAL VALUE`, and completely disabled on mainnet.
- **RPC Reliability:** Public `api.devnet.solana.com` aggressively rate-limits (`429`). Configure `SOLANA_RPC_URL` / `NEXT_PUBLIC_SOLANA_RPC_URL` via env vars, batch reads via `getMultipleAccountsInfo` / `fetchMultiple`, poll >= 15s, pause polling when tab is hidden, and implement exponential backoff with jitter + circuit breaker.
