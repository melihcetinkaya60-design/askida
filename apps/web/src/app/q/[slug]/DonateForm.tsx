"use client";

import { useRef, useState } from "react";
import { formatTRY } from "@askida/shared";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";

export function DonateForm({ businessId, unitPriceKurus }: { businessId: string; unitPriceKurus: number }) {
  const { token } = useAuth();
  const [units, setUnits] = useState(1);
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [message, setMessage] = useState("");
  // Aynı form gönderimi tekrarlanırsa (çift tık, ağ hatası) aynı anahtar gider → çift bağış olmaz.
  const key = useRef<string>(crypto.randomUUID());

  async function donate() {
    setState("sending");
    try {
      await api("/donations", {
        method: "POST",
        ...(token ? { token } : {}),
        body: JSON.stringify({ businessId, units, idempotencyKey: key.current }),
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
            className={`h-12 w-12 rounded-full font-semibold ring-1 ${units === n ? "bg-brand text-white ring-brand" : "bg-white ring-ink/15"}`}
          >
            {n}
          </button>
        ))}
      </div>
      <button
        onClick={donate}
        disabled={state === "sending"}
        className="w-full rounded-full bg-brand py-3 font-semibold text-white hover:bg-brand-dark disabled:opacity-60"
      >
        {state === "sending" ? "Gönderiliyor…" : `${formatTRY(unitPriceKurus * units)} bağışla`}
      </button>
      <p className="text-xs text-ink/50">Geliştirme modu: ödeme sahte sağlayıcıyla alınır, kart bilgisi istenmez.</p>
      {message && (
        <p className={`text-sm ${state === "error" ? "text-red-600" : "text-leaf"}`} role="status">{message}</p>
      )}
    </div>
  );
}
