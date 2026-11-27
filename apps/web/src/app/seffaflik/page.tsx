import type { Metadata } from "next";
import { commissionPercentLabel, formatTRY } from "@askida/shared";
import { StoryList } from "@/components/StoryList";
import { tryApi } from "@/lib/api";
import type { PublicStats, Story } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Şeffaflık", description: "Askıda'nın toplam bağış, dağılım ve ilçe verileri." };

const nf = new Intl.NumberFormat("tr-TR");

export default async function Seffaflik() {
  const [stats, stories] = await Promise.all([
    tryApi<PublicStats>("/public/stats"),
    tryApi<Story[]>("/public/stories?limit=10"),
  ]);

  return (
    <section className="mx-auto max-w-5xl px-5 py-12">
      <h1 className="text-3xl font-bold">Şeffaflık</h1>
      <p className="mt-2 max-w-2xl text-ink/70">Rakamların hepsi canlı veriden gelir; yalnızca aktif işletmeler ve ödenmiş bağışlar sayılır.</p>

      {stats === null ? (
        <p className="mt-8 text-ink/60">Veriye şu an ulaşılamadı.</p>
      ) : stats.donatedUnits === 0 ? (
        <p className="mt-8 rounded-2xl bg-white p-6 text-ink/60 ring-1 ring-ink/10">Henüz veri yok.</p>
      ) : (
        <>
          <dl className="mt-8 grid gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {[
              ["Bırakılan askı", nf.format(stats.donatedUnits)],
              ["Ulaşan askı", nf.format(stats.usedUnits)],
              ["Şu an askıda (bağıştan)", nf.format(stats.nowDonatedUnits)],
              ...(stats.nowSurplusUnits > 0 ? [["Şu an askıda (esnafın eklediği)", nf.format(stats.nowSurplusUnits)]] : []),
              ["Bağışçı", nf.format(stats.donorCount)],
            ].map(([k, v]) => (
              <div key={k} className="rounded-2xl bg-white p-5 ring-1 ring-ink/10">
                <dt className="text-sm text-ink/60">{k}</dt>
                <dd className="mt-1 text-3xl font-bold text-brand">{v}</dd>
              </div>
            ))}
          </dl>

          <h2 className="mt-12 text-xl font-bold">Paranın dağılımı</h2>
          <div className="mt-4 rounded-2xl bg-white p-6 ring-1 ring-ink/10">
            <p className="text-sm text-ink/60">Toplam bağış tutarı</p>
            <p className="text-3xl font-bold">{formatTRY(stats.totalAmountKurus)}</p>
            <div className="mt-4 flex h-4 overflow-hidden rounded-full bg-ink/10" role="img" aria-label="Para dağılımı çubuğu">
              <div className="bg-leaf" style={{ width: `${stats.totalAmountKurus ? (stats.toBusinessKurus / stats.totalAmountKurus) * 100 : 0}%` }} />
              <div className="bg-brand-dark" style={{ width: `${stats.totalAmountKurus ? (stats.commissionKurus / stats.totalAmountKurus) * 100 : 0}%` }} />
            </div>
            <ul className="mt-3 space-y-1 text-sm">
              <li><span className="text-leaf">●</span> İşletmelere: <strong>{formatTRY(stats.toBusinessKurus)}</strong></li>
              <li><span className="text-brand-dark">●</span> Platform komisyonu: <strong>{formatTRY(stats.commissionKurus)}</strong></li>
            </ul>
          </div>

          <h2 className="mt-12 text-xl font-bold">İlçelere göre</h2>
          <div className="mt-4 overflow-x-auto rounded-2xl bg-white ring-1 ring-ink/10">
            <table className="w-full text-left text-sm">
              <thead className="text-ink/60">
                <tr><th className="p-3">İlçe</th><th className="p-3">Bırakılan</th><th className="p-3">Ulaşan</th></tr>
              </thead>
              <tbody className="divide-y divide-ink/10">
                {stats.districts.length === 0 && <tr><td colSpan={3} className="p-3 text-ink/60">Henüz veri yok.</td></tr>}
                {stats.districts.map((d) => (
                  <tr key={d.district}><td className="p-3 font-medium">{d.district}</td><td className="p-3">{nf.format(d.donatedUnits)}</td><td className="p-3">{nf.format(d.usedUnits)}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-xs text-ink/50">Son güncelleme: {new Date(stats.updatedAt).toLocaleString("tr-TR", { timeZone: "Europe/Istanbul" })}</p>
        </>
      )}

      <h2 className="mt-12 text-xl font-bold">Hikâyeler</h2>
      <p className="mt-1 text-sm text-ink/60">Yalnızca bağışçının izin verdiği, anonim ve en az 2 saat öncesine ait kullanımlar.</p>
      <div className="mt-4"><StoryList stories={stories} /></div>

      <h2 className="mt-12 text-xl font-bold">Nasıl hesaplıyoruz?</h2>
      <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-ink/70">
        <li>Her ödenmiş bağış, işletmenin askıda bakiyesine eklenen birimdir.</li>
        <li>Bir birim, kasada ihtiyaç sahibine verildiğinde &quot;ulaştı&quot; sayılır.</li>
        <li>Her bağıştan %{commissionPercentLabel()} komisyon alınır, kalanı doğrudan işletmeye gider.</li>
        <li>Ulaşan kişiler hakkında hiçbir bilgi tutulmaz ve gösterilmez.</li>
        <li>Veriler yaklaşık 60 saniyelik önbellekle sunulur.</li>
      </ul>
    </section>
  );
}
