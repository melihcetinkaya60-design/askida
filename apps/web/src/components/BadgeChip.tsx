const CLS: Record<string, string> = {
  "Altın Askı": "bg-yellow-100 text-yellow-900 ring-yellow-300",
  "Gümüş Askı": "bg-slate-100 text-slate-800 ring-slate-300",
  "Bronz Askı": "bg-orange-100 text-orange-900 ring-orange-300",
};
export function BadgeChip({ badge }: { badge: string | null }) {
  if (!badge) return null;
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${CLS[badge] ?? "bg-ink/5 ring-ink/10"}`}>{badge}</span>;
}
