import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "https://college-notes-by-aman.vercel.app");
  return {
    rules: [
      {
        userAgent: "*",
        allow: [
          "/",
          "/notes",
          "/pyqs",
          "/assignments",
          "/practicals",
          "/syllabus",
          "/guides",
          "/community",
          "/resources/",
        ],
        disallow: ["/admin", "/contributor", "/api/", "/onboarding", "/profile"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
