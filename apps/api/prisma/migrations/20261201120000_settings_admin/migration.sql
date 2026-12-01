-- AlterTable
ALTER TABLE "Business" ADD COLUMN     "approvedAt" TIMESTAMP(3),
ADD COLUMN     "rejectedReason" TEXT;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "storyConsentDefault" BOOLEAN NOT NULL DEFAULT false;


-- Mevcut yayındaki işletmeler onaylı sayılır.
UPDATE "Business" SET "approvedAt" = "createdAt" WHERE "active" = true;
