import { router, type Href } from 'expo-router';

import type { MfaChallengeResponse } from '@askida/shared';

import { api } from '@/lib/api';

export { isMfaChallenge, type MfaChallengeResponse, type SecurityInfo } from '@askida/shared';

export type MfaPurpose = 'REGISTER' | 'LOGIN' | 'DISABLE_2FA';

export const postJson = <T,>(path: string, body: unknown, token?: string | null) =>
  api<T>(path, { method: 'POST', body: JSON.stringify(body) }, token);

/** Doğrulama ekranına geçer. */
export function pushVerify(c: MfaChallengeResponse, purpose: MfaPurpose) {
  router.push({
    pathname: '/giris/dogrula',
    params: { challengeId: c.challengeId, phoneMasked: c.phoneMasked, purpose, ...(c.devCode ? { devCode: c.devCode } : {}) },
  } as unknown as Href);
}
