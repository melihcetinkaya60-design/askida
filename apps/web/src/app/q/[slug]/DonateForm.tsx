"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { commissionText, formatTRY } from "@askida/shared";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";

export function DonateForm({ businessId, unitPriceKurus }: { businessId: string; unitPriceKurus: number }) {
  const { token } = useAuth();
  const [units, setUnits] = useState(1);
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [poolConsent, setPoolConsent] = useState(true);
  const [storyConsent, setStoryConsent] = useState(false);
  const [message, setMessage] = useState("");
  // Aynı form gönderimi tekrarlanırsa (çift tık, ağ hatası) aynı anahtar gider → çift bağış olmaz.
  const key = useRef<string>(crypto.randomUUID());

  async function donate() {
    setState("sending");
    try {
      await api("/donations", {
        method: "POST",
        ...(token ? { token } : {}),
        body: JSON.stringify({ businessId, units, idempotencyKey: key.current, poolConsent, storyConsent }),
      });
      setState("done");
      setMessage(`Teşekkürler! ${units} adet askıya bırakıldı.`);
      key.current = crypto.randomUUID();
    } catch (e) {
      setState("error");
      setMessage(e instanceof Error ? e.message : "Bağış yapılamadı");
    }
  }

  return (
    <div className="mt-4 space-y-4">
      <div className="flex items-center gap-3">
        {[1, 2, 3, 5].map((n) => (
          <button
            key={n}
            onClick={() => setUnits(n)}
            className={`h-12 w-12 rounded-full font-semibold ring-1 ${units === n ? "bg-brand-dark text-white ring-brand" : "bg-white ring-ink/15"}`}
          >
            {n}
          </button>
        ))}
      </div>
      <button
        onClick={donate}
        disabled={state === "sending"}
        className="w-full rounded-full bg-brand-dark py-3 font-semibold text-white hover:bg-[#9a3412] disabled:opacity-60"
      >
        {state === "sending" ? "Gönderiliyor…" : `${formatTRY(unitPriceKurus * units)} bağışla`}
      </button>
      <p className="text-xs text-ink/70">{commissionText(unitPriceKurus * units)}</p>
      <label className="flex items-start gap-2 text-sm text-ink/80">
        <input type="checkbox" checked={poolConsent} onChange={(e) => setPoolConsent(e.target.checked)} className="mt-1" />
        30 gün kullanılmazsa yakındaki, ihtiyacın yoğun olduğu bir işletmeye aktarılsın
      </label>
      <label className="flex items-start gap-2 text-sm text-ink/80">
        <input type="checkbox" checked={storyConsent} onChange={(e) => setStoryConsent(e.target.checked)} className="mt-1" />
        Bağışım ulaştığında anonim hikâye olarak paylaşılabilir
      </label>
      <p className="text-xs text-ink/50">Geliştirme modu: ödeme sahte sağlayıcıyla alınır, kart bilgisi istenmez.</p>
      {message && (
        <p className={`text-sm ${state === "error" ? "text-red-600" : "text-leaf"}`} role="status">{message}</p>
      )}
      {state === "done" && token && (
        <Link href="/hesabim/bagislar" className="block text-sm font-semibold text-brand-dark hover:underline">Bağışını takip et →</Link>
      )}
    </div>
  );
}
