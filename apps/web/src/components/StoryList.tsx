import { CATEGORY_LABELS } from "@askida/shared";
import type { Story } from "@/lib/types";

export function StoryList({ stories }: { stories: Story[] | null }) {
  if (stories === null) return <p className="text-sm text-ink/60">Hikâyeler şu an yüklenemedi.</p>;
  if (stories.length === 0) return <p className="text-sm text-ink/60">Henüz hikâye yok. Bağışçılar izin verdikçe burada anonim hikâyeler görünür.</p>;
  return (
    <ul className="grid gap-3 sm:grid-cols-3">
      {stories.map((s) => (
        <li key={s.id} className="rounded-2xl bg-white p-5 ring-1 ring-ink/10">
          <p className="text-xs font-medium uppercase tracking-wide text-brand-dark">{CATEGORY_LABELS[s.category]}</p>
          <p className="mt-2 text-sm text-ink/80">{s.text}</p>
        </li>
      ))}
    </ul>
  );
}
