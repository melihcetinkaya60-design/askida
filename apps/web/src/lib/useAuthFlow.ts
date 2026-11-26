"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { AuthResponse } from "@askida/shared";
import { useAuth } from "@/lib/auth";
import { homeFor, safeNext } from "@/lib/authUi";

/** ?next= değerini mount sonrası okur (useSearchParams'ın Suspense zorunluluğundan kaçınmak için). */
export function useNextParam(): string | null {
  const [next, setNext] = useState<string | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setNext(safeNext(new URLSearchParams(window.location.search).get("next")));
  }, []);
  return next;
}

/** Giriş/kayıt sonrası: oturumu kaydet ve ?next= ya da rol ana sayfasına yönlendir. */
export function useFinishAuth() {
  const { signIn } = useAuth();
  const router = useRouter();
  return useCallback(
    (resp: AuthResponse) => {
      signIn(resp);
      const next = safeNext(new URLSearchParams(window.location.search).get("next"));
      router.replace(next ?? homeFor(resp.user));
    },
    [signIn, router],
  );
}

export const withNext = (path: string, next: string | null) => (next ? `${path}?next=${encodeURIComponent(next)}` : path);
