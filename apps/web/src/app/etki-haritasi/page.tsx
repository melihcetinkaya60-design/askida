import type { Metadata } from "next";
import { ImpactMapLoader } from "@/components/ImpactMapLoader";
import { tryApi } from "@/lib/api";
import type { ImpactMapItem } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Etki haritası", description: "Askıların ilçe ilçe nereye ulaştığı." };

export default async function EtkiHaritasi() {
  const items = await tryApi<ImpactMapItem[]>("/public/impact-map");
  return (
    <section className="mx-auto max-w-5xl px-5 py-12">
      <h1 className="text-3xl font-bold">Etki haritası</h1>
      <p className="mt-2 max-w-2xl text-ink/70">Daire büyüklüğü, o ilçede ihtiyaç sahibine ulaşan askı sayısını gösterir. Veri ilçe düzeyindedir.</p>
      {items === null ? (
        <p className="mt-8 text-ink/60">Veriye şu an ulaşılamadı.</p>
      ) : items.length === 0 ? (
        <p className="mt-8 rounded-2xl bg-white p-6 text-ink/60 ring-1 ring-ink/10">Henüz veri yok.</p>
      ) : (
        <>
          <div className="mt-6"><ImpactMapLoader items={items} /></div>
          <h2 className="mt-10 text-xl font-bold">Liste</h2>
          <ul className="mt-3 divide-y divide-ink/10 rounded-2xl bg-white ring-1 ring-ink/10">
            {[...items].sort((a, b) => b.usedUnits - a.usedUnits).map((i) => (
              <li key={i.district} className="flex items-center justify-between gap-3 p-4 text-sm">
                <span className="font-medium">{i.district}</span>
                <span className="text-ink/70">{i.usedUnits} ulaştı · {i.donatedUnits} bırakıldı · {i.businessCount} işletme</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
