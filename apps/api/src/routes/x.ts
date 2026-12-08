import crypto from "node:crypto";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { prisma } from "@oracle/database";
import {
  Keypair,
  Transaction,
  createSolanaConnection,
  getExplorerUrl,
  getSolanaNetwork,
  getWalletBalances,
  reconcileSignature,
  sweepBuyingKeyToOwner,
} from "@oracle/solana";
import type { PredictPmAmmProvider } from "@oracle/protocol-predict";

function getEncryptionKey(): Buffer {
  const secret = process.env.AUTH_SECRET ?? "oracle_mainnet_x_binding_key_32bytes";
  return crypto.createHash("sha256").update(secret).digest();
}

function encryptSecretKey(secretKey: Uint8Array): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", getEncryptionKey(), iv);
  const enc = Buffer.concat([cipher.update(Buffer.from(secretKey)), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("base64")}.${tag.toString("base64")}.${enc.toString("base64")}`;
}

function decryptSecretKey(payload: string): Uint8Array {
  const [ivB64, tagB64, dataB64] = payload.split(".");
  if (!ivB64 || !tagB64 || !dataB64) throw new Error("Invalid encrypted key payload");
  const decipher = crypto.createDecipheriv(
    "aes-256-gcm",
    getEncryptionKey(),
    Buffer.from(ivB64, "base64"),
  );
  decipher.setAuthTag(Buffer.from(tagB64, "base64"));
  const dec = Buffer.concat([decipher.update(Buffer.from(dataB64, "base64")), decipher.final()]);
  return new Uint8Array(dec);
}

interface LinkedXBinding {
  handle: string;
  ownerWallet: string | null;
  buyingKeyPublicKey: string;
  encryptedSecret: string;
  perTradeCapUsdc: number;
  dailyCapUsdc: number;
  expiresAt: string;
  revoked: boolean;
}

async function getLatestXBinding(rawHandle: string): Promise<LinkedXBinding | null> {
  const normalized = (rawHandle.startsWith("@") ? rawHandle : `@${rawHandle}`).toLowerCase();
  const row = await prisma.auditLog.findFirst({
    where: {
      action: "X_HANDLE_BINDING",
      resourceType: "X_HANDLE",
      resourceId: normalized,
    },
    orderBy: { createdAt: "desc" },
  });
  if (!row || !row.metadata) return null;
  return row.metadata as unknown as LinkedXBinding;
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&gt;/gi, ">")
    .replace(/&lt;/gi, "<")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'");
}

async function executeAutonomousXCommand(args: {
  predictProvider: PredictPmAmmProvider;
  senderHandle: string;
  commandText: string;
  tweetId?: string;
}): Promise<{
  executed: boolean;
  action?: "SWAP" | "CREATE_MARKET";
  reason?: string;
  signature?: string;
  explorerUrl?: string | null;
  status?: string;
  marketTitle?: string;
  marketAddress?: string;
  side?: "YES" | "NO";
  amountUsdc?: number;
}> {
  const commandText = decodeHtmlEntities(args.commandText);
  args = { ...args, commandText };
  const binding = await getLatestXBinding(args.senderHandle);
  if (!binding || binding.revoked) {
    return { executed: false, reason: "X handle has no active linked Buying Key." };
  }
  if (new Date(binding.expiresAt).getTime() < Date.now()) {
    return { executed: false, reason: "Linked Buying Key has expired." };
  }

  // -------------------------------------------------------------------------
  // Branch A: Autonomous Create Market from X
  // Example: "@oracle_fun create market BTC > $100,000 in 24h with 5 USDC"
  // -------------------------------------------------------------------------
  if (/\b(create|launch|open|new)\s+(?:a\s+)?(?:private\s+|public\s+)?market\b/i.test(args.commandText)) {
    if (/\bprivate\b/i.test(args.commandText)) {
      return {
        executed: false,
        action: "CREATE_MARKET",
        reason:
          "Private markets can only be created from the ORACLE dashboard (/app/markets/create). Only public markets can be created directly from X.",
      };
    }
    const seedMatch = args.commandText.match(/\bwith\s+(\d+(?:\.\d+)?)\s*(?:musdc|usdc|\$)?/i);
    const seedUsdc = seedMatch ? Math.min(1000, Math.max(1, Number(seedMatch[1]))) : 5;
    if (seedUsdc > binding.perTradeCapUsdc) {
      return {
        executed: false,
        action: "CREATE_MARKET",
        reason: `Requested ${seedUsdc} USDC seed liquidity exceeds Buying Key per-trade cap (${binding.perTradeCapUsdc} USDC).`,
      };
    }

    const cleanedTitle = args.commandText
      .replace(/@[a-z0-9_]+/gi, " ")
      .replace(/\b(create|launch|open|new)\s+(?:a\s+)?market\b/i, " ")
      .replace(/\bwith\s+\d+(?:\.\d+)?\s*(?:musdc|usdc|\$)?/gi, " ")
      .replace(/^[:\-\s]+/, "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 64);

    if (cleanedTitle.length < 4) {
      return {
        executed: false,
        action: "CREATE_MARKET",
        reason: 'Include a market title, target price, and timeframe (e.g. "@oracle_fun create market SOL > $200 in 24h").',
      };
    }

    // Parse timeframe (relative e.g. 15m/2h/3d OR explicit date e.g. Dec 14 20:00 UTC)
    let durationSecs = 86_400; // default 24h
    const relMatch = cleanedTitle.match(/\b(?:in\s+)?(\d+)\s*(m|min|mins|h|hr|hrs|d|day|days)\b/i);
    if (relMatch) {
      const n = Number(relMatch[1]);
      const unit = (relMatch[2] ?? "h").toLowerCase();
      if (unit.startsWith("m")) durationSecs = n * 60;
      else if (unit.startsWith("h")) durationSecs = n * 3600;
      else if (unit.startsWith("d")) durationSecs = n * 86_400;
    } else {
      const dateStrMatch = cleanedTitle.match(
        /\b((?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\s+\d{1,2}(?:\s+\d{1,2}:\d{2}(?:\s*utc)?)?|\d{4}-\d{2}-\d{2})\b/i,
      );
      if (dateStrMatch?.[1]) {
        const year = new Date().getUTCFullYear();
        const candidate = /\d{4}/.test(dateStrMatch[1])
          ? dateStrMatch[1]
          : `${dateStrMatch[1]} ${year} UTC`;
        const parsedMs = Date.parse(candidate);
        if (Number.isFinite(parsedMs) && parsedMs > Date.now() + 300_000) {
          durationSecs = Math.floor((parsedMs - Date.now()) / 1000);
        }
      }
    }
    durationSecs = Math.max(300, Math.min(30 * 86_400, durationSecs));

    const kp = Keypair.fromSecretKey(decryptSecretKey(binding.encryptedSecret));
    const bundle = await args.predictProvider.prepareCreateMarketTransaction({
      walletPublicKey: kp.publicKey.toBase58(),
      name: cleanedTitle,
      durationSecs,
      initialPriceBps: 5000,
      initialLiquidityMicro: Math.round(seedUsdc * 1_000_000),
    });

    const conn = createSolanaConnection();
    const tx = Transaction.from(Buffer.from(bundle.transactionBase64, "base64"));
    tx.partialSign(kp);
    const signature = await conn.sendRawTransaction(tx.serialize(), { skipPreflight: false });
    const rec = await reconcileSignature(conn, signature, getSolanaNetwork());
    const explorerUrl = getExplorerUrl(signature, "tx", getSolanaNetwork());

    await prisma.transaction
      .upsert({
        where: { network_signature: { network: getSolanaNetwork(), signature } },
        create: {
          walletAddress: kp.publicKey.toBase58(),
          network: getSolanaNetwork(),
          actionType: "PREDICT_CREATE_MARKET",
          signature,
          status: rec.status,
          metadata: {
            source: "X_AUTONOMOUS",
            explorerUrl,
            senderHandle: binding.handle,
            tweetId: args.tweetId ?? null,
            marketAddress: bundle.marketAddress,
            marketTitle: cleanedTitle,
            durationSecs,
            amountUsdc: seedUsdc,
          },
        },
        update: { status: rec.status },
      })
      .catch(() => {});

    await prisma.auditLog
      .create({
        data: {
          actorType: "WALLET",
          actorId: binding.ownerWallet ?? kp.publicKey.toBase58(),
          action: "MARKET_VISIBILITY",
          resourceType: "MARKET",
          resourceId: bundle.marketAddress,
          metadata: {
            visibility: "PUBLIC",
            creatorWallet: binding.ownerWallet ?? kp.publicKey.toBase58(),
            name: cleanedTitle,
            initialLiquidityMicro: Math.round(seedUsdc * 1_000_000),
            durationSecs,
            deleted: false,
            source: "X_AUTONOMOUS",
          },
        },
      })
      .catch(() => {});

    return {
      executed: true,
      action: "CREATE_MARKET",
      signature,
      explorerUrl,
      status: rec.status,
      marketTitle: cleanedTitle,
      marketAddress: bundle.marketAddress,
      amountUsdc: seedUsdc,
    };
  }

  // -------------------------------------------------------------------------
  // Branch B: Autonomous Trade Execution on Existing PREDICT Market
  // -------------------------------------------------------------------------

  const amountMatch = args.commandText.match(/(\d+(?:\.\d+)?)\s*(?:musdc|usdc|\$)?/i);
  const amountUsdc = amountMatch ? Math.min(1000, Math.max(0.5, Number(amountMatch[1]))) : 2;
  if (amountUsdc > binding.perTradeCapUsdc) {
    return {
      executed: false,
      reason: `Requested ${amountUsdc} USDC exceeds Buying Key per-trade cap (${binding.perTradeCapUsdc} USDC).`,
    };
  }

  const isSell = /\bsell\b/i.test(args.commandText);
  const isNo = /\b(no|down|short)\b/i.test(args.commandText);
  const direction = isSell
    ? isNo
      ? "noToUsdc"
      : "yesToUsdc"
    : isNo
      ? "usdcToNo"
      : "usdcToYes";

  // Extract explicit "on <market query>" or remaining descriptive tokens
  const onMatch = args.commandText.match(/\bon\s+(.+)$/i);
  const rawQuery = (
    onMatch?.[1] ??
    args.commandText
      .replace(/@[a-z0-9_]+/gi, " ")
      .replace(/\b(buy|sell|bet|trade|long|short|yes|no|up|down|musdc|usdc)\b/gi, " ")
      .replace(/\$?\d+(?:\.\d+)?/g, " ")
  )
    .replace(/\s+/g, " ")
    .trim();

  const [pool, privateRows] = await Promise.all([
    args.predictProvider.listMarkets({
      status: "ACTIVE",
      sort: "liquidity",
      limit: 60,
      offset: 0,
    }),
    prisma.auditLog.findMany({
      where: { action: "MARKET_VISIBILITY", resourceType: "MARKET" },
      select: { resourceId: true, metadata: true },
    }),
  ]);
  const privateSet = new Set(
    privateRows
      .filter((r) => (r.metadata as { visibility?: string } | null)?.visibility === "PRIVATE")
      .map((r) => r.resourceId),
  );
  const publicPoolItems = pool.items.filter((m) => !privateSet.has(m.address));

  const qLower = rawQuery.toLowerCase();
  const assetPatterns: Array<{ key: string; re: RegExp }> = [
    { key: "btc", re: /\b(btc|bitcoin)\b/i },
    { key: "sol", re: /\b(sol|solana)\b/i },
    { key: "eth", re: /\b(eth|ethereum)\b/i },
    { key: "gold", re: /\b(gold|xau)\b/i },
    { key: "fed", re: /\b(fed|fomc|rate|rates)\b/i },
  ];
  const requestedAssets = assetPatterns.filter((p) => p.re.test(qLower)).map((p) => p.key);
  const priceTokens = Array.from(qLower.matchAll(/\$?(\d{2,6}(?:,\d{3})*(?:\.\d+)?)(k)?/gi)).map((m) => {
    const base = Number((m[1] ?? "0").replace(/,/g, ""));
    return m[2] ? base * 1000 : base;
  });
  const dateMatch = qLower.match(
    /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\s+\d{1,2}\b|\b\d{4}-\d{2}-\d{2}\b/i,
  );
  const wantsSoonest = /\b(today|tonight|soon|next|15m|1h|now|nearest)\b/i.test(qLower);
  const queryWords = qLower
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 2 && !["on", "in", "by", "at", "above", "below"].includes(w));

  const nowMs = Date.now();
  const scored = publicPoolItems
    .map((m) => {
      const titleLower = m.title.toLowerCase();
      let score = 0;

      if (qLower && titleLower.includes(qLower)) score += 100;

      for (const a of requestedAssets) {
        const pat = assetPatterns.find((p) => p.key === a);
        if (pat && pat.re.test(titleLower)) score += 45;
      }

      if (priceTokens.length > 0) {
        const titleNums = Array.from(titleLower.matchAll(/\$?(\d{2,6}(?:,\d{3})*(?:\.\d+)?)(k)?/gi)).map(
          (nm) => {
            const base = Number((nm[1] ?? "0").replace(/,/g, ""));
            return nm[2] ? base * 1000 : base;
          },
        );
        for (const pt of priceTokens) {
          if (titleNums.some((tn) => Math.abs(tn - pt) / Math.max(1, pt) < 0.02)) {
            score += 40;
          }
        }
      }

      if (dateMatch && titleLower.includes(dateMatch[0].toLowerCase())) {
        score += 40;
      }

      for (const w of queryWords) {
        if (titleLower.includes(w)) score += 10;
      }

      if (wantsSoonest && score > 0 && m.closeAt) {
        const hoursLeft = Math.max(0.5, (new Date(m.closeAt).getTime() - nowMs) / 3_600_000);
        score += Math.max(0, 30 - Math.min(30, Math.log2(hoursLeft + 1) * 4));
      }

      return { market: m, score };
    })
    .sort((a, b) => b.score - a.score);

  let market = scored[0]?.market;
  if (rawQuery.length > 0 && (!scored[0] || scored[0].score < 15)) {
    const suggestions = publicPoolItems
      .slice(0, 2)
      .map((m) => `"${m.title}"`)
      .join(" or ");
    return {
      executed: false,
      reason: `No active PREDICT Mainnet market matched "${rawQuery}". Try: ${suggestions}`,
    };
  }
  if (!market) {
    return { executed: false, reason: "No active PREDICT Mainnet market found." };
  }

  const kp = Keypair.fromSecretKey(decryptSecretKey(binding.encryptedSecret));
  const bundle = await args.predictProvider.prepareSwapTransaction({
    marketAddress: market.address,
    direction,
    amountInMicro: Math.round(amountUsdc * 1_000_000),
    slippageBps: 200,
    walletPublicKey: kp.publicKey.toBase58(),
  });

  const conn = createSolanaConnection();
  const tx = Transaction.from(Buffer.from(bundle.transactionBase64, "base64"));
  tx.partialSign(kp);
  const signature = await conn.sendRawTransaction(tx.serialize(), { skipPreflight: false });
  const rec = await reconcileSignature(conn, signature, getSolanaNetwork());
  const explorerUrl = getExplorerUrl(signature, "tx", getSolanaNetwork());

  await prisma.transaction
    .upsert({
      where: { network_signature: { network: getSolanaNetwork(), signature } },
      create: {
        walletAddress: kp.publicKey.toBase58(),
        network: getSolanaNetwork(),
        actionType: "PREDICT_SWAP",
        signature,
        status: rec.status,
        metadata: {
          source: "X_AUTONOMOUS",
          explorerUrl,
          senderHandle: binding.handle,
          tweetId: args.tweetId ?? null,
          marketAddress: market.address,
          side: isNo ? "NO" : "YES",
          amountUsdc,
        },
      },
      update: { status: rec.status },
    })
    .catch(() => {});

  return {
    executed: true,
    action: "SWAP",
    signature,
    explorerUrl,
    status: rec.status,
    marketTitle: market.title,
    marketAddress: market.address,
    side: isNo ? "NO" : "YES",
    amountUsdc,
  };
}

function getXConfig() {
  const rawHandle = (process.env.X_HANDLE ?? "@oracle_fun").trim();
  const handle = rawHandle.startsWith("@") ? rawHandle : `@${rawHandle}`;
  const username = handle.slice(1);
  const botUserId = process.env.X_BOT_USER_ID?.trim() || null;
  const bearerToken = process.env.X_BEARER_TOKEN?.trim() || null;
  const oauth2AccessToken = process.env.X_OAUTH2_ACCESS_TOKEN?.trim() || null;
  const oauth2ClientId = process.env.X_CLIENT_ID?.trim() || null;
  const oauth2ClientSecret = process.env.X_CLIENT_SECRET?.trim() || null;
  const apiKey = process.env.X_API_KEY?.trim() || null;
  const apiSecret = process.env.X_API_SECRET?.trim() || null;
  const accessToken = process.env.X_ACCESS_TOKEN?.trim() || null;
  const accessSecret = process.env.X_ACCESS_SECRET?.trim() || null;
  const webhookSecret = process.env.X_WEBHOOK_SECRET?.trim() || apiSecret || oauth2ClientSecret;
  const publicUrl = (
    process.env.PUBLIC_WEB_URL ??
    process.env.NEXT_PUBLIC_APP_URL ??
    process.env.APP_URL ??
    "https://oracle.devhub.forum"
  ).replace(/\/$/, "");

  const canReadMentions = Boolean(bearerToken || oauth2AccessToken);
  const canPostReplies = Boolean(
    oauth2AccessToken || (apiKey && apiSecret && accessToken && accessSecret),
  );
  const webhookConfigured = Boolean(webhookSecret);

  return {
    handle,
    username,
    botUserId,
    bearerToken,
    oauth2AccessToken,
    oauth2ClientId,
    oauth2ClientSecret,
    apiKey,
    apiSecret,
    accessToken,
    accessSecret,
    webhookSecret,
    publicUrl,
    canReadMentions,
    canPostReplies,
    webhookConfigured,
  };
}

function percentEncode(str: string): string {
  return encodeURIComponent(str).replace(
    /[!'()*]/g,
    (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`,
  );
}

/**
 * Standard OAuth 1.0a HMAC-SHA1 Authorization header for X API v2 write endpoints (POST /2/tweets).
 */
function buildOAuth1Header(args: {
  method: string;
  url: string;
  apiKey: string;
  apiSecret: string;
  accessToken: string;
  accessSecret: string;
}): string {
  const oauthParams: Record<string, string> = {
    oauth_consumer_key: args.apiKey,
    oauth_nonce: crypto.randomBytes(16).toString("hex"),
    oauth_signature_method: "HMAC-SHA1",
    oauth_timestamp: Math.floor(Date.now() / 1000).toString(),
    oauth_token: args.accessToken,
    oauth_version: "1.0",
  };

  const paramString = Object.keys(oauthParams)
    .sort()
    .map((k) => `${percentEncode(k)}=${percentEncode(oauthParams[k]!)}`)
    .join("&");

  const baseString = [
    args.method.toUpperCase(),
    percentEncode(args.url),
    percentEncode(paramString),
  ].join("&");

  const signingKey = `${percentEncode(args.apiSecret)}&${percentEncode(args.accessSecret)}`;
  const signature = crypto.createHmac("sha1", signingKey).update(baseString).digest("base64");

  const headerParams = { ...oauthParams, oauth_signature: signature };
  return (
    "OAuth " +
    Object.keys(headerParams)
      .sort()
      .map((k) => `${percentEncode(k)}="${percentEncode(headerParams[k as keyof typeof headerParams]!)}"`)
      .join(", ")
  );
}

let runtimeOAuth2AccessToken: string | null = null;
let runtimeOAuth2RefreshToken: string | null = null;

async function getActiveOAuth2Tokens(): Promise<{ accessToken: string | null; refreshToken: string | null }> {
  if (runtimeOAuth2AccessToken) {
    return {
      accessToken: runtimeOAuth2AccessToken,
      refreshToken: runtimeOAuth2RefreshToken ?? process.env.X_OAUTH2_REFRESH_TOKEN?.trim() ?? null,
    };
  }
  const cached = await prisma.auditLog
    .findFirst({
      where: { action: "X_OAUTH2_TOKEN_CACHE", resourceType: "X_BOT" },
      orderBy: { createdAt: "desc" },
    })
    .catch(() => null);
  const meta = (cached?.metadata ?? {}) as { accessToken?: string; refreshToken?: string };
  runtimeOAuth2AccessToken = meta.accessToken ?? process.env.X_OAUTH2_ACCESS_TOKEN?.trim() ?? null;
  runtimeOAuth2RefreshToken = meta.refreshToken ?? process.env.X_OAUTH2_REFRESH_TOKEN?.trim() ?? null;
  return { accessToken: runtimeOAuth2AccessToken, refreshToken: runtimeOAuth2RefreshToken };
}

async function refreshOAuth2AccessToken(): Promise<string | null> {
  const cfg = getXConfig();
  const { refreshToken } = await getActiveOAuth2Tokens();
  if (!refreshToken || !cfg.oauth2ClientId) return null;

  const headers: Record<string, string> = {
    "Content-Type": "application/x-www-form-urlencoded",
  };
  if (cfg.oauth2ClientSecret) {
    const basic = Buffer.from(`${cfg.oauth2ClientId}:${cfg.oauth2ClientSecret}`).toString("base64");
    headers.Authorization = `Basic ${basic}`;
  }

  const params = new URLSearchParams({
    grant_type: "refresh_token",
    refresh_token: refreshToken,
    client_id: cfg.oauth2ClientId,
  });

  const resp = await fetch("https://api.twitter.com/2/oauth2/token", {
    method: "POST",
    headers,
    body: params.toString(),
  });
  const data = (await resp.json().catch(() => ({}))) as {
    access_token?: string;
    refresh_token?: string;
  };
  if (!resp.ok || !data.access_token) return null;

  runtimeOAuth2AccessToken = data.access_token;
  if (data.refresh_token) runtimeOAuth2RefreshToken = data.refresh_token;

  await prisma.auditLog
    .create({
      data: {
        actorType: "SYSTEM",
        actorId: "oracle-api",
        action: "X_OAUTH2_TOKEN_CACHE",
        resourceType: "X_BOT",
        resourceId: cfg.handle,
        metadata: {
          accessToken: runtimeOAuth2AccessToken,
          refreshToken: runtimeOAuth2RefreshToken,
          refreshedAt: new Date().toISOString(),
        },
      },
    })
    .catch(() => {});

  return runtimeOAuth2AccessToken;
}

function fitTweetText(raw: string): string {
  // X counts every URL as 23 chars via t.co shortening, so never truncate URLs.
  const urls = raw.match(/https?:\/\/\S+/g) ?? [];
  if (urls.length === 0) return raw.slice(0, 280);
  const nonUrlChars = raw.replace(/https?:\/\/\S+/g, "").length;
  const effectiveLen = nonUrlChars + urls.length * 23;
  if (effectiveLen <= 280) return raw;
  // Trim only the first line (prose) if over 280 effective chars
  const lines = raw.split("\n");
  const excess = effectiveLen - 280;
  if (lines[0] && lines[0].length > excess + 4) {
    lines[0] = `${lines[0].slice(0, lines[0].length - excess - 1)}…`;
    return lines.join("\n");
  }
  return raw;
}

async function postXReply(replyToTweetId: string, text: string): Promise<{ id?: string; error?: string }> {
  const cfg = getXConfig();
  const url = "https://api.twitter.com/2/tweets";
  const fittedText = fitTweetText(text);

  const sendWithAuth = async (authHeader: string) => {
    const resp = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: authHeader,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        text: fittedText,
        reply: { in_reply_to_tweet_id: replyToTweetId },
      }),
    });
    const body = (await resp.json().catch(() => ({}))) as {
      data?: { id?: string };
      detail?: string;
      title?: string;
    };
    return { status: resp.status, ok: resp.ok, body };
  };

  // Prefer OAuth 1.0a User Context tokens first — they NEVER expire!
  if (cfg.apiKey && cfg.apiSecret && cfg.accessToken && cfg.accessSecret) {
    const authHeader = buildOAuth1Header({
      method: "POST",
      url,
      apiKey: cfg.apiKey,
      apiSecret: cfg.apiSecret,
      accessToken: cfg.accessToken,
      accessSecret: cfg.accessSecret,
    });
    const attempt = await sendWithAuth(authHeader);
    if (!attempt.ok) {
      return { error: attempt.body.detail ?? attempt.body.title ?? `X API HTTP ${attempt.status}` };
    }
    return { id: attempt.body.data?.id };
  }

  const { accessToken } = await getActiveOAuth2Tokens();
  if (accessToken) {
    let attempt = await sendWithAuth(`Bearer ${accessToken}`);
    if (attempt.status === 401) {
      const refreshed = await refreshOAuth2AccessToken();
      if (refreshed) {
        attempt = await sendWithAuth(`Bearer ${refreshed}`);
      }
    }
    if (!attempt.ok) {
      return { error: attempt.body.detail ?? attempt.body.title ?? `X API HTTP ${attempt.status}` };
    }
    return { id: attempt.body.data?.id };
  }

  return { error: "X write credentials not configured" };
}

function buildDeepLink(publicUrl: string, commandText: string, senderHandle: string): string {
  const params = new URLSearchParams({
    cmd: commandText,
    handle: senderHandle,
  });
  return `${publicUrl}/app/trade-from-x?${params.toString()}`;
}

export function registerXRoutes(
  app: FastifyInstance,
  predictProvider: PredictPmAmmProvider,
): void {
  // 1. Live X integration status (safe, zero secret leakage)
  app.get("/api/v1/x/status", async (_req, reply) => {
    const cfg = getXConfig();
    return reply.send({
      handle: cfg.handle,
      username: cfg.username,
      botUserId: cfg.botUserId,
      canReadMentions: cfg.canReadMentions,
      canPostReplies: cfg.canPostReplies,
      webhookConfigured: cfg.webhookConfigured,
      publicUrl: cfg.publicUrl,
      webhookUrl: `${cfg.publicUrl}/api/v1/x/webhook`,
      requiredEnvVars: [
        "X_HANDLE",
        "X_BEARER_TOKEN",
        "X_BOT_USER_ID",
        "X_API_KEY",
        "X_API_SECRET",
        "X_ACCESS_TOKEN",
        "X_ACCESS_SECRET",
        "X_WEBHOOK_SECRET",
      ],
    });
  });

  // 2. X Account Activity API CRC Challenge (GET /api/v1/x/webhook?crc_token=...)
  app.get("/api/v1/x/webhook", async (req, reply) => {
    const query = req.query as { crc_token?: string };
    const cfg = getXConfig();
    if (!query.crc_token) {
      return reply.status(400).send({
        error: { code: "MISSING_CRC_TOKEN", message: "Query parameter crc_token is required." },
      });
    }
    if (!cfg.webhookSecret) {
      return reply.status(503).send({
        error: {
          code: "X_WEBHOOK_NOT_CONFIGURED",
          message: "Set X_WEBHOOK_SECRET (or X_API_SECRET) in .env to answer X CRC challenges.",
        },
      });
    }
    const hmac = crypto
      .createHmac("sha256", cfg.webhookSecret)
      .update(query.crc_token)
      .digest("base64");
    return reply.send({ response_token: `sha256=${hmac}` });
  });

  // 3. X Account Activity Webhook Receiver (POST /api/v1/x/webhook)
  app.post("/api/v1/x/webhook", async (req, reply) => {
    const cfg = getXConfig();
    const sigHeader = req.headers["x-twitter-webhooks-signature"];
    if (cfg.webhookSecret && typeof sigHeader === "string") {
      const rawBody = JSON.stringify(req.body ?? {});
      const expected =
        "sha256=" + crypto.createHmac("sha256", cfg.webhookSecret).update(rawBody).digest("base64");
      const a = Buffer.from(sigHeader);
      const b = Buffer.from(expected);
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        return reply.status(401).send({
          error: { code: "INVALID_X_SIGNATURE", message: "Webhook signature mismatch." },
        });
      }
    }

    const body = (req.body ?? {}) as {
      tweet_create_events?: Array<{
        id_str?: string;
        text?: string;
        user?: { screen_name?: string };
      }>;
    };

    const events = Array.isArray(body.tweet_create_events) ? body.tweet_create_events : [];
    const processed: Array<{ tweetId: string; handle: string; deepLink: string; replyId?: string }> = [];

    for (const ev of events) {
      const tweetId = ev.id_str ?? "";
      const text = ev.text ?? "";
      const author = ev.user?.screen_name ? `@${ev.user.screen_name}` : "@x_user";
      if (!tweetId || !text) continue;
      if (author.toLowerCase() === cfg.handle.toLowerCase()) continue; // ignore own tweets

      const deepLink = buildDeepLink(cfg.publicUrl, text, author);
      let replyId: string | undefined;

      // Attempt autonomous capped execution if author has an active linked Buying Key
      const autoExec = await executeAutonomousXCommand({
        predictProvider,
        senderHandle: author,
        commandText: text,
        tweetId,
      }).catch((e) => ({
        executed: false as const,
        reason: e instanceof Error ? e.message : "Execution skipped",
      }));

      if (cfg.canPostReplies) {
        const isCreate = autoExec.executed && autoExec.action === "CREATE_MARKET";
        const receiptLink =
          autoExec.executed && autoExec.signature
            ? isCreate && autoExec.marketAddress
              ? `${cfg.publicUrl}/markets/${autoExec.marketAddress}`
              : `${cfg.publicUrl}/app/trade-from-x?${new URLSearchParams({
                  market: autoExec.marketTitle ?? text,
                  side: autoExec.side ?? "YES",
                  amount: `${autoExec.amountUsdc ?? 2} USDC`,
                  handle: author,
                  tx: autoExec.signature,
                }).toString()}`
            : deepLink;
        const solscanUrl =
          autoExec.executed && autoExec.signature
            ? autoExec.explorerUrl ?? `https://solscan.io/tx/${autoExec.signature}`
            : null;
        const replyText =
          autoExec.executed && autoExec.signature
            ? isCreate
              ? `Market created on Solana Mainnet: "${autoExec.marketTitle}" (${autoExec.amountUsdc} USDC seed)\nTrade: ${receiptLink}\nSolscan: ${solscanUrl}`
              : `Position filled: ${autoExec.amountUsdc} USDC ${autoExec.side} on "${autoExec.marketTitle}"\nReceipt: ${receiptLink}\nSolscan: ${solscanUrl}`
            : `Review & sign your Solana Mainnet order on ORACLE: ${deepLink}`;
        const sent = await postXReply(tweetId, replyText);
        replyId = sent.id;
      }

      await prisma.auditLog
        .create({
          data: {
            actorType: "X_USER",
            actorId: author,
            action: "X_WEBHOOK_MENTION",
            resourceType: "X_TWEET",
            resourceId: tweetId,
            metadata: { author, text, deepLink, replyId: replyId ?? null, autoExec },
          },
        })
        .catch(() => {});

      processed.push({ tweetId, handle: author, deepLink, replyId });
    }

    return reply.send({ ok: true, processedCount: processed.length, processed });
  });

  // 4. Poll Live Mentions from X API v2 (works without Account Activity webhooks)
  app.post("/api/v1/x/poll-mentions", async (req, reply) => {
    const cfg = getXConfig();
    const readToken = cfg.bearerToken ?? cfg.oauth2AccessToken;
    if (!readToken) {
      return reply.status(503).send({
        error: {
          code: "X_NOT_CONFIGURED",
          message:
            "Set X_BEARER_TOKEN (or X_OAUTH2_ACCESS_TOKEN) and X_HANDLE in .env to poll live mentions from X API v2.",
        },
      });
    }

    const input = z
      .object({
        autoReply: z.boolean().default(false),
        maxResults: z.coerce.number().int().min(5).max(20).default(10),
      })
      .parse(req.body ?? {});

    let userId = cfg.botUserId;
    if (!userId) {
      const lookupResp = await fetch(
        `https://api.twitter.com/2/users/by/username/${encodeURIComponent(cfg.username)}`,
        { headers: { Authorization: `Bearer ${readToken}` } },
      );
      const lookupJson = (await lookupResp.json().catch(() => ({}))) as {
        data?: { id?: string };
        detail?: string;
      };
      if (!lookupResp.ok || !lookupJson.data?.id) {
        return reply.status(502).send({
          error: {
            code: "X_USER_LOOKUP_FAILED",
            message:
              lookupJson.detail ??
              `Could not resolve X user ID for ${cfg.handle} (HTTP ${lookupResp.status}).`,
          },
        });
      }
      userId = lookupJson.data.id;
    }

    const mentionsResp = await fetch(
      `https://api.twitter.com/2/users/${encodeURIComponent(userId)}/mentions?max_results=${input.maxResults}&expansions=author_id&user.fields=username&tweet.fields=created_at`,
      { headers: { Authorization: `Bearer ${readToken}` } },
    );
    const mentionsJson = (await mentionsResp.json().catch(() => ({}))) as {
      data?: Array<{ id: string; text: string; author_id?: string; created_at?: string }>;
      includes?: { users?: Array<{ id: string; username: string }> };
      detail?: string;
    };

    if (!mentionsResp.ok) {
      return reply.status(502).send({
        error: {
          code: "X_MENTIONS_FETCH_FAILED",
          message: mentionsJson.detail ?? `X API mentions returned HTTP ${mentionsResp.status}`,
        },
      });
    }

    const userMap = new Map(
      (mentionsJson.includes?.users ?? []).map((u) => [u.id, `@${u.username}`]),
    );

    const tweets = mentionsJson.data ?? [];
    const results = [];

    for (const tw of tweets) {
      const author = (tw.author_id && userMap.get(tw.author_id)) || "@x_trader";
      if (author.toLowerCase() === cfg.handle.toLowerCase()) continue;

      // Skip already-processed tweets so we never double-execute or double-reply
      const alreadyProcessed = await prisma.auditLog.findFirst({
        where: { resourceType: "X_TWEET", resourceId: tw.id },
        select: { id: true },
      });
      if (alreadyProcessed) continue;

      const deepLink = buildDeepLink(cfg.publicUrl, tw.text, author);
      let replyResult: { id?: string; error?: string } | null = null;
      let autoExec: Awaited<ReturnType<typeof executeAutonomousXCommand>> | null = null;

      if (input.autoReply) {
        autoExec = await executeAutonomousXCommand({
          predictProvider,
          senderHandle: author,
          commandText: tw.text,
          tweetId: tw.id,
        }).catch((e) => ({
          executed: false as const,
          reason: e instanceof Error ? e.message : "Execution skipped",
        }));

        if (cfg.canPostReplies) {
          const isCreate = autoExec.executed && autoExec.action === "CREATE_MARKET";
          const receiptLink =
            autoExec.executed && autoExec.signature
              ? isCreate && autoExec.marketAddress
                ? `${cfg.publicUrl}/markets/${autoExec.marketAddress}`
                : `${cfg.publicUrl}/app/trade-from-x?${new URLSearchParams({
                    market: autoExec.marketTitle ?? tw.text,
                    side: autoExec.side ?? "YES",
                    amount: `${autoExec.amountUsdc ?? 2} USDC`,
                    handle: author,
                    tx: autoExec.signature,
                  }).toString()}`
              : deepLink;
          const solscanUrl =
            autoExec.executed && autoExec.signature
              ? autoExec.explorerUrl ?? `https://solscan.io/tx/${autoExec.signature}`
              : null;
          const replyText =
            autoExec.executed && autoExec.signature
              ? isCreate
                ? `Market created on Solana Mainnet: "${autoExec.marketTitle}" (${autoExec.amountUsdc} USDC seed)\nTrade: ${receiptLink}\nSolscan: ${solscanUrl}`
                : `Position filled: ${autoExec.amountUsdc} USDC ${autoExec.side} on "${autoExec.marketTitle}"\nReceipt: ${receiptLink}\nSolscan: ${solscanUrl}`
              : `${autoExec.reason ?? "Review & sign your Solana Mainnet order on ORACLE:"} ${deepLink}`;
          replyResult = await postXReply(tw.id, replyText);
        }

        await prisma.auditLog
          .create({
            data: {
              actorType: "X_USER",
              actorId: author,
              action: "X_POLL_MENTION",
              resourceType: "X_TWEET",
              resourceId: tw.id,
              metadata: JSON.parse(
                JSON.stringify({ author, text: tw.text, deepLink, replyResult, autoExec }),
              ),
            },
          })
          .catch(() => {});
      }

      results.push({
        tweetId: tw.id,
        author,
        text: tw.text,
        createdAt: tw.created_at ?? null,
        deepLink,
        autoExec,
        replyResult,
      });
    }

    return reply.send({
      handle: cfg.handle,
      botUserId: userId,
      count: results.length,
      mentions: results,
      predictNetwork: predictProvider.network,
    });
  });

  // 5. Link X Handle -> Capped Mainnet Buying Key (REQUIRES connected Solana wallet)
  app.post("/api/v1/x/link-handle", async (req, reply) => {
    const input = z
      .object({
        handle: z.string().trim().min(2).max(40),
        ownerWallet: z.string().trim().min(32).max(64),
        perTradeCapUsdc: z.coerce.number().positive().max(1000).default(5),
        dailyCapUsdc: z.coerce.number().positive().max(5000).default(25),
        expiresInDays: z.coerce.number().int().min(1).max(30).default(7),
      })
      .parse(req.body);

    const normalized = (input.handle.startsWith("@") ? input.handle : `@${input.handle}`).toLowerCase();
    const existing = await getLatestXBinding(normalized);
    const kp =
      existing && !existing.revoked
        ? Keypair.fromSecretKey(decryptSecretKey(existing.encryptedSecret))
        : Keypair.generate();

    const binding: LinkedXBinding = {
      handle: normalized,
      ownerWallet: input.ownerWallet ?? null,
      buyingKeyPublicKey: kp.publicKey.toBase58(),
      encryptedSecret: encryptSecretKey(kp.secretKey),
      perTradeCapUsdc: input.perTradeCapUsdc,
      dailyCapUsdc: input.dailyCapUsdc,
      expiresAt: new Date(Date.now() + input.expiresInDays * 86_400_000).toISOString(),
      revoked: false,
    };

    await prisma.auditLog.create({
      data: {
        actorType: "X_USER",
        actorId: input.ownerWallet ?? normalized,
        action: "X_HANDLE_BINDING",
        resourceType: "X_HANDLE",
        resourceId: normalized,
        metadata: JSON.parse(JSON.stringify(binding)),
      },
    });

    const conn = createSolanaConnection();
    const balances = await getWalletBalances(
      conn,
      kp.publicKey.toBase58(),
      predictProvider.collateralMint.toBase58(),
    ).catch(() => null);

    return reply.status(201).send({
      handle: binding.handle,
      buyingKeyPublicKey: binding.buyingKeyPublicKey,
      perTradeCapUsdc: binding.perTradeCapUsdc,
      dailyCapUsdc: binding.dailyCapUsdc,
      expiresAt: binding.expiresAt,
      revoked: false,
      balances,
    });
  });

  app.get("/api/v1/x/link-handle", async (req, reply) => {
    const q = req.query as { handle?: string; wallet?: string };
    let binding: LinkedXBinding | null = null;
    if (q.wallet) {
      const row = await prisma.auditLog.findFirst({
        where: {
          action: "X_HANDLE_BINDING",
          actorId: q.wallet,
        },
        orderBy: { createdAt: "desc" },
      });
      if (row?.metadata) binding = row.metadata as unknown as LinkedXBinding;
    } else if (q.handle) {
      binding = await getLatestXBinding(q.handle);
    } else {
      return reply
        .status(400)
        .send({ error: { code: "MISSING_QUERY", message: "wallet or handle required" } });
    }

    if (!binding || binding.revoked) {
      return reply.send({ linked: false, handle: q.handle ?? null, ownerWallet: q.wallet ?? null });
    }
    const conn = createSolanaConnection();
    const balances = await getWalletBalances(
      conn,
      binding.buyingKeyPublicKey,
      predictProvider.collateralMint.toBase58(),
    ).catch(() => null);
    return reply.send({
      linked: true,
      handle: binding.handle,
      ownerWallet: binding.ownerWallet,
      buyingKeyPublicKey: binding.buyingKeyPublicKey,
      perTradeCapUsdc: binding.perTradeCapUsdc,
      dailyCapUsdc: binding.dailyCapUsdc,
      expiresAt: binding.expiresAt,
      balances,
    });
  });

  app.post("/api/v1/x/unlink-handle", async (req, reply) => {
    const input = z.object({ handle: z.string().trim().min(2).max(40) }).parse(req.body);
    const normalized = (input.handle.startsWith("@") ? input.handle : `@${input.handle}`).toLowerCase();
    const existing = await getLatestXBinding(normalized);
    if (existing) {
      await prisma.auditLog.create({
        data: {
          actorType: "X_USER",
          actorId: normalized,
          action: "X_HANDLE_BINDING",
          resourceType: "X_HANDLE",
          resourceId: normalized,
          metadata: JSON.parse(JSON.stringify({ ...existing, revoked: true })),
        },
      });
    }
    return reply.send({ ok: true, revoked: true, handle: normalized });
  });

  // 6. Owner-Verified Sell / Claim for Linked X Buying Key Positions
  app.post("/api/v1/x/manage-position", async (req, reply) => {
    const input = z
      .object({
        ownerWallet: z.string().trim().min(32).max(64),
        handle: z.string().trim().min(2).max(40),
        marketAddress: z.string().trim().min(32).max(64),
        action: z.enum(["SELL_YES", "SELL_NO", "CLAIM", "REDEEM_PAIR"]),
        amountMicro: z.string().regex(/^\d+$/).optional(),
      })
      .parse(req.body ?? {});

    const binding = await getLatestXBinding(input.handle);
    if (!binding || binding.revoked) {
      return reply.status(404).send({
        error: { code: "BINDING_NOT_FOUND", message: "No active linked Buying Key for this X handle." },
      });
    }
    if (binding.ownerWallet !== input.ownerWallet) {
      return reply.status(403).send({
        error: {
          code: "FORBIDDEN",
          message: "Only the wallet that linked this X handle can sell or claim its positions.",
        },
      });
    }

    const kp = Keypair.fromSecretKey(decryptSecretKey(binding.encryptedSecret));
    const bundle =
      input.action === "CLAIM"
        ? await predictProvider.prepareClaimWinningsTransaction({
            marketAddress: input.marketAddress,
            walletPublicKey: kp.publicKey.toBase58(),
          })
        : input.action === "REDEEM_PAIR"
          ? await predictProvider.prepareRedeemPairTransaction({
              marketAddress: input.marketAddress,
              walletPublicKey: kp.publicKey.toBase58(),
              amountMicro: input.amountMicro ?? "0",
            })
          : await predictProvider.prepareSwapTransaction({
              marketAddress: input.marketAddress,
              direction: input.action === "SELL_YES" ? "yesToUsdc" : "noToUsdc",
              amountInMicro: Number(input.amountMicro ?? "0"),
              slippageBps: 200,
              walletPublicKey: kp.publicKey.toBase58(),
            });

    const conn = createSolanaConnection();
    const tx = Transaction.from(Buffer.from(bundle.transactionBase64, "base64"));
    tx.partialSign(kp);
    const signature = await conn.sendRawTransaction(tx.serialize(), { skipPreflight: false });
    const rec = await reconcileSignature(conn, signature, getSolanaNetwork());
    const explorerUrl = getExplorerUrl(signature, "tx", getSolanaNetwork());

    await prisma.transaction
      .upsert({
        where: { network_signature: { network: getSolanaNetwork(), signature } },
        create: {
          walletAddress: kp.publicKey.toBase58(),
          network: getSolanaNetwork(),
          actionType:
            input.action === "CLAIM"
              ? "PREDICT_CLAIM"
              : input.action === "REDEEM_PAIR"
                ? "PREDICT_REDEEM_PAIR"
                : "PREDICT_SWAP",
          signature,
          status: rec.status,
          metadata: {
            source: "X_KEY_MANAGE",
            action: input.action,
            ownerWallet: input.ownerWallet,
            senderHandle: binding.handle,
            marketAddress: input.marketAddress,
            explorerUrl,
          },
        },
        update: { status: rec.status },
      })
      .catch(() => {});

    return reply.send({ ok: true, signature, explorerUrl, status: rec.status });
  });

  // 7. Withdraw USDC + Excess SOL from Linked X Buying Key Back to Verified Owner Wallet
  app.post("/api/v1/x/withdraw-to-owner", async (req, reply) => {
    const input = z
      .object({
        ownerWallet: z.string().trim().min(32).max(64),
        handle: z.string().trim().min(2).max(40),
      })
      .parse(req.body ?? {});

    const binding = await getLatestXBinding(input.handle);
    if (!binding || binding.revoked) {
      return reply.status(404).send({
        error: { code: "BINDING_NOT_FOUND", message: "No active linked Buying Key for this X handle." },
      });
    }
    if (binding.ownerWallet !== input.ownerWallet) {
      return reply.status(403).send({
        error: {
          code: "FORBIDDEN",
          message: "Only the wallet that linked this X handle can withdraw funds from its Buying Key.",
        },
      });
    }

    const kp = Keypair.fromSecretKey(decryptSecretKey(binding.encryptedSecret));
    const conn = createSolanaConnection();
    const res = await sweepBuyingKeyToOwner({
      connection: conn,
      buyingKeypair: kp,
      ownerWalletAddress: input.ownerWallet,
      collateralMintAddress: predictProvider.collateralMint.toBase58(),
      collateralDecimals: predictProvider.collateralDecimals,
    });
    const rec = await reconcileSignature(conn, res.signature, getSolanaNetwork());
    const explorerUrl = getExplorerUrl(res.signature, "tx", getSolanaNetwork());

    await prisma.transaction
      .upsert({
        where: { network_signature: { network: getSolanaNetwork(), signature: res.signature } },
        create: {
          walletAddress: kp.publicKey.toBase58(),
          network: getSolanaNetwork(),
          actionType: "X_KEY_WITHDRAW",
          signature: res.signature,
          status: rec.status,
          metadata: {
            source: "X_KEY_WITHDRAW",
            ownerWallet: input.ownerWallet,
            senderHandle: binding.handle,
            sweptCollateralHuman: res.sweptCollateralHuman,
            sweptSolHuman: res.sweptSolHuman,
            explorerUrl,
          },
        },
        update: { status: rec.status },
      })
      .catch(() => {});

    return reply.send({
      ok: true,
      signature: res.signature,
      explorerUrl,
      status: rec.status,
      sweptCollateralHuman: res.sweptCollateralHuman,
      sweptSolHuman: res.sweptSolHuman,
    });
  });

  // 7b. Withdraw LP / Creator Seed from Linked X Buying Key (blocked if other traders have staked)
  app.post("/api/v1/x/withdraw-lp", async (req, reply) => {
    const input = z
      .object({
        ownerWallet: z.string().trim().min(32).max(64),
        handle: z.string().trim().min(2).max(40),
        marketAddress: z.string().trim().min(32).max(64),
        sharesToBurnMicro: z.string().regex(/^\d+$/),
      })
      .parse(req.body ?? {});

    const binding = await getLatestXBinding(input.handle);
    if (!binding || binding.revoked) {
      return reply.status(404).send({
        error: { code: "BINDING_NOT_FOUND", message: "No active linked Buying Key for this X handle." },
      });
    }
    if (binding.ownerWallet !== input.ownerWallet) {
      return reply.status(403).send({
        error: {
          code: "FORBIDDEN",
          message: "Only the wallet that linked this X handle can withdraw LP from its Buying Key.",
        },
      });
    }

    const creatorRow = await prisma.auditLog
      .findFirst({
        where: {
          action: "MARKET_VISIBILITY",
          resourceId: input.marketAddress,
          actorId: { in: [binding.buyingKeyPublicKey, input.ownerWallet] },
        },
        select: { id: true },
      })
      .catch(() => null);
    if (creatorRow) {
      const dbTrades = await prisma.transaction
        .count({
          where: {
            actionType: { in: ["PREDICT_SWAP", "PREDICT_ADD_LP", "PREDICT_LP_DEPOSIT"] },
            metadata: { path: ["marketAddress"], equals: input.marketAddress },
          },
        })
        .catch(() => 0);
      if (dbTrades > 0) {
        return reply.status(409).send({
          error: {
            code: "CREATOR_SEED_LOCKED",
            message:
              "Other traders have already staked in this market. Creator seed liquidity cannot be withdrawn until resolution.",
          },
        });
      }
    }

    const kp = Keypair.fromSecretKey(decryptSecretKey(binding.encryptedSecret));
    const bundle = await predictProvider.prepareWithdrawLiquidityTransaction({
      marketAddress: input.marketAddress,
      walletPublicKey: kp.publicKey.toBase58(),
      sharesToBurnMicro: input.sharesToBurnMicro,
    });
    const tx = Transaction.from(Buffer.from(bundle.transactionBase64, "base64"));
    tx.partialSign(kp);
    const conn = createSolanaConnection();
    const signature = await conn.sendRawTransaction(tx.serialize(), { skipPreflight: false });
    const rec = await reconcileSignature(conn, signature, getSolanaNetwork());
    const explorerUrl = getExplorerUrl(signature, "tx", getSolanaNetwork());

    await prisma.transaction
      .upsert({
        where: { network_signature: { network: getSolanaNetwork(), signature } },
        create: {
          walletAddress: kp.publicKey.toBase58(),
          network: getSolanaNetwork(),
          actionType: "PREDICT_REMOVE_LP",
          signature,
          status: rec.status,
          metadata: {
            source: "X_KEY_WITHDRAW_LP",
            marketAddress: input.marketAddress,
            ownerWallet: input.ownerWallet,
            senderHandle: binding.handle,
            explorerUrl,
          },
        },
        update: { status: rec.status },
      })
      .catch(() => {});

    return reply.send({ ok: true, signature, explorerUrl, status: rec.status });
  });

  // 8. Execute Autonomous Tweet Command using Linked Buying Key
  app.post("/api/v1/x/execute-tweet", async (req, reply) => {
    const input = z
      .object({
        senderHandle: z.string().trim().min(2).max(40),
        commandText: z.string().trim().min(5).max(280),
      })
      .parse(req.body);

    const res = await executeAutonomousXCommand({
      predictProvider,
      senderHandle: input.senderHandle,
      commandText: input.commandText,
    });
    if (!res.executed) {
      return reply.status(400).send({
        error: { code: "AUTONOMOUS_EXECUTION_BLOCKED", message: res.reason ?? "Execution failed" },
      });
    }
    return reply.send(res);
  });
}
