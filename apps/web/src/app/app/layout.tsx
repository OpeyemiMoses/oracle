import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  path: "/app",
  title: "Unified Portfolio",
  description: "Track your Solana Mainnet SOL and USDC balances, wallet and X Buying Key positions, sell shares, redeem pairs 1:1, and claim winnings.",
  ogTitle: "Unified Solana Portfolio",
  ogSubtitle: "Main wallet + X Buying Key positions, 1:1 pair redemption, and instant Mainnet exits.",
  ogTag: "PORTFOLIO · SOLANA MAINNET",
  ogBadge: "PORTFOLIO",
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
