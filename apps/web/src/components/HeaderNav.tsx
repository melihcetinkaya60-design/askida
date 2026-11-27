"use client";

import Link from "next/link";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { NotificationBell } from "@/components/NotificationBell";
import { isBusinessRole, useAuth } from "@/lib/auth";

const links = [
  ["/noktalar", "Bağış noktaları"],
  ["/nasil-calisir", "Nasıl çalışır"],
  ["/isletmeler-icin", "İşletmeler için"],
] as const;

export function HeaderNav() {
  const { user, loading } = useAuth();
  const pathname = usePathname();
  // Menü, açıldığı sayfaya bağlıdır; sayfa değişince kendiliğinden kapanır.
  const [openAt, setOpenAt] = useState<string | null>(null);
  const open = openAt === pathname;
  const first = user?.name.trim().split(/\s+/)[0] ?? "";

  const auth = (
    <>
      {!loading && !user && (
        <Link href="/giris" className="rounded-full bg-ink px-4 py-1.5 font-semibold text-white hover:bg-[#9a3412]">Giriş yap</Link>
      )}
      {user && (
        <>
          {isBusinessRole(user) && <Link href="/panel" className="hover:text-brand-dark">İşletme paneli</Link>}
          <NotificationBell />
          <Link href="/hesabim" className="font-semibold hover:text-brand-dark">{first}</Link>
        </>
      )}
    </>
  );

  return (
    <div className="text-sm">
      <div className="hidden items-center gap-5 sm:flex">
        {links.map(([href, label]) => (
          <Link key={href} href={href} className="hover:text-brand-dark">{label}</Link>
        ))}
        {auth}
      </div>
      <button
        type="button"
        className="rounded-lg p-2 sm:hidden"
        aria-label={open ? "Menüyü kapat" : "Menüyü aç"}
        aria-expanded={open}
        aria-controls="mobil-menu"
        onClick={() => setOpenAt(open ? null : pathname)}
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
          {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
        </svg>
      </button>
      {open && (
        <div id="mobil-menu" className="absolute inset-x-0 top-full z-40 flex flex-col gap-4 border-b border-ink/10 bg-cream px-5 py-4 sm:hidden">
          {links.map(([href, label]) => (
            <Link key={href} href={href} className="py-1 text-base">{label}</Link>
          ))}
          <div className="flex flex-wrap items-center gap-5 pt-1">{auth}</div>
        </div>
      )}
    </div>
  );
}
