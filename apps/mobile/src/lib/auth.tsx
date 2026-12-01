import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import * as SecureStore from 'expo-secure-store';
import type { AuthResponse, AuthUser } from '@askida/shared';

import { api, ApiError } from '@/lib/api';

const TOKEN_KEY = 'askida.token';

/** Giriş/çıkış anında tam ekran gösterilen kısa animasyonlu geçiş (bkz. components/transition-overlay.tsx). */
export type AuthTransition = { kind: 'welcome'; name: string; role: string } | { kind: 'goodbye' } | null;

type AuthState = {
  transition: AuthTransition;
  clearTransition: () => void;
  user: AuthUser | null;
  token: string | null;
  /** Açılışta kayıtlı oturum denetlenirken true. */
  loading: boolean;
  signIn: (resp: AuthResponse) => Promise<void>;
  /** `silent`: geçiş animasyonu göstermeden çıkış (ör. geçersiz jeton). */
  signOut: (opts?: { silent?: boolean }) => Promise<void>;
  refresh: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

async function saveToken(t: string | null) {
  try {
    if (t) await SecureStore.setItemAsync(TOKEN_KEY, t);
    else await SecureStore.deleteItemAsync(TOKEN_KEY);
  } catch {
    // Güvenli depo kullanılamıyorsa oturum yalnızca bellekte kalır.
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [transition, setTransition] = useState<AuthTransition>(null);
  const clearTransition = useCallback(() => setTransition(null), []);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const saved = await SecureStore.getItemAsync(TOKEN_KEY);
        if (!saved) return;
        try {
          const me = await api<AuthUser>('/auth/me', {}, saved);
          if (!alive) return;
          setToken(saved);
          setUser(me);
        } catch (e) {
          // Yalnızca geçersiz jetonda temizle; ağ hatasında jeton saklı kalır.
          if (e instanceof ApiError && e.status === 401) await saveToken(null);
        }
      } catch {
        // okunamadı → çıkış yapılmış say
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const signIn = useCallback(async (resp: AuthResponse) => {
    await saveToken(resp.token);
    setToken(resp.token);
    setUser(resp.user);
    setTransition({ kind: 'welcome', name: resp.user.name, role: resp.user.role });
  }, []);

  const signOut = useCallback(async (opts?: { silent?: boolean }) => {
    await saveToken(null);
    setToken(null);
    setUser(null);
    if (!opts?.silent) setTransition({ kind: 'goodbye' });
  }, []);

  const refresh = useCallback(async () => {
    if (!token) return;
    try {
      setUser(await api<AuthUser>('/auth/me', {}, token));
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) await signOut({ silent: true });
    }
  }, [token, signOut]);

  const value = useMemo(
    () => ({ user, token, loading, transition, clearTransition, signIn, signOut, refresh }),
    [user, token, loading, transition, clearTransition, signIn, signOut, refresh],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth, AuthProvider içinde kullanılmalı');
  return ctx;
}
