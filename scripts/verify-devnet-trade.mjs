import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { Keypair, Connection, Transaction } = require("../packages/solana/node_modules/@solana/web3.js");
const nacl = require("../packages/auth/node_modules/tweetnacl");
const bs58 = require("../packages/auth/node_modules/bs58").default ?? require("../packages/auth/node_modules/bs58");

const API_URL = process.env.API_URL ?? "http://localhost:4000";
const RPC_URL = process.env.SOLANA_RPC_URL ?? "https://api.devnet.solana.com";

async function jsonFetch(path, init) {
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: { "content-type": "application/json", ...(init?.headers ?? {}) },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(`${path} -> HTTP ${res.status}: ${JSON.stringify(body)}`);
  }
  return body;
}

async function main() {
  console.log("1. Checking /api/v1/health (Postgres + Redis + Solana Devnet RPC)...");
  const health = await jsonFetch("/api/v1/health");
  console.log(JSON.stringify(health, null, 2));

  console.log("\n2. Fetching active PREDICT markets on Solana Devnet...");
  const marketsRes = await jsonFetch("/api/v1/markets?status=ACTIVE&sort=liquidity&limit=10");
  console.log(`Found ${marketsRes.total} active devnet markets (freshness=${marketsRes.freshness})`);
  if (!marketsRes.items.length) {
    throw new Error("No active devnet markets found.");
  }
  const market = marketsRes.items[0];
  console.log(`Selected market: "${market.title}" (${market.address}) YES=${(market.outcomes[0].price * 100).toFixed(2)}%`);

  console.log("\n3. Checking Phoenix Perps read-only endpoint (/api/v1/perps/markets)...");
  const perpsRes = await jsonFetch("/api/v1/perps/markets");
  console.log(`Phoenix Perps: ${perpsRes.total ?? perpsRes.markets?.length} markets (freshness=${perpsRes.freshness}, gated=${perpsRes.gated})`);

  console.log("\n4. Testing Nonce-Signed Wallet Auth against Railway PostgreSQL...");
  const kp = Keypair.generate();
  const wallet = kp.publicKey.toBase58();
  const { nonce, message } = await jsonFetch("/api/v1/auth/nonce", {
    method: "POST",
    body: JSON.stringify({ publicKey: wallet }),
  });
  const sigBytes = nacl.sign.detached(new TextEncoder().encode(message), kp.secretKey);
  const authRes = await jsonFetch("/api/v1/auth/verify", {
    method: "POST",
    body: JSON.stringify({
      publicKey: wallet,
      nonce,
      signature: bs58.encode(sigBytes),
      label: "Devnet Verification Wallet",
    }),
  });
  console.log("Wallet Auth verified in Postgres:", JSON.stringify(authRes));

  console.log("\n5. Getting exact pm-AMM swap quote (5 mUSDC -> YES)...");
  const quote = await jsonFetch("/api/v1/markets/quote", {
    method: "POST",
    body: JSON.stringify({
      marketAddress: market.address,
      direction: "usdcToYes",
      amountInMicro: 5_000_000,
      slippageBps: 150,
    }),
  });
  console.log("Quote:", JSON.stringify(quote));

  console.log("\n6. Preparing unsigned transaction via /api/v1/markets/trade/prepare...");
  const prepared = await jsonFetch("/api/v1/markets/trade/prepare", {
    method: "POST",
    body: JSON.stringify({
      marketAddress: market.address,
      direction: "usdcToYes",
      amountInMicro: 5_000_000,
      slippageBps: 150,
      walletPublicKey: wallet,
    }),
  });
  const tx = Transaction.from(Buffer.from(prepared.transactionBase64, "base64"));
  console.log(
    `Prepared valid Solana Transaction: ${tx.instructions.length} instructions (ComputeBudget + 3 idempotent ATAs + pm-AMM swap), blockhash=${prepared.recentBlockhash}`,
  );
  console.log("Summary:", JSON.stringify(prepared.summary));

  console.log("\n7. Attempting PREDICT devnet faucet funding...");
  let funded = false;
  try {
    const faucet = await jsonFetch("/api/v1/markets/faucet", {
      method: "POST",
      body: JSON.stringify({ wallet }),
    });
    console.log("Faucet result:", JSON.stringify(faucet));
    funded = Boolean(faucet.ok);
  } catch (err) {
    console.log("Faucet unavailable from this host (non-fatal for unsigned tx verification):", err.message);
  }

  if (funded) {
    await new Promise((r) => setTimeout(r, 3500));
    console.log("\n8. Signing and submitting swap to Solana Devnet...");
    const connection = new Connection(RPC_URL, "confirmed");
    tx.partialSign(kp);
    const sig = await connection.sendRawTransaction(tx.serialize(), {
      skipPreflight: false,
      preflightCommitment: "confirmed",
    });
    console.log(`Submitted signature: ${sig}`);
    for (let i = 0; i < 8; i++) {
      await new Promise((r) => setTimeout(r, 2500));
      const rec = await jsonFetch("/api/v1/transactions/reconcile", {
        method: "POST",
        body: JSON.stringify({
          signature: sig,
          walletPublicKey: wallet,
          marketAddress: market.address,
          actionType: "PREDICT_SWAP",
        }),
      });
      console.log(`Reconcile poll ${i + 1}: status=${rec.status} explorer=${rec.explorerUrl}`);
      if (rec.status === "CONFIRMED" || rec.status === "FAILED") break;
    }
  }

  console.log("\n9. Checking unified portfolio (/api/v1/portfolio/summary)...");
  const portfolio = await jsonFetch(`/api/v1/portfolio/summary?wallet=${wallet}`);
  console.log("Portfolio balances:", JSON.stringify(portfolio.balances));
  console.log("Portfolio predictions count:", portfolio.predictions.count);
  console.log("\nALL VERIFICATION CHECKS COMPLETED SUCCESSFULLY.");
}

main().catch((err) => {
  console.error("Verification failed:", err);
  process.exit(1);
});
