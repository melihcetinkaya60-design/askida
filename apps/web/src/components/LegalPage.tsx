import type { ReactNode } from "react";

/** Yasal ve bilgi sayfaları için ortak iskelet. */
export function LegalPage({
  title,
  intro,
  draft = false,
  updated = "27 Kasım 2026",
  children,
}: {
  title: string;
  intro?: string;
  draft?: boolean;
  updated?: string;
  children: ReactNode;
}) {
  return (
    <article className="mx-auto max-w-3xl px-5 py-12">
      {draft && (
        <p role="note" className="mb-6 rounded-xl bg-amber-50 p-4 text-sm font-medium text-amber-900 ring-1 ring-amber-300">
          Taslak — yayından önce hukuk danışmanı tarafından gözden geçirilmeli. Köşeli parantez içindeki alanlar
          ([Şirket unvanı], [Adres], [MERSİS], [e-posta]) şirket kurulunca doldurulacaktır.
        </p>
      )}
      <h1 className="text-3xl font-bold">{title}</h1>
      <p className="mt-1 text-sm text-ink/70">Son güncelleme: {updated}</p>
      {intro && <p className="mt-5 text-lg text-ink/80">{intro}</p>}
      <div className="mt-8 space-y-4 leading-relaxed text-ink/90 [&_a]:font-medium [&_a]:text-brand-dark [&_a]:underline [&_h2]:mt-10 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-ink [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-1.5 [&_table]:w-full [&_table]:text-sm [&_td]:border-b [&_td]:border-ink/10 [&_td]:py-2 [&_td]:pr-3 [&_td]:align-top [&_th]:border-b [&_th]:border-ink/20 [&_th]:py-2 [&_th]:pr-3 [&_th]:text-left">
        {children}
      </div>
    </article>
  );
}
