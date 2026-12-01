import { normalizePrefs } from "./notify.js";
import type { UserExport } from "@askida/shared";

const iso = (d: Date | null) => (d ? d.toISOString() : null);

type ExportInput = {
  exportedAt: Date;
  user: {
    id: string; name: string; email: string | null; phone: string | null; role: UserExport["profile"]["role"];
    createdAt: Date; storyConsentDefault: boolean; notificationPrefs: unknown;
  };
  donations: {
    id: string; createdAt: Date; paidAt: Date | null; units: number; amountKurus: number; commissionKurus: number;
    status: "PENDING" | "PAID" | "FAILED"; remainingUnits: number; poolConsent: boolean; storyConsent: boolean;
    business: { name: string; district: string };
    _count: { redemptions: number };
  }[];
  reservations: {
    id: string; createdAt: Date; quantity: number; amountKurus: number; status: UserExport["reservations"][number]["status"];
    pickedUpAt: Date | null; listing: { title: string }; business: { name: string };
  }[];
  notifications: { id: string; type: UserExport["notifications"][number]["type"]; title: string; body: string; readAt: Date | null; createdAt: Date }[];
  badges: { key: string; earnedAt: Date }[];
  certificates: { code: string; displayName: string; totalUnits: number; usedUnits: number; districts: string[]; issuedAt: Date; revokedAt: Date | null }[];
};

/**
 * KVKK dışa aktarım: yalnızca alan beyaz listesiyle kopyalanır. Başka kullanıcı, ihtiyaç sahibi,
 * T.C. no, vergi no, ödeme referansı ya da şifre özeti asla çıktıya girmez (girdide olsa bile).
 */
export function buildUserExport(i: ExportInput): UserExport {
  return {
    exportedAt: i.exportedAt.toISOString(),
    profile: {
      id: i.user.id,
      name: i.user.name,
      email: i.user.email,
      phone: i.user.phone,
      role: i.user.role,
      createdAt: i.user.createdAt.toISOString(),
      storyConsentDefault: i.user.storyConsentDefault,
      notificationPrefs: normalizePrefs(i.user.notificationPrefs),
    },
    donations: i.donations.map((d) => ({
      id: d.id,
      createdAt: d.createdAt.toISOString(),
      paidAt: iso(d.paidAt),
      businessName: d.business.name,
      district: d.business.district,
      units: d.units,
      amountKurus: d.amountKurus,
      commissionKurus: d.commissionKurus,
      status: d.status,
      usedUnits: d._count.redemptions,
      remainingUnits: d.remainingUnits,
      poolConsent: d.poolConsent,
      storyConsent: d.storyConsent,
    })),
    reservations: i.reservations.map((r) => ({
      id: r.id,
      createdAt: r.createdAt.toISOString(),
      businessName: r.business.name,
      listingTitle: r.listing.title,
      quantity: r.quantity,
      amountKurus: r.amountKurus,
      status: r.status,
      pickedUpAt: iso(r.pickedUpAt),
    })),
    notifications: i.notifications.map((n) => ({
      id: n.id, type: n.type, title: n.title, body: n.body, readAt: iso(n.readAt), createdAt: n.createdAt.toISOString(),
    })),
    badges: i.badges.map((b) => ({ key: b.key, earnedAt: b.earnedAt.toISOString() })),
    certificates: i.certificates.map((c) => ({
      code: c.code, displayName: c.displayName, totalUnits: c.totalUnits, usedUnits: c.usedUnits,
      districts: c.districts, issuedAt: c.issuedAt.toISOString(), revoked: c.revokedAt !== null,
    })),
  };
}
