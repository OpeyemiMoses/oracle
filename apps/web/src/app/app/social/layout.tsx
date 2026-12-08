import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  path: "/app/social",
  title: "Social Trading & Leaderboard",
  description: "Follow verified Solana Mainnet traders, inspect real on-chain activity, and explore top arcade scores.",
  ogTitle: "Social Trading & Leaderboard",
  ogSubtitle: "Verified Solana Mainnet activity and community leaderboards.",
  ogTag: "COMMUNITY · SOLANA MAINNET",
  ogBadge: "SOCIAL",
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
