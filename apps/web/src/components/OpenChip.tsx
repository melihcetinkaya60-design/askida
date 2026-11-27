export function OpenChip({ openNow }: { openNow?: boolean | null }) {
  if (openNow == null) return null;
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${openNow ? "bg-green-100 text-green-900" : "bg-ink/10 text-ink/70"}`}>
      {openNow ? "Şu an açık" : "Şu an kapalı"}
    </span>
  );
}
