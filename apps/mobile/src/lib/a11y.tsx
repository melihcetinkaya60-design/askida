import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import * as SecureStore from 'expo-secure-store';

import { Brand } from '@/constants/theme';

const KEY = 'askida.a11y';

export type A11ySettings = { largeText: boolean; highContrast: boolean; simpleMode: boolean };

type A11yState = A11ySettings & {
  /** Metin boyutu çarpanı (Büyük yazı açıkken 1.25). */
  scale: number;
  ink: string;
  muted: string;
  border: string;
  setSetting: <K extends keyof A11ySettings>(key: K, value: A11ySettings[K]) => void;
};

const DEFAULTS: A11ySettings = { largeText: false, highContrast: false, simpleMode: false };

function derive(s: A11ySettings) {
  return {
    scale: s.largeText ? 1.25 : 1,
    ink: s.highContrast ? '#000000' : Brand.ink,
    muted: s.highContrast ? '#2B2620' : Brand.muted,
    border: s.highContrast ? '#555555' : '#eee',
  };
}

const A11yContext = createContext<A11yState>({ ...DEFAULTS, ...derive(DEFAULTS), setSetting: () => {} });

async function save(s: A11ySettings) {
  try {
    await SecureStore.setItemAsync(KEY, JSON.stringify(s));
  } catch {
    // Depo yoksa ayar yalnızca bu açılışta geçerli kalır.
  }
}

export function AccessibilityProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<A11ySettings>(DEFAULTS);

  useEffect(() => {
    let alive = true;
    SecureStore.getItemAsync(KEY)
      .then((raw) => {
        if (!alive || !raw) return;
        const p = JSON.parse(raw) as Partial<A11ySettings>;
        setSettings({
          largeText: p.largeText === true,
          highContrast: p.highContrast === true,
          simpleMode: p.simpleMode === true,
        });
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const setSetting = useCallback<A11yState['setSetting']>((key, value) => {
    setSettings((prev) => {
      const next = { ...prev, [key]: value };
      void save(next);
      return next;
    });
  }, []);

  const value = useMemo<A11yState>(() => ({ ...settings, ...derive(settings), setSetting }), [settings, setSetting]);
  return <A11yContext.Provider value={value}>{children}</A11yContext.Provider>;
}

export function useA11y(): A11yState {
  return useContext(A11yContext);
}
