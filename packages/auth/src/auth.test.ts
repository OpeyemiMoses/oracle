import { describe, expect, it } from "vitest";
import nacl from "tweetnacl";
import bs58 from "bs58";
import { buildWalletSignInMessage, generateNonce, verifySolanaWalletSignature } from "./index.js";

describe("@oracle/auth wallet signature verification", () => {
  it("verifies a valid ed25519 Solana wallet signature and rejects tampered messages", () => {
    const kp = nacl.sign.keyPair();
    const publicKey = bs58.encode(kp.publicKey);
    const nonce = generateNonce();
    const message = buildWalletSignInMessage({
      domain: "localhost:3000",
      publicKey,
      nonce,
      network: "devnet",
      issuedAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 300_000).toISOString(),
    });

    const sig = nacl.sign.detached(new TextEncoder().encode(message), kp.secretKey);
    const signatureBase58 = bs58.encode(sig);

    expect(
      verifySolanaWalletSignature({ message, signatureBase58, publicKeyBase58: publicKey }),
    ).toBe(true);

    expect(
      verifySolanaWalletSignature({
        message: `${message} tampered`,
        signatureBase58,
        publicKeyBase58: publicKey,
      }),
    ).toBe(false);
  });
});
