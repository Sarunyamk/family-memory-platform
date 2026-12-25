-- Memories draft scenes (IT-015 Slice 2).
-- Each scene references one ready/processing Media item plus optional text;
-- positions are kept contiguous by the service and reordered transactionally.

-- CreateTable
CREATE TABLE "memory_scene" (
    "id" UUID NOT NULL,
    "memoryId" UUID NOT NULL,
    "position" INTEGER NOT NULL,
    "mediaId" UUID NOT NULL,
    "text" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "memory_scene_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "memory_scene_memoryId_position_idx" ON "memory_scene"("memoryId", "position");

-- CreateIndex
CREATE INDEX "memory_scene_mediaId_idx" ON "memory_scene"("mediaId");

-- AddForeignKey
ALTER TABLE "memory_scene" ADD CONSTRAINT "memory_scene_memoryId_fkey" FOREIGN KEY ("memoryId") REFERENCES "memory"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "memory_scene" ADD CONSTRAINT "memory_scene_mediaId_fkey" FOREIGN KEY ("mediaId") REFERENCES "media"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Domain checks for IT-015 draft scenes
ALTER TABLE "memory_scene" ADD CONSTRAINT "memory_scene_position_check" CHECK ("position" >= 0);
ALTER TABLE "memory_scene" ADD CONSTRAINT "memory_scene_text_check" CHECK (
  "text" IS NULL OR ("text" <> '' AND char_length("text") <= 500)
);
