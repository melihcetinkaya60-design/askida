"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/** "Bana en yakın": konumu alıp lat/lng'yi URL'ye yazar (diğer filtreler korunur). Reddedilirse sade uyarı. */
export function NearbyButton({ active, baseParams }: { active: boolean; baseParams: Record<string, string> }) {
  const router = useRouter();
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  function go(extra: Record<string, string>) {
    const q = new URLSearchParams({ ...baseParams, ...extra }).toString();
    router.push(`/noktalar${q ? `?${q}` : ""}`);
  }

  function click() {
    setMsg("");
    if (active) return go({});
    if (!("geolocation" in navigator)) return setMsg("Tarayıcın konum özelliğini desteklemiyor.");
    setBusy(true);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setBusy(false);
        go({ lat: p.coords.latitude.toFixed(4), lng: p.coords.longitude.toFixed(4) });
      },
      () => {
        setBusy(false);
        setMsg("Konum alınamadı; izin verirsen en yakın noktaları gösterebiliriz.");
      },
      { timeout: 10000, maximumAge: 300000 },
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={click}
        disabled={busy}
        aria-pressed={active}
        className={`rounded-full px-4 py-1.5 ring-1 disabled:opacity-60 ${active ? "bg-ink text-white ring-ink" : "bg-white ring-ink/15 hover:ring-brand"}`}
      >
        {busy ? "Konum alınıyor…" : "Bana en yakın"}
      </button>
      {msg && <span className="basis-full text-xs text-ink/60" role="status">{msg}</span>}
    </>
  );
}
