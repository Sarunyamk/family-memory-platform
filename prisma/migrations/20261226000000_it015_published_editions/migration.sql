-- Memories published edition + lifecycle state (IT-015 Slice 4).

-- AlterTable: archive provenance for unarchive and draft-only archive visibility
ALTER TABLE "memory" ADD COLUMN "archivedFromStatus" "memory_status";
ALTER TABLE "memory" ADD COLUMN "archivedAt" TIMESTAMPTZ(3);

-- CreateTable
CREATE TABLE "memory_published_edition" (
    "id" UUID NOT NULL,
    "memoryId" UUID NOT NULL,
    "publishedRevision" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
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
    "tagMemberIds" TEXT[] NOT NULL,
    "publishedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "memory_published_edition_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "memory_published_scene" (
    "id" UUID NOT NULL,
    "editionId" UUID NOT NULL,
    "position" INTEGER NOT NULL,
    "mediaId" UUID NOT NULL,
    "text" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "memory_published_scene_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "memory_published_edition_memoryId_key" ON "memory_published_edition"("memoryId");

-- CreateIndex
CREATE INDEX "memory_published_edition_audienceType_audienceGroupId_idx" ON "memory_published_edition"("audienceType", "audienceGroupId");

-- CreateIndex
CREATE INDEX "memory_published_edition_publishedAt_idx" ON "memory_published_edition"("publishedAt");

-- CreateIndex
CREATE INDEX "memory_published_scene_editionId_position_idx" ON "memory_published_scene"("editionId", "position");

-- CreateIndex
CREATE INDEX "memory_published_scene_mediaId_idx" ON "memory_published_scene"("mediaId");

-- AddForeignKey
ALTER TABLE "memory_published_edition" ADD CONSTRAINT "memory_published_edition_memoryId_fkey" FOREIGN KEY ("memoryId") REFERENCES "memory"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "memory_published_edition" ADD CONSTRAINT "memory_published_edition_audienceGroupId_fkey" FOREIGN KEY ("audienceGroupId") REFERENCES "group"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "memory_published_edition" ADD CONSTRAINT "memory_published_edition_coverMediaId_fkey" FOREIGN KEY ("coverMediaId") REFERENCES "media"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "memory_published_scene" ADD CONSTRAINT "memory_published_scene_editionId_fkey" FOREIGN KEY ("editionId") REFERENCES "memory_published_edition"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "memory_published_scene" ADD CONSTRAINT "memory_published_scene_mediaId_fkey" FOREIGN KEY ("mediaId") REFERENCES "media"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Domain checks for IT-015 published edition/lifecycle
ALTER TABLE "memory" ADD CONSTRAINT "memory_archive_state_check" CHECK (
  ("status" = 'archived' AND "archivedFromStatus" IS NOT NULL AND "archivedAt" IS NOT NULL)
  OR ("status" <> 'archived' AND "archivedFromStatus" IS NULL AND "archivedAt" IS NULL)
);
ALTER TABLE "memory_published_edition" ADD CONSTRAINT "memory_published_edition_revision_check" CHECK ("publishedRevision" >= 1);
ALTER TABLE "memory_published_edition" ADD CONSTRAINT "memory_published_edition_title_check" CHECK (char_length("title") BETWEEN 1 AND 120);
ALTER TABLE "memory_published_edition" ADD CONSTRAINT "memory_published_edition_event_date_check" CHECK (
  ("eventPrecision" = 'unknown' AND "eventYear" IS NULL AND "eventMonth" IS NULL AND "eventDay" IS NULL)
  OR ("eventPrecision" = 'year' AND "eventYear" BETWEEN 1 AND 9999 AND "eventMonth" IS NULL AND "eventDay" IS NULL)
  OR ("eventPrecision" = 'month' AND "eventYear" BETWEEN 1 AND 9999 AND "eventMonth" BETWEEN 1 AND 12 AND "eventDay" IS NULL)
  OR ("eventPrecision" = 'day' AND "eventYear" BETWEEN 1 AND 9999 AND "eventMonth" BETWEEN 1 AND 12 AND "eventDay" BETWEEN 1 AND 31)
);
ALTER TABLE "memory_published_edition" ADD CONSTRAINT "memory_published_edition_audience_check" CHECK (
  ("audienceType" = 'family' AND "audienceGroupId" IS NULL)
  OR ("audienceType" = 'group' AND "audienceGroupId" IS NOT NULL)
);
ALTER TABLE "memory_published_scene" ADD CONSTRAINT "memory_published_scene_position_check" CHECK ("position" >= 0);
ALTER TABLE "memory_published_scene" ADD CONSTRAINT "memory_published_scene_text_check" CHECK (
  "text" IS NULL OR ("text" <> '' AND char_length("text") <= 500)
);
