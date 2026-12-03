"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { AuthResponse } from "@askida/shared";
import { useAuth } from "@/lib/auth";
import { homeFor, safeNext } from "@/lib/authUi";
import { storePending, type MfaChallenge, type MfaChallengeResponse, type MfaPurpose } from "@/lib/mfa";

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

/** Doğrulama ekranına geç: kod/challenge sessionStorage'da taşınır, ?next= korunur. */
export function useGoVerify() {
  const router = useRouter();
  return useCallback(
    (c: MfaChallenge | MfaChallengeResponse, purpose: MfaPurpose, returnTo?: string) => {
      const { mfaRequired: _drop, ...challenge } = c as MfaChallengeResponse;
      void _drop;
      storePending({ ...challenge, purpose, returnTo });
      const next = new URLSearchParams(window.location.search).get("next");
      router.push(withNext("/giris/dogrula", safeNext(next)));
    },
    [router],
  );
}
