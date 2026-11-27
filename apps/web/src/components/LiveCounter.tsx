import type { PublicStats } from "@/lib/types";

export function LiveCounter({ stats }: { stats: PublicStats | null }) {
  if (stats === null) return <p className="text-sm text-ink/60">Canlı sayaç şu an yüklenemedi.</p>;
  if (stats.donatedUnits === 0) return <p className="text-sm text-ink/60">Henüz veri yok. İlk askıyı sen bırak.</p>;
  const nf = new Intl.NumberFormat("tr-TR");
  return (
    <p className="text-lg font-semibold" aria-live="polite">
      <span className="text-brand-dark">{nf.format(stats.donatedUnits)}</span> askı bırakıldı ·{" "}
      <span className="text-leaf">{nf.format(stats.usedUnits)}</span> ulaştı · şu an{" "}
      <span className="text-brand-dark">{nf.format(stats.nowUnits)}</span> askıda
    </p>
  );
}
