import type { MetadataRoute } from "next";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { getLocalDb } from "@/lib/local-db";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "https://college-notes-by-aman.vercel.app");

  const staticRoutes: MetadataRoute.Sitemap = [
    "",
    "/notes",
    "/pyqs",
    "/quantum",
    "/assignments",
    "/practicals",
    "/syllabus",
    "/guides",
    "/community",
    "/challenges",
    "/ai-assistant",
    "/login",
    "/register",
    "/terms",
    "/privacy",
  ].map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
    changeFrequency: route === "" ? "daily" : "weekly",
    priority: route === "" ? 1 : 0.8,
  }));

  if (!isSupabaseConfigured()) {
    const db = getLocalDb();
    const rows = db
      .prepare("SELECT id, updated_at FROM resources WHERE status = 'approved' LIMIT 200")
      .all() as Array<{ id: string; updated_at: string }>;
    const localRoutes: MetadataRoute.Sitemap = rows.map((r) => ({
      url: `${baseUrl}/resources/${r.id}`,
      lastModified: new Date(r.updated_at),
      changeFrequency: "weekly",
      priority: 0.7,
    }));
    return [...staticRoutes, ...localRoutes];
  }

  const supabase = await createClient();
  if (!supabase) return staticRoutes;

  const { data: resources } = await supabase
    .from("resources")
    .select("id, updated_at")
    .eq("status", "approved")
    .order("updated_at", { ascending: false })
    .limit(200);

  const resourceRoutes: MetadataRoute.Sitemap = (resources ?? []).map((r) => ({
    url: `${baseUrl}/resources/${r.id}`,
    lastModified: new Date(r.updated_at),
    changeFrequency: "weekly",
    priority: 0.7,
  }));

  return [...staticRoutes, ...resourceRoutes];
}
