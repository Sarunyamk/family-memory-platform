-- IT-017 increment 1: export jobs (user self-service export slice).

-- CreateEnum
CREATE TYPE "export_kind" AS ENUM ('user', 'family', 'tree_pdf');

-- CreateEnum
CREATE TYPE "export_format" AS ENUM ('zip', 'pdf');

-- CreateEnum
CREATE TYPE "export_status" AS ENUM ('pending', 'processing', 'ready', 'failed', 'expired');

-- CreateTable
CREATE TABLE "export_job" (
    "id" UUID NOT NULL,
    "actorUserId" UUID NOT NULL,
    "familyId" UUID,
    "kind" "export_kind" NOT NULL,
    "format" "export_format" NOT NULL,
    "options" JSONB,
    "status" "export_status" NOT NULL DEFAULT 'pending',
    "artifactKey" TEXT,
    "artifactBytes" BIGINT,
    "artifactSha256" VARCHAR(64),
    "sourceDigest" VARCHAR(64),
    "expiresAt" TIMESTAMPTZ(3) NOT NULL,
    "invalidatedAt" TIMESTAMPTZ(3),
    "invalidationReason" TEXT,
    "errorCode" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "export_job_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "export_job_artifactKey_key" ON "export_job"("artifactKey");
CREATE INDEX "export_job_actorUserId_createdAt_idx" ON "export_job"("actorUserId", "createdAt");
CREATE INDEX "export_job_status_expiresAt_idx" ON "export_job"("status", "expiresAt");

-- One active export slot per User across all kinds (S10 active = pending/processing/ready).
CREATE UNIQUE INDEX "export_job_active_actor_key"
    ON "export_job"("actorUserId")
    WHERE "status" IN ('pending', 'processing', 'ready');

-- AddForeignKey
ALTER TABLE "export_job" ADD CONSTRAINT "export_job_actorUserId_fkey" FOREIGN KEY ("actorUserId") REFERENCES "auth_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "export_job" ADD CONSTRAINT "export_job_familyId_fkey" FOREIGN KEY ("familyId") REFERENCES "family"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Domain checks
ALTER TABLE "export_job" ADD CONSTRAINT "export_job_artifact_bytes_nonnegative" CHECK ("artifactBytes" IS NULL OR "artifactBytes" >= 0);
