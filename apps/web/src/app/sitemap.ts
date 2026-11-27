import type { MetadataRoute } from "next";
import { listBusinesses } from "@/lib/api";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-dynamic";

const staticPaths = [
  "/", "/noktalar", "/nasil-calisir", "/isletmeler-icin", "/sss", "/seffaflik", "/etki-haritasi",
  "/esnaf-vitrini", "/kurumsal", "/kvkk", "/gizlilik", "/kullanim-sartlari", "/cerez",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const items = (await listBusinesses("?limit=200")) ?? [];
  return [
    ...staticPaths.map((p) => ({ url: `${SITE_URL}${p}`, lastModified: now, priority: p === "/" ? 1 : 0.6 })),
    ...items.map((b) => ({ url: `${SITE_URL}/q/${b.qrSlug}`, lastModified: now, priority: 0.5 })),
  ];
}
