"use client";

import { useState } from "react";
import { api } from "@/lib/api";

const inputCls = "mt-1 w-full rounded-xl border border-ink/15 px-3 py-2";

export function CorporateForm() {
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [err, setErr] = useState("");

  async function submit(form: FormData) {
    setErr("");
    const get = (k: string) => String(form.get(k) ?? "").trim();
    const units = get("estimatedMonthlyUnits");
    const body = {
      companyName: get("companyName"),
      contactName: get("contactName"),
      email: get("email"),
      ...(get("phone") ? { phone: get("phone") } : {}),
      ...(units ? { estimatedMonthlyUnits: Number(units) } : {}),
      message: get("message"),
    };
    setState("sending");
    try {
      await api("/corporate-inquiries", { method: "POST", body: JSON.stringify(body) });
      setState("done");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Gönderilemedi");
      setState("idle");
    }
  }

  if (state === "done") {
    return <p className="mt-4 rounded-2xl bg-green-50 p-5 text-green-900 ring-1 ring-green-200" role="status">Başvurunuz alındı. En kısa sürede dönüş yapacağız.</p>;
  }

  return (
    <form action={submit} className="mt-4 grid gap-4 rounded-2xl bg-white p-5 ring-1 ring-ink/10 sm:grid-cols-2">
      <label className="text-sm">Şirket adı<input name="companyName" required minLength={2} maxLength={120} className={inputCls} /></label>
      <label className="text-sm">Yetkili adı<input name="contactName" required minLength={2} maxLength={80} className={inputCls} /></label>
      <label className="text-sm">E-posta<input name="email" type="email" required className={inputCls} /></label>
      <label className="text-sm">Telefon (opsiyonel)<input name="phone" type="tel" className={inputCls} /></label>
      <label className="text-sm sm:col-span-2">Tahmini aylık askı adedi (opsiyonel)<input name="estimatedMonthlyUnits" type="number" min={1} className={inputCls} /></label>
      <label className="text-sm sm:col-span-2">Mesajınız<textarea name="message" required minLength={10} maxLength={2000} rows={4} className={inputCls} /></label>
      {err && <p className="text-sm text-red-600 sm:col-span-2" role="alert">{err}</p>}
      <button disabled={state === "sending"} className="rounded-full bg-brand-dark py-3 font-semibold text-white hover:bg-[#9a3412] disabled:opacity-60 sm:col-span-2">
        {state === "sending" ? "Gönderiliyor…" : "Başvuruyu gönder"}
      </button>
    </form>
  );
}
