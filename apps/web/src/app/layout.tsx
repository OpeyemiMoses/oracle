import type { Metadata } from "next";
import { Instrument_Serif, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { OracleWalletProvider } from "@/components/WalletProvider";
import { ToastProvider } from "@/components/ToastProvider";
import { AppShell } from "@/components/AppShell";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-serif",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

const APP_ORIGIN =
  process.env.NEXT_PUBLIC_APP_URL ?? "https://oracle-web-production-3ab15170.up.railway.app";

export const metadata: Metadata = {
  metadataBase: new URL(APP_ORIGIN),
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    title: "ORACLE",
    statusBarStyle: "black-translucent",
  },
  title: "ORACLE | Call the Market on Solana",
  description:
    "Prediction markets and live perpetuals on Solana. Swipe live odds, play the arcade, run a trading agent, or tag @oracle_fun on X.",
  openGraph: {
    title: "ORACLE | Call the Market on Solana",
    description:
      "Prediction markets on PREDICT pm-AMM, live Phoenix perps, bounded AI agents, and X trading (@oracle_fun).",
    url: APP_ORIGIN,
    siteName: "ORACLE",
    images: [{ url: "/api/og", width: 1200, height: 630, alt: "ORACLE on Solana" }],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    site: "@oracle_fun",
    creator: "@oracle_fun",
    title: "ORACLE | Call the Market on Solana",
    description:
      "Call the market. Play the move. Run an agent. Tweet the trade. Live on Solana Mainnet.",
    images: ["/api/og"],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${instrumentSerif.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen bg-[#F5F4EE] text-[#0A0B0A] antialiased selection:bg-[#A3E635] selection:text-[#0A0B0A]">
        <OracleWalletProvider>
          <ToastProvider>
            <AppShell>{children}</AppShell>
          </ToastProvider>
        </OracleWalletProvider>
      </body>
    </html>
  );
}
