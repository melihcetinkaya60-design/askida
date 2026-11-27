"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";

const KEY = "askida-cerez-bildirimi";

/** Yalnızca zorunlu depolama (oturum) kullanıldığı için bilgilendirme bandı; "Tamam" ile kapanır. */
function read(): boolean {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}
const subscribe = (cb: () => void) => {
  window.addEventListener("askida-cerez", cb);
  return () => window.removeEventListener("askida-cerez", cb);
};

export function CookieBanner() {
  // Sunucuda "kabul edilmiş" say (bant görünmesin), istemcide gerçek değeri oku.
  const accepted = useSyncExternalStore(subscribe, read, () => true);
  const [hidden, setHidden] = useState(false);
  if (accepted || hidden) return null;
  const close = () => {
    try {
      localStorage.setItem(KEY, "1");
    } catch {
      /* depolama kapalıysa yalnızca bu oturumda gizle */
    }
    setHidden(true);
    window.dispatchEvent(new Event("askida-cerez"));
  };
  return (
    <div
      role="region"
      aria-label="Çerez bildirimi"
      className="fixed inset-x-3 bottom-3 z-50 mx-auto flex max-w-3xl flex-col gap-3 rounded-2xl bg-ink p-4 text-sm text-white shadow-lg sm:flex-row sm:items-center print:hidden"
    >
      <p className="flex-1">
        Yalnızca oturumunuzu açık tutmak için zorunlu tarayıcı depolaması kullanıyoruz. Analitik ya da reklam çerezi
        yok. <Link href="/cerez" className="underline">Ayrıntılar</Link>
      </p>
      <button onClick={close} className="rounded-full bg-white px-5 py-2 font-semibold text-ink hover:bg-cream">
        Tamam
      </button>
    </div>
  );
}
