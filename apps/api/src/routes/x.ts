import crypto from "node:crypto";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { prisma } from "@oracle/database";
import type { PredictPmAmmProvider } from "@oracle/protocol-predict";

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
    process.env.NEXT_PUBLIC_APP_URL ??
    process.env.APP_URL ??
    "http://localhost:3005"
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

async function postXReply(replyToTweetId: string, text: string): Promise<{ id?: string; error?: string }> {
  const cfg = getXConfig();
  const url = "https://api.twitter.com/2/tweets";

  let authHeader: string | null = null;
  if (cfg.oauth2AccessToken) {
    authHeader = `Bearer ${cfg.oauth2AccessToken}`;
  } else if (cfg.apiKey && cfg.apiSecret && cfg.accessToken && cfg.accessSecret) {
    authHeader = buildOAuth1Header({
      method: "POST",
      url,
      apiKey: cfg.apiKey,
      apiSecret: cfg.apiSecret,
      accessToken: cfg.accessToken,
      accessSecret: cfg.accessSecret,
    });
  }

  if (!authHeader) {
    return { error: "X write credentials not configured" };
  }

  const resp = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: authHeader,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      text: text.slice(0, 280),
      reply: { in_reply_to_tweet_id: replyToTweetId },
    }),
  });

  const body = (await resp.json().catch(() => ({}))) as {
    data?: { id?: string };
    detail?: string;
    title?: string;
  };
  if (!resp.ok) {
    return { error: body.detail ?? body.title ?? `X API HTTP ${resp.status}` };
  }
  return { id: body.data?.id };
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

      if (cfg.canPostReplies) {
        const replyText = `${author} Sign your non-custodial Solana Devnet quote on ORACLE: ${deepLink}`;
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
            metadata: { author, text, deepLink, replyId: replyId ?? null },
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
      const deepLink = buildDeepLink(cfg.publicUrl, tw.text, author);
      let replyResult: { id?: string; error?: string } | null = null;

      if (input.autoReply && cfg.canPostReplies) {
        replyResult = await postXReply(
          tw.id,
          `${author} Your non-custodial ORACLE Devnet quote is ready to sign: ${deepLink}`,
        );
      }

      results.push({
        tweetId: tw.id,
        author,
        text: tw.text,
        createdAt: tw.created_at ?? null,
        deepLink,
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
}
