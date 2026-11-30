-- CreateEnum
CREATE TYPE "BusinessKind" AS ENUM ('LOKANTA', 'CORBACI', 'FIRIN', 'KAFE', 'PIDECI', 'BUFE', 'GIYIM', 'COCUK_GIYIM', 'AYAKKABI');

-- CreateEnum
CREATE TYPE "HoldStatus" AS ENUM ('ACTIVE', 'USED', 'EXPIRED', 'CANCELLED');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "Role" ADD VALUE 'BENEFICIARY';
ALTER TYPE "Role" ADD VALUE 'CORPORATE';

-- AlterTable
ALTER TABLE "Business" ADD COLUMN     "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "kind" "BusinessKind" NOT NULL DEFAULT 'LOKANTA';

-- AlterTable
ALTER TABLE "Listing" ADD COLUMN     "cancelReason" TEXT,
ADD COLUMN     "cancelledAt" TIMESTAMP(3),
ADD COLUMN     "dietTags" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "sizeInfo" TEXT;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "beneficiaryId" TEXT;

-- CreateTable
CREATE TABLE "Hold" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "beneficiaryId" TEXT NOT NULL,
    "businessId" TEXT NOT NULL,
    "listingId" TEXT,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "status" "HoldStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Hold_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Hold_beneficiaryId_status_idx" ON "Hold"("beneficiaryId", "status");

-- CreateIndex
CREATE INDEX "Hold_businessId_status_expiresAt_idx" ON "Hold"("businessId", "status", "expiresAt");

-- CreateIndex
CREATE INDEX "Hold_businessId_code_idx" ON "Hold"("businessId", "code");

-- CreateIndex
CREATE UNIQUE INDEX "User_beneficiaryId_key" ON "User"("beneficiaryId");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_beneficiaryId_fkey" FOREIGN KEY ("beneficiaryId") REFERENCES "Beneficiary"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Hold" ADD CONSTRAINT "Hold_beneficiaryId_fkey" FOREIGN KEY ("beneficiaryId") REFERENCES "Beneficiary"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Hold" ADD CONSTRAINT "Hold_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Hold" ADD CONSTRAINT "Hold_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Listing"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- Mevcut giyim işletmeleri varsayılan LOKANTA yerine GIYIM olsun.
UPDATE "Business" SET "kind" = 'GIYIM' WHERE "category" = 'CLOTHING';
