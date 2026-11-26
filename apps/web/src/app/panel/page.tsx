"use client";

import { useCallback, useEffect, useState } from "react";
import { formatTRY } from "@askida/shared";
import { api } from "@/lib/api";

type Summary = {
  business: { id: string; name: string; balanceUnits: number; unitPriceKurus: number; dailyLimitPerPerson: number };
  todayRedemptions: number;
  recentDonations: { id: string; units: number; amountKurus: number; createdAt: string }[];
};

const TOKEN_KEY = "askida.panel.token";

/** Kasiyer ekranı: bakiye görünür, tek tuşla askıdan düşülür. */
export default function Panel() {
  const [token, setToken] = useState<string | null>(null);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => setToken(sessionStorage.getItem(TOKEN_KEY)), []);

  const load = useCallback(async (t: string) => {
    try {
      setSummary(await api<Summary>("/panel/summary", { token: t }));
    } catch {
      sessionStorage.removeItem(TOKEN_KEY);
      setToken(null);
    }
  }, []);

  useEffect(() => {
    if (token) load(token);
  }, [token, load]);

  async function login(form: FormData) {
    try {
      const res = await api<{ token: string }>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email: form.get("email"), password: form.get("password") }),
      });
      sessionStorage.setItem(TOKEN_KEY, res.token);
      setToken(res.token);
      setMsg(null);
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : "Giriş yapılamadı" });
    }
  }

  async function redeem() {
    if (!token) return;
    setBusy(true);
    try {
      await api("/panel/redeem", {
        method: "POST",
        token,
        body: JSON.stringify(code.trim() ? { beneficiaryCode: code.trim() } : {}),
      });
      setMsg({ ok: true, text: "Askıdan 1 adet düşüldü. Afiyet olsun!" });
      setCode("");
      await load(token);
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : "İşlem yapılamadı" });
    } finally {
      setBusy(false);
    }
  }

  if (!token) {
    return (
      <section className="mx-auto max-w-sm px-5 py-16">
        <h1 className="text-2xl font-bold">İşletme girişi</h1>
        <form action={login} className="mt-6 space-y-3">
          <input name="email" type="email" required placeholder="E-posta" className="w-full rounded-xl border border-ink/15 px-4 py-3" />
          <input name="password" type="password" required placeholder="Şifre" className="w-full rounded-xl border border-ink/15 px-4 py-3" />
          <button className="w-full rounded-full bg-ink py-3 font-semibold text-white">Giriş yap</button>
        </form>
        <p className="mt-4 text-xs text-ink/50">Demo: kasiyer1@askida.local / kasiyer123 (seed verisi)</p>
        {msg && <p className="mt-3 text-sm text-red-600">{msg.text}</p>}
      </section>
    );
  }

  if (!summary) return <p className="p-10 text-center text-ink/60">Yükleniyor…</p>;
  const b = summary.business;

  return (
    <section className="mx-auto max-w-lg px-5 py-12">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{b.name}</h1>
        <button
          className="text-sm text-ink/60 hover:text-brand"
          onClick={() => { sessionStorage.removeItem(TOKEN_KEY); setToken(null); setSummary(null); }}
        >
          Çıkış
        </button>
      </div>

      <div className="mt-6 rounded-3xl bg-white p-8 text-center ring-1 ring-ink/10">
        <p className="text-6xl font-bold text-leaf">{b.balanceUnits}</p>
        <p className="mt-1 text-ink/60">askıda</p>
        <p className="mt-3 text-sm text-ink/60">
          Bugün {summary.todayRedemptions} kişiye verildi · Kişi başı günlük sınır: {b.dailyLimitPerPerson}
        </p>
      </div>

      <input
        value={code}
        onChange={(e) => setCode(e.target.value.toUpperCase())}
        placeholder="Askıda kodu (opsiyonel, uygulamalı kişi)"
        className="mt-6 w-full rounded-xl border border-ink/15 px-4 py-3 text-center tracking-widest"
      />
      <button
        onClick={redeem}
        disabled={busy || b.balanceUnits === 0}
        className="mt-3 w-full rounded-full bg-brand py-5 text-lg font-bold text-white hover:bg-brand-dark disabled:opacity-50"
      >
        {b.balanceUnits === 0 ? "Askıda bakiye yok" : "Askıdan 1 düş"}
      </button>
      {msg && <p className={`mt-3 text-center text-sm ${msg.ok ? "text-leaf" : "text-red-600"}`}>{msg.text}</p>}

      <h2 className="mt-10 font-semibold">Son bağışlar</h2>
      <ul className="mt-3 divide-y divide-ink/10 rounded-2xl bg-white ring-1 ring-ink/10">
        {summary.recentDonations.length === 0 && <li className="p-4 text-sm text-ink/60">Henüz bağış yok.</li>}
        {summary.recentDonations.map((d) => (
          <li key={d.id} className="flex justify-between p-4 text-sm">
            <span>{d.units} adet · {formatTRY(d.amountKurus)}</span>
            <span className="text-ink/50">{new Date(d.createdAt).toLocaleString("tr-TR")}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
