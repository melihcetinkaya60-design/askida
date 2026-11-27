"use client";

import { useState } from "react";
import { DAY_KEYS, DAY_LABELS_TR, openingHoursSchema, type DayKey, type OpeningHours } from "@askida/shared";
import { api } from "@/lib/api";

type Draft = Record<DayKey, [string, string][]>;

function toDraft(h: OpeningHours | null | undefined): Draft {
  return Object.fromEntries(DAY_KEYS.map((d) => [d, (h?.[d] ?? []).map((r) => [...r] as [string, string])])) as Draft;
}

/** Çalışma saatleri düzenleyici (yalnızca işletme sahibi). Boş gün = kapalı. Kapanış < açılış ise gece yarısını geçer. */
export function OpeningHoursEditor({ token, initial }: { token: string; initial?: OpeningHours | null }) {
  const [draft, setDraft] = useState<Draft>(() => toDraft(initial));
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const setRange = (d: DayKey, i: number, k: 0 | 1, v: string) =>
    setDraft((p) => ({ ...p, [d]: p[d].map((r, j) => (j === i ? (k === 0 ? [v, r[1]] : [r[0], v]) : r) as [string, string]) }));

  async function save() {
    setMsg(null);
    const payload: OpeningHours = {};
    for (const d of DAY_KEYS) if (draft[d].length) payload[d] = draft[d];
    const v = openingHoursSchema.safeParse(payload);
    if (!v.success) return setMsg({ ok: false, text: v.error.issues[0]?.message ?? "Geçersiz saatler" });
    setBusy(true);
    try {
      await api("/panel/business", { method: "PATCH", token, body: JSON.stringify({ openingHours: v.data }) });
      setMsg({ ok: true, text: "Çalışma saatleri kaydedildi." });
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : "Kaydedilemedi" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <h2 className="mt-10 font-semibold">Çalışma saatleri</h2>
      <p className="text-sm text-ink/60">&quot;Şu an açık&quot; filtresi bu saatlere göre çalışır (İstanbul saati). Gün boşsa kapalı sayılır.</p>
      <ul className="mt-3 divide-y divide-ink/10 rounded-2xl bg-white ring-1 ring-ink/10">
        {DAY_KEYS.map((d) => (
          <li key={d} className="p-3 text-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium">{DAY_LABELS_TR[d]}</span>
              {draft[d].length < 3 && (
                <button type="button" className="text-brand-dark hover:underline" onClick={() => setDraft((p) => ({ ...p, [d]: [...p[d], ["09:00", "18:00"]] }))}>
                  + Aralık ekle
                </button>
              )}
            </div>
            {draft[d].length === 0 && <p className="text-xs text-ink/50">Kapalı</p>}
            {draft[d].map((r, i) => (
              <div key={i} className="mt-2 flex items-center gap-2">
                <input type="time" value={r[0]} onChange={(e) => setRange(d, i, 0, e.target.value)} aria-label={`${DAY_LABELS_TR[d]} açılış`} className="rounded-xl border border-ink/15 px-2 py-1" />
                <span>–</span>
                <input type="time" value={r[1]} onChange={(e) => setRange(d, i, 1, e.target.value)} aria-label={`${DAY_LABELS_TR[d]} kapanış`} className="rounded-xl border border-ink/15 px-2 py-1" />
                <button type="button" className="text-ink/50 hover:text-red-600" onClick={() => setDraft((p) => ({ ...p, [d]: p[d].filter((_, j) => j !== i) }))}>
                  Kaldır
                </button>
              </div>
            ))}
          </li>
        ))}
      </ul>
      {msg && <p className={`mt-2 text-sm ${msg.ok ? "text-leaf" : "text-red-600"}`} role="status">{msg.text}</p>}
      <button onClick={save} disabled={busy} className="mt-3 w-full rounded-full bg-ink py-2.5 font-semibold text-white disabled:opacity-60">
        {busy ? "Kaydediliyor…" : "Saatleri kaydet"}
      </button>
    </div>
  );
}
