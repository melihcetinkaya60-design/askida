"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState } from "react";
import type { ReserveResponse } from "@askida/shared";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";

/** Son saat indirimli ilan için rezervasyon: adet seçimi + 6 haneli teslim kodu. */
export function ReserveButton({ listingId, max }: { listingId: string; max: number }) {
  const { token, user } = useAuth();
  const pathname = usePathname();
  const [qty, setQty] = useState(1);
  const [busy, setBusy] = useState(false);
  const [code, setCode] = useState<string | null>(null);
  const [error, setError] = useState("");
  // Aynı deneme tekrarlanırsa aynı anahtar gider; başarıdan sonra yenilenir.
  const key = useRef<string>(crypto.randomUUID());

  if (!user || !token) {
    return (
      <Link href={`/giris/kullanici?next=${encodeURIComponent(pathname)}`} className="text-sm font-semibold text-brand-dark hover:underline">
        Rezerve etmek için giriş yap
      </Link>
    );
  }

  if (code) {
    return (
      <div className="rounded-xl bg-orange-50 p-3 text-center ring-1 ring-orange-200" role="status">
        <p className="text-sm">Teslim kodun:</p>
        <p className="text-4xl font-bold tracking-widest text-brand">{code}</p>
        <p className="text-sm">kasada bu kodu söyle</p>
      </div>
    );
  }

  async function reserve() {
    setBusy(true);
    setError("");
    try {
      const r = await api<ReserveResponse>(`/listings/${listingId}/reserve`, {
        method: "POST",
        token: token ?? undefined,
        body: JSON.stringify({ quantity: qty, idempotencyKey: key.current }),
      });
      setCode(r.pickupCode);
      key.current = crypto.randomUUID();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Rezervasyon yapılamadı");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <select
        value={qty}
        onChange={(e) => setQty(Number(e.target.value))}
        aria-label="Adet"
        className="rounded-lg border border-ink/15 bg-white px-2 py-1 text-sm"
      >
        {Array.from({ length: Math.min(5, Math.max(1, max)) }, (_, i) => i + 1).map((n) => (
          <option key={n} value={n}>{n}</option>
        ))}
      </select>
      <button
        onClick={reserve}
        disabled={busy}
        className="rounded-full bg-brand-dark px-4 py-1.5 text-sm font-semibold text-white hover:bg-[#9a3412] disabled:opacity-60"
      >
        {busy ? "…" : "Rezerve et"}
      </button>
      {error && <p className="w-full text-xs text-red-600">{error}</p>}
    </div>
  );
}
