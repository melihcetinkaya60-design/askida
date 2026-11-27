"use client";

import dynamic from "next/dynamic";

export const ImpactMapLoader = dynamic(() => import("./ImpactMap"), {
  ssr: false,
  loading: () => <p className="py-10 text-center text-ink/60">Harita yükleniyor…</p>,
});
