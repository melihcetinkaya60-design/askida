"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { AuthResponse, AuthUser } from "@askida/shared";
import { api, ApiError } from "@/lib/api";

// TODO: production'dan önce jetonu httpOnly cookie'ye taşı (Next route handler üzerinden);
// localStorage'daki jeton XSS saldırısında çalınabilir.
const TOKEN_KEY = "askida.token";

type AuthState = {
  user: AuthUser | null;
  token: string | null;
  /** İlk açılışta kayıtlı jeton doğrulanana kadar true. */
  loading: boolean;
  signIn: (resp: AuthResponse) => void;
  signOut: () => void;
  refresh: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

function readStored(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

function writeStored(token: string | null) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* özel mod vb. — oturum yalnızca bellekte kalır */
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Depolama yalnızca tarayıcıda okunur (SSR'de erişim yok), bu yüzden mount sonrası.
  useEffect(() => {
    const stored = readStored();
    if (!stored) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLoading(false);
      return;
    }
    let cancelled = false;
    api<AuthUser>("/auth/me", { token: stored })
      .then((u) => {
        if (cancelled) return;
        setToken(stored);
        setUser(u);
      })
      .catch((e) => {
        if (cancelled) return;
        // Yalnızca 401'de oturumu sil; ağ/sunucu hatasında jeton kalsın.
        if (e instanceof ApiError && e.status === 401) writeStored(null);
        else setToken(stored);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const signIn = useCallback((resp: AuthResponse) => {
    writeStored(resp.token);
    setToken(resp.token);
    setUser(resp.user);
    setLoading(false);
  }, []);

  const signOut = useCallback(() => {
    writeStored(null);
    setToken(null);
    setUser(null);
  }, []);

  const refresh = useCallback(async () => {
    if (!token) return;
    try {
      setUser(await api<AuthUser>("/auth/me", { token }));
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) signOut();
    }
  }, [token, signOut]);

  const value = useMemo(() => ({ user, token, loading, signIn, signOut, refresh }), [user, token, loading, signIn, signOut, refresh]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth, AuthProvider içinde kullanılmalı");
  return ctx;
}

export const isBusinessRole = (u: AuthUser | null) => u?.role === "BUSINESS_OWNER" || u?.role === "CASHIER";
