import type { Metadata } from "next";

const API_URL =
  process.env.API_URL ??
  process.env.NEXT_PUBLIC_API_URL ??
  "https://oracle-api-production-3361c714.up.railway.app";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ marketId: string }>;
}): Promise<Metadata> {
  const { marketId } = await params;
  let marketTitle = `PREDICT Market ${marketId.slice(0, 8)}...`;
  let subtitle = "Live Solana Mainnet prediction market on PREDICT pm-AMM · Trade YES or NO";

  try {
    const resp = await fetch(`${API_URL.replace(/\/$/, "")}/api/v1/markets/${encodeURIComponent(marketId)}`, {
      next: { revalidate: 30 },
    });
    if (resp.ok) {
      const m = (await resp.json()) as {
        title?: string;
        outcomes?: Array<{ price: number }>;
        liquidityMicro?: string;
      };
      if (m.title) marketTitle = m.title;
      const yesPct = m.outcomes?.[0] ? `${(m.outcomes[0].price * 100).toFixed(1)}%` : null;
      const noPct = m.outcomes?.[1] ? `${(m.outcomes[1].price * 100).toFixed(1)}%` : null;
      const liq = m.liquidityMicro ? `${(Number(m.liquidityMicro) / 1_000_000).toFixed(2)} USDC` : null;
      if (yesPct && noPct) {
        subtitle = `YES ${yesPct} · NO ${noPct}${liq ? ` · Liquidity ${liq}` : ""} · PREDICT Mainnet`;
      }
    }
  } catch {
    // Fallback metadata if API is momentarily unreachable
  }

  const ogQuery = new URLSearchParams({
    market: marketTitle,
    subtitle,
    tag: "PREDICT MAINNET MARKET",
  });
  const ogUrl = `/api/og?${ogQuery.toString()}`;

  return {
    title: `${marketTitle} | ORACLE`,
    description: subtitle,
    openGraph: {
      title: `${marketTitle} | ORACLE`,
      description: subtitle,
      images: [{ url: ogUrl, width: 1200, height: 630, alt: marketTitle }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${marketTitle} | ORACLE`,
      description: subtitle,
      images: [ogUrl],
    },
  };
}

export default function MarketDetailLayout({ children }: { children: React.ReactNode }) {
  return children;
}
