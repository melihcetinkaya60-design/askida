import type { FastifyInstance } from "fastify";
import {
  demoClockSchema,
  demoLoginSchema,
  type DemoClock,
  type DemoLoginResponse,
  type DemoRoleKey,
  type DemoRolesResponse,
} from "@askida/shared";
import { prisma } from "../db.js";
import { demoEnabled } from "../env.js";
import { buildAuthResponse } from "./auth.js";
import { AYSE_CODE, DEMO_ROLES, demoEmail } from "../lib/demo-accounts.js";
import { demoClockEnabled, getDemoOffsetMinutes, now, setDemoOffsetMinutes } from "../lib/clock.js";

/** Demo kapalıyken (DEMO_MODE yok ya da production) tüm /demo/* uçları 404 döner. */
export async function demoRoutes(app: FastifyInstance) {
  app.addHook("onRequest", async (_req, reply) => {
    if (!demoEnabled) return reply.code(404).send({ error: "Bulunamadı" });
  });

  app.get("/demo/roles", async () => {
    const res: DemoRolesResponse = { roles: DEMO_ROLES };
    return res;
  });

  app.post("/demo/login", async (req, reply) => {
    const body = demoLoginSchema.safeParse(req.body);
    if (!body.success) return reply.code(400).send({ error: "Geçersiz rol" });
    const key: DemoRoleKey = body.data.role;
    if (key === "ayse") {
      const ben = await prisma.beneficiary.findUnique({ where: { code: AYSE_CODE }, select: { code: true } });
      if (!ben) return reply.code(404).send({ error: "Demo verisi yok; önce `pnpm --filter @askida/api seed:demo` çalıştırın" });
      const res: DemoLoginResponse = { token: null, user: null, beneficiaryCode: ben.code };
      return res;
    }
    const user = await prisma.user.findUnique({ where: { email: demoEmail(key) } });
    if (!user) return reply.code(404).send({ error: "Demo verisi yok; önce `pnpm --filter @askida/api seed:demo` çalıştırın" });
    const auth = await buildAuthResponse(app, user);
    const res: DemoLoginResponse = { token: auth.token, user: auth.user };
    return res;
  });

  const clock = (): DemoClock => ({ offsetMinutes: getDemoOffsetMinutes(), now: now().toISOString() });
  app.get("/demo/clock", async () => clock());
  app.post("/demo/clock", async (req, reply) => {
    const body = demoClockSchema.safeParse(req.body);
    if (!body.success) return reply.code(400).send({ error: "Geçersiz ofset (0 - 10080 dakika)" });
    if (!demoClockEnabled()) return reply.code(404).send({ error: "Bulunamadı" });
    setDemoOffsetMinutes(body.data.offsetMinutes);
    return clock();
  });
}
