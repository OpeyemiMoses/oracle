import {
  ComputeBudgetProgram,
  Connection,
  Keypair,
  PublicKey,
  SystemProgram,
  Transaction,
  TransactionInstruction,
  type Commitment,
} from "@solana/web3.js";
export { ComputeBudgetProgram, Keypair, PublicKey, Transaction, TransactionInstruction };
import {
  createAssociatedTokenAccountIdempotentInstruction,
  createTransferInstruction,
  getAssociatedTokenAddressSync,
} from "@solana/spl-token";
import type { SolanaNetwork } from "@oracle/validation";

export const DEFAULT_MAINNET_RPC = "https://api.mainnet-beta.solana.com";
export const DEFAULT_DEVNET_RPC = DEFAULT_MAINNET_RPC;

export function getSolanaNetwork(): SolanaNetwork {
  const raw = process.env.SOLANA_NETWORK ?? process.env.NEXT_PUBLIC_SOLANA_NETWORK ?? "mainnet-beta";
  if (raw === "mainnet-beta" || raw === "devnet" || raw === "testnet" || raw === "localnet") {
    return raw;
  }
  return "mainnet-beta";
}

export function getSolanaRpcUrl(): string {
  return process.env.SOLANA_RPC_URL ?? process.env.NEXT_PUBLIC_SOLANA_RPC_URL ?? DEFAULT_MAINNET_RPC;
}

export function createSolanaConnection(
  rpcUrl: string = getSolanaRpcUrl(),
  commitment: Commitment = "confirmed",
): Connection {
  return new Connection(rpcUrl, { commitment });
}

export function getExplorerUrl(
  value: string,
  kind: "tx" | "account",
  network: SolanaNetwork = getSolanaNetwork(),
): string | null {
  if (!value || value.trim().length < 32) return null;
  const cluster = network === "mainnet-beta" ? "" : `?cluster=${encodeURIComponent(network)}`;
  const segment = kind === "tx" ? "tx" : "account";
  return `https://solscan.io/${segment}/${encodeURIComponent(value)}${cluster}`;
}

export interface RetryOptions {
  maxAttempts?: number;
  baseDelayMs?: number;
  maxDelayMs?: number;
}

export class RpcCircuitBreaker {
  private failureCount = 0;
  private openedAt: number | null = null;

  constructor(
    private readonly threshold = 5,
    private readonly cooldownMs = 20_000,
  ) {}

  canExecute(): boolean {
    if (this.openedAt === null) return true;
    if (Date.now() - this.openedAt >= this.cooldownMs) {
      this.openedAt = null;
      this.failureCount = 0;
      return true;
    }
    return false;
  }

  recordSuccess(): void {
    this.failureCount = 0;
    this.openedAt = null;
  }

  recordFailure(): void {
    this.failureCount += 1;
    if (this.failureCount >= this.threshold) {
      this.openedAt = Date.now();
    }
  }
}

export async function withRpcRetry<T>(
  fn: () => Promise<T>,
  options: RetryOptions = {},
  breaker?: RpcCircuitBreaker,
): Promise<T> {
  if (breaker && !breaker.canExecute()) {
    throw new Error("Solana RPC circuit breaker is open; provider temporarily unavailable");
  }
  const maxAttempts = options.maxAttempts ?? 3;
  const baseDelayMs = options.baseDelayMs ?? 300;
  const maxDelayMs = options.maxDelayMs ?? 3_000;

  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const result = await fn();
      breaker?.recordSuccess();
      return result;
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isRetryable =
        msg.includes("429") ||
        msg.includes("Too Many Requests") ||
        msg.includes("fetch failed") ||
        msg.includes("ETIMEDOUT") ||
        msg.includes("ECONNRESET");
      if (!isRetryable || attempt === maxAttempts) {
        breaker?.recordFailure();
        throw err;
      }
      const jitter = Math.floor(Math.random() * 150);
      const delay = Math.min(baseDelayMs * 2 ** (attempt - 1) + jitter, maxDelayMs);
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
  throw lastError;
}

export interface WalletBalances {
  wallet: string;
  network: SolanaNetwork;
  solLamports: string;
  solHuman: string;
  collateralMint: string;
  collateralMicro: string;
  collateralHuman: string;
  collateralDecimals: number;
  observedAt: string;
}

export async function getWalletBalances(
  connection: Connection,
  walletAddress: string,
  collateralMintAddress: string,
  collateralDecimals = 6,
  network: SolanaNetwork = getSolanaNetwork(),
): Promise<WalletBalances> {
  const owner = new PublicKey(walletAddress);
  const mint = new PublicKey(collateralMintAddress);
  const ata = getAssociatedTokenAddressSync(mint, owner);

  const [lamports, tokenAccount] = await withRpcRetry(() =>
    Promise.all([
      connection.getBalance(owner, "confirmed"),
      connection.getTokenAccountBalance(ata, "confirmed").catch(() => null),
    ]),
  );

  const collateralMicro = tokenAccount?.value.amount ?? "0";
  const solHuman = (lamports / 1_000_000_000).toFixed(4);
  const collateralHuman = (Number(collateralMicro) / 10 ** collateralDecimals).toFixed(2);

  return {
    wallet: walletAddress,
    network,
    solLamports: String(lamports),
    solHuman,
    collateralMint: collateralMintAddress,
    collateralMicro,
    collateralHuman,
    collateralDecimals,
    observedAt: new Date().toISOString(),
  };
}

export interface ReconciledTransactionStatus {
  signature: string;
  network: SolanaNetwork;
  status: "PENDING" | "CONFIRMED" | "FAILED" | "UNKNOWN";
  confirmationStatus: string | null;
  slot: number | null;
  blockTime: string | null;
  error: string | null;
  explorerUrl: string | null;
  checkedAt: string;
}

export async function reconcileSignature(
  connection: Connection,
  signature: string,
  network: SolanaNetwork = getSolanaNetwork(),
): Promise<ReconciledTransactionStatus> {
  const checkedAt = new Date().toISOString();
  const explorerUrl = getExplorerUrl(signature, "tx", network);

  const statusResp = await withRpcRetry(() =>
    connection.getSignatureStatuses([signature], { searchTransactionHistory: true }),
  );
  const info = statusResp.value[0];

  if (!info) {
    return {
      signature,
      network,
      status: "UNKNOWN",
      confirmationStatus: null,
      slot: null,
      blockTime: null,
      error: null,
      explorerUrl,
      checkedAt,
    };
  }

  let blockTime: string | null = null;
  try {
    const bt = await connection.getBlockTime(info.slot);
    if (bt) blockTime = new Date(bt * 1000).toISOString();
  } catch {
    // Non-fatal: slot is authoritative
  }

  if (info.err) {
    return {
      signature,
      network,
      status: "FAILED",
      confirmationStatus: info.confirmationStatus ?? null,
      slot: info.slot,
      blockTime,
      error: typeof info.err === "string" ? info.err : JSON.stringify(info.err),
      explorerUrl,
      checkedAt,
    };
  }

  if (info.confirmationStatus === "confirmed" || info.confirmationStatus === "finalized") {
    return {
      signature,
      network,
      status: "CONFIRMED",
      confirmationStatus: info.confirmationStatus,
      slot: info.slot,
      blockTime,
      error: null,
      explorerUrl,
      checkedAt,
    };
  }

  return {
    signature,
    network,
    status: "PENDING",
    confirmationStatus: info.confirmationStatus ?? "processed",
    slot: info.slot,
    blockTime,
    error: null,
    explorerUrl,
    checkedAt,
  };
}

/**
 * Sweeps all SPL collateral (mUSDC) and excess SOL (leaving a 0.005 SOL gas reserve)
 * from a linked Buying Key directly back to its verified owner wallet in one atomic tx.
 */
export async function sweepBuyingKeyToOwner(args: {
  connection: Connection;
  buyingKeypair: Keypair;
  ownerWalletAddress: string;
  collateralMintAddress: string;
  collateralDecimals?: number;
}): Promise<{
  signature: string;
  sweptCollateralMicro: string;
  sweptCollateralHuman: string;
  sweptSolLamports: number;
  sweptSolHuman: string;
}> {
  const { connection, buyingKeypair, ownerWalletAddress, collateralMintAddress } = args;
  const decimals = args.collateralDecimals ?? 6;
  const ownerPubkey = new PublicKey(ownerWalletAddress);
  const mintPubkey = new PublicKey(collateralMintAddress);
  const sourceAta = getAssociatedTokenAddressSync(mintPubkey, buyingKeypair.publicKey);
  const destAta = getAssociatedTokenAddressSync(mintPubkey, ownerPubkey);

  const [lamports, tokenBalResp] = await Promise.all([
    connection.getBalance(buyingKeypair.publicKey, "confirmed"),
    connection.getTokenAccountBalance(sourceAta, "confirmed").catch(() => null),
  ]);

  const tokenAmountBigInt = BigInt(tokenBalResp?.value?.amount ?? "0");
  // Leave 0.005 SOL (5,000,000 lamports) so the Buying Key stays rent/gas-viable if reused
  const reserveLamports = 5_000_000;
  const excessLamports = Math.max(0, lamports - reserveLamports);

  if (tokenAmountBigInt === 0n && excessLamports === 0) {
    throw new Error("Buying Key has no withdrawable mUSDC or excess SOL (above 0.005 SOL gas reserve).");
  }

  const tx = new Transaction();
  if (tokenAmountBigInt > 0n) {
    tx.add(
      createAssociatedTokenAccountIdempotentInstruction(
        buyingKeypair.publicKey,
        destAta,
        ownerPubkey,
        mintPubkey,
      ),
    );
    tx.add(
      createTransferInstruction(sourceAta, destAta, buyingKeypair.publicKey, tokenAmountBigInt),
    );
  }
  if (excessLamports > 0) {
    tx.add(
      SystemProgram.transfer({
        fromPubkey: buyingKeypair.publicKey,
        toPubkey: ownerPubkey,
        lamports: excessLamports,
      }),
    );
  }

  const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash("confirmed");
  tx.recentBlockhash = blockhash;
  tx.lastValidBlockHeight = lastValidBlockHeight;
  tx.feePayer = buyingKeypair.publicKey;
  tx.partialSign(buyingKeypair);

  const signature = await connection.sendRawTransaction(tx.serialize(), { skipPreflight: false });
  return {
    signature,
    sweptCollateralMicro: tokenAmountBigInt.toString(),
    sweptCollateralHuman: (Number(tokenAmountBigInt) / 10 ** decimals).toFixed(2),
    sweptSolLamports: excessLamports,
    sweptSolHuman: (excessLamports / 1_000_000_000).toFixed(4),
  };
}
