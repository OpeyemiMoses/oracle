import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  path: "/app/parlay",
  title: "Parlay Builder",
  description: "Combine multiple live Solana Mainnet prediction markets into a single multi-leg conviction slip.",
  ogTitle: "ORACLE Parlay Builder",
  ogSubtitle: "Combine live Solana Mainnet markets into a single multi-leg prediction slip.",
  ogTag: "MULTI-LEG · SOLANA MAINNET",
  ogBadge: "PARLAY BUILDER",
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
