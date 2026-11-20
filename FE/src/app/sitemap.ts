import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/+$/, "");
  const updatedAt = new Date("2026-11-19T00:00:00Z");

  return [
    { url: `${siteUrl}/`, lastModified: updatedAt, changeFrequency: "weekly", priority: 1 },
    { url: `${siteUrl}/meetings`, lastModified: updatedAt, changeFrequency: "daily", priority: 0.8 },
    { url: `${siteUrl}/terms`, lastModified: updatedAt, changeFrequency: "monthly", priority: 0.3 },
    { url: `${siteUrl}/privacy`, lastModified: updatedAt, changeFrequency: "monthly", priority: 0.3 },
    { url: `${siteUrl}/contact`, lastModified: updatedAt, changeFrequency: "monthly", priority: 0.4 },
  ];
}
