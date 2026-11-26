import "dotenv/config";
import { z } from "zod";

const schema = z.object({
  DATABASE_URL: z.string().url(),
  PORT: z.coerce.number().default(4000),
  JWT_SECRET: z.string().min(16, "JWT_SECRET en az 16 karakter olmalı"),
  TC_HASH_SECRET: z.string().min(16, "TC_HASH_SECRET en az 16 karakter olmalı"),
  CORS_ORIGINS: z.string().default("http://localhost:3000"),
  NODE_ENV: z.string().default("development"),
  SMS_PROVIDER: z.enum(["mock"]).default("mock"),
  SOCIAL_AUTH_MODE: z.enum(["mock"]).default("mock"),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  console.error("Eksik/hatalı ortam değişkenleri. apps/api/.env.example dosyasını .env olarak kopyalayın.");
  console.error(parsed.error.flatten().fieldErrors);
  process.exit(1);
}
export const env = parsed.data;

if (env.NODE_ENV === "production" && (env.SMS_PROVIDER === "mock" || env.SOCIAL_AUTH_MODE === "mock")) {
  console.error("NODE_ENV=production iken SMS_PROVIDER ve SOCIAL_AUTH_MODE 'mock' olamaz. Gerçek sağlayıcıları yapılandırın.");
  process.exit(1);
}
