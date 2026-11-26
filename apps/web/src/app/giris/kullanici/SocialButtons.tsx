"use client";

import { useRef, useState } from "react";
import { socialLoginSchema, type AuthResponse, type SocialProvider } from "@askida/shared";
import { api } from "@/lib/api";
import { inputCls, primaryBtn, validate } from "@/lib/authUi";
import { useFinishAuth } from "@/lib/useAuthFlow";

const LABEL: Record<SocialProvider, string> = { apple: "Apple", google: "Google" };

function AppleLogo() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M16.37 12.63c-.03-2.7 2.2-4 2.3-4.06-1.25-1.83-3.2-2.08-3.9-2.11-1.66-.17-3.24.98-4.08.98-.84 0-2.14-.95-3.52-.93-1.81.03-3.48 1.05-4.41 2.67-1.88 3.26-.48 8.09 1.35 10.74.9 1.3 1.97 2.75 3.37 2.7 1.35-.05 1.86-.87 3.5-.87 1.63 0 2.09.87 3.52.84 1.45-.03 2.37-1.32 3.26-2.62 1.03-1.5 1.45-2.95 1.47-3.02-.03-.01-2.82-1.08-2.86-4.3zM13.7 4.67c.74-.9 1.24-2.15 1.1-3.4-1.07.04-2.36.71-3.13 1.61-.69.79-1.29 2.07-1.13 3.29 1.19.09 2.4-.6 3.16-1.5z" />
    </svg>
  );
}

function GoogleLogo() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden>
      <path fill="#4285F4" d="M23.5 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.45a5.51 5.51 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.57-5.15 3.57-8.81z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.29v3.09A12 12 0 0 0 12 24z" />
      <path fill="#FBBC05" d="M5.29 14.29a7.2 7.2 0 0 1 0-4.58V6.62H1.29a12 12 0 0 0 0 10.76l4-3.09z" />
      <path fill="#EA4335" d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.43-3.43C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.62l4 3.09C6.23 6.86 8.88 4.75 12 4.75z" />
    </svg>
  );
}

export function SocialButtons() {
  const [provider, setProvider] = useState<SocialProvider | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  function open(p: SocialProvider) {
    setProvider(p);
    dialogRef.current?.showModal();
  }
  function close() {
    dialogRef.current?.close();
    setProvider(null);
  }

  return (
    <>
      <div className="space-y-3">
        <button type="button" onClick={() => open("apple")} className="flex w-full items-center justify-center gap-2 rounded-full bg-black py-3 font-semibold text-white hover:bg-black/85">
          <AppleLogo /> Apple ile devam et
        </button>
        <button type="button" onClick={() => open("google")} className="flex w-full items-center justify-center gap-2 rounded-full border border-ink/20 bg-white py-3 font-semibold text-ink hover:bg-ink/5">
          <GoogleLogo /> Google ile devam et
        </button>
      </div>
      <dialog ref={dialogRef} onClose={() => setProvider(null)} aria-labelledby="social-title" className="m-auto w-[calc(100%-2.5rem)] max-w-sm rounded-3xl p-6 backdrop:bg-black/40">
        {provider && <SocialDialogBody provider={provider} onCancel={close} />}
      </dialog>
    </>
  );
}

function SocialDialogBody({ provider, onCancel }: { provider: SocialProvider; onCancel: () => void }) {
  const finish = useFinishAuth();
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError("Geçerli bir e-posta adresi girin");
    // TODO: gerçek akışlar — Sign in with Apple JS / Google Identity Services ile id token alıp
    // `idToken` olarak gönder; "mock:" öneki yalnızca geliştirme modunda kabul edilir.
    const v = validate(socialLoginSchema, { provider, idToken: `mock:${email.trim()}` });
    if (!v.ok) return setError(v.error);
    setBusy(true);
    try {
      finish(await api<AuthResponse>("/auth/social", { method: "POST", body: JSON.stringify(v.data) }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Giriş yapılamadı");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <h2 id="social-title" className="text-lg font-bold">{LABEL[provider]} ile devam et</h2>
      <p className="rounded-xl bg-yellow-50 p-3 text-sm text-yellow-900 ring-1 ring-yellow-300">
        Geliştirme modu: gerçek Apple/Google girişi hesaplar açıldıktan sonra etkinleşecek. Test e-postası ile devam edin.
      </p>
      <div>
        <label htmlFor="social-email" className="mb-1 block text-sm font-medium">E-posta</label>
        <input id="social-email" type="email" autoComplete="email" autoFocus value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} />
      </div>
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      <button disabled={busy} className={primaryBtn}>{busy ? "Devam ediliyor…" : "Devam et"}</button>
      <button type="button" onClick={onCancel} className="w-full text-sm text-ink/60 hover:text-brand">Vazgeç</button>
    </form>
  );
}
