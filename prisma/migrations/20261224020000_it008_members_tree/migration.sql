-- CreateEnum
CREATE TYPE "member_life_status" AS ENUM ('living', 'deceased', 'unknown');

-- CreateEnum
CREATE TYPE "relationship_kind" AS ENUM ('parent_child', 'partner');

-- CreateEnum
CREATE TYPE "relationship_subtype" AS ENUM ('biological', 'adoptive', 'step', 'foster', 'unknown', 'married', 'partnered', 'former');

-- CreateEnum
CREATE TYPE "profile_helper_status" AS ENUM ('active', 'suspended');

-- CreateTable
CREATE TABLE "member" (
    "id" UUID NOT NULL,
    "familyId" UUID NOT NULL,
    "nickname" TEXT NOT NULL,
    "alias" TEXT,
    "birthYear" INTEGER,
    "birthYearUnknown" BOOLEAN NOT NULL DEFAULT false,
    "deathYear" INTEGER,
    "lifeStatus" "member_life_status" NOT NULL DEFAULT 'unknown',
    "occupation" TEXT,
    "hobbies" TEXT,
    "catchphrase" TEXT,
    "likes" TEXT,
    "dislikes" TEXT,
    "bio" TEXT,
    "portraitMediaId" UUID,
    "cardImageMediaId" UUID,
    "ownerUserId" UUID,
    "custodianUserId" UUID,
    "createdByUserId" UUID,
    "profileRevision" INTEGER NOT NULL DEFAULT 1,
    "custodyRevision" INTEGER NOT NULL DEFAULT 1,
    "deletedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "member_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "profile_helper" (
    "id" UUID NOT NULL,
    "memberId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "status" "profile_helper_status" NOT NULL DEFAULT 'active',
    "confirmedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "profile_helper_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "relationship" (
    "id" UUID NOT NULL,
    "familyId" UUID NOT NULL,
    "kind" "relationship_kind" NOT NULL,
    "fromMemberId" UUID NOT NULL,
    "toMemberId" UUID NOT NULL,
    "subtype" "relationship_subtype" NOT NULL,
    "roleLabel" TEXT,
    "startedYear" INTEGER,
    "endedYear" INTEGER,
    "activeKey" TEXT,
    "deletedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "relationship_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "generation_state" (
    "memberId" UUID NOT NULL,
    "overrideValue" INTEGER,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "generation_state_pkey" PRIMARY KEY ("memberId")
);

-- CreateTable
CREATE TABLE "sibling_order" (
    "id" UUID NOT NULL,
    "familyId" UUID NOT NULL,
    "parentSetKey" TEXT NOT NULL,
    "orderedChildMemberIds" TEXT[],
    "revision" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "sibling_order_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tree_root" (
    "id" UUID NOT NULL,
    "familyId" UUID NOT NULL,
    "groupId" UUID,
    "scopeKey" TEXT NOT NULL,
    "rootMemberIds" TEXT[],
    "updatedByUserId" UUID,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "tree_root_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "member_familyId_deletedAt_idx" ON "member"("familyId", "deletedAt");

-- CreateIndex
CREATE INDEX "member_familyId_nickname_idx" ON "member"("familyId", "nickname");

-- CreateIndex
CREATE INDEX "member_custodianUserId_idx" ON "member"("custodianUserId");

-- CreateIndex
CREATE UNIQUE INDEX "member_familyId_ownerUserId_key" ON "member"("familyId", "ownerUserId");

-- CreateIndex
CREATE INDEX "profile_helper_userId_idx" ON "profile_helper"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "profile_helper_memberId_userId_key" ON "profile_helper"("memberId", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "relationship_activeKey_key" ON "relationship"("activeKey");

-- CreateIndex
CREATE INDEX "relationship_familyId_kind_idx" ON "relationship"("familyId", "kind");

-- CreateIndex
CREATE INDEX "relationship_familyId_deletedAt_idx" ON "relationship"("familyId", "deletedAt");

-- CreateIndex
CREATE INDEX "relationship_fromMemberId_idx" ON "relationship"("fromMemberId");

-- CreateIndex
CREATE INDEX "relationship_toMemberId_idx" ON "relationship"("toMemberId");

-- CreateIndex
CREATE UNIQUE INDEX "sibling_order_familyId_parentSetKey_key" ON "sibling_order"("familyId", "parentSetKey");

-- CreateIndex
CREATE UNIQUE INDEX "tree_root_scopeKey_key" ON "tree_root"("scopeKey");

-- CreateIndex
CREATE INDEX "tree_root_familyId_idx" ON "tree_root"("familyId");

-- CreateIndex
CREATE INDEX "tree_root_groupId_idx" ON "tree_root"("groupId");

-- Existing invitations with an unknown memberId are detached before enforcing the FK.
UPDATE "auth_invitation" SET "memberId" = NULL WHERE "memberId" IS NOT NULL AND NOT EXISTS (SELECT 1 FROM "member" m WHERE m."id" = "auth_invitation"."memberId");

-- AddForeignKey
ALTER TABLE "auth_invitation" ADD CONSTRAINT "auth_invitation_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "member"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "member" ADD CONSTRAINT "member_familyId_fkey" FOREIGN KEY ("familyId") REFERENCES "family"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "member" ADD CONSTRAINT "member_portraitMediaId_fkey" FOREIGN KEY ("portraitMediaId") REFERENCES "media"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "member" ADD CONSTRAINT "member_cardImageMediaId_fkey" FOREIGN KEY ("cardImageMediaId") REFERENCES "media"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "member" ADD CONSTRAINT "member_ownerUserId_fkey" FOREIGN KEY ("ownerUserId") REFERENCES "auth_user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "member" ADD CONSTRAINT "member_custodianUserId_fkey" FOREIGN KEY ("custodianUserId") REFERENCES "auth_user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "member" ADD CONSTRAINT "member_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "auth_user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "profile_helper" ADD CONSTRAINT "profile_helper_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "member"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "profile_helper" ADD CONSTRAINT "profile_helper_userId_fkey" FOREIGN KEY ("userId") REFERENCES "auth_user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "relationship" ADD CONSTRAINT "relationship_familyId_fkey" FOREIGN KEY ("familyId") REFERENCES "family"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "relationship" ADD CONSTRAINT "relationship_fromMemberId_fkey" FOREIGN KEY ("fromMemberId") REFERENCES "member"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "relationship" ADD CONSTRAINT "relationship_toMemberId_fkey" FOREIGN KEY ("toMemberId") REFERENCES "member"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "generation_state" ADD CONSTRAINT "generation_state_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "member"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sibling_order" ADD CONSTRAINT "sibling_order_familyId_fkey" FOREIGN KEY ("familyId") REFERENCES "family"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tree_root" ADD CONSTRAINT "tree_root_familyId_fkey" FOREIGN KEY ("familyId") REFERENCES "family"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tree_root" ADD CONSTRAINT "tree_root_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "group"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tree_root" ADD CONSTRAINT "tree_root_updatedByUserId_fkey" FOREIGN KEY ("updatedByUserId") REFERENCES "auth_user"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- Domain checks for IT-008 members, profile helpers, relationships, generation, sibling order, tree roots
ALTER TABLE "member" ADD CONSTRAINT "member_birth_year_state_check" CHECK (
  ("birthYear" IS NULL AND "birthYearUnknown" = true)
  OR ("birthYear" IS NOT NULL AND "birthYearUnknown" = false AND "birthYear" BETWEEN 1 AND 9999)
);
ALTER TABLE "member" ADD CONSTRAINT "member_death_year_check" CHECK ("deathYear" IS NULL OR "deathYear" BETWEEN 1 AND 9999);
ALTER TABLE "member" ADD CONSTRAINT "member_years_order_check" CHECK ("deathYear" IS NULL OR "birthYear" IS NULL OR "deathYear" >= "birthYear");
ALTER TABLE "member" ADD CONSTRAINT "member_revisions_positive_check" CHECK ("profileRevision" >= 1 AND "custodyRevision" >= 1);
ALTER TABLE "member" ADD CONSTRAINT "member_deleted_at_present_check" CHECK ("deletedAt" IS NULL OR "deletedAt" >= "createdAt");
ALTER TABLE "generation_state" ADD CONSTRAINT "generation_state_override_positive_check" CHECK ("overrideValue" IS NULL OR "overrideValue" >= 1);
ALTER TABLE "relationship" ADD CONSTRAINT "relationship_no_self_check" CHECK ("fromMemberId" <> "toMemberId");
ALTER TABLE "relationship" ADD CONSTRAINT "relationship_subtype_kind_check" CHECK (
  ("kind" = 'parent_child' AND "subtype" IN ('biological', 'adoptive', 'step', 'foster', 'unknown') AND "startedYear" IS NULL AND "endedYear" IS NULL)
  OR ("kind" = 'partner' AND "subtype" IN ('married', 'partnered', 'former') AND "fromMemberId"::text < "toMemberId"::text AND ("startedYear" IS NULL OR "startedYear" BETWEEN 1 AND 9999) AND ("endedYear" IS NULL OR "endedYear" BETWEEN 1 AND 9999) AND ("startedYear" IS NULL OR "endedYear" IS NULL OR "endedYear" >= "startedYear"))
);
ALTER TABLE "relationship" ADD CONSTRAINT "relationship_active_key_state_check" CHECK (
  ("deletedAt" IS NULL AND "activeKey" IS NOT NULL) OR ("deletedAt" IS NOT NULL AND "activeKey" IS NULL)
);
ALTER TABLE "sibling_order" ADD CONSTRAINT "sibling_order_children_non_empty_check" CHECK (cardinality("orderedChildMemberIds") >= 1 AND "revision" >= 1);
ALTER TABLE "tree_root" ADD CONSTRAINT "tree_root_members_check" CHECK (cardinality("rootMemberIds") BETWEEN 1 AND 2);
ALTER TABLE "tree_root" ADD CONSTRAINT "tree_root_scope_check" CHECK (
  ("scopeKey" = 'family' AND "groupId" IS NULL)
  OR ("groupId" IS NOT NULL AND "scopeKey" = 'group:' || "groupId"::text)
);
