import type { MetadataRoute } from "next";
import { getUrl } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: "/api/",
    },
    sitemap: `${getUrl()}/sitemap.xml`,
  };
}
