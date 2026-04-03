import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/submit"],  // Product submission form — no need to index it
    },
    sitemap: "https://coldhardscoop.com/sitemap.xml",
  };
}
