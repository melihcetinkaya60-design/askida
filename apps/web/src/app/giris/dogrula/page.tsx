"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { AuthResponse, MfaChallengeResponse } from "@askida/shared";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { cardCls, primaryBtn } from "@/lib/authUi";
import { clearPending, isMfaChallenge, readPending, replacePending, type PendingMfa } from "@/lib/mfa";
import { useFinishAuth } from "@/lib/useAuthFlow";
import { CodeInput } from "@/components/CodeInput";

const TITLES: Record<PendingMfa["purpose"], string> = {
  REGISTER: "Telefonunu doğrula",
  LOGIN: "Giriş için doğrulama",
  DISABLE_2FA: "İki adımlı doğrulamayı kapat",
  ADD_PHONE: "Telefonunu doğrula",
  REGISTER_EMAIL: "E-postanı doğrula",
  ADD_EMAIL: "E-postanı doğrula",
};

const RETURN_PURPOSES: PendingMfa["purpose"][] = ["DISABLE_2FA", "ADD_EMAIL"];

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
        const resp = await api<AuthResponse | MfaChallengeResponse>("/auth/verify", {
          method: "POST",
          body: JSON.stringify({ challengeId: pending.challengeId, code: value }),
        });
        if (isMfaChallenge(resp)) {
          // Telefon doğrulandı, sıradaki adım (e-posta) için yeni challenge geldi.
          const { mfaRequired: _drop, ...challenge } = resp;
          void _drop;
          const next: PendingMfa = { ...challenge, purpose: challenge.step === "EMAIL" && pending.purpose === "REGISTER" ? "REGISTER_EMAIL" : pending.purpose, returnTo: pending.returnTo };
          replacePending(next);
          setPending(next);
          setCode("");
          setCooldown(60);
          setInfo("");
          setBusy(false);
          sending.current = false;
          return;
        }
        clearPending();
        if (RETURN_PURPOSES.includes(pending.purpose)) {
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

  async function resend(channel?: "SMS" | "EMAIL") {
    if (!pending) return;
    setError("");
    setInfo("");
    setBusy(true);
    try {
      const r = await api<Partial<MfaChallengeResponse>>("/auth/resend", {
        method: "POST",
        body: JSON.stringify(channel ? { challengeId: pending.challengeId, channel } : { challengeId: pending.challengeId }),
      });
      const next: PendingMfa = {
        ...pending,
        devCode: r.devCode,
        ...(r.channel ? { channel: r.channel } : {}),
        ...(r.destinationMasked ? { destinationMasked: r.destinationMasked } : {}),
        ...(r.expiresIn ? { expiresIn: r.expiresIn } : {}),
      };
      setPending(next);
      replacePending(next);
      setCode("");
      setCooldown(60);
      setInfo(channel ? (channel === "EMAIL" ? "Kod e-postana gönderildi." : "Kod SMS ile gönderildi.") : "Yeni kod gönderildi.");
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

  const isEmail = pending.channel === "EMAIL";
  const emailStep = pending.step === "EMAIL" || pending.purpose === "REGISTER_EMAIL" || pending.purpose === "ADD_EMAIL";
  const title = emailStep ? "E-postanı doğrula" : TITLES[pending.purpose];
  const registering = pending.purpose === "REGISTER" || pending.purpose === "REGISTER_EMAIL";
  const stepNo = emailStep ? 2 : 1;
  const masked = pending.destinationMasked ?? pending.phoneMasked;
  const isLogin = pending.purpose === "LOGIN" && (pending.step === undefined || pending.step === "LOGIN");
  const otherChannel = isEmail ? "SMS" : "EMAIL";

  return (
    <section className="mx-auto max-w-sm px-5 py-12">
      <h1 className="text-2xl font-bold">{title}</h1>
      {registering && (
        <div className="mt-3" role="group" aria-label={`Kayıt adımı ${stepNo} / 2`}>
          <div className="flex gap-2" aria-hidden>
            {[1, 2].map((n) => (
              <span key={n} className={`h-1.5 flex-1 rounded-full ${n <= stepNo ? "bg-brand" : "bg-ink/15"}`} />
            ))}
          </div>
          <p className="mt-1 text-xs text-ink/60">Adım {stepNo}/2 · {stepNo === 1 ? "Telefon" : "E-posta"}</p>
        </div>
      )}
      <div className={`${cardCls} mt-6 space-y-4`}>
        <p className="text-sm text-ink/70">
          <strong className="whitespace-nowrap">{masked}</strong> {isEmail ? "adresine" : "numarasına"} gönderilen 6 haneli kodu girin.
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
          onClick={() => resend()}
          className="w-full text-sm text-ink/70 hover:text-brand disabled:text-ink/40 disabled:hover:text-ink/40"
        >
          {cooldown > 0 ? `Kodu tekrar gönder (${cooldown} sn)` : "Kodu tekrar gönder"}
        </button>
        {isLogin && (
          <button
            type="button"
            disabled={busy}
            onClick={() => resend(otherChannel)}
            className="w-full text-sm font-medium text-brand-dark hover:underline disabled:text-ink/40 disabled:no-underline"
          >
            {otherChannel === "EMAIL" ? "Kodu e-postayla gönder" : "SMS ile gönder"}
          </button>
        )}
      </div>
    </section>
  );
}
