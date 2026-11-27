"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  CATEGORY_LABELS,
  DONATION_STATE_LABELS,
  formatTRY,
  possessiveTr,
  type DonationListItem,
  type DonationState,
  type DonationsResponse,
  type ImpactResponse,
} from "@askida/shared";
import { ShareButtons } from "@/components/ShareButtons";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { cardCls } from "@/lib/authUi";
import { fmtDate, fmtTime } from "@/lib/format";

const STATE_CLS: Record<DonationState, string> = {
  ASKIDA: "bg-orange-100 text-orange-800",
  KISMEN: "bg-yellow-100 text-yellow-800",
  ULASTI: "bg-green-100 text-green-800",
  AKTARILDI: "bg-blue-100 text-blue-800",
};

export default function BagislarimPage() {
  const { user, token, loading } = useAuth();
  const router = useRouter();
  const [donations, setDonations] = useState<DonationListItem[] | null>(null);
  const [impact, setImpact] = useState<ImpactResponse | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!loading && !user) router.replace("/giris?next=/hesabim/bagislar");
  }, [loading, user, router]);

  useEffect(() => {
    if (!token) return;
    let off = false;
    Promise.all([
      api<DonationsResponse>("/me/donations", { token }),
      api<ImpactResponse>("/me/impact", { token }),
    ])
      .then(([d, i]) => {
        if (off) return;
        setDonations(d.items);
        setImpact(i);
      })
      .catch((e) => !off && setError(e instanceof Error ? e.message : "Yüklenemedi"));
    return () => { off = true; };
  }, [token]);

  if (loading || !user) return <p className="p-10 text-center text-ink/60">Yükleniyor…</p>;

  return (
    <section className="mx-auto max-w-2xl px-5 py-12">
      <Link href="/hesabim" className="text-sm text-ink/60 hover:text-brand">← Hesabım</Link>
      <h1 className="mt-2 text-2xl font-bold">Bağışlarım</h1>
      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}

      {impact && (
        <p className={`${cardCls} mt-6 text-lg font-semibold`}>
          Toplam {impact.totalUnits} askı bıraktın, {impact.usedUnits > 0 ? `${possessiveTr(impact.usedUnits)} ihtiyaç sahibine ulaştı` : "henüz ihtiyaç sahibine ulaşmadı"}.
        </p>
      )}

      {impact && impact.totalUnits > 0 && (
        <div className="mt-4">
          <ShareButtons
            imageUrl="/api/paylas/etki"
            fileName="askida-etki.png"
            text="Askıda ile yerel esnafa askı bırakıyorum. #Askıda"
          />
        </div>
      )}

      {impact && (
        <div className="mt-8">
          <h2 className="font-semibold">Bağışım nerede</h2>
          {impact.items.length === 0 ? (
            <p className="mt-2 text-sm text-ink/60">Henüz bir askın ulaşmadı; ulaştığında burada görünecek.</p>
          ) : (
            <ol className="mt-3 space-y-2 border-l-2 border-brand/40 pl-4">
              {impact.items.map((it, i) => (
                <li key={`${it.at}-${i}`} className="text-sm">
                  <span className="font-semibold">{fmtTime(it.at)}</span> · {it.district} · {it.businessName} —{" "}
                  {it.category === "FOOD" ? "1 porsiyon" : "1 giyim ürünü"} ulaştı
                  <span className="ml-2 text-xs text-ink/50">{fmtDate(it.at)}</span>
                </li>
              ))}
            </ol>
          )}
        </div>
      )}

      <h2 className="mt-8 font-semibold">Tüm bağışlar</h2>
      {donations && donations.length === 0 && <p className="mt-2 text-sm text-ink/60">Henüz bağışın yok.</p>}
      <ul className="mt-3 space-y-3">
        {donations?.map((d) => (
          <li key={d.id}>
            <Link href={`/hesabim/bagislar/${d.id}/makbuz`} className="block rounded-2xl bg-white p-4 ring-1 ring-ink/10 hover:ring-brand">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">{d.businessName}</p>
                  <p className="text-sm text-ink/60">{d.district} · {CATEGORY_LABELS[d.category]} · {fmtDate(d.paidAt ?? d.createdAt)}</p>
                </div>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATE_CLS[d.state]}`}>
                  {DONATION_STATE_LABELS[d.state]}
                </span>
              </div>
              <p className="mt-2 text-sm text-ink/70">
                {d.usedUnits}/{d.units} kullanıldı · {formatTRY(d.amountKurus)}
                {d.pooledTo && <> · Aktarıldı: {d.pooledTo}</>}
              </p>
              <p className="mt-1 text-xs font-semibold text-brand-dark">Makbuz →</p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
