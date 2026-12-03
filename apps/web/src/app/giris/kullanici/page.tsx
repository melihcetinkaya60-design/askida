"use client";

import { useEffect, useState } from "react";
import {
  loginSchema,
  otpRequestSchema,
  otpVerifySchema,
  registerSchema,
  type AuthResponse,
  type OtpRequestResponse,
} from "@askida/shared";
import type { MfaChallenge } from "@/lib/mfa";
import { api } from "@/lib/api";
import { cardCls, inputCls, primaryBtn, validate } from "@/lib/authUi";
import { isAuthResponse, isMfaChallenge } from "@/lib/mfa";
import { useFinishAuth, useGoVerify } from "@/lib/useAuthFlow";
import { SocialButtons } from "./SocialButtons";

type Tab = "email" | "phone";

export default function KullaniciGirisPage() {
  const [tab, setTab] = useState<Tab>("email");
  return (
    <section className="mx-auto max-w-sm px-5 py-12">
      <h1 className="text-2xl font-bold">Giriş yap veya kayıt ol</h1>
      <div className={`${cardCls} mt-6`}>
        <div role="tablist" aria-label="Giriş yöntemi" className="mb-5 grid grid-cols-2 rounded-full bg-cream p-1 text-sm font-semibold">
          {(["email", "phone"] as const).map((t) => (
            <button
              key={t}
              role="tab"
              type="button"
              id={`tab-${t}`}
              aria-selected={tab === t}
              aria-controls={`panel-${t}`}
              onClick={() => setTab(t)}
              className={`rounded-full py-2 ${tab === t ? "bg-white shadow-sm ring-1 ring-ink/10" : "text-ink/60"}`}
            >
              {t === "email" ? "E-posta" : "Telefon"}
            </button>
          ))}
        </div>
        <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
          {tab === "email" ? <EmailForm /> : <PhoneForm />}
        </div>
        <div className="my-5 flex items-center gap-3 text-xs text-ink/50" role="separator">
          <span className="h-px flex-1 bg-ink/15" /> veya <span className="h-px flex-1 bg-ink/15" />
        </div>
        <SocialButtons />
      </div>
    </section>
  );
}

function EmailForm() {
  const finish = useFinishAuth();
  const goVerify = useGoVerify();
  const [register, setRegister] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [regPhone, setRegPhone] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const v = register
      ? validate(registerSchema, { name, email, password })
      : validate(loginSchema, { email, password });
    if (!v.ok) return setError(v.error);
    let body: unknown = v.data;
    if (register) {
      const p = validate(otpRequestSchema, { phone: regPhone });
      if (!p.ok) return setError(p.error);
      body = { ...v.data, phone: p.data.phone };
    }
    setBusy(true);
    try {
      const res = await api<AuthResponse | MfaChallenge>(register ? "/auth/register" : "/auth/login", { method: "POST", body: JSON.stringify(body) });
      if (isMfaChallenge(res)) {
        goVerify(res, register ? "REGISTER" : "LOGIN");
        setBusy(false);
      } else if (isAuthResponse(res)) finish(res);
      else throw new Error("Beklenmeyen yanıt");
    } catch (err) {
      setError(err instanceof Error ? err.message : "İşlem yapılamadı");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      {register && (
        <div>
          <label htmlFor="name" className="mb-1 block text-sm font-medium">Ad soyad</label>
          <input id="name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className={inputCls} />
        </div>
      )}
      {register && (
        <div>
          <label htmlFor="reg-phone" className="mb-1 block text-sm font-medium">Cep telefonu</label>
          <input id="reg-phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="5XX XXX XX XX" value={regPhone} onChange={(e) => setRegPhone(e.target.value)} className={inputCls} />
          <p className="mt-1 text-xs text-ink/50">Doğrulama kodu SMS ile gönderilir.</p>
        </div>
      )}
      <div>
        <label htmlFor="email" className="mb-1 block text-sm font-medium">E-posta</label>
        <input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} />
      </div>
      <div>
        <label htmlFor="password" className="mb-1 block text-sm font-medium">Şifre</label>
        <input id="password" type="password" autoComplete={register ? "new-password" : "current-password"} value={password} onChange={(e) => setPassword(e.target.value)} className={inputCls} />
        {register && <p className="mt-1 text-xs text-ink/50">En az 8 karakter.</p>}
      </div>
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      <button disabled={busy} className={primaryBtn}>
        {busy ? "Gönderiliyor…" : register ? "Kayıt ol" : "Giriş yap"}
      </button>
      <button type="button" onClick={() => { setRegister((r) => !r); setError(""); }} className="w-full text-sm text-ink/70 hover:text-brand">
        {register ? "Zaten hesabım var — giriş yap" : "Hesabım yok — kayıt ol"}
      </button>
    </form>
  );
}

function PhoneForm() {
  const finish = useFinishAuth();
  const [phone, setPhone] = useState("");
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [devCode, setDevCode] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  async function sendCode(e?: React.FormEvent) {
    e?.preventDefault();
    setError("");
    const v = validate(otpRequestSchema, { phone });
    if (!v.ok) return setError(v.error);
    setBusy(true);
    try {
      const res = await api<OtpRequestResponse>("/auth/otp/request", { method: "POST", body: JSON.stringify(v.data) });
      setSent(true);
      setDevCode(res.devCode ?? null);
      setCooldown(60);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Kod gönderilemedi");
    } finally {
      setBusy(false);
    }
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const v = validate(otpVerifySchema, { phone, code, ...(name.trim() ? { name } : {}) });
    if (!v.ok) return setError(v.error);
    setBusy(true);
    try {
      finish(await api<AuthResponse>("/auth/otp/verify", { method: "POST", body: JSON.stringify(v.data) }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Doğrulanamadı");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={sent ? verify : sendCode} className="space-y-4" noValidate>
      <div>
        <label htmlFor="phone" className="mb-1 block text-sm font-medium">Cep telefonu</label>
        <input id="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="5XX XXX XX XX" value={phone} onChange={(e) => setPhone(e.target.value)} className={inputCls} />
      </div>
      {!sent && <button disabled={busy} className={primaryBtn}>{busy ? "Gönderiliyor…" : "Kod gönder"}</button>}
      {sent && (
        <>
          {devCode && (
            <div className="rounded-xl bg-yellow-50 p-3 text-sm text-yellow-900 ring-1 ring-yellow-300">
              Geliştirme modu: kodunuz <strong className="tracking-widest">{devCode}</strong>
              <button type="button" onClick={() => setCode(devCode)} className="ml-2 rounded-full bg-yellow-200 px-3 py-1 text-xs font-semibold hover:bg-yellow-300">Kodu doldur</button>
            </div>
          )}
          <div>
            <label htmlFor="code" className="mb-1 block text-sm font-medium">6 haneli kod</label>
            <input id="code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} className={`${inputCls} text-center tracking-[0.5em]`} />
          </div>
          <div>
            <label htmlFor="otp-name" className="mb-1 block text-sm font-medium">Ad soyad <span className="font-normal text-ink/50">(ilk girişte, opsiyonel)</span></label>
            <input id="otp-name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className={inputCls} />
          </div>
          <button disabled={busy} className={primaryBtn}>{busy ? "Doğrulanıyor…" : "Doğrula"}</button>
          <button type="button" disabled={busy || cooldown > 0} onClick={() => sendCode()} className="w-full text-sm text-ink/70 hover:text-brand disabled:text-ink/40 disabled:hover:text-ink/40">
            {cooldown > 0 ? `Yeniden gönder (${cooldown} sn)` : "Kodu yeniden gönder"}
          </button>
        </>
      )}
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
    </form>
  );
}
