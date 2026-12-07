import type { Metadata } from "next";
import TradeFromXClient from "./TradeFromXClient";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ cmd?: string; handle?: string; tx?: string }>;
}): Promise<Metadata> {
  const sp = await searchParams;
  const cmd = sp.cmd?.trim() || "";
  const handle = sp.handle?.trim() || "@oracle_fun";
  const tx = sp.tx?.trim() || "";

  const isNo = /\b(no|down|short)\b/i.test(cmd);
  const side = cmd ? (isNo ? "NO" : "YES") : "";
  const amtMatch = cmd.match(/(\d+(?:\.\d+)?)\s*(?:musdc|usdc|\$)?/i);
  const amount = amtMatch ? `${amtMatch[1]} mUSDC` : "";

  const ogParams = new URLSearchParams();
  ogParams.set(
    "title",
    cmd
      ? tx
        ? `Executed: ${cmd}`
        : `Order Ready: ${cmd}`
      : "Trade Solana Prediction Markets Directly From X (@oracle_fun)",
  );
  ogParams.set(
    "subtitle",
    tx
      ? `Confirmed on Solana Devnet · Tx ${tx.slice(0, 12)}…${tx.slice(-8)}`
      : "Live PREDICT pm-AMM quote · Capped Devnet Buying Key · Verified on Solscan",
  );
  if (side) ogParams.set("side", side);
  if (amount) ogParams.set("amount", amount);
  if (handle) ogParams.set("handle", handle);
  ogParams.set("tag", tx ? "VERIFIED SOLANA RECEIPT" : "ORACLE X ORDER");

  const ogImageUrl = `/api/og?${ogParams.toString()}`;
  const pageTitle = cmd ? `ORACLE Order · ${cmd.slice(0, 60)}` : "Trade from X (@oracle_fun) · ORACLE";

  return {
    title: pageTitle,
    description: tx
      ? `Verified ORACLE Devnet receipt (${tx.slice(0, 10)}…) for ${handle}.`
      : "Link your Solana Devnet wallet to @oracle_fun, set hard caps, and execute prediction market trades straight from X.",
    openGraph: {
      title: pageTitle,
      images: [{ url: ogImageUrl, width: 1200, height: 630, alt: pageTitle }],
    },
    twitter: {
      card: "summary_large_image",
      site: "@oracle_fun",
      title: pageTitle,
      images: [ogImageUrl],
    },
  };
}

export default function TradeFromXPage() {
  return <TradeFromXClient />;
}
