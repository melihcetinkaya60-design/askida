"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  CATEGORIES,
  CATEGORY_LABELS,
  DISCOUNT_MINUTES_OPTIONS,
  createListingSchema,
  formatTRY,
  listingPhase,
  statsLine,
  untilLabel,
  type BusinessSummary,
  type Category,
  type OpeningHours,
  type ReservationItem,
} from "@askida/shared";
import QRCode from "qrcode";
import { api } from "@/lib/api";
import { ListingBadge } from "@/components/ListingBadge";
import { OpeningHoursEditor } from "@/components/OpeningHoursEditor";
import { validate } from "@/lib/authUi";
import { isBusinessRole, useAuth } from "@/lib/auth";

type Summary = {
  business: { id: string; name: string; qrSlug: string; balanceUnits: number; unitPriceKurus: number; dailyLimitPerPerson: number; openingHours?: OpeningHours | null };
  todayRedemptions: number;
  todayDiscountRevenueKurus?: number;
  recentDonations: { id: string; units: number; amountKurus: number; createdAt: string }[];
};

type Listing = {
  id: string;
  title: string;
  category: Category;
  quantity: number;
  availableUntil: string | null;
  discountPriceKurus: number | null;
  discountMinutes: number;
};

/** "20:00" → bugün o saat (geçtiyse yarın), ISO. */
function todayAt(hhmm: string): string | undefined {
  if (!hhmm) return undefined;
  const [h, m] = hhmm.split(":").map(Number);
  const d = new Date();
  d.setHours(h, m, 0, 0);
  if (d <= new Date()) d.setDate(d.getDate() + 1);
  return d.toISOString();
}

/** Kasiyer ekranı: bakiye görünür, tek tuşla askıdan düşülür. */
export default function Panel() {
  const { user, token, loading, signOut } = useAuth();
  const router = useRouter();
  const [summary, setSummary] = useState<Summary | null>(null);
  const [listings, setListings] = useState<Listing[]>([]);
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [stats, setStats] = useState<BusinessSummary["stats"] | null>(null);
  const [sales, setSales] = useState<ReservationItem[]>([]);
  const [pickCode, setPickCode] = useState("");
  const [pickMsg, setPickMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [formErr, setFormErr] = useState("");

  useEffect(() => {
    if (!loading && !user) router.replace("/giris/isletme?next=/panel");
  }, [loading, user, router]);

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
      const [sum, lst, res] = await Promise.all([
        api<Summary>("/panel/summary", { token: t }),
        api<{ items: Listing[] }>("/panel/listings", { token: t }),
        api<{ items: ReservationItem[] }>("/panel/reservations", { token: t }),
      ]);
      setSummary(sum);
      setListings(lst.items);
      setSales(res.items);
      api<BusinessSummary>(`/q/${encodeURIComponent(sum.business.qrSlug)}`).then((b) => setStats(b.stats)).catch(() => undefined);
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : "Panel yüklenemedi" });
    }
  }, []);

  useEffect(() => {
    // load() state'i yalnızca fetch tamamlandıktan sonra (asenkron) günceller.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (token && isBusinessRole(user)) load(token);
  }, [token, user, load]);

  async function addListing(form: FormData) {
    if (!token) return;
    setFormErr("");
    const priceRaw = String(form.get("discountPrice") ?? "").trim().replace(",", ".");
    const until = todayAt(String(form.get("until") ?? ""));
    const candidate = {
      title: String(form.get("title") ?? ""),
      category: form.get("category"),
      quantity: Number(form.get("quantity")),
      availableUntil: until,
      ...(priceRaw ? { discountPriceKurus: Math.round(Number(priceRaw) * 100) } : {}),
      discountMinutes: Number(form.get("discountMinutes") ?? 60),
    };
    const v = validate(createListingSchema, candidate);
    if (!v.ok) {
      setFormErr(v.error);
      return;
    }
    try {
      await api("/panel/listings", { method: "POST", token, body: JSON.stringify(v.data) });
      setMsg({ ok: true, text: "Askıya eklendi." });
      await load(token);
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : "Eklenemedi" });
    }
  }

  async function pickup() {
    if (!token) return;
    setPickMsg(null);
    try {
      const r = await api<ReservationItem>("/panel/reservations/pickup", {
        method: "POST",
        token,
        body: JSON.stringify({ pickupCode: pickCode.trim() }),
      });
      setPickMsg({ ok: true, text: `Teslim edildi: ${r.listingTitle} ×${r.quantity}` });
      setPickCode("");
      await load(token);
    } catch (e) {
      setPickMsg({ ok: false, text: e instanceof Error ? e.message : "Teslim işlenemedi" });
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

  if (loading || !user) return <p className="p-10 text-center text-ink/60">Yükleniyor…</p>;
  if (!isBusinessRole(user)) {
    return (
      <section className="mx-auto max-w-sm px-5 py-16 text-center">
        <p className="font-semibold">Bu sayfa işletmeler içindir.</p>
        <Link href="/" className="mt-3 inline-block text-brand-dark hover:underline">Ana sayfaya dön</Link>
      </section>
    );
  }

  if (!summary) return <p className="p-10 text-center text-ink/60">Yükleniyor…</p>;
  const b = summary.business;

  return (
    <section className="mx-auto max-w-lg px-5 py-12">
      {user.businessActive === false && (
        <p role="status" className="mb-6 rounded-xl bg-yellow-50 p-3 text-sm text-yellow-900 ring-1 ring-yellow-300">
          İşletmeniz onay bekliyor; onaylanana kadar haritada görünmezsiniz.
        </p>
      )}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{b.name}</h1>
        <button
          className="text-sm text-ink/60 hover:text-brand"
          onClick={() => { signOut(); setSummary(null); }}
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
        {stats && <p className="mt-2 text-sm font-medium text-leaf">{statsLine(stats)}</p>}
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
        className="mt-3 w-full rounded-full bg-brand-dark py-5 text-lg font-bold text-white hover:bg-[#9a3412] disabled:opacity-50"
      >
        {b.balanceUnits === 0 ? "Bağış bakiyesi yok" : "Bağış bakiyesinden 1 düş"}
      </button>

      {listings.length > 0 && (
        <ul className="mt-4 space-y-2">
          {listings.map((l) => (
            <li key={l.id} className="flex items-center justify-between gap-3 rounded-2xl bg-white p-4 ring-1 ring-ink/10">
              <div>
                <p className="font-medium">{l.title} <ListingBadge l={{ phase: listingPhase(l), discountPriceKurus: l.discountPriceKurus }} /></p>
                <p className="text-xs text-ink/60">
                  {CATEGORY_LABELS[l.category]} · {l.quantity} adet{l.availableUntil && ` · ${untilLabel(l.availableUntil)}`}
                </p>
              </div>
              <div className="flex gap-2">
                <button onClick={() => redeem(l.id)} disabled={busy} className="rounded-full bg-brand-dark px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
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
        <label className="col-span-2 flex items-center gap-2 text-sm text-ink/70">
          Son saat indirimli fiyat (TL)
          <input name="discountPrice" inputMode="decimal" placeholder="opsiyonel" className="w-28 rounded-xl border border-ink/15 px-3 py-2" />
        </label>
        <label className="col-span-2 flex items-center gap-2 text-sm text-ink/70">
          İndirim süresi
          <select name="discountMinutes" defaultValue={60} className="rounded-xl border border-ink/15 px-3 py-2">
            {DISCOUNT_MINUTES_OPTIONS.map((m) => <option key={m} value={m}>{m} dk</option>)}
          </select>
          <span className="text-xs">(son saatten önce başlar)</span>
        </label>
        {formErr && <p className="col-span-2 text-sm text-red-600" role="alert">{formErr}</p>}
        <button className="col-span-2 rounded-full bg-ink py-2.5 font-semibold text-white">Askıya al ↑</button>
      </form>

      <h2 className="mt-10 font-semibold">Son saat satışları</h2>
      <p className="text-sm text-ink/60">
        Bugünkü indirimli satış geliri: <strong>{formatTRY(summary.todayDiscountRevenueKurus ?? 0)}</strong>
      </p>
      <div className="mt-3 flex gap-2">
        <input
          value={pickCode}
          onChange={(e) => setPickCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
          inputMode="numeric"
          placeholder="6 haneli teslim kodu"
          className="min-w-0 flex-1 rounded-xl border border-ink/15 px-4 py-2 text-center tracking-widest"
        />
        <button onClick={pickup} disabled={pickCode.length !== 6} className="rounded-full bg-ink px-5 py-2 font-semibold text-white disabled:opacity-50">
          Teslim et
        </button>
      </div>
      {pickMsg && <p className={`mt-2 text-sm ${pickMsg.ok ? "text-leaf" : "text-red-600"}`}>{pickMsg.text}</p>}
      <ul className="mt-3 divide-y divide-ink/10 rounded-2xl bg-white ring-1 ring-ink/10">
        {sales.length === 0 && <li className="p-4 text-sm text-ink/60">Bugün son saat satışı yok.</li>}
        {sales.map((r) => (
          <li key={r.id} className="flex items-center justify-between gap-3 p-4 text-sm">
            <span>
              {r.listingTitle} ×{r.quantity}
              <span className="block text-xs text-ink/50">{formatTRY(r.amountKurus)} · kod {r.pickupCode}</span>
            </span>
            <span className={r.status === "PICKED_UP" ? "font-semibold text-leaf" : "text-ink/60"}>
              {r.status === "PAID" ? "Teslim bekliyor" : r.status === "PICKED_UP" ? "Teslim edildi" : "İptal"}
            </span>
          </li>
        ))}
      </ul>

      {user.role === "BUSINESS_OWNER" && token && <OpeningHoursEditor token={token} initial={b.openingHours} />}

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
