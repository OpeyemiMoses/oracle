import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  path: "/terms",
  title: "Terms of Service",
  description: "Terms of Service for using the non-custodial ORACLE interface on Solana Mainnet, market creator rules, fees, and fair-use policies.",
  ogTitle: "ORACLE Terms of Service",
  ogSubtitle: "Non-custodial Solana interface terms, creator seed-lock rules, protocol fees, and fair use.",
  ogTag: "TERMS OF SERVICE",
  ogBadge: "TERMS OF SERVICE",
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
