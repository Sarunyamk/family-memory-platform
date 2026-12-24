-- CreateEnum
CREATE TYPE "quota_feature" AS ENUM ('boards', 'memories', 'capsules');

-- CreateEnum
CREATE TYPE "quota_request_status" AS ENUM ('pending', 'approved', 'rejected', 'cancelled', 'received');

-- CreateEnum
CREATE TYPE "storage_reservation_kind" AS ENUM ('media_upload', 'export_artifact');

-- CreateEnum
CREATE TYPE "storage_reservation_state" AS ENUM ('active', 'pending_cleanup', 'released');

-- CreateTable
CREATE TABLE "quota" (
    "id" UUID NOT NULL,
    "familyId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "feature" "quota_feature" NOT NULL,
    "ceiling" INTEGER NOT NULL DEFAULT 5,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "quota_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "quota_request" (
    "id" UUID NOT NULL,
    "familyId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "feature" "quota_feature" NOT NULL,
    "requestedCeiling" INTEGER NOT NULL,
    "reason" TEXT,
    "status" "quota_request_status" NOT NULL DEFAULT 'pending',
    "grantedCeiling" INTEGER,
    "decidedByUserId" UUID,
    "decidedAt" TIMESTAMPTZ(3),
    "decisionReason" TEXT,
    "closedAt" TIMESTAMPTZ(3),
    "openKey" TEXT,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "quota_request_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "storage_pool" (
    "familyId" UUID NOT NULL,
    "ceilingBytes" BIGINT,
    "usedBytes" BIGINT NOT NULL DEFAULT 0,
    "reservedBytes" BIGINT NOT NULL DEFAULT 0,
    "pendingCleanupBytes" BIGINT NOT NULL DEFAULT 0,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "storage_pool_pkey" PRIMARY KEY ("familyId")
);

-- CreateTable
CREATE TABLE "storage_reservation" (
    "id" UUID NOT NULL,
    "familyId" UUID NOT NULL,
    "kind" "storage_reservation_kind" NOT NULL,
    "refId" UUID NOT NULL,
    "state" "storage_reservation_state" NOT NULL DEFAULT 'active',
    "bytes" BIGINT NOT NULL DEFAULT 0,
    "expiresAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "storage_reservation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "quota_familyId_userId_idx" ON "quota"("familyId", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "quota_familyId_userId_feature_key" ON "quota"("familyId", "userId", "feature");

-- CreateIndex
CREATE UNIQUE INDEX "quota_request_openKey_key" ON "quota_request"("openKey");

-- CreateIndex
CREATE INDEX "quota_request_familyId_userId_feature_idx" ON "quota_request"("familyId", "userId", "feature");

-- CreateIndex
CREATE INDEX "quota_request_familyId_status_idx" ON "quota_request"("familyId", "status");

-- CreateIndex
CREATE INDEX "storage_reservation_familyId_state_idx" ON "storage_reservation"("familyId", "state");

-- CreateIndex
CREATE INDEX "storage_reservation_expiresAt_idx" ON "storage_reservation"("expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "storage_reservation_kind_refId_key" ON "storage_reservation"("kind", "refId");

-- AddForeignKey
ALTER TABLE "quota" ADD CONSTRAINT "quota_familyId_fkey" FOREIGN KEY ("familyId") REFERENCES "family"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quota" ADD CONSTRAINT "quota_userId_fkey" FOREIGN KEY ("userId") REFERENCES "auth_user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quota_request" ADD CONSTRAINT "quota_request_familyId_fkey" FOREIGN KEY ("familyId") REFERENCES "family"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quota_request" ADD CONSTRAINT "quota_request_userId_fkey" FOREIGN KEY ("userId") REFERENCES "auth_user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quota_request" ADD CONSTRAINT "quota_request_decidedByUserId_fkey" FOREIGN KEY ("decidedByUserId") REFERENCES "auth_user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "storage_pool" ADD CONSTRAINT "storage_pool_familyId_fkey" FOREIGN KEY ("familyId") REFERENCES "family"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "storage_reservation" ADD CONSTRAINT "storage_reservation_familyId_fkey" FOREIGN KEY ("familyId") REFERENCES "family"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Domain checks for quotas/storage accounting
ALTER TABLE "quota" ADD CONSTRAINT "quota_ceiling_nonnegative" CHECK ("ceiling" >= 0);
ALTER TABLE "quota_request" ADD CONSTRAINT "quota_request_ceilings_nonnegative" CHECK ("requestedCeiling" >= 0 AND ("grantedCeiling" IS NULL OR "grantedCeiling" >= 0));
ALTER TABLE "quota_request" ADD CONSTRAINT "quota_request_open_key_state" CHECK ((status = 'pending' AND "openKey" IS NOT NULL) OR (status <> 'pending' AND "openKey" IS NULL));
ALTER TABLE "storage_pool" ADD CONSTRAINT "storage_pool_bytes_nonnegative" CHECK ("usedBytes" >= 0 AND "reservedBytes" >= 0 AND "pendingCleanupBytes" >= 0 AND ("ceilingBytes" IS NULL OR "ceilingBytes" >= 0));
ALTER TABLE "storage_reservation" ADD CONSTRAINT "storage_reservation_bytes_nonnegative" CHECK ("bytes" >= 0 AND (state <> 'released' OR "bytes" = 0));
