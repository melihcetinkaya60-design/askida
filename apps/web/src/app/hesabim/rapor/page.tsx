"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { formatTRY } from "@askida/shared";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { MonthlyReport } from "@/lib/types";

function istanbulMonth(): string {
  return new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Istanbul" }).slice(0, 7);
}

function monthLabel(m: string): string {
  const [y, mo] = m.split("-").map(Number);
  return new Date(Date.UTC(y, mo - 1, 15)).toLocaleDateString("tr-TR", { month: "long", year: "numeric", timeZone: "UTC" });
}

function Rapor() {
  const { user, token, loading } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const raw = params.get("ay");
  const month = raw && /^\d{4}-(0[1-9]|1[0-2])$/.test(raw) ? raw : istanbulMonth();
  const [result, setResult] = useState<{ month: string; report?: MonthlyReport; error?: string } | null>(null);

  useEffect(() => {
    if (!loading && !user) router.replace("/giris?next=/hesabim/rapor");
  }, [loading, user, router]);

  useEffect(() => {
    if (!token) return;
    let off = false;
    api<MonthlyReport>(`/me/report?month=${month}`, { token })
      .then((report) => !off && setResult({ month, report }))
      .catch((e) => !off && setResult({ month, error: e instanceof Error ? e.message : "Rapor yüklenemedi" }));
    return () => { off = true; };
  }, [token, month]);

  if (loading || !user) return <p className="p-10 text-center text-ink/60">Yükleniyor…</p>;
  const cur = result?.month === month ? result : null;
  const r = cur?.report;

  return (
    <section className="mx-auto max-w-2xl px-5 py-12">
      <style>{`@media print { body { background: #fff !important; } }`}</style>
      <Link href="/hesabim" className="text-sm text-ink/60 hover:text-brand print:hidden">← Hesabım</Link>
      <h1 className="mt-2 text-2xl font-bold">Aylık etki raporu</h1>
      <form className="mt-3 flex items-center gap-2 print:hidden" method="get">
        <label className="text-sm text-ink/70" htmlFor="ay">Ay</label>
        <input id="ay" name="ay" type="month" defaultValue={month} className="rounded-xl border border-ink/15 px-3 py-1.5" />
        <button className="rounded-full bg-ink px-4 py-1.5 text-sm font-semibold text-white">Göster</button>
      </form>

      {!cur && <p className="mt-6 text-ink/60">Yükleniyor…</p>}
      {cur?.error && <p className="mt-6 text-sm text-red-600">{cur.error}</p>}
      {r && (
        <div className="mt-6 rounded-2xl bg-white p-6 ring-1 ring-ink/10 print:ring-0">
          <p className="text-sm text-ink/60">{user.name} · {monthLabel(r.month)}</p>
          {r.donatedUnits === 0 && r.usedUnits === 0 ? (
            <p className="mt-4 text-ink/60">Henüz veri yok.</p>
          ) : (
            <>
              <dl className="mt-4 grid grid-cols-2 gap-4">
                <div><dt className="text-sm text-ink/60">Bırakılan askı</dt><dd className="text-3xl font-bold text-brand">{r.donatedUnits}</dd></div>
                <div><dt className="text-sm text-ink/60">Ulaşan askı</dt><dd className="text-3xl font-bold text-leaf">{r.usedUnits}</dd></div>
                <div><dt className="text-sm text-ink/60">Toplam tutar</dt><dd className="text-xl font-semibold">{formatTRY(r.amountKurus)}</dd></div>
                <div><dt className="text-sm text-ink/60">Komisyon</dt><dd className="text-xl font-semibold">{formatTRY(r.commissionKurus)}</dd></div>
              </dl>
              {r.districts.length > 0 && <p className="mt-4 text-sm">İlçeler: {r.districts.join(", ")}</p>}
              {r.businesses.length > 0 && (
                <table className="mt-4 w-full text-left text-sm">
                  <thead className="text-ink/60"><tr><th className="py-1">İşletme</th><th>İlçe</th><th className="text-right">Askı</th></tr></thead>
                  <tbody className="divide-y divide-ink/10">
                    {r.businesses.map((b, i) => (
                      <tr key={`${b.name}-${i}`}><td className="py-1.5">{b.name}</td><td>{b.district}</td><td className="text-right">{b.units}</td></tr>
                    ))}
                  </tbody>
                </table>
              )}
            </>
          )}
        </div>
      )}
      <button onClick={() => window.print()} className="mt-6 rounded-full bg-ink px-5 py-2 text-sm font-semibold text-white print:hidden">Yazdır</button>
    </section>
  );
}

export default function RaporPage() {
  return (
    <Suspense fallback={<p className="p-10 text-center text-ink/60">Yükleniyor…</p>}>
      <Rapor />
    </Suspense>
  );
}
