import type { Metadata } from "next";
import Link from "next/link";
import { CATEGORY_LABELS } from "@askida/shared";
import { BadgeChip } from "@/components/BadgeChip";
import { tryApi } from "@/lib/api";
import type { TopBusiness } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Esnaf vitrini", description: "Bu ay en çok askı ulaştıran işletmeler." };

export default async function EsnafVitrini() {
  const top = await tryApi<TopBusiness[]>("/public/top-businesses?period=month");
  return (
    <section className="mx-auto max-w-5xl px-5 py-12">
      <h1 className="text-3xl font-bold">Esnaf vitrini</h1>
      <p className="mt-2 max-w-2xl text-ink/70">Bu ay en çok askıyı ihtiyaç sahibine ulaştıran işletmeler. 5+ Bronz, 20+ Gümüş, 50+ Altın Askı.</p>
      {top === null ? (
        <p className="mt-8 text-ink/60">Veriye şu an ulaşılamadı.</p>
      ) : top.length === 0 ? (
        <p className="mt-8 rounded-2xl bg-white p-6 text-ink/60 ring-1 ring-ink/10">Henüz veri yok. Bu ay ilk askıyı ulaştıran işletme burada görünür.</p>
      ) : (
        <ol className="mt-8 grid gap-4 sm:grid-cols-2">
          {top.map((t, i) => (
            <li key={t.id}>
              <Link href={`/q/${t.qrSlug}`} className="flex items-start gap-4 rounded-2xl bg-white p-5 ring-1 ring-ink/10 hover:ring-brand">
                <span className="text-2xl font-bold text-brand">{i + 1}</span>
                <span className="flex-1">
                  <span className="block font-semibold">{t.name}</span>
                  <span className="block text-sm text-ink/60">{t.district} · {CATEGORY_LABELS[t.category]}</span>
                  <span className="mt-2 flex items-center gap-2 text-sm">
                    <strong className="text-leaf">{t.usedUnits} askı ulaştırdı</strong>
                    <BadgeChip badge={t.badge} />
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
