"use client";

import Link from "next/link";
import { useNextParam, withNext } from "@/lib/useAuthFlow";

export default function GirisPage() {
  const next = useNextParam();
  return (
    <section className="mx-auto max-w-2xl px-5 py-12">
      <h1 className="text-center text-3xl font-bold">Hoş geldiniz</h1>
      <p className="mt-2 text-center text-ink/60">Devam etmek için nasıl giriş yapmak istediğinizi seçin.</p>
      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <Link href={withNext("/giris/kullanici", next)} className="rounded-3xl bg-white p-8 text-center ring-1 ring-ink/10 transition hover:ring-brand">
          <span className="text-4xl" aria-hidden>🤝</span>
          <p className="mt-3 text-lg font-semibold">Bağış yapmak istiyorum</p>
          <p className="mt-1 text-sm text-ink/60">E-posta, telefon, Apple veya Google ile</p>
        </Link>
        <Link href={withNext("/giris/isletme", next)} className="rounded-3xl bg-white p-8 text-center ring-1 ring-ink/10 transition hover:ring-brand">
          <span className="text-4xl" aria-hidden>🏪</span>
          <p className="mt-3 text-lg font-semibold">İşletmeyim</p>
          <p className="mt-1 text-sm text-ink/60">Panele giriş yapın ya da işletmenizi kaydedin</p>
        </Link>
      </div>
    </section>
  );
}
