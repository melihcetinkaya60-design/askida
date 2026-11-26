"use client";

import Link from "next/link";
import { useState } from "react";
import {
  CATEGORIES,
  CATEGORY_LABELS,
  PILOT_DISTRICTS,
  businessRegisterSchema,
  type AuthResponse,
  type Category,
} from "@askida/shared";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { cardCls, inputCls, primaryBtn, validate } from "@/lib/authUi";

const districts = Object.keys(PILOT_DISTRICTS);

export default function IsletmeKayitPage() {
  const { signIn } = useAuth();
  const [f, setF] = useState({
    ownerName: "", email: "", password: "", phone: "",
    bizName: "", taxNumber: "", category: "FOOD" as Category, district: districts[0] ?? "", address: "", price: "",
  });
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locMsg, setLocMsg] = useState("");
  const [locBusy, setLocBusy] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setF((p) => ({ ...p, [k]: e.target.value }));

  function useMyLocation() {
    setLocMsg("");
    if (!("geolocation" in navigator)) {
      setCoords(null);
      return setLocMsg("Konum alınamadı; ilçe merkezi kullanılacak.");
    }
    setLocBusy(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocMsg("Konumunuz alındı.");
        setLocBusy(false);
      },
      () => {
        setCoords(null);
        setLocMsg("Konum alınamadı; ilçe merkezi kullanılacak.");
        setLocBusy(false);
      },
      { timeout: 5000 },
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const priceTl = parseFloat(f.price.replace(",", "."));
    if (!Number.isFinite(priceTl)) return setError("Birim bedelini TL olarak girin (ör. 50)");
    const centre = PILOT_DISTRICTS[f.district];
    const pos = coords ?? centre;
    if (!pos) return setError("İlçe seçin");
    const v = validate(businessRegisterSchema, {
      owner: {
        name: f.ownerName, email: f.email, password: f.password,
        ...(f.phone.trim() ? { phone: f.phone } : {}),
      },
      business: {
        name: f.bizName, taxNumber: f.taxNumber, category: f.category, district: f.district,
        address: f.address, lat: pos.lat, lng: pos.lng, unitPriceKurus: Math.round(priceTl * 100),
      },
    });
    if (!v.ok) return setError(v.error);
    setBusy(true);
    try {
      signIn(await api<AuthResponse>("/auth/business/register", { method: "POST", body: JSON.stringify(v.data) }));
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Kayıt yapılamadı");
      setBusy(false);
    }
  }

  if (done) {
    return (
      <section className="mx-auto max-w-sm px-5 py-16 text-center">
        <div className={cardCls}>
          <p className="text-4xl" aria-hidden>✅</p>
          <p role="status" className="mt-3 font-semibold">Başvurunuz alındı. Onaylandığında işletmeniz haritada görünecek.</p>
          <Link href="/panel" className={`${primaryBtn} mt-6 block`}>İşletme paneline git</Link>
        </div>
      </section>
    );
  }

  const field = (id: keyof typeof f, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium">{label}</label>
      <input id={id} value={f[id]} onChange={set(id)} className={inputCls} {...props} />
    </div>
  );

  return (
    <section className="mx-auto max-w-lg px-5 py-12">
      <h1 className="text-2xl font-bold">İşletme kaydı</h1>
      <form onSubmit={submit} noValidate className="mt-6 space-y-6">
        <fieldset className={`${cardCls} space-y-4`}>
          <legend className="px-2 text-lg font-semibold">Yetkili</legend>
          {field("ownerName", "Ad soyad", { autoComplete: "name" })}
          {field("email", "E-posta", { type: "email", autoComplete: "email" })}
          {field("password", "Şifre (en az 8 karakter)", { type: "password", autoComplete: "new-password" })}
          {field("phone", "Telefon (opsiyonel)", { type: "tel", placeholder: "5XX XXX XX XX", autoComplete: "tel" })}
        </fieldset>

        <fieldset className={`${cardCls} space-y-4`}>
          <legend className="px-2 text-lg font-semibold">İşletme</legend>
          {field("bizName", "İşletme adı")}
          {field("taxNumber", "Vergi no / T.C. no", { inputMode: "numeric", maxLength: 11 })}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="category" className="mb-1 block text-sm font-medium">Kategori</label>
              <select id="category" value={f.category} onChange={set("category")} className={inputCls}>
                {CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="district" className="mb-1 block text-sm font-medium">İlçe</label>
              <select id="district" value={f.district} onChange={(e) => { set("district")(e); setCoords(null); setLocMsg(""); }} className={inputCls}>
                {districts.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
          </div>
          {field("address", "Adres", { autoComplete: "street-address" })}
          <div>
            <button type="button" onClick={useMyLocation} disabled={locBusy} className="rounded-full border border-ink/20 px-4 py-2 text-sm font-semibold hover:bg-ink/5 disabled:opacity-60">
              {locBusy ? "Konum alınıyor…" : "Konumumu kullan"}
            </button>
            <p className="mt-1 text-xs text-ink/60" aria-live="polite">
              {locMsg || (coords ? "" : "Konum seçilmezse ilçe merkezi kullanılır.")}
            </p>
          </div>
          {field("price", "Birim bedeli (TL)", { inputMode: "decimal", placeholder: "Ör. 50" })}
          <p className="-mt-2 text-xs text-ink/50">Bir askıda biriminin bedeli: 10 – 2.000 TL.</p>
        </fieldset>

        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        <button disabled={busy} className={primaryBtn}>{busy ? "Gönderiliyor…" : "Başvuruyu gönder"}</button>
      </form>
    </section>
  );
}
