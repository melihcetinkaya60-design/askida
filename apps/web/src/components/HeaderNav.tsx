"use client";

import Link from "next/link";
import { NotificationBell } from "@/components/NotificationBell";
import { isBusinessRole, useAuth } from "@/lib/auth";

export function HeaderNav() {
  const { user, loading } = useAuth();
  const first = user?.name.trim().split(/\s+/)[0] ?? "";
  return (
    <div className="flex items-center gap-5 text-sm">
      <Link href="/noktalar" className="hover:text-brand">Bağış noktaları</Link>
      {!loading && !user && (
        <Link href="/giris" className="rounded-full bg-ink px-4 py-1.5 font-semibold text-white hover:bg-brand">Giriş yap</Link>
      )}
      {user && (
        <>
          {isBusinessRole(user) && <Link href="/panel" className="hover:text-brand">İşletme paneli</Link>}
          <NotificationBell />
          <Link href="/hesabim" className="font-semibold hover:text-brand">{first}</Link>
        </>
      )}
    </div>
  );
}
