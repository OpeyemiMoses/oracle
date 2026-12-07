import type {
  DataFreshness,
  PredictionMarketDTO,
  PredictionPositionDTO,
  PredictionQuoteDTO,
  SwapDirection,
  UnsignedTransactionBundleDTO,
} from "@oracle/validation";

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: {
      "content-type": "application/json",
      ...(init?.headers ?? {}),
    },
    credentials: "include",
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg =
      (body as { error?: { message?: string } })?.error?.message ??
      `Request failed with HTTP ${res.status}`;
    throw new Error(msg);
  }
  return body as T;
}

export interface MarketListResponse {
  provider: string;
  network: string;
  freshness: DataFreshness;
  observedAt: string;
  total: number;
  limit: number;
  offset: number;
  items: PredictionMarketDTO[];
}

export interface PortfolioSummaryResponse {
  wallet: string;
  network: string;
  freshness: DataFreshness;
  observedAt: string;
  balances: {
    solLamports: string;
    solHuman: string;
    collateralMint: string;
    collateralMicro: string;
    collateralHuman: string;
    collateralDecimals: number;
    observedAt: string;
  };
  predictions: {
    count: number;
    estimatedValueMicro: string;
    estimatedValueHuman: string;
    positions: PredictionPositionDTO[];
  };
  totals: {
    collateralPlusPredictionsMicro: string;
    collateralPlusPredictionsHuman: string;
    currency: string;
    note: string;
  };
  recentTransactions: Array<{
    id: string;
    signature: string | null;
    actionType: string;
    status: string;
    network: string;
    submittedAt: string;
    confirmedAt: string | null;
    explorerUrl: string | null;
  }>;
}

export const oracleApi = {
  getHealth: () =>
    apiFetch<{
      status: string;
      network: string;
      checkedAt: string;
      providers: Array<{
        provider: string;
        status: string;
        latencyMs: number | null;
        details?: string;
      }>;
    }>("/api/v1/health"),

  listMarkets: (params: {
    search?: string;
    category?: string;
    status?: string;
    sort?: string;
    limit?: number;
    offset?: number;
  }) => {
    const qs = new URLSearchParams();
    if (params.search) qs.set("search", params.search);
    if (params.category) qs.set("category", params.category);
    if (params.status) qs.set("status", params.status);
    if (params.sort) qs.set("sort", params.sort);
    if (params.limit) qs.set("limit", String(params.limit));
    if (params.offset) qs.set("offset", String(params.offset));
    return apiFetch<MarketListResponse>(`/api/v1/markets?${qs.toString()}`);
  },

  getMarket: (marketId: string) =>
    apiFetch<PredictionMarketDTO>(`/api/v1/markets/${encodeURIComponent(marketId)}`),

  getQuote: (input: {
    marketAddress: string;
    direction: SwapDirection;
    amountInMicro: number;
    slippageBps: number;
  }) =>
    apiFetch<PredictionQuoteDTO>("/api/v1/markets/quote", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  prepareTrade: (input: {
    marketAddress: string;
    direction: SwapDirection;
    amountInMicro: number;
    slippageBps: number;
    walletPublicKey: string;
    idempotencyKey?: string;
  }) =>
    apiFetch<UnsignedTransactionBundleDTO>("/api/v1/markets/trade/prepare", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  requestFaucet: (wallet: string) =>
    apiFetch<{
      ok: boolean;
      signature?: string;
      amount?: number;
      sol?: number;
      explorerUrl?: string | null;
    }>("/api/v1/markets/faucet", {
      method: "POST",
      body: JSON.stringify({ wallet }),
    }),

  reconcileTransaction: (input: {
    signature: string;
    walletPublicKey: string;
    marketAddress?: string;
    actionType?: "PREDICT_SWAP";
    idempotencyKey?: string;
  }) =>
    apiFetch<{
      id: string;
      signature: string;
      network: string;
      status: "PENDING" | "CONFIRMED" | "FAILED" | "UNKNOWN";
      confirmationStatus: string | null;
      slot: number | null;
      blockTime: string | null;
      error: string | null;
      explorerUrl: string | null;
      checkedAt: string;
    }>("/api/v1/transactions/reconcile", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  getPortfolioSummary: (wallet: string) =>
    apiFetch<PortfolioSummaryResponse>(
      `/api/v1/portfolio/summary?wallet=${encodeURIComponent(wallet)}`,
    ),

  requestAuthNonce: (publicKey: string) =>
    apiFetch<{ nonce: string; message: string; expiresAt: string }>("/api/v1/auth/nonce", {
      method: "POST",
      body: JSON.stringify({ publicKey }),
    }),

  verifyAuthSignature: (input: {
    publicKey: string;
    nonce: string;
    signature: string;
    label?: string;
  }) =>
    apiFetch<{ authenticated: boolean; user: { id: string; username: string } }>(
      "/api/v1/auth/verify",
      {
        method: "POST",
        body: JSON.stringify(input),
      },
    ),

  listPerpsMarkets: () =>
    apiFetch<{
      provider: string;
      network: string;
      freshness: DataFreshness;
      tradingEnabled: boolean;
      gated: boolean;
      observedAt: string;
      total?: number;
      markets: Array<Record<string, unknown>>;
    }>("/api/v1/perps/markets"),
};
