"use client";

import { useCallback, useEffect, useState } from "react";
import { CATEGORIES, CATEGORY_LABELS, formatTRY, untilLabel, type Category } from "@askida/shared";
import QRCode from "qrcode";
import { api } from "@/lib/api";

type Summary = {
  business: { id: string; name: string; qrSlug: string; balanceUnits: number; unitPriceKurus: number; dailyLimitPerPerson: number };
  todayRedemptions: number;
  recentDonations: { id: string; units: number; amountKurus: number; createdAt: string }[];
};

type Listing = { id: string; title: string; category: Category; quantity: number; availableUntil: string | null };

/** "20:00" → bugün o saat (geçtiyse yarın), ISO. */
function todayAt(hhmm: string): string | undefined {
  if (!hhmm) return undefined;
  const [h, m] = hhmm.split(":").map(Number);
  const d = new Date();
  d.setHours(h, m, 0, 0);
  if (d <= new Date()) d.setDate(d.getDate() + 1);
  return d.toISOString();
}

const TOKEN_KEY = "askida.panel.token";

/** Kasiyer ekranı: bakiye görünür, tek tuşla askıdan düşülür. */
export default function Panel() {
  const [token, setToken] = useState<string | null>(null);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [listings, setListings] = useState<Listing[]>([]);
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  // sessionStorage yalnızca tarayıcıda var; sunucu render'ında okunamaz, bu yüzden mount sonrası.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setToken(sessionStorage.getItem(TOKEN_KEY)), []);

  const [qrUrl, setQrUrl] = useState<string | null>(null);
  const qrSlug = summary?.business.qrSlug;

  useEffect(() => {
    if (!qrSlug) return;
    QRCode.toDataURL(`${window.location.origin}/q/${qrSlug}`, { width: 512, margin: 2 })
      .then(setQrUrl)
      .catch(() => setQrUrl(null));
  }, [qrSlug]);

  const load = useCallback(async (t: string) => {
    try {
      const [sum, lst] = await Promise.all([
        api<Summary>("/panel/summary", { token: t }),
        api<{ items: Listing[] }>("/panel/listings", { token: t }),
      ]);
      setSummary(sum);
      setListings(lst.items);
    } catch {
      sessionStorage.removeItem(TOKEN_KEY);
      setToken(null);
    }
  }, []);

  useEffect(() => {
    // load() state'i yalnızca fetch tamamlandıktan sonra (asenkron) günceller.
    // eslint-disable-next-line react-hooks/set-state-in-effect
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

  async function addListing(form: FormData) {
    if (!token) return;
    try {
      await api("/panel/listings", {
        method: "POST",
        token,
        body: JSON.stringify({
          title: form.get("title"),
          category: form.get("category"),
          quantity: Number(form.get("quantity")),
          availableUntil: todayAt(String(form.get("until") ?? "")),
        }),
      });
      setMsg({ ok: true, text: "Askıya eklendi." });
      await load(token);
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : "Eklenemedi" });
    }
  }

  async function removeListing(id: string) {
    if (!token) return;
    await api(`/panel/listings/${id}`, { method: "DELETE", token }).catch(() => undefined);
    await load(token);
  }

  async function redeem(listingId?: string) {
    if (!token) return;
    setBusy(true);
    try {
      await api("/panel/redeem", {
        method: "POST",
        token,
        body: JSON.stringify({
          ...(code.trim() ? { beneficiaryCode: code.trim() } : {}),
          ...(listingId ? { listingId } : {}),
        }),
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
        onClick={() => redeem()}
        disabled={busy || b.balanceUnits === 0}
        className="mt-3 w-full rounded-full bg-brand py-5 text-lg font-bold text-white hover:bg-brand-dark disabled:opacity-50"
      >
        {b.balanceUnits === 0 ? "Bağış bakiyesi yok" : "Bağış bakiyesinden 1 düş"}
      </button>

      {listings.length > 0 && (
        <ul className="mt-4 space-y-2">
          {listings.map((l) => (
            <li key={l.id} className="flex items-center justify-between gap-3 rounded-2xl bg-white p-4 ring-1 ring-ink/10">
              <div>
                <p className="font-medium">{l.title}</p>
                <p className="text-xs text-ink/60">
                  {CATEGORY_LABELS[l.category]} · {l.quantity} adet{l.availableUntil && ` · ${untilLabel(l.availableUntil)}`}
                </p>
              </div>
              <div className="flex gap-2">
                <button onClick={() => redeem(l.id)} disabled={busy} className="rounded-full bg-brand px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
                  1 düş
                </button>
                <button onClick={() => removeListing(l.id)} className="rounded-full px-3 py-2 text-sm text-ink/50 hover:text-red-600" title="Askıdan kaldır">
                  Kaldır
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {msg && <p className={`mt-3 text-center text-sm ${msg.ok ? "text-leaf" : "text-red-600"}`}>{msg.text}</p>}

      <h2 className="mt-10 font-semibold">Askıya ekle</h2>
      <p className="text-sm text-ink/60">Elinizde kalan yemeği ya da kıyafeti ücretsiz olarak askıya bırakın.</p>
      <form action={addListing} className="mt-3 grid grid-cols-2 gap-2 rounded-2xl bg-white p-4 ring-1 ring-ink/10">
        <input name="title" required minLength={2} maxLength={80} placeholder="Ör. Tavuk pilav + çorba" className="col-span-2 rounded-xl border border-ink/15 px-3 py-2" />
        <select name="category" defaultValue="FOOD" className="rounded-xl border border-ink/15 px-3 py-2">
          {CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>)}
        </select>
        <input name="quantity" type="number" min={1} max={200} defaultValue={1} required className="rounded-xl border border-ink/15 px-3 py-2" aria-label="Adet" />
        <label className="col-span-2 flex items-center gap-2 text-sm text-ink/70">
          Son saat <input name="until" type="time" className="rounded-xl border border-ink/15 px-3 py-2" /> <span className="text-xs">(boş = süresiz)</span>
        </label>
        <button className="col-span-2 rounded-full bg-ink py-2.5 font-semibold text-white">Askıya al ↑</button>
      </form>

      {qrUrl && (
        <div className="mt-10 rounded-2xl bg-white p-4 text-center ring-1 ring-ink/10 print:ring-0">
          <h2 className="font-semibold">QR sticker</h2>
          <p className="text-sm text-ink/60">Vitrininize yapıştırın; okutan kişi askıdaki ürünleri görür.</p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={qrUrl} alt={`${b.name} QR kodu`} className="mx-auto mt-3 h-48 w-48" />
          <button onClick={() => window.print()} className="mt-3 rounded-full bg-ink px-5 py-2 text-sm font-semibold text-white print:hidden">
            Yazdır
          </button>
        </div>
      )}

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
