import type { Metadata } from "next";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ symbol: string }>;
}): Promise<Metadata> {
  const { symbol } = await params;
  const clean = decodeURIComponent(symbol).toUpperCase();
  const title = `${clean}-PERP Live Orderbook`;
  const subtitle = `Real-time Phoenix on Solana L2 cumulative bid/ask depth & spread for ${clean}-PERP`;
  const ogUrl = `/api/og?${new URLSearchParams({
    title,
    subtitle,
    tag: "PHOENIX PERPS · LIVE L2",
  }).toString()}`;

  return {
    title: `${title} | ORACLE`,
    description: subtitle,
    openGraph: {
      title: `${title} | ORACLE`,
      description: subtitle,
      images: [{ url: ogUrl, width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | ORACLE`,
      description: subtitle,
      images: [ogUrl],
    },
  };
}

export default function PerpDetailLayout({ children }: { children: React.ReactNode }) {
  return children;
}
