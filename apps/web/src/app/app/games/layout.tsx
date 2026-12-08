import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  path: "/app/games",
  title: "Games & Arena",
  description: "Play Candle Hop, Line Rider, Swipe Trade, Lucky Draw, and On-Chain Duels right inside ORACLE on Solana Mainnet.",
  ogTitle: "ORACLE Games & Arena",
  ogSubtitle: "Candle Hop · Line Rider · Swipe Trade · Lucky Draw · On-Chain Duels.",
  ogTag: "5 GAMES · SOLANA MAINNET",
  ogBadge: "GAMES & ARENA",
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
