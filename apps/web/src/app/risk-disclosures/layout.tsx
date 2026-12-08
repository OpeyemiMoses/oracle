import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  path: "/risk-disclosures",
  title: "Risk Disclosures",
  description: "Transparent Mainnet risk disclosures covering binary outcome settlement, LP inventory risk, creator resolution, Phoenix leverage, and Buying Keys.",
  ogTitle: "ORACLE Risk Disclosures",
  ogSubtitle: "Binary outcomes, LP inventory risk, smart contract resolution, perpetuals, and automation safety.",
  ogTag: "RISK DISCLOSURES · MAINNET",
  ogBadge: "RISK DISCLOSURES",
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
