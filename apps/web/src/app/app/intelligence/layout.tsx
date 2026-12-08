import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  path: "/app/intelligence",
  title: "Research Desk",
  description: "Evidence-backed market research, probability calibration, and cited catalyst analysis for live Solana prediction markets.",
  ogTitle: "ORACLE Research Desk",
  ogSubtitle: "Cited catalyst intelligence and live probability edge reads for Solana markets.",
  ogTag: "INTELLIGENCE · MAINNET",
  ogBadge: "RESEARCH DESK",
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
