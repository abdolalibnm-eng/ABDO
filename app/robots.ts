import type { MetadataRoute } from "next";
import { STORE_CONFIG } from "@/lib/config";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/zaza-control", "/checkout", "/order/", "/account", "/auth/", "/login", "/register", "/forgot-password"] }],
    sitemap: `${STORE_CONFIG.siteUrl}/sitemap.xml`,
  };
}
