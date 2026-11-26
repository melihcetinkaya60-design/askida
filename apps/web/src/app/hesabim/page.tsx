"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { formatTRY } from "@askida/shared";
import { api } from "@/lib/api";
import { isBusinessRole, useAuth } from "@/lib/auth";
import { ROLE_LABELS, cardCls } from "@/lib/authUi";

type Info = { donations?: { count: number; totalUnits: number }; business?: { name: string; balanceUnits: number; unitPriceKurus: number } };

export default function HesabimPage() {
  const { user, token, loading, signOut } = useAuth();
  const router = useRouter();
  const [info, setInfo] = useState<Info>({});
  const [failed, setFailed] = useState(false);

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

      {user.role === "DONOR" && info.donations && (
        <div className={`${cardCls} mt-4`}>
          <h2 className="font-semibold">Bağışlarım</h2>
          <p className="mt-2 text-sm text-ink/70">
            {info.donations.count} bağış · toplam {info.donations.totalUnits} adet askıya bırakıldı
          </p>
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
          <Link href="/panel" className="inline-block pt-1 text-sm font-semibold text-brand hover:underline">İşletme paneline git →</Link>
        </div>
      )}

      <button
        onClick={() => { signOut(); router.replace("/"); }}
        className="mt-6 w-full rounded-full border border-ink/20 bg-white py-3 font-semibold hover:bg-ink/5"
      >
        Çıkış yap
      </button>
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
