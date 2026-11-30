/**
 * docs/ozellikler/mobil-demo-spec.md bölüm 1–2 sözleşmesi: tipler artık @askida/shared'den gelir,
 * bu dosya mobilde kısa adlarla kullanmak için yeniden dışa aktarır.
 */
import type { AuthUser, BusinessSummary, ListingSummary, QuotaResponse } from '@askida/shared';

export { BUSINESS_KINDS, DIET_TAGS } from '@askida/shared';
export type {
  BusinessKind,
  BusinessStatus,
  DemoClock,
  DemoLoginResponse,
  DemoRoleInfo,
  DemoRoleKey,
  DietTag,
  Hold,
  HoldStatus,
  ImpactSummary,
} from '@askida/shared';

export type ListingX = ListingSummary;
/** `opensAt`: API henüz vermiyor; verirse tükenen kartta "Yarın 07:00'de tekrar" gösterilir. */
export type BusinessX = BusinessSummary & { opensAt?: string | null };
export type Quota = QuotaResponse;

/** BENEFICIARY shared Role birliğinde var. */
export const isBeneficiary = (u: AuthUser | null) => u?.role === 'BENEFICIARY';
