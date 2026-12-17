import type { Metadata } from "next";
import { decode, SITE, type YoastHead } from "./wp";

/**
 * Canonicals from Yoast end with "/" but the live Next.js URLs (and the
 * sitemap) don't — and "/x/" 308-redirects to "/x". A canonical that points
 * at a redirect confuses Google, so always emit the final, no-slash URL on
 * the invitemart.in host.
 */
export function normalizeCanonical(url?: string): string | undefined {
  if (!url) return undefined;
  try {
    const u = new URL(url, SITE);
    const path = u.pathname.replace(/\/+$/, "");
    return `${SITE}${path}`;
  } catch {
    return undefined;
  }
}

/** Old WordPress copy still says "Invitemart.com" — this site is .in. */
function cleanLegacy(text?: string): string | undefined {
  return text?.replace(/invitemart\.com/gi, "InviteMart");
}

/**
 * Map the Yoast SEO data (already authored on invitemart.in) to a Next.js
 * Metadata object so meta titles, descriptions, canonicals, robots, Open Graph
 * and Twitter cards are preserved exactly as on the live site.
 */
export function yoastToMetadata(
  yoast: YoastHead | undefined,
  fallback: { title: string; description?: string }
): Metadata {
  const title = decode(yoast?.title) || fallback.title;
  const description = cleanLegacy(
    decode(yoast?.description) || fallback.description || undefined
  );
  const canonical = normalizeCanonical(yoast?.canonical);

  const robots = yoast?.robots
    ? {
        index: yoast.robots.index !== "noindex",
        follow: yoast.robots.follow !== "nofollow",
      }
    : undefined;

  const ogImages = (yoast?.og_image || []).map((img) => ({
    url: img.url,
    width: img.width,
    height: img.height,
  }));

  return {
    title,
    description,
    ...(robots ? { robots } : {}),
    ...(canonical ? { alternates: { canonical } } : {}),
    openGraph: {
      title: decode(yoast?.og_title) || title,
      description: cleanLegacy(decode(yoast?.og_description)) || description,
      url: canonical,
      type: (yoast?.og_type as "website" | "article") || "website",
      siteName: "InviteMart",
      ...(ogImages.length ? { images: ogImages } : {}),
    },
    twitter: {
      card:
        (yoast?.twitter_card as "summary" | "summary_large_image") ||
        "summary_large_image",
      title: decode(yoast?.og_title) || title,
      description: cleanLegacy(decode(yoast?.og_description)) || description,
      ...(ogImages.length ? { images: ogImages.map((i) => i.url) } : {}),
    },
  };
}
