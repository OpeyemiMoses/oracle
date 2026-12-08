"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Buffer } from "buffer";
import { Connection, Transaction } from "@solana/web3.js";
import {
  ConnectionProvider,
  WalletProvider as SolanaWalletProvider,
  useConnection,
  useWallet,
} from "@solana/wallet-adapter-react";
import { WalletModalProvider } from "@solana/wallet-adapter-react-ui";
import bs58 from "bs58";
import { oracleApi } from "@/lib/api";

if (typeof window !== "undefined" && !(window as unknown as { Buffer?: typeof Buffer }).Buffer) {
  (window as unknown as { Buffer: typeof Buffer }).Buffer = Buffer;
}

const TAP_SESSION_KEY = "oracle_tap_session_v1";
const NETWORK = process.env.NEXT_PUBLIC_SOLANA_NETWORK ?? "mainnet-beta";
const RPC_URL =
  typeof window !== "undefined"
    ? `${window.location.origin}/api/rpc`
    : "https://oracle.devhub.forum/api/rpc";

export interface PendingTxState {
  signature?: string;
  status: "SIGNING" | "SUBMITTING" | "PENDING" | "CONFIRMED" | "FAILED" | "UNKNOWN";
  label: string;
  explorerUrl?: string | null;
  error?: string | null;
}

export interface TapSessionState {
  armed: boolean;
  perTapCapUsdc: number;
  dailyCapUsdc: number;
  spentTodayUsdc: number;
  expiresAt: string;
}

interface OracleWalletContextValue {
  network: string;
  activePublicKey: string | null;
  isConnected: boolean;
  isAuthenticated: boolean;
  pendingTx: PendingTxState | null;
  setPendingTx: (tx: PendingTxState | null) => void;
  tapSession: TapSessionState | null;
  armTapSession: (caps: { perTapCapUsdc: number; dailyCapUsdc: number; expiresInHours: number }) => Promise<void>;
  revokeTapSession: () => void;
  recordTapSpend: (amountUsdc: number) => void;
  signAndSendPreparedTx: (transactionBase64: string) => Promise<string>;
  authenticateWalletSession: () => Promise<void>;
  connection: Connection;
}

const OracleWalletContext = createContext<OracleWalletContextValue | null>(null);

function OracleWalletInner({ children }: { children: React.ReactNode }) {
  const { connection } = useConnection();
  const standardWallet = useWallet();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [pendingTx, setPendingTx] = useState<PendingTxState | null>(null);
  const [tapSession, setTapSession] = useState<TapSessionState | null>(null);

  // Restore armed agent buying-key session caps from localStorage (tied to real connected wallet)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const savedTap = window.localStorage.getItem(TAP_SESSION_KEY);
    if (savedTap) {
      try {
        const parsed = JSON.parse(savedTap) as TapSessionState;
        if (parsed.armed && new Date(parsed.expiresAt).getTime() > Date.now()) {
          setTapSession(parsed);
        } else {
          window.localStorage.removeItem(TAP_SESSION_KEY);
        }
      } catch {
        window.localStorage.removeItem(TAP_SESSION_KEY);
      }
    }
  }, []);

  const standardPubkey = standardWallet.publicKey?.toBase58() ?? null;
  const activePublicKey = standardPubkey;

  const armTapSession = useCallback(
    async (caps: { perTapCapUsdc: number; dailyCapUsdc: number; expiresInHours: number }) => {
      if (!standardPubkey) {
        throw new Error("Connect your Solana Mainnet wallet first to arm an Agent Buying Key.");
      }
      const next: TapSessionState = {
        armed: true,
        perTapCapUsdc: Math.max(0.5, caps.perTapCapUsdc),
        dailyCapUsdc: Math.max(caps.perTapCapUsdc, caps.dailyCapUsdc),
        spentTodayUsdc: 0,
        expiresAt: new Date(Date.now() + Math.max(1, caps.expiresInHours) * 3_600_000).toISOString(),
      };
      if (typeof window !== "undefined") {
        window.localStorage.setItem(TAP_SESSION_KEY, JSON.stringify(next));
      }
      setTapSession(next);
    },
    [standardPubkey],
  );

  const revokeTapSession = useCallback(() => {
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(TAP_SESSION_KEY);
    }
    setTapSession(null);
  }, []);

  const recordTapSpend = useCallback((amountUsdc: number) => {
    setTapSession((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, spentTodayUsdc: prev.spentTodayUsdc + amountUsdc };
      if (typeof window !== "undefined") {
        window.localStorage.setItem(TAP_SESSION_KEY, JSON.stringify(updated));
      }
      return updated;
    });
  }, []);

  const signAndSendPreparedTx = useCallback(
    async (transactionBase64: string): Promise<string> => {
      const tx = Transaction.from(Buffer.from(transactionBase64, "base64"));

      // Refresh blockhash right before wallet signing if no partial signatures exist yet
      const hasExistingSig = tx.signatures.some((s) => s.signature !== null);
      if (!hasExistingSig) {
        try {
          const { blockhash, lastValidBlockHeight } =
            await connection.getLatestBlockhash("confirmed");
          tx.recentBlockhash = blockhash;
          tx.lastValidBlockHeight = lastValidBlockHeight;
        } catch {
          // Keep server-provided blockhash if client RPC lookup fails
        }
      }

      if (standardPubkey && standardWallet.signTransaction) {
        const signed = await standardWallet.signTransaction(tx);
        return await connection.sendRawTransaction(signed.serialize(), {
          skipPreflight: false,
          preflightCommitment: "confirmed",
          maxRetries: 3,
        });
      }

      if (standardPubkey && standardWallet.sendTransaction) {
        return await standardWallet.sendTransaction(tx, connection, {
          skipPreflight: false,
          preflightCommitment: "confirmed",
        });
      }

      throw new Error("No connected wallet available to sign transaction.");
    },
    [connection, standardPubkey, standardWallet],
  );

  const authenticateWalletSession = useCallback(async () => {
    if (!activePublicKey) throw new Error("Connect a wallet first.");
    const { nonce, message } = await oracleApi.requestAuthNonce(activePublicKey);
    const msgBytes = new TextEncoder().encode(message);

    if (!standardPubkey || !standardWallet.signMessage) {
      throw new Error("Connected wallet does not support message signing.");
    }
    const sigBytes = await standardWallet.signMessage(msgBytes);

    await oracleApi.verifyAuthSignature({
      publicKey: activePublicKey,
      nonce,
      signature: bs58.encode(sigBytes),
      label: standardWallet.wallet?.adapter.name,
    });
    setIsAuthenticated(true);
  }, [activePublicKey, standardPubkey, standardWallet]);

  const value = useMemo<OracleWalletContextValue>(
    () => ({
      network: NETWORK,
      activePublicKey,
      isConnected: Boolean(activePublicKey),
      isAuthenticated,
      pendingTx,
      setPendingTx,
      tapSession,
      armTapSession,
      revokeTapSession,
      recordTapSpend,
      signAndSendPreparedTx,
      authenticateWalletSession,
      connection,
    }),
    [
      activePublicKey,
      armTapSession,
      authenticateWalletSession,
      connection,
      isAuthenticated,
      pendingTx,
      recordTapSpend,
      revokeTapSession,
      signAndSendPreparedTx,
      tapSession,
    ],
  );

  return <OracleWalletContext.Provider value={value}>{children}</OracleWalletContext.Provider>;
}

export function OracleWalletProvider({ children }: { children: React.ReactNode }) {
  // Wallet Standard auto-discovers Phantom, Solflare, Backpack, etc.
  const wallets = useMemo(() => [], []);
  return (
    <ConnectionProvider endpoint={RPC_URL}>
      <SolanaWalletProvider wallets={wallets} autoConnect>
        <WalletModalProvider>
          <OracleWalletInner>{children}</OracleWalletInner>
        </WalletModalProvider>
      </SolanaWalletProvider>
    </ConnectionProvider>
  );
}

export function useOracleWallet() {
  const ctx = useContext(OracleWalletContext);
  if (!ctx) {
    throw new Error("useOracleWallet must be used inside OracleWalletProvider");
  }
  return ctx;
}
