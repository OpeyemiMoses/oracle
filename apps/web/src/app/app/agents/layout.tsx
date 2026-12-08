import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  path: "/app/agents",
  title: "AI Trading Agents",
  description: "Launch your own personal AI trading agent on Solana Mainnet with custom strategies, hard USDC spending caps, and one-click revoke.",
  ogTitle: "Personal AI Trading Agents",
  ogSubtitle: "Set your strategy, enforce hard USDC limits, and pause or revoke in one click.",
  ogTag: "AI AGENTS · SOLANA MAINNET",
  ogBadge: "AI AGENTS",
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
