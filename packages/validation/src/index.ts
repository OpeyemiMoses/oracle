import { z } from "zod";

export const DataFreshnessSchema = z.enum([
  "LIVE",
  "INDEXED",
  "CACHED",
  "STALE",
  "TESTNET",
  "SIMULATED",
  "UNAVAILABLE",
]);
export type DataFreshness = z.infer<typeof DataFreshnessSchema>;

export const SolanaNetworkSchema = z.enum(["devnet", "mainnet-beta", "testnet", "localnet"]);
export type SolanaNetwork = z.infer<typeof SolanaNetworkSchema>;

export const SolanaPublicKeySchema = z
  .string()
  .trim()
  .regex(/^[1-9A-HJ-NP-Za-km-z]{32,44}$/, "Invalid Solana base58 public key");

export const SolanaSignatureSchema = z
  .string()
  .trim()
  .regex(/^[1-9A-HJ-NP-Za-km-z]{64,90}$/, "Invalid Solana transaction signature");

export const SwapDirectionSchema = z.enum([
  "usdcToYes",
  "usdcToNo",
  "yesToUsdc",
  "noToUsdc",
  "yesToNo",
  "noToYes",
]);
export type SwapDirection = z.infer<typeof SwapDirectionSchema>;

export const MarketStatusSchema = z.enum([
  "ACTIVE",
  "EXPIRED",
  "RESOLVED",
  "PAUSED",
  "CANCELLED",
]);
export type MarketStatus = z.infer<typeof MarketStatusSchema>;

export const MarketCategorySchema = z.enum([
  "Crypto",
  "Sports",
  "Politics",
  "Technology",
  "Business",
  "World",
  "Culture",
  "Other",
]);
export type MarketCategory = z.infer<typeof MarketCategorySchema>;

export const MarketListQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  category: MarketCategorySchema.optional(),
  status: z.enum(["ACTIVE", "EXPIRED", "RESOLVED", "ALL"]).default("ACTIVE"),
  sort: z.enum(["liquidity", "closeTime", "newest", "yesPrice"]).default("liquidity"),
  limit: z.coerce.number().int().min(1).max(100).default(24),
  offset: z.coerce.number().int().min(0).default(0),
});
export type MarketListQuery = z.infer<typeof MarketListQuerySchema>;

export const PredictionQuoteInputSchema = z.object({
  marketAddress: SolanaPublicKeySchema,
  direction: SwapDirectionSchema,
  /** Raw 6-decimal integer units as string or safe integer (e.g. "5000000" = 5 mUSDC) */
  amountInMicro: z.coerce.number().int().positive().max(1_000_000_000_000),
  slippageBps: z.coerce.number().int().min(10).max(5000).default(100),
});
export type PredictionQuoteInput = z.infer<typeof PredictionQuoteInputSchema>;

export const PrepareTradeInputSchema = PredictionQuoteInputSchema.extend({
  walletPublicKey: SolanaPublicKeySchema,
  idempotencyKey: z.string().trim().min(8).max(128).optional(),
});
export type PrepareTradeInput = z.infer<typeof PrepareTradeInputSchema>;

export const ReconcileTransactionInputSchema = z.object({
  signature: SolanaSignatureSchema,
  walletPublicKey: SolanaPublicKeySchema,
  marketAddress: SolanaPublicKeySchema.optional(),
  actionType: z
    .enum(["PREDICT_SWAP", "PREDICT_CREATE_MARKET", "PREDICT_CLAIM", "PREDICT_ADD_LP", "PREDICT_REMOVE_LP"])
    .default("PREDICT_SWAP"),
  idempotencyKey: z.string().trim().min(8).max(128).optional(),
});
export type ReconcileTransactionInput = z.infer<typeof ReconcileTransactionInputSchema>;

export const WalletNonceRequestSchema = z.object({
  publicKey: SolanaPublicKeySchema,
});

export const WalletVerifyRequestSchema = z.object({
  publicKey: SolanaPublicKeySchema,
  nonce: z.string().trim().min(16).max(128),
  signature: z.string().trim().min(32).max(200),
  label: z.string().trim().max(64).optional(),
});

export const FaucetRequestSchema = z.object({
  wallet: SolanaPublicKeySchema,
});

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    details?: unknown;
    traceId?: string;
  };
}

export interface PredictionMarketOutcome {
  id: "yes" | "no";
  label: string;
  mint: string;
  price: number;
  reserveMicro: string;
}

export interface PredictionMarketDTO {
  marketId: string;
  address: string;
  provider: "predict-pm-amm";
  network: SolanaNetwork;
  programId: string;
  collateralMint: string;
  collateralSymbol: string;
  collateralDecimals: number;
  marketType: "binary";
  title: string;
  category: MarketCategory;
  creator: string;
  yesMint: string;
  noMint: string;
  outcomes: [PredictionMarketOutcome, PredictionMarketOutcome];
  liquidityMicro: string;
  lEff: number;
  endTs: number;
  closeAt: string;
  secondsLeft: number;
  status: MarketStatus;
  winningSide: "yes" | "no" | null;
  feeBps: number;
  resolutionAuthority: string;
  resolutionDisclosure: string;
  freshness: DataFreshness;
  observedAt: string;
}

export interface PredictionQuoteDTO {
  marketAddress: string;
  direction: SwapDirection;
  amountInMicro: string;
  expectedOutMicro: string;
  minOutMicro: string;
  feeMicro: string;
  feeBps: number;
  slippageBps: number;
  avgPrice: number;
  spotYesPriceBefore: number;
  quotedAt: string;
  expiresAt: string;
  freshness: DataFreshness;
}

export interface UnsignedTransactionBundleDTO {
  transactionBase64: string;
  recentBlockhash: string;
  lastValidBlockHeight: number;
  network: SolanaNetwork;
  programId: string;
  quote: PredictionQuoteDTO;
  summary: {
    action: string;
    marketAddress: string;
    marketTitle: string;
    direction: SwapDirection;
    inputAmountHuman: string;
    inputSymbol: string;
    expectedOutputHuman: string;
    outputSymbol: string;
    minOutputHuman: string;
    feeHuman: string;
    slippageBps: number;
    createsMissingAtas: boolean;
  };
  warnings: string[];
}

export interface PredictionPositionDTO {
  marketAddress: string;
  marketId: string;
  marketTitle: string;
  status: MarketStatus;
  winningSide: "yes" | "no" | null;
  yesMint: string;
  noMint: string;
  yesBalanceMicro: string;
  noBalanceMicro: string;
  yesPrice: number;
  noPrice: number;
  estimatedValueMicro: string;
  claimable: boolean;
  freshness: DataFreshness;
  reconciledAt: string;
}
