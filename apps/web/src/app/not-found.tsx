import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Sayfa bulunamadı" };

export default function NotFound() {
  return (
    <section className="mx-auto max-w-xl px-5 py-24 text-center">
      <p className="text-sm font-bold text-brand-dark">404</p>
      <h1 className="mt-2 text-3xl font-bold">Aradığın sayfa askıda kalmış olabilir</h1>
      <p className="mt-3 text-ink/80">Adres yanlış yazılmış ya da sayfa kaldırılmış olabilir. Ana sayfadan devam edebilirsin.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/" className="rounded-full bg-brand-dark px-6 py-3 font-semibold text-white hover:bg-ink">Ana sayfa</Link>
        <Link href="/noktalar" className="rounded-full border border-ink/30 px-6 py-3 font-semibold hover:border-brand-dark">Bağış noktaları</Link>
      </div>
    </section>
  );
}
