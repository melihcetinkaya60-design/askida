import type { Prisma, PrismaClient } from "@prisma/client";
import {
  DEFAULT_NOTIFICATION_PREFS,
  notificationPrefsSchema,
  type NotificationPrefKey,
  type NotificationPrefs,
  type NotificationType,
} from "@askida/shared";
import { now } from "./clock.js";
import { istanbulDay } from "./story.js";

/** Bildirim türünün tercih anahtarı (POOL_* üçü de "POOL"). */
export function prefKeyOf(type: Exclude<NotificationType, "BUSINESS_REVIEW">): NotificationPrefKey {
  if (type === "POOL_TRANSFER" || type === "POOL_IN" || type === "POOL_OUT") return "POOL";
  return type;
}

/** Kayıtlı JSON'u tercihlere çevirir; eksik/bozuk alanlar varsayılana düşer. */
export function normalizePrefs(raw: unknown): NotificationPrefs {
  const d = DEFAULT_NOTIFICATION_PREFS;
  const full = notificationPrefsSchema.safeParse(raw);
  if (full.success) return full.data;
  const r = (raw && typeof raw === "object" ? raw : {}) as Partial<NotificationPrefs>;
  const merged = {
    types: { ...d.types, ...(r.types && typeof r.types === "object" ? r.types : {}) },
    quietHours: { ...d.quietHours, ...(r.quietHours && typeof r.quietHours === "object" ? r.quietHours : {}) },
    dailyDigest: typeof r.dailyDigest === "boolean" ? r.dailyDigest : d.dailyDigest,
  };
  const again = notificationPrefsSchema.safeParse(merged);
  return again.success ? again.data : { ...d, types: { ...d.types }, quietHours: { ...d.quietHours } };
}

export type NotifyInput = {
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  data?: Prisma.InputJsonValue;
};

export type DigestRow = { id: string; count: number };

export function digestTexts(count: number): { title: string; body: string } {
  return {
    title: `Bugün ${count} askın ulaştı`,
    body: count === 1 ? "Bugün bıraktığın 1 askı bir kişiye ulaştı." : `Bugün bıraktığın ${count} askı ulaştı.`,
  };
}

export type NotifyPlan =
  | { kind: "skip" }
  | { kind: "create"; data: Prisma.NotificationUncheckedCreateInput }
  | { kind: "merge"; id: string; count: number; title: string; body: string };

/**
 * Saf karar: tercihe göre hiç oluşturma, tek bildirim oluşturma ya da günlük özete birleştirme.
 * `existingDigest` aynı gün için kullanıcının mevcut özet bildirimidir (varsa).
 */
export function planNotification(
  prefs: NotificationPrefs,
  input: NotifyInput,
  day: string,
  existingDigest: DigestRow | null,
): NotifyPlan {
  // BUSINESS_REVIEW sistem bildirimidir: kullanıcı tercihlerinden bağımsız her zaman iletilir.
  if (input.type !== "BUSINESS_REVIEW" && !prefs.types[prefKeyOf(input.type)]) return { kind: "skip" };
  if (prefs.dailyDigest && input.type === "DONATION_USED") {
    if (existingDigest) {
      const count = existingDigest.count + 1;
      return { kind: "merge", id: existingDigest.id, count, ...digestTexts(count) };
    }
    const t = digestTexts(1);
    return {
      kind: "create",
      data: { userId: input.userId, type: "DONATION_USED", ...t, data: { digest: true, day, count: 1 } },
    };
  }
  return {
    kind: "create",
    data: { userId: input.userId, type: input.type, title: input.title, body: input.body, ...(input.data !== undefined && { data: input.data }) },
  };
}

type Db = Pick<PrismaClient, "user" | "notification">;

/** Tüm bildirim yazımlarının tek giriş noktası (tercihler + günlük özet birleştirme). */
export async function notifyUser(db: Db, input: NotifyInput, at: Date = now()): Promise<"created" | "merged" | "skipped"> {
  const u = await db.user.findUnique({ where: { id: input.userId }, select: { notificationPrefs: true } });
  if (!u) return "skipped";
  const prefs = normalizePrefs(u.notificationPrefs);
  const day = istanbulDay(at);
  let digest: DigestRow | null = null;
  if (prefs.dailyDigest && input.type === "DONATION_USED" && prefs.types.DONATION_USED) {
    const row = await db.notification.findFirst({
      where: {
        userId: input.userId,
        type: "DONATION_USED",
        AND: [{ data: { path: ["digest"], equals: true } }, { data: { path: ["day"], equals: day } }],
      },
      orderBy: { createdAt: "desc" },
      select: { id: true, data: true },
    });
    if (row) digest = { id: row.id, count: Number((row.data as { count?: number } | null)?.count ?? 1) };
  }
  const plan = planNotification(prefs, input, day, digest);
  if (plan.kind === "skip") return "skipped";
  if (plan.kind === "create") {
    await db.notification.create({ data: plan.data });
    return "created";
  }
  await db.notification.update({
    where: { id: plan.id },
    data: { title: plan.title, body: plan.body, readAt: null, data: { digest: true, day, count: plan.count } },
  });
  return "merged";
}

export async function notifyMany(db: Db, inputs: NotifyInput[], at: Date = now()): Promise<void> {
  for (const i of inputs) await notifyUser(db, i, at);
}
