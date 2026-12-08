import type { Metadata } from "next";

const APP_ORIGIN =
  process.env.NEXT_PUBLIC_SITE_URL ??
  process.env.NEXT_PUBLIC_APP_URL ??
  "https://oracle.devhub.forum";

export function buildPageMetadata(input: {
  path: string;
  title: string;
  description: string;
  ogTitle?: string;
  ogSubtitle?: string;
  ogTag?: string;
  ogBadge?: string;
}): Metadata {
  const params = new URLSearchParams();
  params.set("title", input.ogTitle ?? input.title);
  params.set("subtitle", input.ogSubtitle ?? input.description);
  if (input.ogTag) params.set("tag", input.ogTag);
  if (input.ogBadge) params.set("badge", input.ogBadge);

  const ogImageUrl = `${APP_ORIGIN.replace(/\/$/, "")}/api/og?${params.toString()}`;
  const canonicalUrl = `${APP_ORIGIN.replace(/\/$/, "")}${input.path}`;

  return {
    title: `${input.title} | ORACLE`,
    description: input.description,
    openGraph: {
      title: `${input.title} | ORACLE`,
      description: input.description,
      url: canonicalUrl,
      siteName: "ORACLE",
      type: "website",
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: `${input.title} | ORACLE`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      site: "@oracle_fun",
      creator: "@oracle_fun",
      title: `${input.title} | ORACLE`,
      description: input.description,
      images: [ogImageUrl],
    },
  };
}
