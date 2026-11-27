"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CATEGORY_LABELS, commissionPercentLabel, formatTRY, type Receipt } from "@askida/shared";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { fmtDateTime } from "@/lib/format";

const STATUS: Record<Receipt["status"], string> = { PENDING: "Bekliyor", PAID: "Ödendi", FAILED: "Başarısız" };

export default function MakbuzPage() {
  const { id } = useParams<{ id: string }>();
  const { user, token, loading } = useAuth();
  const router = useRouter();
  const [r, setR] = useState<Receipt | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!loading && !user) router.replace("/giris?next=/hesabim/bagislar");
  }, [loading, user, router]);

  useEffect(() => {
    if (!token || !id) return;
    let off = false;
    api<Receipt>(`/me/donations/${encodeURIComponent(id)}/receipt`, { token })
      .then((x) => !off && setR(x))
      .catch((e) => !off && setError(e instanceof Error ? e.message : "Makbuz yüklenemedi"));
    return () => { off = true; };
  }, [token, id]);

  if (error) return <p className="p-10 text-center text-red-600">{error}</p>;
  if (loading || !r) return <p className="p-10 text-center text-ink/60">Yükleniyor…</p>;

  const rows: [string, string][] = [
    ["Tarih", fmtDateTime(r.paidAt ?? r.createdAt)],
    ["İşletme", `${r.businessName} (${r.district})`],
    ["Kategori", CATEGORY_LABELS[r.category]],
    ["Askı adedi", String(r.units)],
    ["Tutar", formatTRY(r.amountKurus)],
    [`Platform işletim gideri (%${commissionPercentLabel()})`, formatTRY(r.commissionKurus)],
    ["İşletmeye/askıya giden", formatTRY(r.toBusinessKurus)],
    ["Kullanılan", `${r.usedUnits} adet`],
    ["Kalan", `${r.remainingUnits} adet`],
    ["Durum", STATUS[r.status]],
  ];

  return (
    <section className="mx-auto max-w-xl px-5 py-12 print:max-w-none print:py-0">
      <Link href="/hesabim/bagislar" className="text-sm text-ink/60 hover:text-brand print:hidden">← Bağışlarım</Link>
      <div className="mt-3 rounded-3xl bg-white p-8 ring-1 ring-ink/10 print:rounded-none print:ring-0">
        <p className="text-xl font-bold"><span className="text-brand-dark">●</span> Askıda</p>
        <h1 className="mt-4 text-2xl font-bold">Bağış makbuzu</h1>
        <p className="text-xs text-ink/50">No: {r.id}</p>
        <dl className="mt-6 divide-y divide-ink/10 text-sm">
          {rows.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 py-2.5">
              <dt className="text-ink/60">{k}</dt>
              <dd className="text-right font-medium">{v}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-6 text-xs text-ink/50">Bu belge bilgi amaçlıdır; mali belge yerine geçmez.</p>
      </div>
      <button
        onClick={() => window.print()}
        className="mt-6 w-full rounded-full bg-brand-dark py-3 font-semibold text-white hover:bg-[#9a3412] print:hidden"
      >
        Yazdır / PDF kaydet
      </button>
    </section>
  );
}
