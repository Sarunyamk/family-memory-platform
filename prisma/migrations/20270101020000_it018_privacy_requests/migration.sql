-- IT-018 increment 1: unified privacy request records (user self-service slice).
-- Additional family/admin intake and transition routes follow in later increments.

-- CreateEnum
CREATE TYPE "privacy_request_type" AS ENUM ('access_export', 'correction', 'deletion', 'hide', 'consent_withdraw', 'other');

-- CreateEnum
CREATE TYPE "privacy_request_requester_kind" AS ENUM ('user', 'member_without_user', 'contact');

-- CreateEnum
CREATE TYPE "privacy_request_channel" AS ENUM ('in_app_user', 'in_app_family', 'email', 'contact');

-- CreateEnum
CREATE TYPE "privacy_request_state" AS ENUM ('received', 'triage', 'awaiting_requester', 'in_progress', 'resolved', 'rejected', 'withdrawn');

-- CreateTable
CREATE TABLE "privacy_request" (
    "id" UUID NOT NULL,
    "type" "privacy_request_type" NOT NULL,
    "requesterKind" "privacy_request_requester_kind" NOT NULL,
    "requesterUserId" UUID,
    "subjectMemberId" UUID,
    "familyId" UUID,
    "submittedByUserId" UUID,
    "channel" "privacy_request_channel" NOT NULL,
    "targetRefs" JSONB NOT NULL,
    "summary" TEXT,
    "state" "privacy_request_state" NOT NULL DEFAULT 'received',
    "assignedRole" TEXT,
    "slaTargetAt" TIMESTAMPTZ(3),
    "slaPausedAt" TIMESTAMPTZ(3),
    "slaPauseUsed" BOOLEAN NOT NULL DEFAULT false,
    "firstResponseAt" TIMESTAMPTZ(3),
    "resolvedAt" TIMESTAMPTZ(3),
    "outcomeCode" TEXT,
    "outcomeSummary" TEXT,
    "openKey" TEXT,
    "requestRevision" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "privacy_request_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "privacy_request_openKey_key" ON "privacy_request"("openKey");
CREATE INDEX "privacy_request_requesterUserId_createdAt_idx" ON "privacy_request"("requesterUserId", "createdAt");
CREATE INDEX "privacy_request_familyId_state_idx" ON "privacy_request"("familyId", "state");
CREATE INDEX "privacy_request_subjectMemberId_idx" ON "privacy_request"("subjectMemberId");
CREATE INDEX "privacy_request_state_slaTargetAt_idx" ON "privacy_request"("state", "slaTargetAt");

-- AddForeignKey
ALTER TABLE "privacy_request" ADD CONSTRAINT "privacy_request_requesterUserId_fkey" FOREIGN KEY ("requesterUserId") REFERENCES "auth_user"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "privacy_request" ADD CONSTRAINT "privacy_request_subjectMemberId_fkey" FOREIGN KEY ("subjectMemberId") REFERENCES "member"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "privacy_request" ADD CONSTRAINT "privacy_request_familyId_fkey" FOREIGN KEY ("familyId") REFERENCES "family"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "privacy_request" ADD CONSTRAINT "privacy_request_submittedByUserId_fkey" FOREIGN KEY ("submittedByUserId") REFERENCES "auth_user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Domain checks
ALTER TABLE "privacy_request" ADD CONSTRAINT "privacy_request_revision_positive" CHECK ("requestRevision" >= 1);
ALTER TABLE "privacy_request" ADD CONSTRAINT "privacy_request_open_key_state" CHECK ((state IN ('received', 'triage', 'awaiting_requester', 'in_progress') AND "openKey" IS NOT NULL) OR (state IN ('resolved', 'rejected', 'withdrawn') AND "openKey" IS NULL));
