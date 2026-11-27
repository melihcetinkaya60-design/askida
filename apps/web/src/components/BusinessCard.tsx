import Link from "next/link";
import { OpenChip } from "@/components/OpenChip";
import { ListingBadge } from "@/components/ListingBadge";
import { CATEGORY_LABELS, businessNowLine, formatTRY, statsLine, totalAvailable, untilLabel, type BusinessSummary } from "@askida/shared";

export function BusinessCard({ b }: { b: BusinessSummary }) {
  return (
    <Link
      href={`/q/${b.qrSlug}`}
      className="block rounded-2xl border border-ink/10 bg-white p-5 transition hover:border-brand hover:shadow-sm"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-brand-dark">{CATEGORY_LABELS[b.category]}</p>
          <h3 className="mt-1 font-semibold">{b.name}</h3>
          <OpenChip openNow={b.openNow} />
          <p className="text-sm text-ink/60">{b.district} · {b.address}</p>
        </div>
        <div className="text-right">
          <p className="text-2xl font-bold text-leaf">{totalAvailable(b)}</p>
          <p className="text-xs text-ink/60">askıda</p>
        </div>
      </div>
      {b.listings.length > 0 && (
        <ul className="mt-3 space-y-1 text-sm">
          {b.listings.slice(0, 3).map((l) => (
            <li key={l.id} className="flex items-center justify-between gap-2">
              <span>{l.title} <ListingBadge l={l} /></span>
              <span className="text-ink/60">{l.quantity} adet{l.availableUntil && ` · ${untilLabel(l.availableUntil)}`}</span>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-3 text-xs font-medium text-brand-dark">{statsLine(b.stats)}</p>
      <p className="text-xs text-brand-dark">{businessNowLine(b.stats)}</p>
      <p className="mt-1 text-sm text-ink/70">
        Bağışla askıda: {b.balanceUnits} · Birim bedeli: {formatTRY(b.unitPriceKurus)}
      </p>
    </Link>
  );
}

