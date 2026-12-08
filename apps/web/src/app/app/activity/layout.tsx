import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  path: "/app/activity",
  title: "Activity & Solscan Audit",
  description: "Inspect every reconciled Solana Mainnet swap, LP deposit, redemption, and X execution with direct Solscan transaction links.",
  ogTitle: "Activity & On-Chain Audit",
  ogSubtitle: "Every Solana Mainnet trade, LP move, and Buying Key sweep verified on Solscan.",
  ogTag: "ON-CHAIN AUDIT · MAINNET",
  ogBadge: "ACTIVITY",
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
