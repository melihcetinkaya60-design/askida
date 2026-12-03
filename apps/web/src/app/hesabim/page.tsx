"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { formatTRY, type CertificatePublic, type MfaChallengeResponse, type ReservationItem } from "@askida/shared";
import { api } from "@/lib/api";
import { isBusinessRole, useAuth } from "@/lib/auth";
import { ROLE_LABELS, cardCls } from "@/lib/authUi";
import { isMfaChallenge, type SecurityInfo } from "@/lib/mfa";
import { useGoVerify } from "@/lib/useAuthFlow";

type Info = { donations?: { count: number; totalUnits: number }; business?: { name: string; balanceUnits: number; unitPriceKurus: number } };

export default function HesabimPage() {
  const { user, token, loading, signOut } = useAuth();
  const router = useRouter();
  const goVerify = useGoVerify();
  const [sec, setSec] = useState<SecurityInfo | null>(null);
  const [secBusy, setSecBusy] = useState(false);
  const [secMsg, setSecMsg] = useState("");
  const [emailOpen, setEmailOpen] = useState(false);
  const [newEmail, setNewEmail] = useState("");
  const [info, setInfo] = useState<Info>({});
  const [failed, setFailed] = useState(false);
  const [certs, setCerts] = useState<CertificatePublic[]>([]);
  const [reservations, setReservations] = useState<ReservationItem[]>([]);
  const [certMsg, setCertMsg] = useState("");
  const [certBusy, setCertBusy] = useState(false);
  const [delOpen, setDelOpen] = useState(false);
  const [delText, setDelText] = useState("");
  const [delBusy, setDelBusy] = useState(false);
  const [delMsg, setDelMsg] = useState("");

  useEffect(() => {
    if (!loading && !user) router.replace("/giris?next=/hesabim");
  }, [loading, user, router]);

  useEffect(() => {
    if (!user || !token) return;
    let off = false;
    const job = isBusinessRole(user)
      ? api<{ business: NonNullable<Info["business"]> }>("/panel/summary", { token }).then((r) => ({ business: r.business }))
      : user.role === "DONOR"
        ? api<{ items: unknown[]; totalUnits: number }>("/me/donations", { token }).then((r) => ({ donations: { count: r.items.length, totalUnits: r.totalUnits } }))
        : Promise.resolve({});
    job.then((r) => !off && setInfo(r)).catch(() => !off && setFailed(true));
    return () => { off = true; };
  }, [user, token]);

  useEffect(() => {
    if (!token || user?.role !== "DONOR") return;
    let off = false;
    Promise.all([
      api<{ items: CertificatePublic[] }>("/me/certificates", { token }),
      api<{ items: ReservationItem[] }>("/me/reservations", { token }),
    ])
      .then(([c, r]) => {
        if (off) return;
        setCerts(c.items);
        setReservations(r.items);
      })
      .catch(() => undefined);
    return () => { off = true; };
  }, [user, token]);

  useEffect(() => {
    if (!token) return;
    let off = false;
    api<SecurityInfo>("/me/security", { token })
      .then((r) => !off && setSec(r))
      .catch(() => undefined);
    return () => { off = true; };
  }, [token]);

  async function toggle2fa() {
    if (!token || !sec) return;
    setSecBusy(true);
    setSecMsg("");
    try {
      const enabled = !sec.twoFactorEnabled;
      const r = await api<SecurityInfo | MfaChallengeResponse>("/me/2fa", {
        method: "POST",
        token,
        body: JSON.stringify(enabled ? { enabled, channel: sec.twoFactorChannel } : { enabled }),
      });
      if (isMfaChallenge(r)) {
        goVerify(r, "DISABLE_2FA", "/hesabim");
        return;
      }
      setSec({ ...sec, twoFactorEnabled: enabled });
    } catch (e) {
      setSecMsg(e instanceof Error ? e.message : "İşlem yapılamadı");
    } finally {
      setSecBusy(false);
    }
  }

  async function setChannel(channel: "SMS" | "EMAIL") {
    if (!token || !sec || sec.twoFactorChannel === channel) return;
    setSecBusy(true);
    setSecMsg("");
    try {
      const r = await api<SecurityInfo | MfaChallengeResponse>("/me/2fa", {
        method: "POST",
        token,
        body: JSON.stringify({ enabled: true, channel }),
      });
      setSec(isMfaChallenge(r) ? { ...sec, twoFactorChannel: channel } : { ...sec, ...r });
    } catch (e) {
      setSecMsg(e instanceof Error ? e.message : "İşlem yapılamadı");
    } finally {
      setSecBusy(false);
    }
  }

  async function startEmail(path: "/me/email/verify-start" | "/me/email/change", body?: object) {
    if (!token) return;
    setSecBusy(true);
    setSecMsg("");
    try {
      const r = await api<MfaChallengeResponse>(path, { method: "POST", token, body: body ? JSON.stringify(body) : undefined });
      goVerify(r, "ADD_EMAIL", "/hesabim");
    } catch (e) {
      setSecMsg(e instanceof Error ? e.message : "İşlem yapılamadı");
      setSecBusy(false);
    }
  }

  async function createCert() {
    if (!token) return;
    setCertBusy(true);
    setCertMsg("");
    try {
      const c = await api<CertificatePublic>("/me/certificates", { method: "POST", token });
      setCerts((l) => [c, ...l]);
    } catch (e) {
      setCertMsg(e instanceof Error ? e.message : "Sertifika oluşturulamadı");
    } finally {
      setCertBusy(false);
    }
  }

  async function deleteAccount() {
    if (!token) return;
    setDelBusy(true);
    setDelMsg("");
    try {
      await api("/me", { method: "DELETE", token, body: JSON.stringify({ confirm: "SİL" }) });
      signOut();
      router.replace("/");
    } catch (e) {
      setDelMsg(e instanceof Error ? e.message : "Hesap silinemedi");
      setDelBusy(false);
    }
  }

  if (loading || !user) return <p className="p-10 text-center text-ink/60">Yükleniyor…</p>;
  const biz = isBusinessRole(user);

  return (
    <section className="mx-auto max-w-md px-5 py-12">
      <h1 className="text-2xl font-bold">Hesabım</h1>
      <div className={`${cardCls} mt-6 space-y-3`}>
        <p className="text-xl font-semibold">{user.name}</p>
        <dl className="space-y-2 text-sm">
          {user.email && <Row k="E-posta" v={user.email} />}
          {user.phone && <Row k="Telefon" v={user.phone} />}
          <Row k="Rol" v={ROLE_LABELS[user.role]} />
        </dl>
      </div>

      {failed && <p className="mt-4 text-sm text-red-600">Hesap bilgileri yüklenemedi.</p>}

      {sec && (
        <div className={`${cardCls} mt-4`}>
          <h2 className="font-semibold">Güvenlik</h2>
          <dl className="mt-2 space-y-2 text-sm">
            <div className="flex items-center justify-between gap-4">
              <dt className="text-ink/60">Telefon</dt>
              <dd className="text-right font-medium">
                {sec.phone ?? "Eklenmemiş"}
                {sec.phone && (
                  <span className={`ml-2 rounded-full px-2 py-0.5 text-xs font-semibold ${sec.phoneVerified ? "bg-green-100 text-green-800" : "bg-yellow-100 text-yellow-800"}`}>
                    {sec.phoneVerified ? "Doğrulandı" : "Doğrulanmadı"}
                  </span>
                )}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-ink/60">E-posta</dt>
              <dd className="text-right font-medium">
                {sec.email ?? "Eklenmemiş"}
                {sec.email && (
                  <span className={`ml-2 rounded-full px-2 py-0.5 text-xs font-semibold ${sec.emailVerified ? "bg-green-100 text-green-800" : "bg-yellow-100 text-yellow-800"}`}>
                    {sec.emailVerified ? "Doğrulandı" : "Doğrulanmadı"}
                  </span>
                )}
              </dd>
            </div>
          </dl>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
            {sec.email && !sec.emailVerified && (
              <button type="button" disabled={secBusy} onClick={() => startEmail("/me/email/verify-start")} className="text-sm font-semibold text-brand-dark hover:underline disabled:opacity-50">
                E-postanı doğrula
              </button>
            )}
            <button type="button" onClick={() => { setEmailOpen((o) => !o); setNewEmail(""); setSecMsg(""); }} className="text-sm font-semibold text-brand-dark hover:underline">
              {emailOpen ? "Vazgeç" : "E-postayı değiştir"}
            </button>
          </div>
          {emailOpen && (
            <form
              className="mt-2 flex gap-2"
              onSubmit={(e) => { e.preventDefault(); void startEmail("/me/email/change", { email: newEmail.trim() }); }}
            >
              <input
                type="email"
                required
                autoComplete="email"
                aria-label="Yeni e-posta adresi"
                placeholder="yeni@ornek.com"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                className="min-w-0 flex-1 rounded-lg border border-ink/20 px-3 py-2 text-sm"
              />
              <button type="submit" disabled={secBusy || !newEmail.trim()} className="rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-brand disabled:opacity-60">
                Kod gönder
              </button>
            </form>
          )}
          <div className="mt-3 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium">İki adımlı doğrulama</p>
              <p className="text-xs text-ink/60">Girişte şifreden sonra {sec.twoFactorChannel === "EMAIL" ? "e-posta" : "SMS"} kodu istenir.</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={sec.twoFactorEnabled}
              aria-label="İki adımlı doğrulama"
              disabled={secBusy || (!sec.twoFactorEnabled && !sec.phoneVerified && !sec.emailVerified)}
              onClick={toggle2fa}
              className={`relative h-7 w-12 shrink-0 rounded-full transition-colors disabled:opacity-50 ${sec.twoFactorEnabled ? "bg-brand" : "bg-ink/20"}`}
            >
              <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${sec.twoFactorEnabled ? "left-[22px]" : "left-0.5"}`} />
            </button>
          </div>
          {sec.emailVerified && (
            <div className="mt-3 text-sm" role="radiogroup" aria-label="Kodu nasıl alırsın">
              <span className="text-ink/60">Kodu al:</span>
              {(["SMS", "EMAIL"] as const).map((c) => (
                <button
                  key={c}
                  type="button"
                  role="radio"
                  aria-checked={sec.twoFactorChannel === c}
                  disabled={secBusy || (c === "SMS" && !sec.phoneVerified)}
                  onClick={() => setChannel(c)}
                  className={`ml-2 rounded-full px-3 py-1 text-xs font-semibold disabled:opacity-50 ${sec.twoFactorChannel === c ? "bg-brand text-white" : "bg-ink/10 hover:bg-ink/20"}`}
                >
                  {c === "SMS" ? "SMS ile" : "E-posta ile"}
                </button>
              ))}
            </div>
          )}
          {!sec.phoneVerified && !sec.twoFactorEnabled && <p className="mt-2 text-xs text-ink/60">Açmak için önce telefonunu doğrulamalısın.</p>}
          {secMsg && <p role="alert" className="mt-2 text-sm text-red-600">{secMsg}</p>}
        </div>
      )}

      {user.role === "DONOR" && info.donations && (
        <div className={`${cardCls} mt-4`}>
          <h2 className="font-semibold">Bağışlarım</h2>
          <p className="mt-2 text-sm text-ink/70">
            {info.donations.count} bağış · toplam {info.donations.totalUnits} adet askıya bırakıldı
          </p>
        </div>
      )}

      <div className={`${cardCls} mt-4 flex flex-col gap-2 text-sm font-semibold text-brand-dark`}>
        {user.role === "DONOR" && <Link href="/hesabim/bagislar" className="hover:underline">Bağışlarım →</Link>}
        <Link href="/hesabim/bildirimler" className="hover:underline">Bildirimler →</Link>
      </div>

      {user.role === "DONOR" && (
        <div className={`${cardCls} mt-4`}>
          <h2 className="font-semibold">Rezervasyonlarım</h2>
          {reservations.length === 0 ? (
            <p className="mt-2 text-sm text-ink/60">Henüz rezervasyonun yok.</p>
          ) : (
            <ul className="mt-2 divide-y divide-ink/10 text-sm">
              {reservations.map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-3 py-2">
                  <span>
                    {r.listingTitle} ×{r.quantity}
                    <span className="block text-xs text-ink/60">{r.businessName} · {r.district}</span>
                  </span>
                  <span className="text-right">
                    {r.status === "PAID" ? (
                      <span className="font-mono text-lg font-bold tracking-widest text-brand-dark">{r.pickupCode}</span>
                    ) : null}
                    <span className="block text-xs text-ink/60">
                      {r.status === "PAID" ? "Teslim bekliyor" : r.status === "PICKED_UP" ? "Teslim edildi" : "İptal"}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {user.role === "DONOR" && (
        <div className={`${cardCls} mt-4`}>
          <h2 className="font-semibold">Gönüllülük sertifikası</h2>
          {certs.length > 0 && (
            <ul className="mt-2 space-y-1 text-sm">
              {certs.map((c) => (
                <li key={c.code}>
                  <Link href={`/sertifika/${c.code}`} className="font-semibold text-brand-dark hover:underline">
                    {c.code}
                  </Link>{" "}
                  <span className="text-ink/60">· {c.totalUnits} askı · {new Date(c.issuedAt).toLocaleDateString("tr-TR")}</span>
                </li>
              ))}
            </ul>
          )}
          <button
            onClick={createCert}
            disabled={certBusy}
            className="mt-3 rounded-full bg-ink px-5 py-2 text-sm font-semibold text-white hover:bg-brand disabled:opacity-60"
          >
            {certBusy ? "Oluşturuluyor…" : "Sertifika oluştur"}
          </button>
          {certMsg && <p className="mt-2 text-sm text-red-600">{certMsg}</p>}
        </div>
      )}

      {biz && (
        <div className={`${cardCls} mt-4 space-y-2`}>
          <h2 className="font-semibold">{info.business?.name ?? "İşletme"}</h2>
          <p className="text-sm">
            Durum:{" "}
            <span className={user.businessActive ? "font-semibold text-leaf" : "font-semibold text-yellow-700"}>
              {user.businessActive ? "Aktif" : "Onay bekliyor"}
            </span>
          </p>
          {info.business && (
            <p className="text-sm text-ink/70">
              Bakiye: {info.business.balanceUnits} adet ({formatTRY(info.business.balanceUnits * info.business.unitPriceKurus)})
            </p>
          )}
          <Link href="/panel" className="inline-block pt-1 text-sm font-semibold text-brand-dark hover:underline">İşletme paneline git →</Link>
        </div>
      )}

      <button
        onClick={() => { signOut(); router.replace("/"); }}
        className="mt-6 w-full rounded-full border border-ink/20 bg-white py-3 font-semibold hover:bg-ink/5"
      >
        Çıkış yap
      </button>

      <button
        onClick={() => { setDelOpen(true); setDelText(""); setDelMsg(""); }}
        className="mt-3 w-full rounded-full py-3 text-sm font-semibold text-red-600 hover:bg-red-50"
      >
        Hesabımı sil
      </button>

      {delOpen && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-5">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold">Hesabını silmek istiyor musun?</h2>
            <p className="mt-2 text-sm text-ink/70">
              Kişisel bilgilerin, bildirimlerin ve sertifikaların silinir; sertifikaların iptal edilir. Bağış kayıtları
              muhasebe gereği kimliksiz olarak saklanır. Bu işlem geri alınamaz.
              {biz && " İşletme hesapları destek üzerinden silinir: destek@askida.app"}
            </p>
            {!biz && (
              <>
                <label className="mt-4 block text-sm">
                  Onaylamak için <b>SİL</b> yaz
                  <input
                    value={delText}
                    onChange={(e) => setDelText(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-ink/20 px-3 py-2"
                    autoFocus
                  />
                </label>
                {delMsg && <p className="mt-2 text-sm text-red-600">{delMsg}</p>}
              </>
            )}
            <div className="mt-5 flex gap-2">
              <button onClick={() => setDelOpen(false)} className="flex-1 rounded-full border border-ink/20 py-2 font-semibold hover:bg-ink/5">
                Vazgeç
              </button>
              {!biz && (
                <button
                  onClick={deleteAccount}
                  disabled={delText !== "SİL" || delBusy}
                  className="flex-1 rounded-full bg-red-600 py-2 font-semibold text-white disabled:opacity-40"
                >
                  {delBusy ? "Siliniyor…" : "Hesabı sil"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-ink/60">{k}</dt>
      <dd className="text-right font-medium">{v}</dd>
    </div>
  );
}
