import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  path: "/app/earn",
  title: "Earn & Liquidity Pools",
  description: "Supply native SPL USDC into live PREDICT Mainnet liquidity pools, earn a share of 2% swap fees automatically, and withdraw in one click.",
  ogTitle: "Earn & Liquidity Pools",
  ogSubtitle: "Supply USDC to live Solana Mainnet pools, earn swap fees automatically, withdraw anytime.",
  ogTag: "EARN · PREDICT LP POOLS",
  ogBadge: "EARN & LIQUIDITY",
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
