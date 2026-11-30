import { useEffect, useState } from 'react';
import * as SecureStore from 'expo-secure-store';
import { router } from 'expo-router';

const KEY = 'askida.onboarded.v2';

export async function markOnboarded(): Promise<void> {
  try {
    await SecureStore.setItemAsync(KEY, '1');
  } catch {
    // Depo yoksa yalnızca bu açılışta tekrar göstermeyiz.
  }
}

/** Karşılamayı yeniden göstermek için "görüldü" işaretini siler. */
export async function resetOnboarding(): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(KEY);
  } catch {
    // silinemediyse yine de karşılamaya gidilir
  }
}

async function wasOnboarded(): Promise<boolean> {
  try {
    return (await SecureStore.getItemAsync(KEY)) === '1';
  } catch {
    return true; // okunamıyorsa kullanıcıyı karşılamaya hapsetme
  }
}

/** İlk açılışta karşılama ekranına yönlendirir. `ready` karar verilene kadar false. */
export function useOnboardingGate(): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let alive = true;
    wasOnboarded().then((seen) => {
      if (!alive) return;
      if (seen) setReady(true);
      else router.replace('/karsilama' as never);
    });
    return () => {
      alive = false;
    };
  }, []);
  return ready;
}
