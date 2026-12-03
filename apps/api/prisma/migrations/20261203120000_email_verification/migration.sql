-- CreateEnum
CREATE TYPE "AuthChannel" AS ENUM ('SMS', 'EMAIL');

-- AlterEnum (PostgreSQL 12+: aynı işlemde kullanılmadığı sürece güvenli)
ALTER TYPE "AuthChallengePurpose" ADD VALUE 'REGISTER_EMAIL';
ALTER TYPE "AuthChallengePurpose" ADD VALUE 'ADD_EMAIL';

-- AlterTable: AuthChallenge.phone -> destination (veri korunur), kanal eklenir
DROP INDEX "AuthChallenge_phone_createdAt_idx";
ALTER TABLE "AuthChallenge" RENAME COLUMN "phone" TO "destination";
ALTER TABLE "AuthChallenge" ADD COLUMN "channel" "AuthChannel" NOT NULL DEFAULT 'SMS';
CREATE INDEX "AuthChallenge_destination_createdAt_idx" ON "AuthChallenge"("destination", "createdAt");

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "emailVerifiedAt" TIMESTAMP(3),
ADD COLUMN     "twoFactorChannel" "AuthChannel" NOT NULL DEFAULT 'SMS';

-- Geçiş: Apple/Google ile gelen kullanıcıların e-postası sağlayıcı tarafından doğrulanmıştır.
UPDATE "User" SET "emailVerifiedAt" = "createdAt" WHERE "email" IS NOT NULL AND ("appleSub" IS NOT NULL OR "googleSub" IS NOT NULL);
