import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  path: "/privacy",
  title: "Privacy & Policy",
  description: "Anonymous wallet-only trading, zero emails or KYC, AES-256-GCM Buying Key isolation, and full user custody controls on Solana Mainnet.",
  ogTitle: "ORACLE Privacy & Policy",
  ogSubtitle: "Anonymous wallet-only access, encrypted Buying Key isolation, and zero ad trackers.",
  ogTag: "PRIVACY & CUSTODY POLICY",
  ogBadge: "PRIVACY & POLICY",
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
