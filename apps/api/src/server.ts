import Fastify, { type FastifyError } from "fastify";
import cors from "@fastify/cors";
import { env, demoEnabled } from "./env.js";
import { enableDemoClock } from "./lib/clock.js";
import { holdRoutes } from "./routes/holds.js";
import { demoRoutes } from "./routes/demo.js";
import { prisma } from "./db.js";
import { authPlugin } from "./auth.js";
import { authRoutes } from "./routes/auth.js";
import { businessRoutes } from "./routes/businesses.js";
import { donationRoutes } from "./routes/donations.js";
import { businessPanelRoutes } from "./routes/business-panel.js";
import { trackingRoutes } from "./routes/tracking.js";
import { publicRoutes } from "./routes/public.js";
import { corporateRoutes } from "./routes/corporate.js";
import { reservationRoutes } from "./routes/reservations.js";
import { engagementRoutes } from "./routes/engagement.js";
import { accountRoutes } from "./routes/account.js";
import { adminRoutes } from "./routes/admin.js";
import { uploadRoutes } from "./routes/uploads.js";

enableDemoClock(demoEnabled);

const app = Fastify({
  logger: {
    // Kişisel veriler loglara düşmesin (KVKK).
    redact: [
      "req.headers.authorization",
      "req.body.password",
      "req.body.tc",
      "req.body.code",
      "req.body.idToken",
      "req.body.phone",
      "req.body.owner.password",
      "req.body.email",
    ],
  },
});

await app.register(cors, { origin: env.CORS_ORIGINS.split(",").map((s) => s.trim()) });
await app.register(authPlugin);

// Gerçek sağlık kontrolü: veritabanına ulaşılabiliyor mu?
app.get("/health", async (_req, reply) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return { status: "ok" };
  } catch {
    return reply.code(503).send({ status: "db-unreachable" });
  }
});

await app.register(authRoutes);
await app.register(businessRoutes);
await app.register(donationRoutes);
await app.register(businessPanelRoutes);
await app.register(trackingRoutes);
await app.register(reservationRoutes);
await app.register(publicRoutes);
await app.register(corporateRoutes);
await app.register(holdRoutes);
await app.register(engagementRoutes);
await app.register(uploadRoutes);
await app.register(accountRoutes);
await app.register(adminRoutes);
await app.register(demoRoutes);

// Beklenmeyen hatalarda iç detay istemciye sızmaz; log'a tam yığın yazılır.
app.setErrorHandler<FastifyError>((err, req, reply) => {
  req.log.error({ err }, "beklenmeyen hata");
  const status = err.statusCode && err.statusCode < 500 ? err.statusCode : 500;
  reply.code(status).send({ error: status === 500 ? "Sunucu hatası" : err.message });
});

const close = async () => {
  await app.close();
  await prisma.$disconnect();
  process.exit(0);
};
process.on("SIGINT", close);
process.on("SIGTERM", close);

await app.listen({ port: env.PORT, host: "0.0.0.0" });
