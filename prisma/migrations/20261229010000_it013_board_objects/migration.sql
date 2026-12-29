-- Memory Board objects and reactions (IT-013B).
-- Objects reference Media/Member without copying source content; reactions
-- are personal per-account state and cascade with their target object.

-- CreateEnum
CREATE TYPE "board_object_type" AS ENUM ('image', 'text', 'sticky', 'member_tag', 'sticker');

-- CreateEnum
CREATE TYPE "board_reaction" AS ENUM ('like', 'dislike');

-- CreateTable
CREATE TABLE "board_object" (
    "id" UUID NOT NULL,
    "boardId" UUID NOT NULL,
    "creatorUserId" UUID NOT NULL,
    "type" "board_object_type" NOT NULL,
    "x" DOUBLE PRECISION NOT NULL,
    "y" DOUBLE PRECISION NOT NULL,
    "width" DOUBLE PRECISION NOT NULL,
    "height" DOUBLE PRECISION NOT NULL,
    "rotation" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "layer" INTEGER NOT NULL,
    "locked" BOOLEAN NOT NULL DEFAULT false,
    "payload" JSONB NOT NULL,
    "mediaId" UUID,
    "memberId" UUID,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "board_object_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "board_object_reaction" (
    "id" UUID NOT NULL,
    "objectId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "reaction" "board_reaction" NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "board_object_reaction_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "board_object_boardId_layer_createdAt_idx" ON "board_object"("boardId", "layer", "createdAt");

-- CreateIndex
CREATE INDEX "board_object_boardId_createdAt_idx" ON "board_object"("boardId", "createdAt");

-- CreateIndex
CREATE INDEX "board_object_creatorUserId_idx" ON "board_object"("creatorUserId");

-- CreateIndex
CREATE INDEX "board_object_mediaId_idx" ON "board_object"("mediaId");

-- CreateIndex
CREATE INDEX "board_object_memberId_idx" ON "board_object"("memberId");

-- CreateIndex
CREATE UNIQUE INDEX "board_object_reaction_objectId_userId_key" ON "board_object_reaction"("objectId", "userId");

-- CreateIndex
CREATE INDEX "board_object_reaction_userId_idx" ON "board_object_reaction"("userId");

-- AddForeignKey
ALTER TABLE "board_object" ADD CONSTRAINT "board_object_boardId_fkey" FOREIGN KEY ("boardId") REFERENCES "board"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "board_object" ADD CONSTRAINT "board_object_creatorUserId_fkey" FOREIGN KEY ("creatorUserId") REFERENCES "auth_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "board_object" ADD CONSTRAINT "board_object_mediaId_fkey" FOREIGN KEY ("mediaId") REFERENCES "media"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "board_object" ADD CONSTRAINT "board_object_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "member"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "board_object_reaction" ADD CONSTRAINT "board_object_reaction_objectId_fkey" FOREIGN KEY ("objectId") REFERENCES "board_object"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "board_object_reaction" ADD CONSTRAINT "board_object_reaction_userId_fkey" FOREIGN KEY ("userId") REFERENCES "auth_user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Domain checks for IT-013B board objects
ALTER TABLE "board_object" ADD CONSTRAINT "board_object_revision_check" CHECK ("revision" >= 1);
ALTER TABLE "board_object" ADD CONSTRAINT "board_object_transform_check" CHECK (
  "x" BETWEEN -100000 AND 100000
  AND "y" BETWEEN -100000 AND 100000
  AND "width" BETWEEN 16 AND 4096
  AND "height" BETWEEN 16 AND 4096
  AND "rotation" BETWEEN -360 AND 360
  AND "layer" BETWEEN -2000000000 AND 2000000000
);
ALTER TABLE "board_object" ADD CONSTRAINT "board_object_type_refs_check" CHECK (
  ("type" = 'image' AND "mediaId" IS NOT NULL AND "memberId" IS NULL)
  OR ("type" = 'member_tag' AND "mediaId" IS NULL)
  OR ("type" IN ('text', 'sticky', 'sticker') AND "mediaId" IS NULL AND "memberId" IS NULL)
);
ALTER TABLE "board_object" ADD CONSTRAINT "board_object_payload_object_check" CHECK (jsonb_typeof("payload") = 'object');
