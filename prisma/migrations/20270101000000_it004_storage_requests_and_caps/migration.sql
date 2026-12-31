-- Default Family storage cap (500,000,000 bytes = 500 MB decimal).
UPDATE "storage_pool" SET "ceilingBytes" = 500000000 WHERE "ceilingBytes" IS NULL;
ALTER TABLE "storage_pool" ALTER COLUMN "ceilingBytes" SET DEFAULT 500000000;
ALTER TABLE "storage_pool" ALTER COLUMN "ceilingBytes" SET NOT NULL;
ALTER TABLE "storage_pool" DROP CONSTRAINT "storage_pool_bytes_nonnegative";
ALTER TABLE "storage_pool" ADD CONSTRAINT "storage_pool_bytes_nonnegative" CHECK ("usedBytes" >= 0 AND "reservedBytes" >= 0 AND "pendingCleanupBytes" >= 0 AND "ceilingBytes" >= 0);

-- CreateTable
CREATE TABLE "storage_request" (
    "id" UUID NOT NULL,
    "familyId" UUID NOT NULL,
    "requesterUserId" UUID NOT NULL,
    "requestedBytes" BIGINT NOT NULL,
    "reason" TEXT,
    "status" "quota_request_status" NOT NULL DEFAULT 'pending',
    "grantedBytes" BIGINT,
    "decidedByUserId" UUID,
    "decidedAt" TIMESTAMPTZ(3),
    "decisionReason" TEXT,
    "closedAt" TIMESTAMPTZ(3),
    "openKey" TEXT,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "storage_request_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "storage_request_openKey_key" ON "storage_request"("openKey");
CREATE INDEX "storage_request_familyId_status_idx" ON "storage_request"("familyId", "status");
CREATE INDEX "storage_request_familyId_createdAt_idx" ON "storage_request"("familyId", "createdAt");

-- AddForeignKey
ALTER TABLE "storage_request" ADD CONSTRAINT "storage_request_familyId_fkey" FOREIGN KEY ("familyId") REFERENCES "family"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "storage_request" ADD CONSTRAINT "storage_request_requesterUserId_fkey" FOREIGN KEY ("requesterUserId") REFERENCES "auth_user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "storage_request" ADD CONSTRAINT "storage_request_decidedByUserId_fkey" FOREIGN KEY ("decidedByUserId") REFERENCES "auth_user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Domain checks for storage requests
ALTER TABLE "storage_request" ADD CONSTRAINT "storage_request_bytes_nonnegative" CHECK ("requestedBytes" >= 0 AND ("grantedBytes" IS NULL OR "grantedBytes" >= 0));
ALTER TABLE "storage_request" ADD CONSTRAINT "storage_request_open_key_state" CHECK ((status = 'pending' AND "openKey" IS NOT NULL) OR (status <> 'pending' AND "openKey" IS NULL));
ALTER TABLE "storage_request" ADD CONSTRAINT "storage_request_closed_state" CHECK ((status = 'pending' AND "closedAt" IS NULL) OR (status <> 'pending' AND "closedAt" IS NOT NULL));
ALTER TABLE "storage_request" ADD CONSTRAINT "storage_request_granted_state" CHECK ((status IN ('approved', 'received') AND "grantedBytes" IS NOT NULL) OR (status NOT IN ('approved', 'received') AND "grantedBytes" IS NULL));
