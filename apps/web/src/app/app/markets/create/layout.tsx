import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  path: "/app/markets/create",
  title: "Create a Market",
  description: "Launch a Public or Private (link-only) prediction market on Solana Mainnet with custom seed liquidity and earn 50% of swap fees.",
  ogTitle: "Create a Prediction Market",
  ogSubtitle: "Launch Public or Private link-only markets on Solana Mainnet and earn 50% of swap fees.",
  ogTag: "PERMISSIONLESS CREATION",
  ogBadge: "CREATE MARKET",
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
