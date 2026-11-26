import { formatTRY, type ListingSummary } from "@askida/shared";

export function ListingBadge({ l }: { l: Pick<ListingSummary, "phase" | "discountPriceKurus"> }) {
  if (l.phase === "DISCOUNT" && l.discountPriceKurus != null) {
    return (
      <span className="inline-block rounded-full bg-orange-100 px-2 py-0.5 text-xs font-semibold text-orange-800">
        Son saat indirimli · {formatTRY(l.discountPriceKurus)}
      </span>
    );
  }
  return (
    <span className="inline-block rounded-full bg-green-100 px-2 py-0.5 text-xs font-semibold text-green-800">
      Ücretsiz askıda
    </span>
  );
}
