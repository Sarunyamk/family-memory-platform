-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "platform_role" AS ENUM ('platform_super_admin');

-- CreateEnum
CREATE TYPE "account_status" AS ENUM ('active', 'inactive');

-- CreateEnum
CREATE TYPE "family_role" AS ENUM ('family_owner', 'family_editor', 'family_viewer');

-- CreateEnum
CREATE TYPE "group_role" AS ENUM ('group_owner', 'group_editor', 'group_viewer');

-- CreateEnum
CREATE TYPE "capability" AS ENUM ('graph.manage', 'tree.root.manage', 'group.manage', 'board.manage_all', 'quota.manage', 'export.family', 'audit.read');

-- CreateEnum
CREATE TYPE "capability_scope" AS ENUM ('family', 'group');

-- CreateEnum
CREATE TYPE "override_effect" AS ENUM ('allow', 'deny');

-- CreateEnum
CREATE TYPE "invitation_status" AS ENUM ('pending', 'accepted', 'declined', 'revoked', 'expired');

-- CreateEnum
CREATE TYPE "grant_status" AS ENUM ('active', 'consumed', 'revoked');

-- CreateEnum
CREATE TYPE "audit_outcome" AS ENUM ('success', 'denied', 'failed');

-- CreateEnum
CREATE TYPE "idempotency_state" AS ENUM ('processing', 'completed');

-- CreateEnum
CREATE TYPE "deletion_kind" AS ENUM ('soft_delete', 'restore', 'purge', 'permanent_delete');

-- CreateTable
CREATE TABLE "auth_user" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "emailVerified" BOOLEAN NOT NULL DEFAULT false,
    "image" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    "username" TEXT,
    "displayUsername" TEXT,
    "status" "account_status" NOT NULL DEFAULT 'active',
    "platformRole" "platform_role",
    "accountRevision" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "auth_user_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "auth_session" (
    "id" UUID NOT NULL,
    "expiresAt" TIMESTAMPTZ(3) NOT NULL,
    "token" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "userId" UUID NOT NULL,

    CONSTRAINT "auth_session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "auth_session_policy" (
    "sessionId" UUID NOT NULL,
    "rememberDevice" BOOLEAN NOT NULL,
    "absoluteExpiresAt" TIMESTAMPTZ(3) NOT NULL,
    "idleExpiresAt" TIMESTAMPTZ(3) NOT NULL,
    "lastActivityAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "auth_session_policy_pkey" PRIMARY KEY ("sessionId")
);

-- CreateTable
CREATE TABLE "auth_account" (
    "id" UUID NOT NULL,
    "accountId" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "userId" UUID NOT NULL,
    "accessToken" TEXT,
    "refreshToken" TEXT,
    "idToken" TEXT,
    "accessTokenExpiresAt" TIMESTAMPTZ(3),
    "refreshTokenExpiresAt" TIMESTAMPTZ(3),
    "scope" TEXT,
    "password" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "auth_account_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "auth_verification" (
    "id" UUID NOT NULL,
    "identifier" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "expiresAt" TIMESTAMPTZ(3) NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "auth_verification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "auth_rate_limit" (
    "id" UUID NOT NULL,
    "key" TEXT NOT NULL,
    "count" INTEGER NOT NULL,
    "lastRequest" BIGINT NOT NULL,

    CONSTRAINT "auth_rate_limit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "auth_recovery_code" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "codeHash" TEXT NOT NULL,
    "batchId" UUID NOT NULL,
    "usedAt" TIMESTAMPTZ(3),
    "revokedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "auth_recovery_code_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "auth_invitation" (
    "id" UUID NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "activationCodeHash" TEXT NOT NULL,
    "familyId" UUID NOT NULL,
    "memberId" UUID,
    "targetUserId" UUID,
    "roles" "family_role"[] DEFAULT ARRAY[]::"family_role"[],
    "status" "invitation_status" NOT NULL DEFAULT 'pending',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "expiresAt" TIMESTAMPTZ(3) NOT NULL,
    "consumedAt" TIMESTAMPTZ(3),
    "revokedAt" TIMESTAMPTZ(3),
    "createdByUserId" UUID NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "auth_invitation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "family" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "timezone" TEXT NOT NULL DEFAULT 'Asia/Bangkok',
    "settingsRevision" INTEGER NOT NULL DEFAULT 1,
    "authorizationRevision" INTEGER NOT NULL DEFAULT 1,
    "treeRevision" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "family_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "group" (
    "id" UUID NOT NULL,
    "familyId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "group_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "membership" (
    "id" UUID NOT NULL,
    "familyId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "roles" "family_role"[] DEFAULT ARRAY[]::"family_role"[],
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "membership_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "group_membership" (
    "id" UUID NOT NULL,
    "groupId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "roles" "group_role"[] DEFAULT ARRAY[]::"group_role"[],
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "group_membership_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "capability_override" (
    "id" UUID NOT NULL,
    "familyId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "capability" "capability" NOT NULL,
    "scope" "capability_scope" NOT NULL,
    "scopeKey" TEXT NOT NULL,
    "groupId" UUID,
    "effect" "override_effect" NOT NULL,
    "reason" TEXT,
    "updatedByUserId" UUID NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "capability_override_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "creation_grant" (
    "id" UUID NOT NULL,
    "issuedByUserId" UUID NOT NULL,
    "issuedToUserId" UUID,
    "familyId" UUID,
    "status" "grant_status" NOT NULL DEFAULT 'active',
    "consumedAt" TIMESTAMPTZ(3),
    "revokedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "creation_grant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_event" (
    "audit_event_id" UUID NOT NULL,
    "occurredAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "action" TEXT NOT NULL,
    "actorUserId" UUID,
    "actorRoleSummary" TEXT,
    "familyId" UUID,
    "groupId" UUID,
    "targetType" TEXT NOT NULL,
    "targetId" TEXT NOT NULL,
    "outcome" "audit_outcome" NOT NULL,
    "reason" TEXT,
    "requestId" TEXT NOT NULL,
    "changeSummary" JSONB,

    CONSTRAINT "audit_event_pkey" PRIMARY KEY ("audit_event_id")
);

-- CreateTable
CREATE TABLE "idempotency_record" (
    "id" UUID NOT NULL,
    "keyHash" TEXT NOT NULL,
    "actorScope" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "requestHash" TEXT NOT NULL,
    "state" "idempotency_state" NOT NULL DEFAULT 'processing',
    "leaseUntil" TIMESTAMPTZ(3),
    "resultStatus" INTEGER,
    "resultResourceId" TEXT,
    "resultRevision" INTEGER,
    "errorCode" TEXT,
    "resultJson" JSONB,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    "expiresAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "idempotency_record_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "deletion_ledger" (
    "id" UUID NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "familyId" UUID,
    "actorUserId" UUID,
    "kind" "deletion_kind" NOT NULL,
    "occurredAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "requestId" TEXT,
    "metadata" JSONB,

    CONSTRAINT "deletion_ledger_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "auth_user_email_key" ON "auth_user"("email");

-- CreateIndex
CREATE UNIQUE INDEX "auth_user_username_key" ON "auth_user"("username");

-- CreateIndex
CREATE UNIQUE INDEX "auth_session_token_key" ON "auth_session"("token");

-- CreateIndex
CREATE INDEX "auth_session_userId_idx" ON "auth_session"("userId");

-- CreateIndex
CREATE INDEX "auth_account_userId_idx" ON "auth_account"("userId");

-- CreateIndex
CREATE INDEX "auth_verification_identifier_idx" ON "auth_verification"("identifier");

-- CreateIndex
CREATE UNIQUE INDEX "auth_rate_limit_key_key" ON "auth_rate_limit"("key");

-- CreateIndex
CREATE INDEX "auth_recovery_code_userId_batchId_idx" ON "auth_recovery_code"("userId", "batchId");

-- CreateIndex
CREATE UNIQUE INDEX "auth_invitation_tokenHash_key" ON "auth_invitation"("tokenHash");

-- CreateIndex
CREATE INDEX "auth_invitation_familyId_status_idx" ON "auth_invitation"("familyId", "status");

-- CreateIndex
CREATE INDEX "auth_invitation_targetUserId_idx" ON "auth_invitation"("targetUserId");

-- CreateIndex
CREATE INDEX "group_familyId_idx" ON "group"("familyId");

-- CreateIndex
CREATE INDEX "membership_userId_idx" ON "membership"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "membership_familyId_userId_key" ON "membership"("familyId", "userId");

-- CreateIndex
CREATE INDEX "group_membership_userId_idx" ON "group_membership"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "group_membership_groupId_userId_key" ON "group_membership"("groupId", "userId");

-- CreateIndex
CREATE INDEX "capability_override_familyId_idx" ON "capability_override"("familyId");

-- CreateIndex
CREATE INDEX "capability_override_groupId_idx" ON "capability_override"("groupId");

-- CreateIndex
CREATE UNIQUE INDEX "capability_override_familyId_userId_capability_scopeKey_key" ON "capability_override"("familyId", "userId", "capability", "scopeKey");

-- CreateIndex
CREATE INDEX "creation_grant_issuedToUserId_status_idx" ON "creation_grant"("issuedToUserId", "status");

-- CreateIndex
CREATE INDEX "audit_event_familyId_occurredAt_idx" ON "audit_event"("familyId", "occurredAt");

-- CreateIndex
CREATE INDEX "audit_event_occurredAt_idx" ON "audit_event"("occurredAt");

-- CreateIndex
CREATE INDEX "audit_event_targetType_targetId_idx" ON "audit_event"("targetType", "targetId");

-- CreateIndex
CREATE INDEX "idempotency_record_expiresAt_idx" ON "idempotency_record"("expiresAt");

-- CreateIndex
CREATE INDEX "idempotency_record_state_leaseUntil_idx" ON "idempotency_record"("state", "leaseUntil");

-- CreateIndex
CREATE UNIQUE INDEX "idempotency_record_actorScope_action_keyHash_key" ON "idempotency_record"("actorScope", "action", "keyHash");

-- CreateIndex
CREATE INDEX "deletion_ledger_entityType_entityId_occurredAt_idx" ON "deletion_ledger"("entityType", "entityId", "occurredAt");

-- CreateIndex
CREATE INDEX "deletion_ledger_familyId_occurredAt_idx" ON "deletion_ledger"("familyId", "occurredAt");

-- AddForeignKey
ALTER TABLE "auth_session" ADD CONSTRAINT "auth_session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "auth_user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "auth_session_policy" ADD CONSTRAINT "auth_session_policy_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "auth_session"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "auth_account" ADD CONSTRAINT "auth_account_userId_fkey" FOREIGN KEY ("userId") REFERENCES "auth_user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "auth_recovery_code" ADD CONSTRAINT "auth_recovery_code_userId_fkey" FOREIGN KEY ("userId") REFERENCES "auth_user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "auth_invitation" ADD CONSTRAINT "auth_invitation_familyId_fkey" FOREIGN KEY ("familyId") REFERENCES "family"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "auth_invitation" ADD CONSTRAINT "auth_invitation_targetUserId_fkey" FOREIGN KEY ("targetUserId") REFERENCES "auth_user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "auth_invitation" ADD CONSTRAINT "auth_invitation_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "auth_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "group" ADD CONSTRAINT "group_familyId_fkey" FOREIGN KEY ("familyId") REFERENCES "family"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "membership" ADD CONSTRAINT "membership_familyId_fkey" FOREIGN KEY ("familyId") REFERENCES "family"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "membership" ADD CONSTRAINT "membership_userId_fkey" FOREIGN KEY ("userId") REFERENCES "auth_user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "group_membership" ADD CONSTRAINT "group_membership_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "group"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "group_membership" ADD CONSTRAINT "group_membership_userId_fkey" FOREIGN KEY ("userId") REFERENCES "auth_user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "capability_override" ADD CONSTRAINT "capability_override_familyId_fkey" FOREIGN KEY ("familyId") REFERENCES "family"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "capability_override" ADD CONSTRAINT "capability_override_userId_fkey" FOREIGN KEY ("userId") REFERENCES "auth_user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "capability_override" ADD CONSTRAINT "capability_override_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "group"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "capability_override" ADD CONSTRAINT "capability_override_updatedByUserId_fkey" FOREIGN KEY ("updatedByUserId") REFERENCES "auth_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creation_grant" ADD CONSTRAINT "creation_grant_issuedByUserId_fkey" FOREIGN KEY ("issuedByUserId") REFERENCES "auth_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creation_grant" ADD CONSTRAINT "creation_grant_issuedToUserId_fkey" FOREIGN KEY ("issuedToUserId") REFERENCES "auth_user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creation_grant" ADD CONSTRAINT "creation_grant_familyId_fkey" FOREIGN KEY ("familyId") REFERENCES "family"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Enforce S5 scope invariants that Prisma schema cannot express.
ALTER TABLE "capability_override"
  ADD CONSTRAINT "capability_override_scope_check" CHECK (
    ("scope" = 'family' AND "groupId" IS NULL AND "scopeKey" = 'family')
    OR ("scope" = 'group' AND "groupId" IS NOT NULL AND "scopeKey" = "groupId"::text)
  );

ALTER TABLE "membership"
  ADD CONSTRAINT "membership_roles_non_empty" CHECK (cardinality("roles") > 0);

ALTER TABLE "group_membership"
  ADD CONSTRAINT "group_membership_roles_non_empty" CHECK (cardinality("roles") > 0);

-- S6/S11: audit_event and deletion_ledger are append-only.
CREATE OR REPLACE FUNCTION "prevent_append_only_mutation"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION '% is append-only', TG_TABLE_NAME USING ERRCODE = '55000';
END;
$$;

CREATE TRIGGER "audit_event_append_only"
  BEFORE UPDATE OR DELETE ON "audit_event"
  FOR EACH ROW EXECUTE FUNCTION "prevent_append_only_mutation"();

CREATE TRIGGER "deletion_ledger_append_only"
  BEFORE UPDATE OR DELETE ON "deletion_ledger"
  FOR EACH ROW EXECUTE FUNCTION "prevent_append_only_mutation"();
