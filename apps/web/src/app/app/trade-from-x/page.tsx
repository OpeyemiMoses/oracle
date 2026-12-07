import type { Metadata } from "next";
import TradeFromXClient from "./TradeFromXClient";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{
    cmd?: string;
    handle?: string;
    tx?: string;
    market?: string;
    side?: string;
    amount?: string;
  }>;
}): Promise<Metadata> {
  const sp = await searchParams;
  const cmd = sp.cmd?.trim() || "";
  const market = sp.market?.trim() || "";
  const handle = sp.handle?.trim() || "@oracle_fun";
  const tx = sp.tx?.trim() || "";

  const isNo = /\b(no|down|short)\b/i.test(cmd);
  const side = sp.side?.trim().toUpperCase() || (cmd ? (isNo ? "NO" : "YES") : "");
  const amtMatch = cmd.match(/(\d+(?:\.\d+)?)\s*(?:musdc|usdc|\$)?/i);
  const amount = sp.amount?.trim() || (amtMatch ? `${amtMatch[1]} USDC` : "");

  const ogParams = new URLSearchParams();
  if (market) {
    ogParams.set("market", market);
  } else {
    ogParams.set(
      "title",
      cmd
        ? tx
          ? `Position Filled: ${cmd}`
          : `Order Preview: ${cmd}`
        : "Trade Solana Prediction Markets From X (@oracle_fun)",
    );
  }
  if (side) ogParams.set("side", side);
  if (amount) ogParams.set("amount", amount);
  if (handle) ogParams.set("handle", handle);
  if (tx) ogParams.set("tx", tx);

  const ogImageUrl = `/api/og?${ogParams.toString()}`;
  const pageTitle = tx
    ? `Position Filled · ${market || cmd}`
    : market
      ? `ORACLE Order · ${market}`
      : "Trade from X (@oracle_fun) · ORACLE";

  return {
    title: pageTitle,
    description: tx
      ? `Position filled (${side} ${amount}) on ${market || cmd}. Tx: ${tx}`
      : "Connect your Solana Mainnet wallet, link your X handle, and trade PREDICT markets straight from X.",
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
