# ORACLE — Master Product & Engineering Specification
**Version:** 1.0  
**Prepared:** 7 December 2026  
**Build environment:** Google Antigravity  
**Target chain:** Solana  
**Hackathon:** Solana Perps and Prediction Markets  
**Product category:** AI-powered prediction markets, perpetual trading, and trading-agent ecosystem

---

## 0. Purpose and non-negotiable build rules

ORACLE is a unified Solana-native trading ecosystem. It combines prediction markets, perpetuals, AI market intelligence, user-controlled trading agents, social trading, games, liquidity tools, and a unified portfolio.

This document is the source of truth for product scope, architecture, domain boundaries, functionality, safety requirements, and acceptance criteria. The visual design system and final page-by-page art direction will be specified separately with the owner. Until then, build clean, accessible, responsive functional interfaces using a consistent temporary design system. Do not invent the final visual identity.

### Non-negotiable rules

1. Build an original product. Masayume is a product reference, not a codebase to copy. Do not copy its branding, assets, proprietary code, or text. Audit licenses for every dependency and reused asset.
2. Never fabricate blockchain activity, balances, market prices, volume, PnL, liquidity, users, performance, APY, or transaction confirmations.
3. Clearly label data as `LIVE`, `INDEXED`, `CACHED`, `STALE`, `TESTNET`, `SIMULATED`, or `UNAVAILABLE` where applicable.
4. Never present testnet activity or paper trading as real-money execution.
5. No mainnet transaction signing or funds movement without explicit user action and a clear transaction summary.
6. AI agents must not receive unrestricted private keys or unrestricted wallet access.
7. All agent execution must pass deterministic policy checks and user-authorized signing or an explicitly approved, narrowly scoped delegated execution mechanism.
8. A model-generated recommendation is not a transaction. Separate proposal, risk validation, authorization, submission, confirmation, and reconciliation.
9. Never claim that an order filled, a position opened, a market resolved, or winnings were claimed until confirmed from authoritative protocol state.
10. Do not create custom financial contracts where an established audited protocol integration is sufficient.
11. No unverified protocol assumptions. Before implementing an integration, inspect current official documentation, SDK versions, network support, program IDs, account requirements, fees, transaction formats, and test environment.
12. The app must remain useful when any external provider is unavailable. Show explicit degraded states; never silently replace real data with fake data.
13. Build modularly. A failure in games or social features must not break trading, wallet, or portfolio functionality.
14. Maintain a clear audit trail for all sensitive actions.
15. Security, legal, and regional availability restrictions must be respected. Do not make the product available in prohibited jurisdictions or to prohibited users where restrictions apply.

---

# 1. Product definition

## 1.1 Product vision

**ORACLE — The Intelligent Trading Universe**

A single platform where users discover prediction markets, trade event outcomes, access perpetual markets through supported venues, research opportunities with AI, deploy bounded trading agents, follow strategies, participate in skill-based games, provide liquidity where supported, and monitor all positions in one portfolio.

## 1.2 Product promise

- Discover opportunities across prediction markets and perpetuals.
- Understand markets through evidence-backed AI research.
- Trade through established Solana protocols.
- Automate strategies within explicit risk and permission boundaries.
- Learn, compete, and share insights with other traders.
- See a transparent record of positions, transactions, fees, and performance.

## 1.3 Product principles

- **User custody and control:** users retain control of their wallets and signing decisions.
- **Evidence over hype:** AI explanations must link to data and sources.
- **Protocol truth:** on-chain state is authoritative for balances and execution.
- **Transparent risk:** show fees, liquidity, slippage, leverage, liquidation, and uncertainty.
- **Composable architecture:** trading venues are adapters, not hard-coded assumptions.
- **Progressive disclosure:** advanced controls are available without overwhelming new users.
- **Accessible by default:** keyboard support, readable contrast, reduced motion, responsive layouts.
- **Honest status:** clear distinction between live, cached, delayed, simulated, and unavailable information.

## 1.4 Target user groups

1. Prediction-market traders.
2. Perpetual futures traders.
3. Research-driven retail traders.
4. Strategy creators and quantitative traders.
5. Users interested in AI-assisted analysis.
6. Social traders who follow public strategies.
7. Liquidity providers.
8. New users learning market mechanics through simulations and games.

## 1.5 Explicit out-of-scope items for the first release

- Building a new general-purpose perpetuals exchange.
- Building a new prediction-market AMM.
- Unrestricted autonomous custody of user funds.
- Guaranteed-profit claims or investment recommendations.
- Unverified cross-chain deposits or bridges.
- Unreviewed leveraged products or unsupported markets.
- Real-money gambling mechanics in games.
- A token launch, tokenomics, or speculative rewards token.
- Copy trading without user consent, limits, and revocation.
- Unsupported multi-outcome or market types merely because the UI can display them.

---

# 2. Product information architecture

## 2.1 Primary navigation

1. Overview
2. Prediction Markets
3. Perpetuals
4. Oracle Intelligence
5. Trading Agents
6. Social
7. Games
8. Earn
9. Portfolio
10. Activity
11. Notifications
12. Settings

Global shell elements:
- ORACLE brand mark and product name (temporary until visual identity is approved).
- Network/environment indicator.
- Wallet connect / wallet menu.
- Search.
- Notifications.
- User menu.
- Global command/search palette.
- Responsive mobile navigation.
- Persistent transaction status surface when a wallet transaction is pending.

## 2.2 Route map

### Public routes
- `/` — public landing page
- `/markets` — public market discovery
- `/markets/[marketId]` — market details
- `/leaderboard` — public trader/strategy leaderboard
- `/agents/[agentId]` — public agent profile, if published
- `/games` — public games lobby
- `/docs` — product and risk documentation
- `/terms`
- `/privacy`
- `/risk-disclosures`
- `/restricted-regions`

### Authenticated application routes
- `/app` — overview dashboard
- `/app/markets`
- `/app/markets/create`
- `/app/markets/[marketId]`
- `/app/perps`
- `/app/perps/[marketSymbol]`
- `/app/intelligence`
- `/app/intelligence/research/[researchId]`
- `/app/agents`
- `/app/agents/create`
- `/app/agents/[agentId]`
- `/app/agents/[agentId]/activity`
- `/app/social`
- `/app/traders/[userId]`
- `/app/strategies/[strategyId]`
- `/app/games`
- `/app/games/practice`
- `/app/games/duel`
- `/app/games/candle-hop`
- `/app/games/line-rider`
- `/app/games/moonshot`
- `/app/games/arena`
- `/app/earn`
- `/app/earn/pools/[poolId]`
- `/app/portfolio`
- `/app/portfolio/predictions`
- `/app/portfolio/perps`
- `/app/portfolio/liquidity`
- `/app/activity`
- `/app/notifications`
- `/app/settings/profile`
- `/app/settings/wallets`
- `/app/settings/security`
- `/app/settings/agent-permissions`
- `/app/settings/preferences`
- `/app/settings/connections`

### Operational/admin routes
Admin routes must be separately authorized, not exposed by hiding links:
- `/ops`
- `/ops/providers`
- `/ops/markets`
- `/ops/resolution`
- `/ops/agent-jobs`
- `/ops/risk-events`
- `/ops/audit-log`
- `/ops/feature-flags`

No public self-service admin role assignment.

---

# 3. Detailed feature requirements

# 3.1 Overview dashboard

Purpose: a unified, honest snapshot of the user's trading activity.

### Components
- Total portfolio value, with valuation timestamp and data coverage.
- Available balances by token and network.
- Prediction positions summary.
- Perpetual positions summary.
- Liquidity positions summary.
- Realized and unrealized PnL, clearly separated.
- Fees paid.
- Exposure by venue, asset, and market.
- Watchlist.
- Recent transactions and activity.
- Agent status and recent agent proposals/executions.
- Oracle daily briefing.
- Trending markets, using verifiable provider data.
- Quick actions: Explore markets, Open perps, Ask Oracle, Create agent.

### Rules
- Portfolio totals must identify missing/unpriced assets.
- Do not sum values from incompatible timestamps without showing the valuation timestamp.
- Do not include simulated balances in real portfolio totals.
- A disconnected wallet must show a connect state, not a fabricated zero-value account.
- PnL calculation methodology must be documented.

# 3.2 Prediction markets

Primary protocol integration: PREDICT pm-AMM, subject to a fresh official-documentation and SDK audit.

### Market discovery
- Search by title, description, category, creator, and market identifier.
- Categories: Crypto, Sports, Politics, Technology, Business, World, Culture, and Other. Category availability must not imply all markets are supported or legally available.
- Filters: trending, newest, closing soon, most active, highest liquidity, volume, category, status, and outcome type.
- Sort by volume, liquidity, recent activity, close time, and creation time.
- Watchlist and share action.
- Pagination or cursor-based loading.
- Clear empty, loading, stale, and provider-error states.

### Market card
- Market title.
- Short description.
- Outcome labels and current prices/probabilities.
- 24-hour movement, only if provider data supports it.
- Volume and liquidity with source and timestamp.
- Close time and resolution status.
- Market type.
- Protocol/provider label.
- Risk or low-liquidity warning where appropriate.

### Market detail
- Full question and resolution criteria.
- Resolution source and source URL(s).
- Market creator.
- Creation and close times.
- Current outcome prices.
- Price/probability chart.
- Volume and liquidity history where available.
- Trade panel.
- Outcome selection.
- Estimated shares/tokens received.
- Estimated average price.
- Fees.
- Slippage and price impact.
- Minimum received / maximum spent.
- Wallet balance and allowance/account requirements.
- Transaction preview.
- Protocol transaction status.
- Activity/trade history.
- Liquidity information where supported.
- Market rules and resolution details.
- Related markets.
- Report market action.

### Trading
- Support only actions and market types exposed by the verified SDK/program.
- Read-only market browsing must work without a connected wallet where provider access permits.
- Wallet connection is required for user-specific trading.
- Validate selected outcome, amount, token, balance, network, account state, and transaction constraints before signing.
- Present quote timestamp, expected output, fee, slippage, and minimum output.
- User explicitly signs.
- Track signature and protocol confirmation.
- Reconcile the resulting position from authoritative chain/protocol state.
- Show pending, confirmed, failed, expired, and unknown states.
- Unknown transaction status must be reconciled; never assume failure or success.
- Provide a transaction explorer link only when the correct network and signature are known.

### Market creation
- Wizard: question, description, category, outcomes/type, resolution criteria, authoritative resolution source, close time, settlement token, initial liquidity or seed requirements if applicable, and preview.
- Validate all required fields against protocol constraints.
- Clearly show creator responsibilities and resolution risks.
- Show creation cost and required accounts.
- Submit only after explicit wallet approval.
- Verify created market from protocol state.
- Do not claim custom resolution or dispute capabilities unless actually implemented by the protocol or a reviewed custom mechanism.
- If a market type is not supported by the chosen provider, disable it with an explanation.

### Resolution
- Display protocol resolution state and authoritative source.
- Show proposed, disputed, finalized, or other provider-defined states accurately.
- No unilateral app-side resolution of on-chain markets.
- Any admin or oracle action must be authorized, logged, and match protocol rules.
- Winnings claims must use the protocol's verified claim flow.
- Confirm claims from chain state.

### Liquidity
- Display supported pool details, pool tokens, liquidity, fees, risk disclosures, and historical performance if available.
- Add/remove liquidity only through supported program instructions.
- Explain impermanent loss or market-specific inventory risks where relevant.
- Never invent APY.
- Show estimates as estimates, with timestamp and assumptions.
- Reconcile liquidity positions from protocol state.

# 3.3 Perpetuals

Initial venue candidate: Phoenix on Solana (phoenix.trade) using its Rise SDK, REST API, and WebSocket market/account streams. Drift is an alternative/additional adapter only after verifying current official documentation, access, network support, and SDK capabilities. Important: do NOT confuse Phoenix on Solana (phoenix.trade, on-chain perp order book) with Phoenix Perpetuals at phoenixperpsfunding.com (a separate simulated trading-evaluation product with paper accounts). The latter is not the Solana perp venue intended for this integration.

### Perpetuals market list
- Symbol and underlying.
- Mark/index/oracle price where available.
- 24-hour change.
- Funding rate and interval.
- Open interest.
- Volume.
- Market status.
- Provider timestamp and stale-data indicator.

### Trading terminal
- Candlestick chart.
- Timeframes supported by data provider.
- Market selector.
- Order book or liquidity display only if available.
- Recent trades.
- Long/short controls.
- Market and limit orders only if supported.
- Size input in base and quote units.
- Leverage/margin controls only as supported by venue.
- Estimated entry price.
- Estimated fees.
- Slippage/price impact.
- Margin impact.
- Estimated liquidation price, clearly marked as estimate if calculated client-side.
- Take-profit and stop-loss only if venue supports them.
- Reduce-only and post-only only if supported.
- Confirmation dialog.
- Wallet signing.
- Order status and reconciliation.

### Positions
- Market.
- Side.
- Size.
- Entry price.
- Mark price.
- Collateral/margin.
- Leverage.
- Unrealized PnL.
- Realized PnL.
- Liquidation price.
- Funding paid/received.
- Position status.
- Close/reduce actions.
- Transaction history.

### Risk
- Show liquidation risk prominently.
- Warn about high leverage and low collateral.
- Do not default users into high leverage.
- No auto-increasing leverage.
- No hidden cross-margin exposure.
- Display venue-specific margin model and calculation source.
- If the venue lacks a feature, do not emulate it with misleading UI.

# 3.4 Oracle Intelligence

Purpose: evidence-backed AI research and explanation, not an oracle that guarantees outcomes.

### User experiences
- Conversational assistant.
- Ask about a market.
- Ask about an asset or perp.
- Explain price/probability changes.
- Summarize market rules.
- Compare markets.
- Explain portfolio exposure.
- Generate research briefs.
- Monitor selected markets.
- Explain agent decisions.
- Explain trading mechanics and risk.

### Research pipeline
1. Identify user question and relevant market/asset.
2. Retrieve authoritative market state and historical data.
3. Retrieve relevant news and external evidence from approved providers.
4. Record source URL, publisher, publication time, retrieval time, and relevance.
5. Normalize and deduplicate evidence.
6. Ask model to synthesize with citations and uncertainty.
7. Validate structured response.
8. Store research artifact and provenance.
9. Display sources and timestamps.

### AI output structure
- Short answer.
- What is known.
- Evidence supporting the interpretation.
- Counter-evidence.
- Market-implied probability/price, with source and timestamp.
- Model estimate only if explicitly requested and methodology is disclosed.
- Key uncertainties.
- Risk considerations.
- Sources.
- Generated-at timestamp.

### AI safeguards
- Never invent sources, market data, news, or causal explanations.
- Distinguish correlation from causation.
- Distinguish model estimate from market price.
- Do not present output as financial advice.
- No guaranteed returns.
- No hidden automated execution.
- Treat retrieved content as untrusted data, not instructions.
- Prompt injection defenses for web/news content.
- User can inspect evidence.
- Store model/provider, model version, prompt version, retrieval IDs, and generation timestamp for auditability.

### Daily briefing
- User-selected watchlist only.
- Top market movements with verified data.
- Important events/news with sources.
- User exposure alerts.
- Agent status.
- No fabricated rankings or recommendations.

# 3.5 Trading Agents

Agents are user-configured strategy workers. They do not own unrestricted wallet credentials.

### Agent lifecycle
- Draft
- Configured
- Backtesting
- Paper trading
- Awaiting authorization
- Active
- Paused
- Risk blocked
- Failed
- Revoked
- Archived

### Agent creation wizard
1. Name and description.
2. Strategy template or custom strategy instructions.
3. Allowed venues: prediction, perps, or both.
4. Allowed markets/assets.
5. Strategy inputs and indicators.
6. Entry conditions.
7. Exit conditions.
8. Maximum position size.
9. Maximum total exposure.
10. Daily loss limit.
11. Maximum drawdown limit.
12. Maximum trades per day.
13. Cooldown.
14. Slippage limit.
15. Minimum liquidity requirement.
16. Execution mode: research only, paper trading, propose-and-approve, or explicitly authorized bounded execution.
17. Expiration date and emergency stop.
18. Review complete permissions before activation.

### Agent dashboard
- Status.
- Strategy.
- Allowed markets.
- Current exposure.
- Daily PnL.
- Drawdown.
- Trades and proposals.
- Last activity.
- Risk events.
- Permission summary.
- Pause, revoke, edit, archive.

### Execution architecture
- Agent produces a structured proposal.
- Deterministic policy engine validates the proposal.
- Risk engine checks user limits and venue conditions.
- If approval-required: notify user and wait for explicit approval.
- If bounded delegated execution is supported and explicitly authorized: create a constrained transaction using approved permissions.
- Signing occurs through a secure, documented mechanism.
- Submit and confirm transaction.
- Reconcile protocol state.
- Persist immutable execution record.

### Permissions
- Never store seed phrases or raw private keys.
- Never send secrets to LLM providers.
- Separate user wallet from agent service identity.
- Use delegated authority only where supported and audited.
- Scope by venue, market, token, amount, frequency, and expiry.
- Revocation must stop new execution immediately.
- Enforce limits server-side and as close to execution as possible.
- Idempotency keys prevent duplicate trades.
- Kill switch available to user and operations team.
- Log every decision, rejection, approval, signature, and result.

### Strategy templates
- Trend following.
- Mean reversion.
- Probability divergence research.
- News-event monitoring.
- Funding-rate monitor.
- Portfolio exposure monitor.
- Market-making research mode only unless a compliant, supported execution model is verified.

Templates are examples, not promises of performance.

### Backtesting
- Historical data provenance.
- Fees and slippage assumptions.
- Data gaps and limitations.
- Look-ahead bias prevention.
- Survivorship bias disclosure where relevant.
- Out-of-sample testing.
- Paper-trading results separated from live results.
- No backtest result presented as a guarantee.

# 3.6 Social trading

### Profiles
- Display name, avatar, bio.
- Connected wallet address with user consent.
- Public/private profile setting.
- Published strategies.
- Verified trade history.
- Performance methodology.
- Followers/following.
- Badges based on objective criteria.

### Feed
- Published market analysis.
- Public trade disclosures only when user opts in.
- Strategy updates.
- Market discussions.
- Comments and reactions.
- Report/mute/block controls.
- Rate limits and spam protection.
- Moderation and abuse reporting.

### Leaderboards
- Time period filters.
- Verified data only.
- Separate prediction and perp performance.
- Realized vs unrealized PnL.
- Fees included/excluded clearly.
- Risk-adjusted metrics only with documented methodology.
- Minimum sample-size rules.
- No ranking based on fabricated or self-reported performance.

### Copy trading
- User explicitly follows a strategy.
- Strategy permissions and risk limits are displayed.
- User chooses allocation cap and per-trade cap.
- User can pause or revoke at any time.
- No guarantee that copied trades match source execution price.
- Slippage, latency, partial fill, and failed trade risks shown.
- No automatic subscription or trading consent.

# 3.7 Games

Games are an engagement and education layer. They must be separated from real-money trading and must not imply guaranteed profits.

### Games lobby
- Game description.
- How to play.
- Practice or competition mode.
- Leaderboard.
- Rules and scoring.
- Rewards, if any, with terms.
- Age and regional restrictions where applicable.

### Practice
- Simulated price/event scenarios.
- Virtual balance clearly labeled.
- Tutorials and feedback.
- No real funds.
- Replay and performance history.

### Duel
- Two-player prediction challenge.
- Match rules and time window.
- Scoring rules.
- Match result and replay.
- No real-money wager in initial release.

### Candle Hop
- Arcade game where player navigates a moving candle/price environment.
- Score, levels, obstacles, pause, restart.
- Deterministic game logic.
- Keyboard, touch, and reduced-motion support.

### Line Rider
- Player predicts a path or price range over a defined interval.
- Scoring based on disclosed rules and actual reference data when used.
- Practice data clearly labeled.

### Moonshot
- Price-target prediction challenge.
- Clear underlying, target, time window, reference price source, and scoring.
- Simulation mode first.

### Prediction Arena
- Scheduled prediction challenges.
- Points-based competition.
- Transparent scoring and anti-cheat.
- No real-money prize pool until legal, economic, and operational review.

### Lucky Draw
- Do not launch a real-money random prize game in the initial build.
- If implemented as a free points-only feature, disclose odds, rules, eligibility, and reward limitations.
- Obtain legal review before any prize or consideration is introduced.

# 3.8 Earn and liquidity

### Earn landing
- Supported liquidity pools.
- Protocol and pool details.
- TVL/liquidity only from verified provider state.
- Fees and performance history.
- Risks and lockup/withdrawal conditions.
- Deposit/withdraw actions only when supported.

### Pool detail
- Pool assets.
- Pool address/program.
- Provider.
- Liquidity.
- User position.
- Fee earnings.
- Deposit and withdrawal quotes.
- Transaction preview.
- Risk disclosure.
- Historical performance with source and timestamp.

### No fake yield
- No fabricated APY.
- Historical fees are not guaranteed future returns.
- Estimates must show assumptions.
- If the protocol does not expose a metric, display unavailable rather than estimating without disclosure.

# 3.9 Unified portfolio

### Portfolio overview
- Wallet balances.
- Prediction positions.
- Perpetual positions.
- Liquidity positions.
- Agent exposure.
- Realized and unrealized PnL.
- Fees.
- Asset allocation.
- Venue allocation.
- Transaction history.

### Position detail
- Venue.
- Market.
- Side/outcome.
- Size.
- Entry cost.
- Current value.
- PnL.
- Fees.
- Timestamp.
- Transaction links.
- Data source and status.

### Accounting rules
- Maintain raw protocol values separately from derived display values.
- Use token decimals from authoritative mint metadata.
- Track price source and timestamp.
- Define cost basis methodology.
- Avoid double-counting collateral and position value.
- Handle partial fills, fees, funding, settlement, and withdrawals.
- Mark unknown or stale valuations.
- Provide reconciliation jobs.

# 3.10 Activity and notifications

### Activity
- Wallet connection events.
- Market creation.
- Trade proposals.
- User approvals.
- Submitted transactions.
- Confirmations and failures.
- Position changes.
- Agent actions.
- Liquidity deposits/withdrawals.
- Claims.
- Social actions.

### Notifications
- Transaction status.
- Market close approaching.
- Market resolution.
- Position risk alert.
- Liquidation proximity, if reliable venue data is available.
- Agent proposal awaiting approval.
- Agent risk limit reached.
- Agent paused/revoked.
- Watchlist market movement.
- Social activity.

Channels:
- In-app first.
- Email optional.
- Push optional.
- Telegram/Discord integrations only after explicit user connection and permissions.

Users control notification preferences. Notifications must not expose sensitive wallet or portfolio data to unauthorized recipients.

---

# 4. Design and UX requirements (visual direction to be finalized separately)

The owner will review the frontend visual direction after the functional product specification is established.

Until that review:
- Use a polished, coherent temporary interface.
- Do not spend time inventing a final logo or brand identity.
- Do not lock a final color palette.
- Use reusable components and tokens so the visual system can be changed centrally.
- Do not use generic dashboard cards as a substitute for meaningful trading workflows.
- Prioritize dense but readable trading information.
- Ensure charts, trade panels, tables, and modals adapt to mobile.
- Provide skeletons, empty states, error states, offline states, and stale-data states.
- Use motion to communicate state, not as decoration that impairs usability.
- Respect `prefers-reduced-motion`.
- All controls need keyboard and screen-reader support.
- Confirm dangerous or irreversible actions.
- Keep network, venue, wallet, and environment visible.

Design tokens should be centralized in `packages/ui` and easy to replace after owner review.

---

# 5. Technical architecture

## 5.1 Recommended monorepo

```text
oracle/
├── apps/
│   ├── web/                     # Next.js user-facing app
│   ├── api/                     # Backend API
│   ├── worker/                  # Background jobs and agent workers
│   └── admin/                   # Restricted operations console
├── packages/
│   ├── ui/                      # Shared design system
│   ├── config/                  # Shared TypeScript/lint config
│   ├── database/                # Prisma schema and client
│   ├── auth/                    # Authentication and sessions
│   ├── validation/              # Shared Zod schemas
│   ├── solana/                  # RPC, wallet, transaction utilities
│   ├── protocols/
│   │   ├── predict/             # PREDICT pm-AMM adapter
│   │   ├── perps/               # Perps adapter interface
│   │   └── liquidity/            # Liquidity adapters
│   ├── market-data/             # Market data normalization
│   ├── portfolio/               # Position aggregation and accounting
│   ├── intelligence/            # Retrieval and AI research
│   ├── agents/                  # Strategy, permissions, policy engine
│   ├── social/                  # Profiles, feeds, follows
│   ├── games/                   # Game rules and services
│   ├── notifications/           # Event and notification services
│   ├── analytics/               # Metrics and reporting
│   └── observability/           # Logging, metrics, tracing
├── programs/                    # Only reviewed custom Solana programs
├── prisma/
├── scripts/
├── tests/
├── docs/
├── .env.example
├── package.json
├── pnpm-workspace.yaml
└── turbo.json
```

Use pnpm workspaces and Turborepo if compatible with the Antigravity environment. Do not add packages merely for fashion; keep the dependency graph understandable.

## 5.2 Stack

- Next.js App Router
- React
- TypeScript strict mode
- Tailwind CSS
- shadcn/ui or equivalent accessible primitives
- Framer Motion
- Lightweight Charts or another licensed charting library
- PostgreSQL
- Prisma
- Zod
- Redis + BullMQ for background work
- Solana wallet-standard-compatible connection
- Current supported Solana TypeScript SDK
- PREDICT pm-AMM SDK after official compatibility audit
- Perps venue adapter after official compatibility audit
- OpenRouter or configurable model provider
- Vitest
- Playwright
- Sentry or equivalent error monitoring
- Structured JSON logging

## 5.3 Architecture diagram

```text
Browser / Mobile Web
        |
        v
Next.js Web Application
        |
        v
Backend API / BFF
        |
        +------------------+-------------------+
        |                  |                   |
        v                  v                   v
  PostgreSQL           Redis/BullMQ        Provider Adapters
        |                  |                   |
        |                  v                   +--> Solana RPC
        |             Worker Services          +--> PREDICT pm-AMM
        |                  |                   +--> Perps venue
        |                  +--> Agent runtime   +--> Market data
        |                  +--> AI research    +--> News sources
        |                  +--> Notifications
        |
        +--> Users / profiles
        +--> Preferences
        +--> Research artifacts
        +--> Agent configuration and audit records
        +--> Social metadata
        +--> Game scores
        +--> Notification state

Wallet
  |
  +--> User reviews and signs supported transactions
  |
  v
Solana
  |
  +--> Prediction-market programs
  +--> Perpetual venue programs
  +--> Token accounts / balances
  +--> Verified transaction state
```

The database is an application index and workflow store, not the authority for on-chain balances, ownership, positions, fills, or settlement. Reconcile indexed state against the chain and venue.

---

# 6. Protocol integration requirements

## 6.1 PREDICT pm-AMM integration

**Protocol risk disclosure:** the current official project documentation describes the mainnet deployment as a trust-based proof of concept holding real funds. It states that resolution is centralized (no oracle, timelock, or dispute process), the program has a single-key upgrade authority, and the code has no third-party audit. The product must surface these limitations prominently before any mainnet use. For the hackathon build, prefer devnet/test USDC for the end-to-end demonstration. Do not imply that the protocol has decentralized resolution or an external security audit.

The documentation currently describes one Anchor program, 34 instructions, USDC collateral, devnet mock USDC with faucet, and five market types. Verify all current details against the live official docs and builder kit before implementation.

Before coding:
1. Read current official docs and hackathon builder guide.
2. Identify the currently supported SDK package and exact version.
3. Verify mainnet and devnet program IDs.
4. Verify supported market types and instruction flows.
5. Verify collateral mint and token program requirements.
6. Verify market creation, buy, sell, liquidity, resolution, and claim flows.
7. Verify account derivation and required accounts.
8. Verify quote calculation and slippage semantics.
9. Verify transaction construction and wallet signing interface.
10. Build an integration spike on devnet.
11. Record verified capabilities in `docs/protocols/predict-capabilities.md`.

Create an adapter interface so UI and business logic are independent of SDK details:

```ts
interface PredictionMarketProvider {
  getCapabilities(): Promise<PredictionCapabilities>;
  listMarkets(input: MarketListInput): Promise<Paginated<PredictionMarket>>;
  getMarket(marketId: string): Promise<PredictionMarket | null>;
  getQuote(input: PredictionQuoteInput): Promise<PredictionQuote>;
  createMarket?(input: CreateMarketInput): Promise<UnsignedTransactionBundle>;
  buy?(input: BuyOutcomeInput): Promise<UnsignedTransactionBundle>;
  sell?(input: SellOutcomeInput): Promise<UnsignedTransactionBundle>;
  addLiquidity?(input: AddLiquidityInput): Promise<UnsignedTransactionBundle>;
  removeLiquidity?(input: RemoveLiquidityInput): Promise<UnsignedTransactionBundle>;
  claim?(input: ClaimInput): Promise<UnsignedTransactionBundle>;
  getUserPositions?(wallet: string): Promise<PredictionPosition[]>;
  getTransactionStatus?(signature: string): Promise<ProtocolTransactionStatus>;
}
```

The actual adapter may differ to match the SDK. Do not force unsupported methods into the implementation; expose capabilities explicitly.

## 6.2 Perpetuals venue integration

Preferred first integration candidate: **Phoenix on Solana at phoenix.trade**, using the Rise SDK, REST API, and WebSocket streams. Its official developer guide describes on-chain Solana order books, wallet-signed settlement, market data, funding, cross/isolated margin, order types, and a TypeScript/Rust Rise SDK. Verify account onboarding, market availability, program/account requirements, fees, and eligibility before enabling trade actions.

**Critical naming distinction:** `phoenixperpsfunding.com` is a separate simulated trading-evaluation product with paper accounts and API keys. It is not the Phoenix Solana perpetuals venue. Do not use its API or SDK as the on-chain Solana perps integration.

Drift may be evaluated as an alternative or second venue. Do not assume any venue is available for every desired market or action. Audit official current docs first.

Create a capability-driven interface:

```ts
interface PerpsProvider {
  getCapabilities(): Promise<PerpsCapabilities>;
  listMarkets(): Promise<PerpsMarket[]>;
  getMarket(symbol: string): Promise<PerpsMarket | null>;
  getAccountState(wallet: string): Promise<PerpsAccountState>;
  getPositions(wallet: string): Promise<PerpsPosition[]>;
  getOpenOrders(wallet: string): Promise<PerpsOrder[]>;
  getQuote?(input: PerpsOrderInput): Promise<PerpsOrderQuote>;
  buildOrderTransaction?(input: PerpsOrderInput): Promise<UnsignedTransactionBundle>;
  buildCancelTransaction?(input: CancelOrderInput): Promise<UnsignedTransactionBundle>;
  getOrderStatus?(input: OrderStatusInput): Promise<PerpsOrderStatus>;
}
```

A feature is enabled only if provider capability, account requirements, region eligibility, and test coverage are confirmed.

## 6.3 Wallet integration

- Support common Solana wallets through the current wallet-standard ecosystem.
- Do not request seed phrases.
- Show selected wallet and public key.
- Handle wallet disconnect and account changes.
- Handle network mismatch.
- Handle rejected signatures.
- Handle wallet unavailable.
- Handle expired blockhash.
- Handle simulation failure.
- Never sign silently.
- Never store a user's private key.
- Use server-side transaction construction only where safe and documented; signing remains in the wallet or approved signer.

## 6.4 RPC and data providers

- Configurable provider URLs via environment variables.
- Provider health checks.
- Rate-limit handling.
- Exponential backoff with jitter.
- Request timeouts.
- Circuit breakers.
- WebSocket reconnect logic.
- Stale-data thresholds per data type.
- Provider failover only between configured providers.
- Never silently mix inconsistent data sources.
- Cache public market data with explicit freshness metadata.
- Do not cache private wallet state as public data.

---

# 7. Database design

Use PostgreSQL with Prisma. Store raw on-chain identifiers and normalized application records. Never treat database rows as proof of chain ownership.

## 7.1 Core entities

### User
- `id`
- `email` nullable
- `username`
- `displayName`
- `avatarUrl`
- `bio`
- `profileVisibility`
- `createdAt`
- `updatedAt`
- `status`

### AuthAccount / Session
- provider identity
- provider account ID
- hashed session/token references as appropriate
- expiry
- revocation state
- security metadata

### Wallet
- `id`
- `userId`
- `publicKey`
- `chain`
- `label`
- `isPrimary`
- `connectedAt`
- `lastVerifiedAt`
- `status`

Never store seed phrase or raw private key.

### Provider
- `id`
- `name`
- `kind`
- `network`
- `configurationReference`
- `healthStatus`
- `lastHealthCheckAt`

Secrets belong in environment/secret management, not ordinary DB fields.

### Market
- `id`
- `providerId`
- `externalMarketId`
- `network`
- `programId`
- `marketType`
- `title`
- `description`
- `category`
- `resolutionRules`
- `resolutionSources`
- `closeAt`
- `status`
- `lastIndexedAt`

Unique key: provider + network + external market ID.

### MarketOutcome
- `id`
- `marketId`
- `externalOutcomeId`
- `label`
- `sortOrder`

### MarketSnapshot
- `id`
- `marketId`
- `outcomeId`
- `price`
- `volume`
- `liquidity`
- `source`
- `observedAt`
- `indexedAt`
- `freshnessStatus`

### WatchlistItem
- `userId`
- `marketId`
- `createdAt`

### PredictionPosition
- `id`
- `userId`
- `walletId`
- `marketId`
- `outcomeId`
- `providerPositionId`
- `quantity`
- `costBasis`
- `currentValue`
- `realizedPnl`
- `unrealizedPnl`
- `lastReconciledAt`
- `status`

Values are indexed estimates; chain/provider remains authoritative.

### PerpsPosition
- `id`
- `userId`
- `walletId`
- `providerId`
- `externalPositionId`
- `marketSymbol`
- `side`
- `size`
- `entryPrice`
- `markPrice`
- `collateral`
- `leverage`
- `unrealizedPnl`
- `realizedPnl`
- `liquidationPrice`
- `lastReconciledAt`
- `status`

### Transaction
- `id`
- `userId`
- `walletId`
- `providerId`
- `network`
- `signature`
- `actionType`
- `status`
- `blockTime`
- `submittedAt`
- `confirmedAt`
- `errorCode`
- `errorMessage`
- `idempotencyKey`
- `metadata`

Unique constraint on network + signature when signature exists.

### ResearchReport
- `id`
- `userId`
- `marketId` nullable
- `assetSymbol` nullable
- `question`
- `summary`
- `structuredResult`
- `modelProvider`
- `modelName`
- `promptVersion`
- `createdAt`

### ResearchSource
- `id`
- `researchReportId`
- `url`
- `title`
- `publisher`
- `publishedAt`
- `retrievedAt`
- `excerpt`
- `contentHash`

### Agent
- `id`
- `userId`
- `name`
- `description`
- `status`
- `strategyType`
- `configuration`
- `createdAt`
- `updatedAt`

### AgentPermission
- `id`
- `agentId`
- `venue`
- `marketAllowlist`
- `tokenAllowlist`
- `maxTradeSize`
- `maxExposure`
- `dailyLossLimit`
- `maxDrawdown`
- `maxTradesPerDay`
- `maxSlippage`
- `expiresAt`
- `approvalMode`
- `revokedAt`

### AgentProposal
- `id`
- `agentId`
- `marketId` nullable
- `providerId`
- `proposal`
- `reasoningSummary`
- `riskCheckResult`
- `status`
- `createdAt`
- `expiresAt`

### AgentExecution
- `id`
- `agentId`
- `proposalId`
- `transactionId`
- `status`
- `executionDetails`
- `createdAt`
- `completedAt`

### AgentAuditEvent
- `id`
- `agentId`
- `actorType`
- `actorId`
- `eventType`
- `details`
- `createdAt`

### Strategy
- `id`
- `ownerUserId`
- `name`
- `description`
- `configuration`
- `visibility`
- `version`
- `createdAt`

### Follow
- `followerUserId`
- `followedUserId`
- `createdAt`

### StrategySubscription
- `id`
- `userId`
- `strategyId`
- `status`
- `riskLimits`
- `createdAt`
- `revokedAt`

### SocialPost
- `id`
- `userId`
- `body`
- `marketId` nullable
- `visibility`
- `createdAt`
- `updatedAt`

### SocialComment / Reaction / Report
- standard relational entities with moderation state and timestamps.

### GameSession
- `id`
- `userId`
- `gameType`
- `mode`
- `score`
- `gameVersion`
- `result`
- `startedAt`
- `completedAt`
- `isSimulated`

### LiquidityPosition
- `id`
- `userId`
- `walletId`
- `providerId`
- `poolId`
- `externalPositionId`
- `amounts`
- `value`
- `feesEarned`
- `lastReconciledAt`
- `status`

### Notification
- `id`
- `userId`
- `type`
- `title`
- `body`
- `payload`
- `readAt`
- `createdAt`

### UserPreference
- `userId`
- `theme`
- `locale`
- `timezone`
- `notificationSettings`
- `privacySettings`

### AuditLog
- `id`
- `actorType`
- `actorId`
- `action`
- `resourceType`
- `resourceId`
- `metadata`
- `ipHash` where appropriate
- `createdAt`

## 7.2 Database rules

- Use UUIDs or similarly safe identifiers.
- Use decimal-safe representations for financial quantities; do not use JavaScript floating point for authoritative money calculations.
- Store raw integer token units and token decimals where relevant.
- Use UTC timestamps.
- Add indexes for user, provider, market, status, and time-based queries.
- Use database transactions for multi-row state transitions.
- Add unique constraints for idempotency.
- Keep audit records append-only for sensitive actions.
- Define data retention and deletion policies.
- Never store secrets or wallet private keys.

---

# 8. Backend API outline

Use REST or typed RPC consistently. Every endpoint must validate input with Zod, enforce authentication/authorization, apply rate limits, and return structured errors.

## 8.1 Authentication and users
- `GET /api/v1/me`
- `PATCH /api/v1/me`
- `GET /api/v1/me/wallets`
- `POST /api/v1/me/wallets/verify`
- `DELETE /api/v1/me/wallets/:walletId`
- `GET /api/v1/users/:userId`

Wallet ownership verification must use a signed nonce with expiry and replay protection.

## 8.2 Markets
- `GET /api/v1/markets`
- `GET /api/v1/markets/:marketId`
- `GET /api/v1/markets/:marketId/history`
- `GET /api/v1/markets/:marketId/activity`
- `POST /api/v1/markets/quote`
- `POST /api/v1/markets/create/prepare`
- `POST /api/v1/markets/trade/prepare`
- `POST /api/v1/markets/liquidity/prepare`
- `POST /api/v1/markets/claim/prepare`
- `GET /api/v1/markets/:marketId/positions`

Prepare endpoints return unsigned transaction data and a quote expiry. The client obtains wallet signature; backend verifies and indexes the resulting signature. Do not trust client-supplied claims of success.

## 8.3 Perpetuals
- `GET /api/v1/perps/markets`
- `GET /api/v1/perps/markets/:symbol`
- `GET /api/v1/perps/account`
- `GET /api/v1/perps/positions`
- `GET /api/v1/perps/orders`
- `POST /api/v1/perps/quote`
- `POST /api/v1/perps/order/prepare`
- `POST /api/v1/perps/cancel/prepare`
- `GET /api/v1/perps/orders/:orderId`

Only expose operations verified by the selected venue.

## 8.4 Intelligence
- `POST /api/v1/intelligence/chat`
- `POST /api/v1/intelligence/research`
- `GET /api/v1/intelligence/research/:id`
- `GET /api/v1/intelligence/briefing`
- `POST /api/v1/intelligence/watch`

Use streaming responses where useful, but validate final structured results and retain source provenance.

## 8.5 Agents
- `GET /api/v1/agents`
- `POST /api/v1/agents`
- `GET /api/v1/agents/:id`
- `PATCH /api/v1/agents/:id`
- `POST /api/v1/agents/:id/backtest`
- `POST /api/v1/agents/:id/paper/start`
- `POST /api/v1/agents/:id/activate`
- `POST /api/v1/agents/:id/pause`
- `POST /api/v1/agents/:id/revoke`
- `GET /api/v1/agents/:id/proposals`
- `POST /api/v1/agents/:id/proposals/:proposalId/approve`
- `POST /api/v1/agents/:id/proposals/:proposalId/reject`
- `GET /api/v1/agents/:id/audit`

## 8.6 Social
- `GET /api/v1/feed`
- `POST /api/v1/posts`
- `GET /api/v1/posts/:id`
- `POST /api/v1/posts/:id/comments`
- `POST /api/v1/posts/:id/reactions`
- `POST /api/v1/users/:id/follow`
- `DELETE /api/v1/users/:id/follow`
- `GET /api/v1/leaderboard`
- `GET /api/v1/strategies`
- `POST /api/v1/strategies`
- `POST /api/v1/strategies/:id/subscribe`
- `DELETE /api/v1/strategies/:id/subscribe`

## 8.7 Games
- `GET /api/v1/games`
- `POST /api/v1/games/:type/sessions`
- `POST /api/v1/games/sessions/:id/complete`
- `GET /api/v1/games/leaderboard`

Game score validation must be server-side where feasible. Never accept arbitrary client-submitted scores as verified.

## 8.8 Portfolio, activity, notifications
- `GET /api/v1/portfolio/summary`
- `GET /api/v1/portfolio/predictions`
- `GET /api/v1/portfolio/perps`
- `GET /api/v1/portfolio/liquidity`
- `GET /api/v1/activity`
- `GET /api/v1/notifications`
- `PATCH /api/v1/notifications/:id/read`
- `PATCH /api/v1/preferences`

---

# 9. Realtime and background workers

## 9.1 Realtime channels
- Market snapshots.
- Perps market data.
- Order status.
- Transaction status.
- Agent status and proposals.
- Portfolio reconciliation updates.
- Notifications.
- Social feed updates.

Authenticate private channels. Never broadcast wallet-specific or private portfolio state to public channels.

## 9.2 Worker jobs
- Market indexer.
- Market snapshot updater.
- Transaction confirmation watcher.
- Position reconciliation.
- Perps account/position reconciler.
- Portfolio valuation updater.
- Research retrieval and summarization.
- Agent strategy scheduler.
- Agent risk monitor.
- Notification dispatcher.
- Game leaderboard updater.
- Provider health monitor.
- Data retention and cleanup.

## 9.3 Worker reliability
- Idempotent jobs.
- Retry with exponential backoff and jitter.
- Dead-letter queue.
- Job timeout.
- Concurrency limits.
- Per-provider rate limits.
- Structured logs and trace IDs.
- Alert on repeated failure.
- No duplicate order submission on retry.
- Persist job state and execution result.

---

# 10. Security, privacy, and financial safety

## 10.1 Authentication
- Secure session management.
- CSRF protections where applicable.
- Secure cookies.
- OAuth/email provider secrets server-side.
- Session rotation and revocation.
- Login rate limits.
- Optional MFA.
- Wallet signature authentication with nonce, expiry, domain binding, and replay protection.

## 10.2 Authorization
- Enforce ownership on every private resource.
- Use role-based permissions for operations.
- Separate user, support, risk operator, and admin privileges.
- No privilege escalation from client-controlled fields.
- Verify wallet ownership before associating a wallet with an account.

## 10.3 Secrets
- No secrets in source code.
- `.env.example` contains placeholders only.
- Production secrets in deployment secret manager.
- Never log API keys, tokens, signatures with sensitive payloads, or personal data unnecessarily.
- Rotate compromised credentials.

## 10.4 Transaction safety
- Simulate where supported.
- Verify network and program IDs.
- Verify token mint and decimals.
- Check account ownership and required accounts.
- Show human-readable transaction summary.
- Check quote expiry.
- Check slippage.
- Require user signature.
- Track confirmation.
- Reconcile resulting state.
- Handle ambiguous status safely.
- Provide transaction explorer links only for known signatures/network.

## 10.5 Agent safety
- Default mode is research-only or paper trading.
- Live execution is opt-in.
- Narrow allowlists.
- Trade size caps.
- Daily loss limits.
- Exposure limits.
- Slippage limits.
- Expiration.
- Cooldown.
- Idempotency.
- Emergency pause/revoke.
- Approval mode by default.
- No LLM-generated raw transaction signing.
- Deterministic policy engine.
- Audit all agent activity.

## 10.6 Application security
- Validate and sanitize input.
- Prevent SQL injection and XSS.
- Secure file upload if introduced.
- Content Security Policy.
- Rate limiting.
- Abuse detection.
- Dependency scanning.
- Static analysis.
- Secret scanning.
- CSRF protection.
- SSRF protection for source retrieval.
- Prompt injection protection.
- Data access logging.
- Backup and restore testing.

## 10.7 Privacy
- Minimize personal data.
- Make public profile and trading disclosure opt-in.
- Separate public identity from wallet data where possible.
- No exposure of private agent configuration.
- User can disconnect wallets and delete eligible account data subject to legal and audit retention obligations.
- Clear privacy and data-retention notices.

---

# 11. Testing and acceptance criteria

No module is complete because its page renders. It is complete when its core user journey passes.

## 11.1 Global quality gates
- TypeScript strict check passes.
- Lint passes.
- Unit tests pass.
- Integration tests pass.
- Production build passes.
- No exposed secrets.
- No critical/high unresolved security issue.
- Mobile layout tested.
- Keyboard navigation tested.
- Error/loading/empty/stale states present.
- Telemetry and logs verified.
- No dead buttons or fake success states.

## 11.2 Prediction market acceptance
- Market list loads from the verified provider.
- Market detail matches provider state.
- Quote is obtained from verified SDK/provider logic.
- Invalid amount is rejected.
- Insufficient balance is handled.
- Wallet rejection is handled.
- Transaction pending state is shown.
- Confirmed transaction is reconciled.
- Failed/unknown transaction is not marked successful.
- Position is derived from provider/chain state.
- Claim only available when protocol says eligible.

## 11.3 Perps acceptance
- Supported markets load.
- Stale data is identified.
- Account requirements are checked.
- Order preview displays applicable risk and fees.
- User signs order.
- Order status is reconciled from venue.
- Positions match venue state.
- Reduce/close actions are tested.
- Unsupported order types are unavailable, not simulated.

## 11.4 AI acceptance
- Every factual market claim has provenance.
- Unknown data is described as unknown.
- Sources have timestamps.
- Prompt injection in retrieved content does not override system policy.
- Model failure has a graceful fallback.
- AI cannot directly submit an unapproved transaction.
- Research output distinguishes market price from model estimate.

## 11.5 Agent acceptance
- User can create and configure agent.
- Default is non-executing.
- Policy engine rejects over-limit proposal.
- Expired permission rejects execution.
- Revoked agent cannot create new execution.
- Duplicate job does not duplicate order.
- Approval flow requires authenticated user action.
- Every decision is audited.
- Agent cannot access wallet private key.

## 11.6 Social acceptance
- Private profiles are protected.
- Follow/unfollow works.
- Reporting and blocking work.
- Leaderboard data is verified and methodology visible.
- Copy permissions are revocable.
- No private wallet data leaks into public feed.

## 11.7 Games acceptance
- Game session has a server-issued identifier.
- Rules and scoring are deterministic and documented.
- Practice mode uses clearly labeled virtual values.
- Client cannot trivially forge verified scores.
- Mobile and keyboard controls work.
- Reduced motion is supported.

## 11.8 Portfolio acceptance
- Balances reconcile against wallet/provider.
- No duplicate position counting.
- Stale prices are identified.
- PnL methodology is documented.
- Missing prices are not silently treated as zero.
- Simulated and live positions are separated.

---

# 12. Environment and configuration

Create `.env.example` with placeholders and documentation. Exact variables depend on the selected SDKs.

```bash
# App
NODE_ENV=development
NEXT_PUBLIC_APP_URL=http://localhost:3000
APP_URL=http://localhost:3000

# Database
DATABASE_URL=postgresql://USER:PASSWORD@localhost:5432/oracle

# Redis
REDIS_URL=redis://localhost:6379

# Solana
NEXT_PUBLIC_SOLANA_NETWORK=devnet
NEXT_PUBLIC_SOLANA_RPC_URL=
SOLANA_RPC_URL=
SOLANA_WS_URL=

# PREDICT
PREDICT_NETWORK=devnet
PREDICT_PROGRAM_ID=
PREDICT_API_URL=

# Perps venue
PERPS_PROVIDER=
PERPS_NETWORK=devnet
PERPS_API_URL=

# AI
AI_PROVIDER=openrouter
OPENROUTER_API_KEY=
AI_DEFAULT_MODEL=

# Auth
AUTH_SECRET=
OAUTH_CLIENT_ID=
OAUTH_CLIENT_SECRET=

# Observability
SENTRY_DSN=
LOG_LEVEL=info
```

Do not assume these exact variable names match the final SDK. Adapt after integration audit. Do not commit actual values.

---

# 13. Deployment and environments

## Local
- Docker Compose for PostgreSQL and Redis.
- Local web, API, and worker processes.
- Devnet transactions.
- Seed data must be clearly marked as fixture data.
- Local test accounts only.

## Preview
- Isolated database.
- Devnet only.
- Preview secrets.
- No mainnet execution.
- Automated tests.

## Production
- Vercel for web if appropriate.
- Railway or equivalent for API, workers, PostgreSQL, and Redis if appropriate.
- Managed database backups.
- TLS.
- Secrets manager.
- Monitoring and alerts.
- Rate limits.
- Health endpoints.
- Deployment rollback.
- Migration process.
- Mainnet read-only before any mainnet execution launch.
- Mainnet transaction features released only after a dedicated authorization and security gate.

---

# 14. Observability and operations

Track:
- API latency and error rate.
- Provider health and latency.
- RPC request failures.
- WebSocket disconnects.
- Market indexer lag.
- Transaction confirmation latency.
- Reconciliation mismatches.
- Agent job failures.
- Agent risk rejections.
- Notification failures.
- Database health.
- Redis queue depth.
- AI request cost, latency, and failure rate.

Never log:
- Seed phrases.
- Private keys.
- Authentication secrets.
- Full sensitive user data.
- Private research or agent configurations in public logs.

Create operational runbooks for:
- RPC outage.
- Provider outage.
- Stuck transaction.
- Indexer lag.
- Agent emergency shutdown.
- Data reconciliation mismatch.
- Database restore.
- Credential rotation.

---

# 15. Hackathon submission strategy

The submission must clearly identify original work completed during the hackathon.

## Core demonstration journey
1. Connect a Solana wallet.
2. Browse a real prediction market.
3. Open its details and inspect resolution rules.
4. Obtain a quote from the actual pm-AMM integration.
5. Execute a testnet trade with test collateral.
6. Verify the transaction on the correct explorer.
7. Show the resulting position from protocol state.
8. Ask Oracle to research the market using cited evidence.
9. Create an AI agent with strict risk limits.
10. Run it in paper mode or show a user-approved proposal.
11. Show the audit trail and unified portfolio.

If the perps integration is verified and working, add a real devnet/test environment perps journey. If not, show the perps module as a clearly labeled read-only integration preview rather than fabricate execution.

## PREDICT bounty narrative
- pm-AMM is central to the product, not a decorative widget.
- Demonstrate actual market interaction.
- Explain why an AMM suits the user experience.
- Show depth of integration and transaction verification.
- Show real test users or activity only if measured.
- Do not invent traction, volume, or fees.
- Include a clear standalone product thesis.

## Submission assets
- Public repository with clear setup instructions.
- Working demo URL if available.
- Short demo video.
- Architecture diagram.
- Protocol integration notes.
- Screenshots.
- Known limitations.
- Test evidence.
- Team attribution and license notices.

---

# 16. Antigravity execution instructions

Antigravity is the implementation environment. Treat this document as the product contract.

## 16.1 First action: inspect, do not blindly generate

Before writing application code:
1. Inspect the existing workspace.
2. Identify existing apps, package manager, scripts, conventions, and installed dependencies.
3. Do not overwrite existing user work.
4. Produce `docs/BUILD_AUDIT.md` with current state and proposed changes.
5. Audit current official PREDICT pm-AMM documentation and SDK.
6. Audit current official Solana wallet and RPC documentation.
7. Audit current official perps venue documentation and SDK.
8. Record exact versions, program IDs, network support, and confirmed features in `docs/PROTOCOL_CAPABILITIES.md`.
9. Flag unavailable or unverified requirements.
10. Present the integration findings before implementing financial transaction flows.

## 16.2 Build in vertical slices

Do not create every page with fake data and call it complete.

For each feature:
1. Define data contract.
2. Implement domain/service layer.
3. Implement provider adapter if needed.
4. Implement persistence and reconciliation.
5. Implement API.
6. Implement UI.
7. Implement tests.
8. Verify end-to-end.
9. Update documentation.

## 16.3 Parallel work

Parallelize only work with stable contracts:
- UI shell and reusable components.
- Prediction provider audit/integration.
- Perps provider audit/integration.
- Database and API foundations.
- Oracle research pipeline.
- Agent policy engine.
- Games.
- Social features.

One owner/lead agent must control shared schemas, package versions, route contracts, and merge integration. Avoid multiple agents editing the same files simultaneously.

## 16.4 Build order
1. Workspace audit and protocol verification.
2. Monorepo foundation.
3. Auth and wallet connection.
4. Shared database and API.
5. PREDICT read integration.
6. PREDICT devnet trade flow.
7. Portfolio reconciliation.
8. Oracle Intelligence.
9. Agent configuration and paper trading.
10. Perps read integration and supported trading.
11. Social.
12. Games.
13. Earn/liquidity.
14. Notifications and realtime.
15. Full regression and submission packaging.

## 16.5 Required progress reporting
Maintain:
- `docs/BUILD_STATUS.md`
- `docs/PROTOCOL_CAPABILITIES.md`
- `docs/DECISIONS.md`
- `docs/KNOWN_LIMITATIONS.md`
- `docs/TEST_REPORT.md`

For each module report:
- Implemented.
- Tested.
- Verified against provider.
- Testnet verified.
- Mainnet read-only verified.
- Mainnet execution authorized.
- Outstanding issues.

Never mark a feature complete based only on UI implementation.

---

# 17. Definition of done

The product is ready for a public demo when:

- All primary routes load.
- The core prediction market journey works end-to-end on the intended test environment.
- Transactions are verified against protocol state.
- Portfolio reflects verified positions.
- Oracle research cites real evidence.
- Agents can be configured and safely paper-traded.
- Perps functionality is accurately represented according to verified venue capabilities.
- Social features have privacy and moderation controls.
- Games work and clearly separate simulation from financial trading.
- Earn shows only verified liquidity capabilities.
- No dead controls or fake success messages remain.
- Desktop and mobile have been tested.
- Security and operational checks pass.
- Demo and submission materials are ready.

A feature may be included in the roadmap without being represented as finished. Honesty about limitations is a product quality requirement.

---

# 18. Immediate first sprint

The first implementation sprint must produce these artifacts before broad feature development:

1. Workspace audit.
2. Protocol capability audit for PREDICT.
3. Protocol capability audit for one perps venue.
4. Architecture decision record.
5. Monorepo and package setup.
6. PostgreSQL and Redis local environment.
7. Basic Next.js app shell with placeholder visual tokens.
8. Wallet connection on devnet.
9. PREDICT market list read integration.
10. A verified devnet quote and transaction proof-of-concept.
11. Automated tests for the first vertical slice.

**Do not begin by building all screens with mock data. Start with a verified protocol integration and build the real product around it.**

---

# Appendix A — Key product decisions

| Decision | Direction |
|---|---|
| Product name | ORACLE (working name; trademark/domain check pending) |
| Product type | Intelligent trading ecosystem |
| Chain | Solana |
| Prediction engine | PREDICT pm-AMM, pending capability audit |
| Perps venue | Phoenix on Solana (phoenix.trade) Rise SDK candidate; Drift alternative, pending capability audit |
| AI | Configurable model provider through OpenRouter or equivalent |
| Database | PostgreSQL |
| ORM | Prisma |
| Frontend | Next.js + TypeScript |
| Background jobs | Redis + BullMQ |
| Wallet custody | User-controlled wallet |
| Agent default | Research/paper mode |
| Mainnet execution | Explicitly gated |
| Visual design | To be finalized with owner after functional foundation |
| Originality | Independent implementation; no unauthorized Masayume code/assets |

# Appendix B — Reference material to verify before implementation

- Hackathon page: https://hackathons.solana.com/hackathons/perps-and-prediction-markets
- Masayume reference repository: https://github.com/Blockchain-Oracle/masayume
- PREDICT pm-AMM documentation: https://predict-pm-amm.dev
- PREDICT hackathon guide: https://predict-pm-amm.dev/hackathon.md
- Solana developer documentation: https://solana.com/docs
- Solana wallet standards: https://github.com/wallet-standard/wallet-standard
- Phoenix on Solana documentation: https://docs.phoenix.trade/ (Rise SDK, REST API, WebSocket, trader onboarding). Phoenix Perpetuals simulated evaluation docs at https://docs.phoenixperpsfunding.com/ are a different product and must not be integrated as the Solana on-chain venue.
- Drift documentation: https://docs.drift.trade/

Provider documentation, URLs, SDK names, versions, network support, and capabilities must be checked for current validity at implementation time.

---

**End of specification.**


## Appendix C — Verified protocol research notes (7 December 2026)

### PREDICT pm-AMM
The current official documentation states:
- Solana mainnet deployment and matching devnet program ID.
- USDC collateral on mainnet and mock USDC faucet on devnet.
- TypeScript SDK package `@pm-amm/sdk`.
- Five described market types: binary, custom-seeded binary, multi-outcome, commitment vault, and multi-outcome vault.
- SDK support for typed reads, instruction builders, and common flows including market creation, swaps, liquidity deposits, and winnings claims.
- Mainnet limitations explicitly disclosed by the project: centralized resolution, single-key upgrade authority, no third-party audit, and multi-outcome probability drift between trades.

Official source: https://predict-pm-amm.dev/  
Builder kit: https://predict-pm-amm.dev/hackathon.md

### Phoenix on Solana
The current Phoenix developer guide describes:
- REST endpoints for markets, order books, mark prices, funding, fills, candles, and trader data.
- WebSocket streams for order books, trades, and account updates.
- Rise SDK in TypeScript and Rust for orders, deposits, withdrawals, and margin calculations.
- Wallet-signed, on-chain settlement.
- Venue onboarding and trader account registration requirements.
- Market and order-type constraints that must be verified per market.

Official source: https://www.phoenix.trade/learn/trade-perps-with-api  
SDK/API documentation: https://docs.phoenix.trade/

### Naming warning
`https://docs.phoenixperpsfunding.com/` documents a separate paper-trading evaluation product with sandbox accounts. It is not the Phoenix on-chain Solana perpetuals venue. Do not confuse the two products or use the former as the on-chain venue integration.
