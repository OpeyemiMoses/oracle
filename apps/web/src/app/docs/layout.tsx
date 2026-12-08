import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  path: "/docs",
  title: "Documentation",
  description: "Architecture, PREDICT pm-AMM and Phoenix Perpetuals integration, pinned Solana Mainnet contracts, security, and API reference.",
  ogTitle: "ORACLE Technical Documentation",
  ogSubtitle: "Architecture, pinned Solana Mainnet addresses, non-custodial security, and API reference.",
  ogTag: "DOCUMENTATION · SOLANA MAINNET",
  ogBadge: "DOCS",
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
