import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  path: "/app/perps",
  title: "Phoenix Perpetuals",
  description: "Inspect live Solana Mainnet L2 orderbooks, cumulative depth charts, and hedge your prediction calls with Phoenix Perpetuals.",
  ogTitle: "Live Solana Perpetuals",
  ogSubtitle: "Real-time Phoenix L2 orderbooks, cumulative depth, and non-custodial Mainnet hedging.",
  ogTag: "PHOENIX PERPS · MAINNET",
  ogBadge: "PERPETUALS",
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
