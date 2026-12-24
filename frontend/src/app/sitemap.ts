import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://127.0.0.1:3000";
  return [
    { url: `${baseUrl}/`, changeFrequency: "weekly", priority: 1.0 },
    { url: `${baseUrl}/login`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${baseUrl}/register`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${baseUrl}/kidney-education`, changeFrequency: "weekly", priority: 0.8 },
  ];
}
