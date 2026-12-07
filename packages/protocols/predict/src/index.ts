import {
  ComputeBudgetProgram,
  Connection,
  PublicKey,
  Transaction,
} from "@solana/web3.js";
import {
  createAssociatedTokenAccountIdempotentInstruction,
  getAssociatedTokenAddressSync,
  TOKEN_PROGRAM_ID,
} from "@solana/spl-token";
import type { MarketAccount, PmAmmClient } from "@pm-amm/sdk";
import {
  createSolanaConnection,
  getSolanaNetwork,
  RpcCircuitBreaker,
  withRpcRetry,
} from "@oracle/solana";
import type {
  DataFreshness,
  MarketCategory,
  MarketListQuery,
  MarketStatus,
  PredictionMarketDTO,
  PredictionPositionDTO,
  PredictionQuoteDTO,
  PredictionQuoteInput,
  PrepareTradeInput,
  SolanaNetwork,
  SwapDirection,
  UnsignedTransactionBundleDTO,
} from "@oracle/validation";
import { pmAmmSdk } from "./sdk-loader.js";
import {
  computeMarketState,
  computeMinOutput,
  PREDICT_FEE_BPS,
  quoteExactSwap,
} from "./quote-math.js";

export * from "./quote-math.js";

export const DEFAULT_PREDICT_PROGRAM_ID = "GV1FMGHRYBjQLaghE5fnGuYCuCcpdt3GD5xEX3TwN16y";
export const DEFAULT_DEVNET_MUSDC_MINT = "3WQ8hCqTNwjrh8WzE2XyoZoUrd1miPcwWfMkmFPUMEWZ";
export const DEFAULT_PREDICT_FAUCET_URL = "https://pm-amm-devnet.vercel.app/api/faucet";
export const CURRENT_MARKET_ACCOUNT_SIZE = 443;

export const PREDICT_RISK_DISCLOSURE =
  "PREDICT pm-AMM resolution is performed manually by the market creator (no decentralized oracle, timelock, or dispute process). The program uses a single-key upgrade authority and has no third-party security audit. ORACLE defaults to Solana Devnet with test mUSDC.";

export interface PredictionCapabilities {
  provider: "predict-pm-amm";
  sdkPackage: "@pm-amm/sdk";
  sdkVersion: "0.2.0";
  network: SolanaNetwork;
  programId: string;
  collateralMint: string;
  collateralSymbol: string;
  collateralDecimals: number;
  feeBps: number;
  supportedMarketTypes: ["binary"];
  supportedActions: {
    listMarkets: boolean;
    getMarket: boolean;
    quoteSwap: boolean;
    prepareSwap: boolean;
    createMarket: boolean;
    claimWinnings: boolean;
    devnetFaucet: boolean;
    mainnetExecutionAuthorized: boolean;
  };
  riskDisclosures: string[];
}

interface CachedMarketEntry {
  publicKey: PublicKey;
  account: MarketAccount;
}

function inferCategory(title: string): MarketCategory {
  const lower = title.toLowerCase();
  if (/(btc|bitcoin|eth|ethereum|sol|solana|crypto|token|defi|usdc|meme|bonk|jup)/.test(lower)) {
    return "Crypto";
  }
  if (/(nba|nfl|fifa|mlb|ufc|match|game|championship|cup|goal|win|team|f1|tennis)/.test(lower)) {
    return "Sports";
  }
  if (/(election|president|senate|congress|vote|policy|fed|rate|tariff|government)/.test(lower)) {
    return "Politics";
  }
  if (/(ai|gpt|openai|apple|google|meta|tesla|nvidia|launch|release|software|chip)/.test(lower)) {
    return "Technology";
  }
  if (/(stock|ipo|revenue|earnings|gdp|inflation|s&p|market cap|acquire)/.test(lower)) {
    return "Business";
  }
  return "Other";
}

function formatMicro(micro: number | bigint, decimals = 6): string {
  const val = Number(micro) / 10 ** decimals;
  return val.toFixed(decimals === 6 ? 4 : 2);
}

export class PredictPmAmmProvider {
  readonly connection: Connection;
  readonly network: SolanaNetwork;
  readonly programId: PublicKey;
  readonly collateralMint: PublicKey;
  readonly collateralSymbol: string;
  readonly collateralDecimals = 6;
  readonly faucetUrl: string;
  readonly client: PmAmmClient;
  private readonly breaker = new RpcCircuitBreaker(5, 20_000);

  private marketCache: {
    entries: CachedMarketEntry[];
    fetchedAt: number;
  } | null = null;
  private readonly cacheTtlMs = 15_000;

  constructor(opts?: {
    connection?: Connection;
    network?: SolanaNetwork;
    programId?: string;
    collateralMint?: string;
    faucetUrl?: string;
  }) {
    this.network = opts?.network ?? getSolanaNetwork();
    this.connection = opts?.connection ?? createSolanaConnection();
    this.programId = new PublicKey(
      opts?.programId ?? process.env.PREDICT_PROGRAM_ID ?? DEFAULT_PREDICT_PROGRAM_ID,
    );
    this.collateralMint = new PublicKey(
      opts?.collateralMint ?? process.env.PREDICT_COLLATERAL_MINT ?? DEFAULT_DEVNET_MUSDC_MINT,
    );
    this.collateralSymbol = this.network === "mainnet-beta" ? "USDC" : "mUSDC";
    this.faucetUrl = opts?.faucetUrl ?? process.env.PREDICT_FAUCET_URL ?? DEFAULT_PREDICT_FAUCET_URL;
    this.client = pmAmmSdk.PmAmmClient.readOnly(
      this.connection,
      this.programId,
      this.collateralMint,
    );
  }

  getCapabilities(): PredictionCapabilities {
    const isDevnet = this.network === "devnet";
    return {
      provider: "predict-pm-amm",
      sdkPackage: "@pm-amm/sdk",
      sdkVersion: "0.2.0",
      network: this.network,
      programId: this.programId.toBase58(),
      collateralMint: this.collateralMint.toBase58(),
      collateralSymbol: this.collateralSymbol,
      collateralDecimals: this.collateralDecimals,
      feeBps: PREDICT_FEE_BPS,
      supportedMarketTypes: ["binary"],
      supportedActions: {
        listMarkets: true,
        getMarket: true,
        quoteSwap: true,
        prepareSwap: isDevnet, // Mainnet execution explicitly gated off
        createMarket: isDevnet,
        claimWinnings: isDevnet,
        devnetFaucet: isDevnet,
        mainnetExecutionAuthorized: false,
      },
      riskDisclosures: [
        PREDICT_RISK_DISCLOSURE,
        "2% swap fee (200 bps) applies on the USDC leg (split 50% protocol DAO / 50% market creator). YES<->NO swaps have 0% fee.",
      ],
    };
  }

  private toMarketDTO(
    publicKey: PublicKey,
    account: MarketAccount,
    freshness: DataFreshness,
    observedAtIso: string,
  ): PredictionMarketDTO {
    const now = Math.floor(Date.now() / 1000);
    const state = computeMarketState(account, now);
    const title = pmAmmSdk.decodeName(account.name) || `Market #${account.marketId.toString()}`;
    const status: MarketStatus = state.resolved
      ? "RESOLVED"
      : state.expired
        ? "EXPIRED"
        : "ACTIVE";

    const yesPrice = Number(state.price.toFixed(6));
    const noPrice = Number((1 - state.price).toFixed(6));
    const liquidityMicro = Math.max(0, Math.round(state.x + state.y));

    return {
      marketId: account.marketId.toString(),
      address: publicKey.toBase58(),
      provider: "predict-pm-amm",
      network: this.network,
      programId: this.programId.toBase58(),
      collateralMint: account.collateralMint.toBase58(),
      collateralSymbol: this.collateralSymbol,
      collateralDecimals: this.collateralDecimals,
      marketType: "binary",
      title,
      category: inferCategory(title),
      creator: account.authority.toBase58(),
      yesMint: account.yesMint.toBase58(),
      noMint: account.noMint.toBase58(),
      outcomes: [
        {
          id: "yes",
          label: "YES",
          mint: account.yesMint.toBase58(),
          price: yesPrice,
          reserveMicro: String(Math.max(0, Math.round(state.x))),
        },
        {
          id: "no",
          label: "NO",
          mint: account.noMint.toBase58(),
          price: noPrice,
          reserveMicro: String(Math.max(0, Math.round(state.y))),
        },
      ],
      liquidityMicro: String(liquidityMicro),
      lEff: Number(state.lEff.toFixed(2)),
      endTs: account.endTs.toNumber(),
      closeAt: new Date(account.endTs.toNumber() * 1000).toISOString(),
      secondsLeft: state.secondsLeft,
      status,
      winningSide: state.winner,
      feeBps: PREDICT_FEE_BPS,
      resolutionAuthority: account.authority.toBase58(),
      resolutionDisclosure: PREDICT_RISK_DISCLOSURE,
      freshness,
      observedAt: observedAtIso,
    };
  }

  private async fetchRawMarkets(forceRefresh = false): Promise<{
    entries: CachedMarketEntry[];
    freshness: DataFreshness;
    observedAt: string;
  }> {
    const now = Date.now();
    if (!forceRefresh && this.marketCache && now - this.marketCache.fetchedAt < this.cacheTtlMs) {
      return {
        entries: this.marketCache.entries,
        freshness: this.network === "devnet" ? "TESTNET" : "CACHED",
        observedAt: new Date(this.marketCache.fetchedAt).toISOString(),
      };
    }

    try {
      const entries = await withRpcRetry(
        () => this.client.fetchAllMarkets(CURRENT_MARKET_ACCOUNT_SIZE),
        { maxAttempts: 3, baseDelayMs: 350 },
        this.breaker,
      );
      this.marketCache = { entries, fetchedAt: now };
      return {
        entries,
        freshness: this.network === "devnet" ? "TESTNET" : "LIVE",
        observedAt: new Date(now).toISOString(),
      };
    } catch (err) {
      if (this.marketCache) {
        return {
          entries: this.marketCache.entries,
          freshness: "STALE",
          observedAt: new Date(this.marketCache.fetchedAt).toISOString(),
        };
      }
      throw err;
    }
  }

  async listMarkets(query: MarketListQuery): Promise<{
    items: PredictionMarketDTO[];
    total: number;
    freshness: DataFreshness;
    observedAt: string;
  }> {
    const { entries, freshness, observedAt } = await this.fetchRawMarkets();
    const expectedCollateral = this.collateralMint.toBase58();

    let markets = entries
      .filter((e) => e.account.collateralMint.toBase58() === expectedCollateral)
      .map((e) => this.toMarketDTO(e.publicKey, e.account, freshness, observedAt));

    if (query.status !== "ALL") {
      markets = markets.filter((m) => m.status === query.status);
    }

    if (query.category) {
      markets = markets.filter((m) => m.category === query.category);
    }

    if (query.search) {
      const q = query.search.toLowerCase();
      markets = markets.filter(
        (m) =>
          m.title.toLowerCase().includes(q) ||
          m.address.toLowerCase().includes(q) ||
          m.marketId.includes(q) ||
          m.creator.toLowerCase().includes(q),
      );
    }

    markets.sort((a, b) => {
      switch (query.sort) {
        case "liquidity":
          return Number(b.liquidityMicro) - Number(a.liquidityMicro);
        case "closeTime":
          return a.endTs - b.endTs;
        case "yesPrice":
          return b.outcomes[0].price - a.outcomes[0].price;
        case "newest":
          return Number(b.marketId) - Number(a.marketId);
      }
    });

    const total = markets.length;
    const items = markets.slice(query.offset, query.offset + query.limit);

    return { items, total, freshness, observedAt };
  }

  async getMarket(addressOrId: string): Promise<PredictionMarketDTO | null> {
    const nowIso = new Date().toISOString();
    // Try direct PublicKey lookup first
    try {
      const pubkey = new PublicKey(addressOrId);
      const account = await withRpcRetry(
        () => this.client.fetchMarket(pubkey),
        { maxAttempts: 3 },
        this.breaker,
      );
      if (account) {
        return this.toMarketDTO(
          pubkey,
          account,
          this.network === "devnet" ? "TESTNET" : "LIVE",
          nowIso,
        );
      }
    } catch {
      // Fallback: numeric marketId lookup via PDA derivation
      if (/^\d+$/.test(addressOrId)) {
        const pda = this.client.marketPda(BigInt(addressOrId));
        const account = await withRpcRetry(
          () => this.client.fetchMarket(pda),
          { maxAttempts: 3 },
          this.breaker,
        );
        if (account) {
          return this.toMarketDTO(
            pda,
            account,
            this.network === "devnet" ? "TESTNET" : "LIVE",
            nowIso,
          );
        }
      }
    }
    return null;
  }

  async getQuote(input: PredictionQuoteInput): Promise<PredictionQuoteDTO> {
    const marketPubkey = new PublicKey(input.marketAddress);
    const account = await withRpcRetry(
      () => this.client.fetchMarket(marketPubkey),
      { maxAttempts: 3 },
      this.breaker,
    );
    if (!account) {
      throw new Error(`Market ${input.marketAddress} not found on ${this.network}.`);
    }

    const q = quoteExactSwap(account, input.direction, input.amountInMicro);
    const minOut = computeMinOutput(q.out, input.slippageBps);
    const now = Date.now();

    return {
      marketAddress: input.marketAddress,
      direction: input.direction,
      amountInMicro: String(input.amountInMicro),
      expectedOutMicro: String(q.out),
      minOutMicro: String(minOut),
      feeMicro: String(q.fee),
      feeBps:
        input.direction === "yesToNo" || input.direction === "noToYes" ? 0 : PREDICT_FEE_BPS,
      slippageBps: input.slippageBps,
      avgPrice: Number(q.avgPrice.toFixed(6)),
      spotYesPriceBefore: Number(q.spotYesPriceBefore.toFixed(6)),
      quotedAt: new Date(now).toISOString(),
      expiresAt: new Date(now + 30_000).toISOString(),
      freshness: this.network === "devnet" ? "TESTNET" : "LIVE",
    };
  }

  async prepareSwapTransaction(input: PrepareTradeInput): Promise<UnsignedTransactionBundleDTO> {
    if (this.network === "mainnet-beta") {
      throw new Error(
        "Mainnet execution is explicitly gated off until security authorization is granted.",
      );
    }

    const marketPubkey = new PublicKey(input.marketAddress);
    const walletPubkey = new PublicKey(input.walletPublicKey);

    const account = await withRpcRetry(
      () => this.client.fetchMarket(marketPubkey),
      { maxAttempts: 3 },
      this.breaker,
    );
    if (!account) {
      throw new Error(`Market ${input.marketAddress} not found on ${this.network}.`);
    }

    const quote = await this.getQuote(input);
    const marketTitle = pmAmmSdk.decodeName(account.name) || `Market #${account.marketId.toString()}`;

    const yesAta = getAssociatedTokenAddressSync(account.yesMint, walletPubkey);
    const noAta = getAssociatedTokenAddressSync(account.noMint, walletPubkey);
    const collateralAta = getAssociatedTokenAddressSync(account.collateralMint, walletPubkey);

    // Prepend compute budget + idempotent YES, NO, and collateral ATA creations
    // (ix.swap requires BOTH YES and NO ATAs to exist regardless of swap direction)
    const tx = new Transaction();
    tx.add(ComputeBudgetProgram.setComputeUnitLimit({ units: 1_400_000 }));
    tx.add(
      createAssociatedTokenAccountIdempotentInstruction(
        walletPubkey,
        yesAta,
        walletPubkey,
        account.yesMint,
      ),
    );
    tx.add(
      createAssociatedTokenAccountIdempotentInstruction(
        walletPubkey,
        noAta,
        walletPubkey,
        account.noMint,
      ),
    );
    tx.add(
      createAssociatedTokenAccountIdempotentInstruction(
        walletPubkey,
        collateralAta,
        walletPubkey,
        account.collateralMint,
      ),
    );

    const swapIx = await this.client.ix.swap({
      signer: walletPubkey,
      market: marketPubkey,
      direction: input.direction,
      amountIn: input.amountInMicro,
      minOutput: Number(quote.minOutMicro),
      creatorAuthority: account.authority,
      collateralMint: account.collateralMint,
    });
    tx.add(swapIx);

    const { blockhash, lastValidBlockHeight } = await withRpcRetry(
      () => this.connection.getLatestBlockhash("confirmed"),
      { maxAttempts: 3 },
      this.breaker,
    );
    tx.recentBlockhash = blockhash;
    tx.lastValidBlockHeight = lastValidBlockHeight;
    tx.feePayer = walletPubkey;

    const serialized = tx.serialize({
      requireAllSignatures: false,
      verifySignatures: false,
    });

    const { inputSymbol, outputSymbol } = this.directionSymbols(input.direction);

    return {
      transactionBase64: serialized.toString("base64"),
      recentBlockhash: blockhash,
      lastValidBlockHeight,
      network: this.network,
      programId: this.programId.toBase58(),
      quote,
      summary: {
        action: "PREDICT pm-AMM Swap",
        marketAddress: input.marketAddress,
        marketTitle,
        direction: input.direction,
        inputAmountHuman: formatMicro(input.amountInMicro, this.collateralDecimals),
        inputSymbol,
        expectedOutputHuman: formatMicro(Number(quote.expectedOutMicro), this.collateralDecimals),
        outputSymbol,
        minOutputHuman: formatMicro(Number(quote.minOutMicro), this.collateralDecimals),
        feeHuman: formatMicro(Number(quote.feeMicro), this.collateralDecimals),
        slippageBps: input.slippageBps,
        createsMissingAtas: true,
      },
      warnings: [
        this.network === "devnet"
          ? "TESTNET EXECUTION: Uses Solana Devnet mock USDC (mUSDC) with no real value."
          : "MAINNET EXECUTION",
        PREDICT_RISK_DISCLOSURE,
      ],
    };
  }

  private directionSymbols(dir: SwapDirection): { inputSymbol: string; outputSymbol: string } {
    switch (dir) {
      case "usdcToYes":
        return { inputSymbol: this.collateralSymbol, outputSymbol: "YES" };
      case "usdcToNo":
        return { inputSymbol: this.collateralSymbol, outputSymbol: "NO" };
      case "yesToUsdc":
        return { inputSymbol: "YES", outputSymbol: this.collateralSymbol };
      case "noToUsdc":
        return { inputSymbol: "NO", outputSymbol: this.collateralSymbol };
      case "yesToNo":
        return { inputSymbol: "YES", outputSymbol: "NO" };
      case "noToYes":
        return { inputSymbol: "NO", outputSymbol: "YES" };
    }
  }

  async getUserPositions(walletAddress: string): Promise<PredictionPositionDTO[]> {
    const owner = new PublicKey(walletAddress);
    const [{ entries, freshness }, tokenAccounts] = await Promise.all([
      this.fetchRawMarkets(),
      withRpcRetry(
        () =>
          this.connection.getParsedTokenAccountsByOwner(owner, {
            programId: TOKEN_PROGRAM_ID,
          }),
        { maxAttempts: 3 },
        this.breaker,
      ),
    ]);

    const balanceByMint = new Map<string, bigint>();
    for (const item of tokenAccounts.value) {
      const parsed = item.account.data.parsed as {
        info?: { mint?: string; tokenAmount?: { amount?: string } };
      };
      const mint = parsed?.info?.mint;
      const amount = parsed?.info?.tokenAmount?.amount;
      if (mint && amount) {
        const amt = BigInt(amount);
        if (amt > 0n) {
          balanceByMint.set(mint, (balanceByMint.get(mint) ?? 0n) + amt);
        }
      }
    }

    const reconciledAt = new Date().toISOString();
    const positions: PredictionPositionDTO[] = [];

    for (const { publicKey, account } of entries) {
      const yesMint = account.yesMint.toBase58();
      const noMint = account.noMint.toBase58();
      const yesBal = balanceByMint.get(yesMint) ?? 0n;
      const noBal = balanceByMint.get(noMint) ?? 0n;
      if (yesBal === 0n && noBal === 0n) continue;

      const dto = this.toMarketDTO(publicKey, account, freshness, reconciledAt);
      const yesPrice = dto.outcomes[0].price;
      const noPrice = dto.outcomes[1].price;
      const estValueMicro = Math.round(Number(yesBal) * yesPrice + Number(noBal) * noPrice);
      const claimable =
        dto.status === "RESOLVED" &&
        ((dto.winningSide === "yes" && yesBal > 0n) || (dto.winningSide === "no" && noBal > 0n));

      positions.push({
        marketAddress: dto.address,
        marketId: dto.marketId,
        marketTitle: dto.title,
        status: dto.status,
        winningSide: dto.winningSide,
        yesMint,
        noMint,
        yesBalanceMicro: yesBal.toString(),
        noBalanceMicro: noBal.toString(),
        yesPrice,
        noPrice,
        estimatedValueMicro: String(estValueMicro),
        claimable,
        freshness,
        reconciledAt,
      });
    }

    return positions;
  }

  async requestDevnetFaucet(walletAddress: string): Promise<{
    ok: boolean;
    signature?: string;
    amount?: number;
    sol?: number;
    error?: string;
    retryAfter?: string | null;
  }> {
    if (this.network !== "devnet") {
      throw new Error("Faucet is only available on Solana Devnet.");
    }
    let lastError = "Faucet unreachable";
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const resp = await fetch(this.faucetUrl, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ wallet: walletAddress }),
        });
        const body = (await resp.json().catch(() => ({}))) as {
          ok?: boolean;
          signature?: string;
          amount?: number;
          sol?: number;
          error?: string;
        };
        if (!resp.ok) {
          return {
            ok: false,
            error: body.error ?? `Faucet request failed with HTTP ${resp.status}`,
            retryAfter: resp.headers.get("retry-after"),
          };
        }
        return {
          ok: Boolean(body.ok),
          signature: body.signature,
          amount: body.amount,
          sol: body.sol,
        };
      } catch (err) {
        lastError = err instanceof Error ? err.message : String(err);
        if (attempt < 3) {
          await new Promise((r) => setTimeout(r, 400 * attempt));
        }
      }
    }
    return { ok: false, error: `PREDICT devnet faucet unreachable: ${lastError}` };
  }

  /**
   * Lists active PREDICT pm-AMM liquidity pools with real on-chain reserves.
   * Never fabricates APY — reports null for APY and discloses 2% swap fee structure.
   */
  async listLiquidityPools(limit = 24): Promise<{
    freshness: DataFreshness;
    observedAt: string;
    pools: Array<{
      poolId: string;
      marketId: string;
      marketTitle: string;
      programId: string;
      collateralMint: string;
      collateralSymbol: string;
      liquidityMicro: string;
      lEff: number;
      feeBps: number;
      apy: null;
      apyDisclosure: string;
      closeAt: string;
      status: MarketStatus;
      riskDisclosure: string;
    }>;
  }> {
    const res = await this.listMarkets({
      status: "ACTIVE",
      sort: "liquidity",
      limit,
      offset: 0,
    });
    return {
      freshness: res.freshness,
      observedAt: res.observedAt,
      pools: res.items.map((m) => ({
        poolId: m.address,
        marketId: m.marketId,
        marketTitle: m.title,
        programId: m.programId,
        collateralMint: m.collateralMint,
        collateralSymbol: m.collateralSymbol,
        liquidityMicro: m.liquidityMicro,
        lEff: m.lEff,
        feeBps: m.feeBps,
        apy: null,
        apyDisclosure:
          "APY unavailable: pm-AMM LP returns depend on future trading volume, time-decaying liquidity (L_eff), and outcome resolution (inventory/LVR risk). Historical fees do not guarantee future returns.",
        closeAt: m.closeAt,
        status: m.status,
        riskDisclosure: PREDICT_RISK_DISCLOSURE,
      })),
    };
  }

  /**
   * Prepares an unsigned transaction to deposit liquidity into a PREDICT pm-AMM binary market (Devnet only).
   */
  async prepareDepositLiquidityTransaction(input: {
    marketAddress: string;
    walletPublicKey: string;
    amountMicro: number;
  }): Promise<{
    transactionBase64: string;
    recentBlockhash: string;
    lastValidBlockHeight: number;
    network: SolanaNetwork;
    programId: string;
    summary: {
      action: string;
      marketAddress: string;
      marketTitle: string;
      amountHuman: string;
      collateralSymbol: string;
    };
    warnings: string[];
  }> {
    if (this.network === "mainnet-beta") {
      throw new Error("Mainnet execution is explicitly gated off.");
    }
    if (input.amountMicro <= 0) {
      throw new Error("Liquidity deposit amount must be positive.");
    }
    const marketPubkey = new PublicKey(input.marketAddress);
    const walletPubkey = new PublicKey(input.walletPublicKey);
    const account = await withRpcRetry(
      () => this.client.fetchMarket(marketPubkey),
      { maxAttempts: 3 },
      this.breaker,
    );
    if (!account) throw new Error(`Market ${input.marketAddress} not found.`);

    const tx = new Transaction();
    tx.add(ComputeBudgetProgram.setComputeUnitLimit({ units: 1_400_000 }));
    const depositIx = await this.client.ix.depositLiquidity({
      signer: walletPubkey,
      market: marketPubkey,
      amount: input.amountMicro,
      collateralMint: account.collateralMint,
    });
    tx.add(depositIx);

    const { blockhash, lastValidBlockHeight } = await withRpcRetry(
      () => this.connection.getLatestBlockhash("confirmed"),
      { maxAttempts: 3 },
      this.breaker,
    );
    tx.recentBlockhash = blockhash;
    tx.lastValidBlockHeight = lastValidBlockHeight;
    tx.feePayer = walletPubkey;

    return {
      transactionBase64: tx
        .serialize({ requireAllSignatures: false, verifySignatures: false })
        .toString("base64"),
      recentBlockhash: blockhash,
      lastValidBlockHeight,
      network: this.network,
      programId: this.programId.toBase58(),
      summary: {
        action: "PREDICT pm-AMM Deposit Liquidity",
        marketAddress: input.marketAddress,
        marketTitle: pmAmmSdk.decodeName(account.name) || `Market #${account.marketId.toString()}`,
        amountHuman: formatMicro(BigInt(input.amountMicro), this.collateralDecimals),
        collateralSymbol: this.collateralSymbol,
      },
      warnings: [
        "TESTNET EXECUTION: Uses Devnet mUSDC with no real value.",
        "Providing liquidity exposes you to inventory/LVR risk as the market approaches resolution.",
        PREDICT_RISK_DISCLOSURE,
      ],
    };
  }

  /**
   * Prepares an unsigned transaction to create a new binary PREDICT pm-AMM market on Devnet.
   */
  async listUserLpPositions(
    walletPublicKey: string,
    extraMarkets: Array<{ marketAddress: string; marketTitle: string }> = [],
  ): Promise<{
    positions: Array<{
      marketAddress: string;
      marketTitle: string;
      sharesMicro: string;
      depositedUsdc: string;
      status: string;
    }>;
  }> {
    const owner = new PublicKey(walletPublicKey);
    const { pools } = await this.listLiquidityPools(24);
    const seen = new Set<string>();
    const targets: Array<{ poolId: string; marketTitle: string }> = [];
    for (const p of pools) {
      if (!seen.has(p.poolId)) {
        seen.add(p.poolId);
        targets.push({ poolId: p.poolId, marketTitle: p.marketTitle });
      }
    }
    for (const m of extraMarkets) {
      if (m.marketAddress && !seen.has(m.marketAddress)) {
        seen.add(m.marketAddress);
        targets.push({ poolId: m.marketAddress, marketTitle: m.marketTitle });
      }
    }
    const results = await Promise.all(
      targets.map(async (p) => {
        try {
          const marketPubkey = new PublicKey(p.poolId);
          const pos = await this.client.fetchLpPosition(marketPubkey, owner);
          if (!pos || pos.shares.isZero()) return null;
          return {
            marketAddress: p.poolId,
            marketTitle: p.marketTitle,
            sharesMicro: pos.shares.toString(),
            depositedUsdc: formatMicro(pos.collateralDeposited.toString(), this.collateralDecimals),
            status: "ACTIVE",
          };
        } catch {
          return null;
        }
      }),
    );
    return {
      positions: results.filter((x): x is NonNullable<typeof x> => x !== null),
    };
  }

  async prepareWithdrawLiquidityTransaction(input: {
    marketAddress: string;
    walletPublicKey: string;
    sharesToBurnMicro: string;
  }) {
    const walletPubkey = new PublicKey(input.walletPublicKey);
    const marketPubkey = new PublicKey(input.marketAddress);
    const account = await this.client.fetchMarket(marketPubkey);
    if (!account) {
      throw new Error(`PREDICT market ${input.marketAddress} not found on ${this.network}`);
    }

    const yesAta = getAssociatedTokenAddressSync(account.yesMint, walletPubkey);
    const noAta = getAssociatedTokenAddressSync(account.noMint, walletPubkey);
    const collateralAta = getAssociatedTokenAddressSync(account.collateralMint, walletPubkey);

    const tx = new Transaction();
    tx.add(ComputeBudgetProgram.setComputeUnitLimit({ units: 1_400_000 }));
    tx.add(
      createAssociatedTokenAccountIdempotentInstruction(
        walletPubkey,
        yesAta,
        walletPubkey,
        account.yesMint,
      ),
    );
    tx.add(
      createAssociatedTokenAccountIdempotentInstruction(
        walletPubkey,
        noAta,
        walletPubkey,
        account.noMint,
      ),
    );
    tx.add(
      createAssociatedTokenAccountIdempotentInstruction(
        walletPubkey,
        collateralAta,
        walletPubkey,
        account.collateralMint,
      ),
    );
    const withdrawIx = await this.client.ix.withdrawLiquidity({
      signer: walletPubkey,
      market: marketPubkey,
      sharesToBurn: pmAmmSdk.bn(input.sharesToBurnMicro),
      collateralMint: account.collateralMint,
    });
    tx.add(withdrawIx);

    const { blockhash, lastValidBlockHeight } = await withRpcRetry(
      () => this.connection.getLatestBlockhash("confirmed"),
      { maxAttempts: 3 },
      this.breaker,
    );
    tx.recentBlockhash = blockhash;
    tx.lastValidBlockHeight = lastValidBlockHeight;
    tx.feePayer = walletPubkey;

    return {
      transactionBase64: tx
        .serialize({ requireAllSignatures: false, verifySignatures: false })
        .toString("base64"),
      recentBlockhash: blockhash,
      lastValidBlockHeight,
      network: this.network,
      programId: this.programId.toBase58(),
      summary: {
        action: "PREDICT pm-AMM Withdraw Liquidity",
        marketAddress: input.marketAddress,
        marketTitle: pmAmmSdk.decodeName(account.name) || `Market #${account.marketId.toString()}`,
        sharesToBurnMicro: input.sharesToBurnMicro,
      },
    };
  }

  async prepareRedeemPairTransaction(input: {
    marketAddress: string;
    walletPublicKey: string;
    amountMicro: string;
  }) {
    const walletPubkey = new PublicKey(input.walletPublicKey);
    const marketPubkey = new PublicKey(input.marketAddress);
    const account = await this.client.fetchMarket(marketPubkey);
    if (!account) {
      throw new Error(`PREDICT market ${input.marketAddress} not found on ${this.network}`);
    }

    const collateralAta = getAssociatedTokenAddressSync(account.collateralMint, walletPubkey);
    const tx = new Transaction();
    tx.add(ComputeBudgetProgram.setComputeUnitLimit({ units: 1_400_000 }));
    tx.add(
      createAssociatedTokenAccountIdempotentInstruction(
        walletPubkey,
        collateralAta,
        walletPubkey,
        account.collateralMint,
      ),
    );
    tx.add(
      await this.client.ix.redeemPair({
        signer: walletPubkey,
        market: marketPubkey,
        amount: pmAmmSdk.bn(input.amountMicro),
        collateralMint: account.collateralMint,
      }),
    );

    const { blockhash, lastValidBlockHeight } = await withRpcRetry(
      () => this.connection.getLatestBlockhash("confirmed"),
      { maxAttempts: 3 },
      this.breaker,
    );
    tx.recentBlockhash = blockhash;
    tx.lastValidBlockHeight = lastValidBlockHeight;
    tx.feePayer = walletPubkey;

    return {
      transactionBase64: tx
        .serialize({ requireAllSignatures: false, verifySignatures: false })
        .toString("base64"),
      recentBlockhash: blockhash,
      lastValidBlockHeight,
      network: this.network,
      programId: this.programId.toBase58(),
      summary: {
        action: "PREDICT pm-AMM Redeem Pair",
        marketAddress: input.marketAddress,
        marketTitle: pmAmmSdk.decodeName(account.name) || `Market #${account.marketId.toString()}`,
        amountHuman: formatMicro(BigInt(input.amountMicro), this.collateralDecimals),
        collateralSymbol: this.collateralSymbol,
      },
    };
  }

  async prepareCreateMarketTransaction(input: {
    walletPublicKey: string;
    name: string;
    durationSecs: number;
    initialPriceBps: number;
    initialLiquidityMicro: number;
  }): Promise<{
    transactionBase64: string;
    recentBlockhash: string;
    lastValidBlockHeight: number;
    network: SolanaNetwork;
    programId: string;
    marketId: string;
    marketAddress: string;
    summary: {
      action: string;
      name: string;
      durationSecs: number;
      initialPriceBps: number;
      initialLiquidityHuman: string;
      collateralSymbol: string;
    };
    warnings: string[];
  }> {
    if (this.network === "mainnet-beta") {
      throw new Error("Mainnet market creation is explicitly gated off.");
    }
    const nameBytes = Buffer.byteLength(input.name, "utf8");
    if (nameBytes < 1 || nameBytes > 64) {
      throw new Error("Market name must be between 1 and 64 UTF-8 bytes.");
    }
    if (input.durationSecs < 300) {
      throw new Error("Market duration must be at least 300 seconds (5 minutes).");
    }
    if (input.initialPriceBps < 100 || input.initialPriceBps > 9900) {
      throw new Error("Initial YES price must be between 100 bps (1%) and 9900 bps (99%).");
    }

    const walletPubkey = new PublicKey(input.walletPublicKey);
    const marketId = pmAmmSdk.randomU48();
    const marketPda = this.client.marketPda(marketId);
    const endTs = Math.floor(Date.now() / 1000) + input.durationSecs;

    const tx = new Transaction();
    tx.add(ComputeBudgetProgram.setComputeUnitLimit({ units: pmAmmSdk.CU.HEAVY }));
    tx.add(
      await this.client.ix.initializeMarket({
        authority: walletPubkey,
        marketId,
        endTs,
        name: input.name,
        initialPriceBps: input.initialPriceBps,
        collateralMint: this.collateralMint,
      }),
    );

    if (input.initialLiquidityMicro > 0) {
      tx.add(
        await this.client.ix.depositLiquidity({
          signer: walletPubkey,
          market: marketPda,
          amount: input.initialLiquidityMicro,
          collateralMint: this.collateralMint,
        }),
      );
    }

    const { blockhash, lastValidBlockHeight } = await withRpcRetry(
      () => this.connection.getLatestBlockhash("confirmed"),
      { maxAttempts: 3 },
      this.breaker,
    );
    tx.recentBlockhash = blockhash;
    tx.lastValidBlockHeight = lastValidBlockHeight;
    tx.feePayer = walletPubkey;

    return {
      transactionBase64: tx
        .serialize({ requireAllSignatures: false, verifySignatures: false })
        .toString("base64"),
      recentBlockhash: blockhash,
      lastValidBlockHeight,
      network: this.network,
      programId: this.programId.toBase58(),
      marketId: String(marketId),
      marketAddress: marketPda.toBase58(),
      summary: {
        action: "PREDICT pm-AMM Create Binary Market",
        name: input.name,
        durationSecs: input.durationSecs,
        initialPriceBps: input.initialPriceBps,
        initialLiquidityHuman: formatMicro(input.initialLiquidityMicro, this.collateralDecimals),
        collateralSymbol: this.collateralSymbol,
      },
      warnings: [
        "Creating a market requires ~0.05 Devnet SOL for account rent plus initial mUSDC liquidity.",
        "As creator, your wallet becomes the manual resolution authority after market expiry.",
        PREDICT_RISK_DISCLOSURE,
      ],
    };
  }

  /**
   * Prepares an unsigned transaction to claim winnings from a resolved PREDICT market.
   */
  async prepareClaimWinningsTransaction(input: {
    marketAddress: string;
    walletPublicKey: string;
  }): Promise<{
    transactionBase64: string;
    recentBlockhash: string;
    lastValidBlockHeight: number;
    network: SolanaNetwork;
    programId: string;
    summary: { action: string; marketAddress: string; marketTitle: string };
  }> {
    if (this.network === "mainnet-beta") {
      throw new Error("Mainnet execution is explicitly gated off.");
    }
    const marketPubkey = new PublicKey(input.marketAddress);
    const walletPubkey = new PublicKey(input.walletPublicKey);
    const account = await withRpcRetry(
      () => this.client.fetchMarket(marketPubkey),
      { maxAttempts: 3 },
      this.breaker,
    );
    if (!account) throw new Error(`Market ${input.marketAddress} not found.`);
    if (!account.resolved) throw new Error("Market is not resolved yet; winnings cannot be claimed.");

    const tx = new Transaction();
    tx.add(ComputeBudgetProgram.setComputeUnitLimit({ units: 1_400_000 }));
    tx.add(
      await this.client.ix.claimWinnings({
        signer: walletPubkey,
        market: marketPubkey,
        collateralMint: account.collateralMint,
      }),
    );

    const { blockhash, lastValidBlockHeight } = await withRpcRetry(
      () => this.connection.getLatestBlockhash("confirmed"),
      { maxAttempts: 3 },
      this.breaker,
    );
    tx.recentBlockhash = blockhash;
    tx.lastValidBlockHeight = lastValidBlockHeight;
    tx.feePayer = walletPubkey;

    return {
      transactionBase64: tx
        .serialize({ requireAllSignatures: false, verifySignatures: false })
        .toString("base64"),
      recentBlockhash: blockhash,
      lastValidBlockHeight,
      network: this.network,
      programId: this.programId.toBase58(),
      summary: {
        action: "PREDICT Claim Winnings",
        marketAddress: input.marketAddress,
        marketTitle: pmAmmSdk.decodeName(account.name) || `Market #${account.marketId.toString()}`,
      },
    };
  }

  /**
   * Lists PREDICT Bet Vault v2 on-chain duels ("winner takes the pot, the pot is the liquidity").
   */
  async listBetVaults(limit = 20): Promise<{
    freshness: DataFreshness;
    observedAt: string;
    vaults: Array<{
      address: string;
      vaultId: string;
      name: string;
      yesTotalMicro: string;
      noTotalMicro: string;
      minTotalMicro: string;
      commitCount: number;
      commitEndAt: string;
      marketEndAt: string;
      launched: boolean;
      settled: boolean;
      voided: boolean;
      winningSide: "yes" | "no" | null;
      authority: string;
      resolver: string;
    }>;
  }> {
    const raw = await withRpcRetry(
      () => this.client.fetchAllBetVaults(),
      { maxAttempts: 3 },
      this.breaker,
    ).catch(() => []);

    const observedAt = new Date().toISOString();
    const vaults = raw
      .slice(0, limit)
      .map(({ publicKey, account }) => ({
        address: publicKey.toBase58(),
        vaultId: account.vaultId.toString(),
        name: pmAmmSdk.decodeName(account.name) || `Bet Vault #${account.vaultId.toString()}`,
        yesTotalMicro: account.yesTotal.toString(),
        noTotalMicro: account.noTotal.toString(),
        minTotalMicro: account.minTotal.toString(),
        commitCount: account.commitCount,
        commitEndAt: new Date(account.commitEndTs.toNumber() * 1000).toISOString(),
        marketEndAt: new Date(account.marketEndTs.toNumber() * 1000).toISOString(),
        launched: account.launched,
        settled: account.settled,
        voided: account.voided,
        winningSide: (account.winningSide === 1 ? "yes" : account.winningSide === 2 ? "no" : null) as
          | "yes"
          | "no"
          | null,
        authority: account.authority.toBase58(),
        resolver: account.resolver.toBase58(),
      }));

    return {
      freshness: this.network === "devnet" ? "TESTNET" : "LIVE",
      observedAt,
      vaults,
    };
  }

  /**
   * Prepares an unsigned transaction to create a PREDICT Bet Vault v2 on-chain duel (Devnet only).
   */
  async prepareCreateBetVaultTransaction(input: {
    walletPublicKey: string;
    name: string;
    commitDurationSecs: number;
    marketDurationSecs: number;
    minTotalMicro: number;
    lpBps?: number;
  }): Promise<{
    transactionBase64: string;
    recentBlockhash: string;
    lastValidBlockHeight: number;
    vaultId: string;
    vaultAddress: string;
    network: SolanaNetwork;
  }> {
    if (this.network === "mainnet-beta") {
      throw new Error("Mainnet execution is explicitly gated off.");
    }
    const walletPubkey = new PublicKey(input.walletPublicKey);
    const vaultId = pmAmmSdk.randomU48();
    const vaultPda = this.client.betVaultPda(vaultId);

    const tx = new Transaction();
    tx.add(ComputeBudgetProgram.setComputeUnitLimit({ units: 1_400_000 }));
    tx.add(
      await this.client.ix.initializeBetVault({
        authority: walletPubkey,
        vaultId,
        name: input.name,
        commitDurationSecs: Math.max(60, input.commitDurationSecs),
        marketDurationSecs: Math.max(300, input.marketDurationSecs),
        minTotal: input.minTotalMicro,
        lpBps: input.lpBps ?? 5000,
        collateralMint: this.collateralMint,
      }),
    );

    const { blockhash, lastValidBlockHeight } = await withRpcRetry(
      () => this.connection.getLatestBlockhash("confirmed"),
      { maxAttempts: 3 },
      this.breaker,
    );
    tx.recentBlockhash = blockhash;
    tx.lastValidBlockHeight = lastValidBlockHeight;
    tx.feePayer = walletPubkey;

    return {
      transactionBase64: tx
        .serialize({ requireAllSignatures: false, verifySignatures: false })
        .toString("base64"),
      recentBlockhash: blockhash,
      lastValidBlockHeight,
      vaultId: String(vaultId),
      vaultAddress: vaultPda.toBase58(),
      network: this.network,
    };
  }

  /**
   * Prepares an unsigned transaction to commit YES or NO stake to a PREDICT Bet Vault v2 duel.
   */
  async prepareBetCommitTransaction(input: {
    walletPublicKey: string;
    betVaultAddress: string;
    side: "yes" | "no";
    amountMicro: number;
  }): Promise<{
    transactionBase64: string;
    recentBlockhash: string;
    lastValidBlockHeight: number;
    network: SolanaNetwork;
  }> {
    if (this.network === "mainnet-beta") {
      throw new Error("Mainnet execution is explicitly gated off.");
    }
    const walletPubkey = new PublicKey(input.walletPublicKey);
    const betVaultPubkey = new PublicKey(input.betVaultAddress);
    const tx = new Transaction();
    tx.add(ComputeBudgetProgram.setComputeUnitLimit({ units: 1_400_000 }));
    tx.add(
      await this.client.ix.betCommit({
        signer: walletPubkey,
        betVault: betVaultPubkey,
        side: input.side,
        amount: input.amountMicro,
        collateralMint: this.collateralMint,
      }),
    );

    const { blockhash, lastValidBlockHeight } = await withRpcRetry(
      () => this.connection.getLatestBlockhash("confirmed"),
      { maxAttempts: 3 },
      this.breaker,
    );
    tx.recentBlockhash = blockhash;
    tx.lastValidBlockHeight = lastValidBlockHeight;
    tx.feePayer = walletPubkey;

    return {
      transactionBase64: tx
        .serialize({ requireAllSignatures: false, verifySignatures: false })
        .toString("base64"),
      recentBlockhash: blockhash,
      lastValidBlockHeight,
      network: this.network,
    };
  }
}
