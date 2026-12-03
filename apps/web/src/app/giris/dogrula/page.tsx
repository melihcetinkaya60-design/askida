"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { AuthResponse } from "@askida/shared";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { cardCls, primaryBtn } from "@/lib/authUi";
import { clearPending, readPending, type PendingMfa } from "@/lib/mfa";
import { useFinishAuth } from "@/lib/useAuthFlow";
import { CodeInput } from "@/components/CodeInput";

const TITLES: Record<PendingMfa["purpose"], string> = {
  REGISTER: "Telefonunu doğrula",
  LOGIN: "Giriş için doğrulama",
  DISABLE_2FA: "İki adımlı doğrulamayı kapat",
  ADD_PHONE: "Telefonunu doğrula",
};

export default function DogrulaPage() {
  const router = useRouter();
  const finish = useFinishAuth();
  const { signIn } = useAuth();
  const [pending, setPending] = useState<PendingMfa | null>(null);
  const [ready, setReady] = useState(false);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);
  const [cooldown, setCooldown] = useState(60);
  const sending = useRef(false);

  useEffect(() => {
    // sessionStorage yalnızca tarayıcıda okunur.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPending(readPending());
    setReady(true);
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const submit = useCallback(
    async (value: string) => {
      if (!pending || sending.current) return;
      sending.current = true;
      setBusy(true);
      setError("");
      try {
        const resp = await api<AuthResponse>("/auth/verify", {
          method: "POST",
          body: JSON.stringify({ challengeId: pending.challengeId, code: value }),
        });
        clearPending();
        if (pending.purpose === "DISABLE_2FA") {
          // Oturum zaten açık; yeni jeton gelirse güncelle, hesabıma dön.
          if (resp?.token) signIn(resp);
          router.replace(pending.returnTo ?? "/hesabim");
        } else {
          finish(resp);
        }
      } catch (e) {
        if (e instanceof ApiError && e.status === 410) setError("Kodun süresi doldu. Yeni kod isteyin.");
        else if (e instanceof ApiError && e.status === 429) setError("Çok fazla hatalı deneme. Lütfen biraz bekleyip yeni kod isteyin.");
        else setError(e instanceof Error ? e.message : "Doğrulanamadı");
        setCode("");
        setBusy(false);
        sending.current = false;
      }
    },
    [pending, finish, signIn, router],
  );

  async function resend() {
    if (!pending) return;
    setError("");
    setInfo("");
    setBusy(true);
    try {
      const r = await api<{ devCode?: string; expiresIn?: number }>("/auth/resend", {
        method: "POST",
        body: JSON.stringify({ challengeId: pending.challengeId }),
      });
      const next = { ...pending, devCode: r.devCode };
      setPending(next);
      try {
        sessionStorage.setItem("askida.mfa", JSON.stringify(next));
      } catch {
        /* yok say */
      }
      setCode("");
      setCooldown(60);
      setInfo("Yeni kod gönderildi.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Kod gönderilemedi");
    } finally {
      setBusy(false);
    }
  }

  if (!ready) return <p className="p-10 text-center text-ink/60">Yükleniyor…</p>;

  if (!pending) {
    return (
      <section className="mx-auto max-w-sm px-5 py-12">
        <div className={`${cardCls} text-center`}>
          <p className="font-semibold">Doğrulama oturumu bulunamadı.</p>
          <p className="mt-2 text-sm text-ink/70">Lütfen giriş veya kayıt adımını yeniden başlatın.</p>
          <Link href="/giris" className={`${primaryBtn} mt-5 block`}>Girişe dön</Link>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-sm px-5 py-12">
      <h1 className="text-2xl font-bold">{TITLES[pending.purpose]}</h1>
      <div className={`${cardCls} mt-6 space-y-4`}>
        <p className="text-sm text-ink/70">
          <strong className="whitespace-nowrap">{pending.phoneMasked}</strong> numarasına gönderilen 6 haneli kodu girin.
        </p>
        {pending.devCode && (
          <div className="rounded-xl bg-yellow-50 p-3 text-sm text-yellow-900 ring-1 ring-yellow-300">
            Geliştirme modu: kodunuz <strong className="tracking-widest">{pending.devCode}</strong>
            <button
              type="button"
              onClick={() => { setCode(pending.devCode ?? ""); void submit(pending.devCode ?? ""); }}
              disabled={busy}
              className="ml-2 rounded-full bg-yellow-200 px-3 py-1 text-xs font-semibold hover:bg-yellow-300 disabled:opacity-60"
            >
              Kodu doldur
            </button>
          </div>
        )}
        <CodeInput value={code} onChange={setCode} onComplete={submit} disabled={busy} invalid={!!error} />
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        {info && <p role="status" className="text-sm text-leaf">{info}</p>}
        <button type="button" disabled={busy || code.length !== 6} onClick={() => submit(code)} className={primaryBtn}>
          {busy ? "Doğrulanıyor…" : "Doğrula"}
        </button>
        <button
          type="button"
          disabled={busy || cooldown > 0}
          onClick={resend}
          className="w-full text-sm text-ink/70 hover:text-brand disabled:text-ink/40 disabled:hover:text-ink/40"
        >
          {cooldown > 0 ? `Kodu tekrar gönder (${cooldown} sn)` : "Kodu tekrar gönder"}
        </button>
      </div>
    </section>
  );
}
