import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  path: "/reels",
  title: "Market Reels",
  description: "Swipe through live Solana Mainnet prediction markets in a fast, vertical consumer feed.",
  ogTitle: "ORACLE Market Reels",
  ogSubtitle: "Fast vertical feed of live Solana Mainnet prediction markets with instant YES/NO odds.",
  ogTag: "LIVE FEED · SOLANA MAINNET",
  ogBadge: "MARKET REELS",
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
