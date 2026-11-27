import { notFound } from "next/navigation";
import { CATEGORY_LABELS, businessNowLine, formatTRY, statsLine, totalAvailable, untilLabel, type BusinessSummary } from "@askida/shared";
import { api } from "@/lib/api";
import { ListingBadge } from "@/components/ListingBadge";
import { ReserveButton } from "@/components/ReserveButton";
import { DonateForm } from "./DonateForm";

/** Kapıdaki / kasadaki QR sticker bu sayfayı açar: uygulama indirmeden bağış. */
export default async function QrPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const b = await api<BusinessSummary>(`/q/${encodeURIComponent(slug)}`).catch(() => null);
  if (!b) notFound();

  return (
    <section className="mx-auto max-w-lg px-5 py-12">
      <p className="text-sm font-medium uppercase text-brand-dark">{CATEGORY_LABELS[b.category]}</p>
      <h1 className="mt-1 text-3xl font-bold">{b.name}</h1>
      <p className="text-ink/60">{b.address}</p>

      <div className="mt-6 rounded-2xl bg-white p-6 text-center ring-1 ring-ink/10">
        <p className="text-5xl font-bold text-leaf">{totalAvailable(b)}</p>
        <p className="mt-1 text-sm text-ink/60">şu an askıda</p>
        <p className="mt-2 text-sm font-medium text-brand-dark">{statsLine(b.stats)}</p>
        <p className="text-sm text-brand-dark">{businessNowLine(b.stats)}</p>
        {b.listings.length > 0 && (
          <ul className="mt-4 space-y-3 text-left text-sm">
            {b.listings.map((l) => (
              <li key={l.id} className="space-y-1">
                <div className="flex justify-between gap-2">
                  <span>{l.title}</span>
                  <span className="text-ink/60">{l.quantity} adet{l.availableUntil && ` · ${untilLabel(l.availableUntil)}`}</span>
                </div>
                <ListingBadge l={l} />
                {l.phase === "DISCOUNT" && <ReserveButton listingId={l.id} max={l.quantity} />}
              </li>
            ))}
            <li className="flex justify-between">
              <span>Bağışla askıda ({CATEGORY_LABELS[b.category].toLocaleLowerCase("tr-TR")})</span>
              <span className="text-ink/60">{b.balanceUnits} adet</span>
            </li>
          </ul>
        )}
        <p className="mt-4 text-sm">
          İhtiyacınız varsa içeri girip kasiyere <strong>“Askıda var mı?”</strong> demeniz yeterli.
        </p>
      </div>

      <div className="mt-8">
        <h2 className="text-lg font-semibold">Askıya bırak</h2>
        <p className="text-sm text-ink/60">Birim bedeli {formatTRY(b.unitPriceKurus)}</p>
        <DonateForm businessId={b.id} unitPriceKurus={b.unitPriceKurus} />
      </div>
    </section>
  );
}
