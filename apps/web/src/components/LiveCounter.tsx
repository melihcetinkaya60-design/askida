import type { PublicStats } from "@/lib/types";

export function LiveCounter({ stats }: { stats: PublicStats | null }) {
  if (stats === null) return <p className="text-sm text-ink/60">Canlı sayaç şu an yüklenemedi.</p>;
  if (stats.donatedUnits === 0) return <p className="text-sm text-ink/60">Henüz veri yok. İlk askıyı sen bırak.</p>;
  const nf = new Intl.NumberFormat("tr-TR");
  return (
    <div aria-live="polite">
      <p className="text-lg font-semibold">
        <span className="text-brand-dark">{nf.format(stats.donatedUnits)}</span> askı bırakıldı ·{" "}
        <span className="text-brand-dark">{nf.format(stats.usedUnits)}</span> ulaştı
      </p>
      <p className="mt-1 text-sm text-ink/70">
        Şu an askıda: <span className="font-semibold text-brand-dark">{nf.format(stats.nowDonatedUnits)}</span> bağıştan
        {stats.nowSurplusUnits > 0 && (
          <>
            {" "}· <span className="font-semibold text-brand-dark">{nf.format(stats.nowSurplusUnits)}</span> esnafın eklediği
          </>
        )}
      </p>
    </div>
  );
}
