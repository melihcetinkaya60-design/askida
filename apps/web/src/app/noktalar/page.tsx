import Link from "next/link";
import { CATEGORIES, CATEGORY_LABELS, type Category } from "@askida/shared";
import { BusinessCard } from "@/components/BusinessCard";
import { BusinessMapLoader } from "@/components/BusinessMapLoader";
import { listBusinesses } from "@/lib/api";
import { NearbyButton } from "./NearbyButton";

type SP = { kategori?: string; gorunum?: string; openNow?: string; discount?: string; lat?: string; lng?: string };

const num = (v?: string) => (v !== undefined && v !== "" && Number.isFinite(Number(v)) ? Number(v) : undefined);

export default async function Noktalar({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const category = CATEGORIES.includes(sp.kategori as Category) ? (sp.kategori as Category) : undefined;
  const map = sp.gorunum === "harita";
  const openNow = sp.openNow === "1";
  const discount = sp.discount === "1";
  const lat = num(sp.lat);
  const lng = num(sp.lng);
  const nearby = lat !== undefined && lng !== undefined;

  // Mevcut seçimler; her filtre bunları koruyup yalnızca kendi anahtarını değiştirir.
  const cur: Record<string, string | undefined> = {
    kategori: category,
    gorunum: map ? "harita" : undefined,
    openNow: openNow ? "1" : undefined,
    discount: discount ? "1" : undefined,
    lat: nearby ? String(lat) : undefined,
    lng: nearby ? String(lng) : undefined,
  };
  const qs = (over: Record<string, string | undefined>) => {
    const merged = { ...cur, ...over };
    const q = new URLSearchParams(Object.entries(merged).filter(([, v]) => v) as [string, string][]).toString();
    return `/noktalar${q ? `?${q}` : ""}`;
  };

  const api = new URLSearchParams();
  if (category) api.set("category", category);
  if (openNow) api.set("openNow", "1");
  if (discount) api.set("discount", "1");
  if (nearby) {
    api.set("lat", String(lat));
    api.set("lng", String(lng));
  }
  const points = await listBusinesses(api.size ? `?${api}` : "");
  const baseParams = Object.fromEntries(
    Object.entries({ kategori: category, gorunum: cur.gorunum, openNow: cur.openNow, discount: cur.discount }).filter(([, v]) => v),
  ) as Record<string, string>;

  return (
    <section className="mx-auto max-w-5xl px-5 py-12">
      <h1 className="text-3xl font-bold">Bağış noktaları</h1>
      <div className="mt-5 flex flex-wrap items-center gap-2 text-sm">
        <Filter href={qs({ kategori: undefined })} active={!category}>Tümü</Filter>
        {CATEGORIES.map((c) => (
          <Filter key={c} href={qs({ kategori: c })} active={category === c}>{CATEGORY_LABELS[c]}</Filter>
        ))}
        <span className="mx-2 h-5 w-px bg-ink/15" />
        <Filter href={qs({ openNow: openNow ? undefined : "1" })} active={openNow}>Şu an açık</Filter>
        <Filter href={qs({ discount: discount ? undefined : "1" })} active={discount}>Son saat indirimli</Filter>
        <NearbyButton active={nearby} baseParams={baseParams} />
        <span className="mx-2 h-5 w-px bg-ink/15" />
        <Filter href={qs({ gorunum: undefined })} active={!map}>Liste</Filter>
        <Filter href={qs({ gorunum: "harita" })} active={map}>Harita</Filter>
      </div>
      {points === null ? (
        <p className="mt-6 text-ink/60">API’ye ulaşılamadı.</p>
      ) : points.length === 0 ? (
        <p className="mt-6 text-ink/60">Bu filtrelerle eşleşen nokta yok.</p>
      ) : map ? (
        <div className="mt-6"><BusinessMapLoader points={points} /></div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {points.map((b) => (
            <div key={b.id}>
              <BusinessCard b={b} />
              {b.distanceKm !== undefined && <p className="mt-1 px-2 text-xs text-ink/60">{b.distanceKm} km uzaklıkta</p>}
            </div>
          ))}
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
