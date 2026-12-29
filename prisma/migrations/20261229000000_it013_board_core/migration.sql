-- Memory Boards core (IT-013A): board metadata/theme/sheet layout/lifecycle.
-- Objects/reactions arrive in IT-013B via new tables with FK to "board".

-- CreateEnum
CREATE TYPE "board_theme" AS ENUM ('memory', 'good_day', 'travel');

-- CreateEnum
CREATE TYPE "board_status" AS ENUM ('active', 'archived');

-- CreateTable
CREATE TABLE "board" (
    "id" UUID NOT NULL,
    "familyId" UUID NOT NULL,
    "creatorUserId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "theme" "board_theme" NOT NULL DEFAULT 'memory',
    "sheetX" INTEGER NOT NULL DEFAULT 0,
    "sheetY" INTEGER NOT NULL DEFAULT 0,
    "sheetWidth" INTEGER NOT NULL DEFAULT 960,
    "sheetHeight" INTEGER NOT NULL DEFAULT 640,
    "boardRevision" INTEGER NOT NULL DEFAULT 1,
    "spaceRevision" INTEGER NOT NULL DEFAULT 1,
    "status" "board_status" NOT NULL DEFAULT 'active',
    "archivedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "board_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "board_familyId_createdAt_idx" ON "board"("familyId", "createdAt");

-- CreateIndex
CREATE INDEX "board_familyId_status_idx" ON "board"("familyId", "status");

-- CreateIndex
CREATE INDEX "board_creatorUserId_idx" ON "board"("creatorUserId");

-- AddForeignKey
ALTER TABLE "board" ADD CONSTRAINT "board_familyId_fkey" FOREIGN KEY ("familyId") REFERENCES "family"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "board" ADD CONSTRAINT "board_creatorUserId_fkey" FOREIGN KEY ("creatorUserId") REFERENCES "auth_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Domain checks for IT-013A boards
ALTER TABLE "board" ADD CONSTRAINT "board_revisions_check" CHECK (
  "boardRevision" >= 1 AND "spaceRevision" >= 1
);
ALTER TABLE "board" ADD CONSTRAINT "board_archive_state_check" CHECK (
  ("status" = 'archived' AND "archivedAt" IS NOT NULL)
  OR ("status" = 'active' AND "archivedAt" IS NULL)
);
ALTER TABLE "board" ADD CONSTRAINT "board_sheet_bounds_check" CHECK (
  "sheetX" BETWEEN -100000 AND 100000
  AND "sheetY" BETWEEN -100000 AND 100000
  AND "sheetWidth" BETWEEN 320 AND 4096
  AND "sheetHeight" BETWEEN 240 AND 4096
);
