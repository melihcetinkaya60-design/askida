"use client";

import Link from "next/link";
import { useState } from "react";
import { loginSchema, type AuthResponse } from "@askida/shared";
import { api } from "@/lib/api";
import { cardCls, inputCls, primaryBtn, validate } from "@/lib/authUi";
import { useFinishAuth } from "@/lib/useAuthFlow";

export default function IsletmeGirisPage() {
  const finish = useFinishAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const v = validate(loginSchema, { email, password });
    if (!v.ok) return setError(v.error);
    setBusy(true);
    try {
      finish(await api<AuthResponse>("/auth/login", { method: "POST", body: JSON.stringify(v.data) }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Giriş yapılamadı");
      setBusy(false);
    }
  }

  return (
    <section className="mx-auto max-w-sm px-5 py-12">
      <h1 className="text-2xl font-bold">İşletme girişi</h1>
      <form onSubmit={submit} className={`${cardCls} mt-6 space-y-4`} noValidate>
        <div>
          <label htmlFor="email" className="mb-1 block text-sm font-medium">E-posta</label>
          <input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} />
        </div>
        <div>
          <label htmlFor="password" className="mb-1 block text-sm font-medium">Şifre</label>
          <input id="password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={inputCls} />
        </div>
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        <button disabled={busy} className={primaryBtn}>{busy ? "Giriş yapılıyor…" : "Giriş yap"}</button>
      </form>
      <p className="mt-4 text-center text-sm">
        Henüz kayıtlı değil misiniz? <Link href="/giris/isletme-kayit" className="font-semibold text-brand-dark hover:underline">İşletmemi kaydet</Link>
      </p>
      <p className="mt-2 text-center text-xs text-ink/50">Demo: kasiyer1@askida.local / kasiyer123 (seed verisi)</p>
    </section>
  );
}
