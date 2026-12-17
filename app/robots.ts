import type { MetadataRoute } from "next";
import { SITE } from "@/lib/wp";

// Cloudflare's managed robots.txt (AI-crawler blocks) is merged in front of
// this at the edge; this adds the Sitemap line Google needs.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/cart", "/checkout", "/my-account", "/wishlist", "/login", "/register", "/api/"],
      },
    ],
    sitemap: `${SITE}/sitemap.xml`,
  };
}
