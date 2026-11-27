import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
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
