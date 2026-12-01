import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';

import { api, errorMessage } from '@/lib/api';

/**
 * Ekran her odaklandığında `path`'i çeker. `loading`: ilk yanıt henüz gelmedi.
 * `reload()` elle tazelemek için (ör. bir işlemden sonra).
 */
export function useApiData<T>(path: string | null, token: string | null) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  useFocusEffect(
    useCallback(() => {
      if (!path || !token) return;
      let alive = true;
      api<T>(path, {}, token)
        .then((d) => {
          if (!alive) return;
          setData(d);
          setError(null);
        })
        .catch((e) => alive && setError(errorMessage(e, 'Yüklenemedi')));
      return () => {
        alive = false;
      };
      // tick: reload() çağrılınca yeniden çekmek için.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [path, token, tick]),
  );

  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { data, error, loading: data === null && error === null, reload };
}
