"use client";

import Link from "next/link";

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <section className="mx-auto max-w-xl px-5 py-24 text-center">
      <h1 className="text-3xl font-bold">Bir şeyler ters gitti</h1>
      <p className="mt-3 text-ink/80">Beklenmeyen bir hata oluştu. Lütfen tekrar dene; sorun sürerse biraz sonra yeniden gel.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button onClick={reset} className="rounded-full bg-brand-dark px-6 py-3 font-semibold text-white hover:bg-ink">Tekrar dene</button>
        <Link href="/" className="rounded-full border border-ink/30 px-6 py-3 font-semibold hover:border-brand-dark">Ana sayfa</Link>
      </div>
    </section>
  );
}
