"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { NotificationsResponse } from "@askida/shared";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { fmtDateTime } from "@/lib/format";

export default function BildirimlerPage() {
  const { user, token, loading } = useAuth();
  const router = useRouter();
  const [data, setData] = useState<NotificationsResponse | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!loading && !user) router.replace("/giris?next=/hesabim/bildirimler");
  }, [loading, user, router]);

  useEffect(() => {
    if (!token) return;
    let off = false;
    api<NotificationsResponse>("/me/notifications", { token })
      .then((d) => {
        if (off) return;
        setData(d);
        // Liste görüntülendi: okundu işaretle (rozet bir sonraki yoklamada güncellenir).
        if (d.unread > 0) api("/me/notifications/read", { method: "POST", token, body: JSON.stringify({}) }).catch(() => undefined);
      })
      .catch((e) => !off && setError(e instanceof Error ? e.message : "Yüklenemedi"));
    return () => { off = true; };
  }, [token]);

  if (loading || !user) return <p className="p-10 text-center text-ink/60">Yükleniyor…</p>;

  return (
    <section className="mx-auto max-w-xl px-5 py-12">
      <Link href="/hesabim" className="text-sm text-ink/60 hover:text-brand">← Hesabım</Link>
      <h1 className="mt-2 text-2xl font-bold">Bildirimler</h1>
      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
      {data && data.items.length === 0 && <p className="mt-4 text-sm text-ink/60">Henüz bildirim yok.</p>}
      <ul className="mt-4 space-y-3">
        {data?.items.map((n) => (
          <li key={n.id} className="rounded-2xl bg-white p-4 ring-1 ring-ink/10">
            <p className={n.readAt ? "font-medium" : "font-bold"}>{n.title}</p>
            <p className="text-sm text-ink/70">{n.body}</p>
            <p className="mt-1 text-xs text-ink/50">{fmtDateTime(n.createdAt)}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
