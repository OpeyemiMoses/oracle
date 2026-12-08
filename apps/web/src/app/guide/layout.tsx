import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  path: "/guide",
  title: "How to Use ORACLE",
  description: "End-to-end user handbook: trading on Mainnet, withdrawing LP before deleting a market, getting your money back, and platform safety rules.",
  ogTitle: "How to Use ORACLE Safely",
  ogSubtitle: "Complete rules, fund recovery playbook, market creation, and withdraw-before-delete steps.",
  ogTag: "USER GUIDE · FUND SAFETY",
  ogBadge: "USER GUIDE",
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
