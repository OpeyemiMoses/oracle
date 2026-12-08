import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  path: "/markets",
  title: "Live Prediction Markets",
  description: "Browse and trade live Solana Mainnet binary prediction markets powered by PREDICT pm-AMM with native SPL USDC.",
  ogTitle: "Live Prediction Markets on Solana",
  ogSubtitle: "Buy or sell YES and NO shares in plain English with real SPL USDC on Solana Mainnet.",
  ogTag: "PREDICT PM-AMM · MAINNET",
  ogBadge: "PREDICTION MARKETS",
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
