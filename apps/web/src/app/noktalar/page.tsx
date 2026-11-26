import Link from "next/link";
import { CATEGORIES, CATEGORY_LABELS, type Category } from "@askida/shared";
import { BusinessCard } from "@/components/BusinessCard";
import { listBusinesses } from "@/lib/api";

// TODO: Harita görünümü (ör. Leaflet + OpenStreetMap) — koordinatlar API'de hazır.
export default async function Noktalar({ searchParams }: { searchParams: Promise<{ kategori?: string }> }) {
  const { kategori } = await searchParams;
  const category = CATEGORIES.includes(kategori as Category) ? (kategori as Category) : undefined;
  const points = await listBusinesses(category ? `?category=${category}` : "");

  return (
    <section className="mx-auto max-w-5xl px-5 py-12">
      <h1 className="text-3xl font-bold">Bağış noktaları</h1>
      <div className="mt-5 flex gap-2 text-sm">
        <Filter href="/noktalar" active={!category}>Tümü</Filter>
        {CATEGORIES.map((c) => (
          <Filter key={c} href={`/noktalar?kategori=${c}`} active={category === c}>
            {CATEGORY_LABELS[c]}
          </Filter>
        ))}
      </div>
      {points === null ? (
        <p className="mt-6 text-ink/60">API’ye ulaşılamadı.</p>
      ) : points.length === 0 ? (
        <p className="mt-6 text-ink/60">Bu kategoride henüz nokta yok.</p>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {points.map((b) => <BusinessCard key={b.id} b={b} />)}
        </div>
      )}
    </section>
  );
}

function Filter({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className={`rounded-full px-4 py-1.5 ring-1 ${active ? "bg-ink text-white ring-ink" : "bg-white ring-ink/15 hover:ring-brand"}`}
    >
      {children}
    </Link>
  );
}
