import { router, type Href } from 'expo-router';

import type { MfaChallengeResponse } from '@askida/shared';

import { api } from '@/lib/api';

export { isMfaChallenge, type MfaChallengeResponse, type SecurityInfo } from '@askida/shared';

export type MfaPurpose = 'REGISTER' | 'LOGIN' | 'DISABLE_2FA' | 'ADD_EMAIL';
export type MfaChannel = 'SMS' | 'EMAIL';
export type MfaStep = 'PHONE' | 'EMAIL' | 'LOGIN';

/** Paylaşılan tipe e-posta alanları eklenene kadar da derlenmesi için gevşek ek alanlar. */
export type ChallengeExtras = {
  channel?: MfaChannel;
  destinationMasked?: string;
  step?: MfaStep;
  phoneMasked?: string;
};
export type MfaChallenge = Omit<MfaChallengeResponse, 'phoneMasked'> & ChallengeExtras;

export const postJson = <T,>(path: string, body: unknown, token?: string | null) =>
  api<T>(path, { method: 'POST', body: JSON.stringify(body) }, token);

/** Ekran parametreleri (hepsi string). */
export function challengeParams(c: MfaChallenge, purpose: MfaPurpose) {
  const channel: MfaChannel = c.channel ?? 'SMS';
  return {
    challengeId: c.challengeId,
    destination: c.destinationMasked ?? c.phoneMasked ?? '',
    channel,
    step: c.step ?? (channel === 'EMAIL' ? 'EMAIL' : purpose === 'LOGIN' ? 'LOGIN' : 'PHONE'),
    purpose,
    devCode: c.devCode ?? '',
  };
}

/** Doğrulama ekranına geçer. */
export function pushVerify(c: MfaChallenge, purpose: MfaPurpose) {
  router.push({ pathname: '/giris/dogrula', params: challengeParams(c, purpose) } as unknown as Href);
}

/** Aynı ekranda yeni challenge'a geçer (yığın büyümez). */
export function replaceVerifyParams(c: MfaChallenge, purpose: MfaPurpose) {
  router.setParams(challengeParams(c, purpose));
}
