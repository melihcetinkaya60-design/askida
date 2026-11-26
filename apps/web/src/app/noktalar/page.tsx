import Link from "next/link";
import { CATEGORIES, CATEGORY_LABELS, type Category } from "@askida/shared";
import { BusinessCard } from "@/components/BusinessCard";
import { BusinessMapLoader } from "@/components/BusinessMapLoader";
import { listBusinesses } from "@/lib/api";

export default async function Noktalar({ searchParams }: { searchParams: Promise<{ kategori?: string; gorunum?: string }> }) {
  const { kategori, gorunum } = await searchParams;
  const category = CATEGORIES.includes(kategori as Category) ? (kategori as Category) : undefined;
  const map = gorunum === "harita";
  const qs = (p: Record<string, string | undefined>) => {
    const q = new URLSearchParams(Object.entries(p).filter(([, v]) => v) as [string, string][]).toString();
    return `/noktalar${q ? `?${q}` : ""}`;
  };
  const points = await listBusinesses(category ? `?category=${category}` : "");

  return (
    <section className="mx-auto max-w-5xl px-5 py-12">
      <h1 className="text-3xl font-bold">Bağış noktaları</h1>
      <div className="mt-5 flex flex-wrap items-center gap-2 text-sm">
        <Filter href={qs({ gorunum: map ? "harita" : undefined })} active={!category}>Tümü</Filter>
        {CATEGORIES.map((c) => (
          <Filter key={c} href={qs({ kategori: c, gorunum: map ? "harita" : undefined })} active={category === c}>
            {CATEGORY_LABELS[c]}
          </Filter>
        ))}
        <span className="mx-2 h-5 w-px bg-ink/15" />
        <Filter href={qs({ kategori: category })} active={!map}>Liste</Filter>
        <Filter href={qs({ kategori: category, gorunum: "harita" })} active={map}>Harita</Filter>
      </div>
      {points === null ? (
        <p className="mt-6 text-ink/60">API’ye ulaşılamadı.</p>
      ) : points.length === 0 ? (
        <p className="mt-6 text-ink/60">Bu kategoride henüz nokta yok.</p>
      ) : map ? (
        <div className="mt-6"><BusinessMapLoader points={points} /></div>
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
