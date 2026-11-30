import type { FastifyInstance } from "fastify";
import {
  notificationPrefsSchema,
  type Badge,
  type NeighborhoodGoal,
  type NotificationPrefs,
} from "@askida/shared";
import { prisma } from "../db.js";
import { now } from "../lib/clock.js";
import { evaluateBadges, loadBadgeStats, syncBadges } from "../lib/badges.js";
import { normalizePrefs } from "../lib/notify.js";
import { startOfMonthIstanbul, startOfNextMonthIstanbul } from "../lib/geo.js";

/** Bildirim tercihleri, rozetler ve mahalle hedefleri. */
export async function engagementRoutes(app: FastifyInstance) {
  app.get("/me/notification-prefs", { preHandler: app.authenticate }, async (req) => {
    const u = await prisma.user.findUniqueOrThrow({ where: { id: req.user.sub }, select: { notificationPrefs: true } });
    const prefs: NotificationPrefs = normalizePrefs(u.notificationPrefs);
    return prefs;
  });

  app.put("/me/notification-prefs", { preHandler: app.authenticate }, async (req, reply) => {
    const body = notificationPrefsSchema.safeParse(req.body);
    if (!body.success) return reply.code(400).send({ error: "Geçersiz bildirim ayarları", details: body.error.flatten() });
    await prisma.user.update({ where: { id: req.user.sub }, data: { notificationPrefs: body.data } });
    const prefs: NotificationPrefs = body.data;
    return prefs;
  });

  app.get("/me/badges", { preHandler: app.authenticate }, async (req) => {
    const userId = req.user.sub;
    // Eski/seed verisinden kazanılmış rozetler sessizce kaydedilir (bildirim yalnızca olay anında üretilir).
    await syncBadges(userId, { notify: false });
    const [stats, rows] = await Promise.all([loadBadgeStats(userId), prisma.userBadge.findMany({ where: { userId } })]);
    const badges: Badge[] = evaluateBadges(stats, new Map(rows.map((r) => [r.key, r.earnedAt])));
    return badges;
  });

  // Herkese açık mahalle hedefleri (bu ay). Sıralama tablosu yoktur.
  app.get("/public/goals", async () => {
    const at = now();
    const month = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" }).format(at).slice(0, 7);
    const goals = await prisma.goal.findMany({ where: { month }, orderBy: { district: "asc" } });
    const from = startOfMonthIstanbul(at, month);
    const counts = await Promise.all(
      goals.map((g) => prisma.redemption.count({ where: { createdAt: { gte: from }, business: { district: g.district } } })),
    );
    const endsAt = startOfNextMonthIstanbul(month).toISOString();
    const items: NeighborhoodGoal[] = goals.map((g, i) => ({
      id: g.id,
      district: g.district,
      title: g.title,
      target: g.target,
      current: counts[i]!,
      unit: "porsiyon",
      endsAt,
    }));
    return items;
  });
}
