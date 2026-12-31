import type { MetadataRoute } from "next"

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/", "/messages/", "/settings/", "/notifications/", "/onboarding/"],
      },
    ],
    sitemap: "https://fala-me-facam.vercel.app/sitemap.xml",
  }
}
