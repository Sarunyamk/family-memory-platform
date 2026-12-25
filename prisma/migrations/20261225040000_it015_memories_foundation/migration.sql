-- Memories foundation (IT-015 Slice 1): draft container metadata.
-- Working draft fields live on "memory"; published editions/scenes/likes/tags
-- arrive in later slices.

-- CreateEnum
CREATE TYPE "memory_status" AS ENUM ('draft', 'published', 'archived');

-- CreateEnum
CREATE TYPE "memory_category" AS ENUM ('family_activities', 'travel', 'special_occasions', 'daily_life', 'other');

-- CreateEnum
CREATE TYPE "memory_theme" AS ENUM ('photo_book', 'polaroid', 'simple');

-- CreateEnum
CREATE TYPE "memory_format" AS ENUM ('album', 'scene');

-- CreateEnum
CREATE TYPE "memory_audience_type" AS ENUM ('family', 'group');

-- CreateEnum
CREATE TYPE "event_date_precision" AS ENUM ('unknown', 'year', 'month', 'day');

-- CreateTable
CREATE TABLE "memory" (
    "id" UUID NOT NULL,
    "familyId" UUID NOT NULL,
    "creatorUserId" UUID NOT NULL,
    "title" TEXT,
    "description" TEXT,
    "eventPrecision" "event_date_precision" NOT NULL DEFAULT 'unknown',
    "eventYear" INTEGER,
    "eventMonth" INTEGER,
    "eventDay" INTEGER,
    "category" "memory_category" NOT NULL DEFAULT 'family_activities',
    "theme" "memory_theme" NOT NULL DEFAULT 'photo_book',
    "format" "memory_format" NOT NULL DEFAULT 'album',
    "audienceType" "memory_audience_type" NOT NULL DEFAULT 'family',
    "audienceGroupId" UUID,
    "coverMediaId" UUID,
    "status" "memory_status" NOT NULL DEFAULT 'draft',
    "draftRevision" INTEGER NOT NULL DEFAULT 1,
    "publishedRevision" INTEGER,
    "statusRevision" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "memory_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "memory_familyId_status_updatedAt_idx" ON "memory"("familyId", "status", "updatedAt");

-- CreateIndex
CREATE INDEX "memory_familyId_creatorUserId_idx" ON "memory"("familyId", "creatorUserId");

-- CreateIndex
CREATE INDEX "memory_audienceGroupId_idx" ON "memory"("audienceGroupId");

-- AddForeignKey
ALTER TABLE "memory" ADD CONSTRAINT "memory_familyId_fkey" FOREIGN KEY ("familyId") REFERENCES "family"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "memory" ADD CONSTRAINT "memory_creatorUserId_fkey" FOREIGN KEY ("creatorUserId") REFERENCES "auth_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "memory" ADD CONSTRAINT "memory_audienceGroupId_fkey" FOREIGN KEY ("audienceGroupId") REFERENCES "group"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "memory" ADD CONSTRAINT "memory_coverMediaId_fkey" FOREIGN KEY ("coverMediaId") REFERENCES "media"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Domain checks for IT-015 Memories
ALTER TABLE "memory" ADD CONSTRAINT "memory_event_date_check" CHECK (
  ("eventPrecision" = 'unknown' AND "eventYear" IS NULL AND "eventMonth" IS NULL AND "eventDay" IS NULL)
  OR ("eventPrecision" = 'year' AND "eventYear" BETWEEN 1 AND 9999 AND "eventMonth" IS NULL AND "eventDay" IS NULL)
  OR ("eventPrecision" = 'month' AND "eventYear" BETWEEN 1 AND 9999 AND "eventMonth" BETWEEN 1 AND 12 AND "eventDay" IS NULL)
  OR ("eventPrecision" = 'day' AND "eventYear" BETWEEN 1 AND 9999 AND "eventMonth" BETWEEN 1 AND 12 AND "eventDay" BETWEEN 1 AND 31)
);
ALTER TABLE "memory" ADD CONSTRAINT "memory_audience_check" CHECK (
  ("audienceType" = 'family' AND "audienceGroupId" IS NULL)
  OR ("audienceType" = 'group' AND "audienceGroupId" IS NOT NULL)
);
ALTER TABLE "memory" ADD CONSTRAINT "memory_revisions_check" CHECK (
  "draftRevision" >= 1
  AND "statusRevision" >= 1
  AND ("publishedRevision" IS NULL OR "publishedRevision" >= 1)
);
