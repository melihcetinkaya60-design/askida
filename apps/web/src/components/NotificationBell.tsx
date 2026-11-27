"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { NotificationsResponse } from "@askida/shared";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";

export function NotificationBell() {
  const { token } = useAuth();
  const [data, setData] = useState<NotificationsResponse>({ items: [], unread: 0 });
  const [open, setOpen] = useState(false);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      setData(await api<NotificationsResponse>("/me/notifications", { token }));
    } catch {
      /* sessizce geç; bir sonraki turda tekrar denenir */
    }
  }, [token]);

  useEffect(() => {
    if (!token) return;
    const first = setTimeout(load, 0);
    const t = setInterval(() => {
      if (document.visibilityState === "visible") load();
    }, 30_000);
    return () => {
      clearTimeout(first);
      clearInterval(t);
    };
  }, [token, load]);

  async function toggle() {
    const next = !open;
    setOpen(next);
    if (next && token && data.unread > 0) {
      try {
        await api("/me/notifications/read", { method: "POST", token, body: JSON.stringify({}) });
        setData((d) => ({ ...d, unread: 0 }));
      } catch {
        /* okundu işaretlenemedi */
      }
    }
  }

  return (
    <div className="relative">
      <button onClick={toggle} aria-label="Bildirimler" className="relative text-lg hover:text-brand">
        <span aria-hidden>🔔</span>
        {data.unread > 0 && (
          <span className="absolute -right-2 -top-2 min-w-4 rounded-full bg-brand-dark px-1 text-center text-[10px] font-bold leading-4 text-white">
            {data.unread}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 w-72 rounded-2xl bg-white p-2 shadow-lg ring-1 ring-ink/10">
          {data.items.length === 0 && <p className="p-3 text-sm text-ink/60">Bildirim yok.</p>}
          <ul className="max-h-80 divide-y divide-ink/10 overflow-y-auto">
            {data.items.slice(0, 8).map((n) => (
              <li key={n.id} className="p-3 text-sm">
                <p className={n.readAt ? "font-medium" : "font-bold"}>{n.title}</p>
                <p className="text-ink/70">{n.body}</p>
                <p className="mt-1 text-xs text-ink/50">{new Date(n.createdAt).toLocaleString("tr-TR")}</p>
              </li>
            ))}
          </ul>
          <Link href="/hesabim/bildirimler" onClick={() => setOpen(false)} className="block p-2 text-center text-sm font-semibold text-brand-dark hover:underline">
            Tümünü gör
          </Link>
        </div>
      )}
    </div>
  );
}
