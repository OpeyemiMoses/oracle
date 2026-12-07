import { createHash, randomBytes } from "node:crypto";
import bs58 from "bs58";
import nacl from "tweetnacl";

export interface WalletSignInMessageParams {
  domain: string;
  publicKey: string;
  nonce: string;
  network: string;
  issuedAt: string;
  expiresAt: string;
}

export function generateNonce(): string {
  return randomBytes(24).toString("hex");
}

export function generateSessionToken(): string {
  return randomBytes(32).toString("hex");
}

export function hashToken(token: string, secret: string = process.env.AUTH_SECRET ?? "dev-secret"): string {
  return createHash("sha256").update(`${secret}:${token}`).digest("hex");
}

export function buildWalletSignInMessage(params: WalletSignInMessageParams): string {
  return [
    `${params.domain} wants you to sign in with your Solana account:`,
    params.publicKey,
    "",
    "Sign this message to prove wallet ownership for ORACLE. This does not trigger a blockchain transaction or cost SOL.",
    "",
    `Network: ${params.network}`,
    `Nonce: ${params.nonce}`,
    `Issued At: ${params.issuedAt}`,
    `Expiration Time: ${params.expiresAt}`,
  ].join("\n");
}

export function verifySolanaWalletSignature(args: {
  message: string;
  signatureBase58: string;
  publicKeyBase58: string;
}): boolean {
  try {
    const messageBytes = new TextEncoder().encode(args.message);
    const signatureBytes = bs58.decode(args.signatureBase58);
    const publicKeyBytes = bs58.decode(args.publicKeyBase58);
    if (signatureBytes.length !== 64 || publicKeyBytes.length !== 32) {
      return false;
    }
    return nacl.sign.detached.verify(messageBytes, signatureBytes, publicKeyBytes);
  } catch {
    return false;
  }
}
