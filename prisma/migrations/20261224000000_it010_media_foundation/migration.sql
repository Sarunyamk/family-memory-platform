-- CreateEnum
CREATE TYPE "media_type" AS ENUM ('image', 'video');

-- CreateEnum
CREATE TYPE "media_purpose" AS ENUM ('board_object_image', 'memory_cover', 'memory_scene_image', 'memory_scene_video', 'profile_portrait', 'profile_card_image', 'capsule_content');

-- CreateEnum
CREATE TYPE "media_status" AS ENUM ('processing', 'ready', 'failed');

-- CreateEnum
CREATE TYPE "media_visibility" AS ENUM ('visible', 'hidden');

-- CreateEnum
CREATE TYPE "media_upload_status" AS ENUM ('pending', 'uploading', 'processing', 'ready', 'failed', 'cancelled', 'expired');

-- CreateEnum
CREATE TYPE "media_upload_context_type" AS ENUM ('board', 'memory_draft', 'member', 'capsule');

-- CreateEnum
CREATE TYPE "media_variant_kind" AS ENUM ('primary', 'thumbnail', 'preview', 'poster');

-- CreateEnum
CREATE TYPE "media_reference_owner_type" AS ENUM ('board_object_image', 'member_portrait', 'member_card_image', 'memory_draft_scene', 'memory_published_scene', 'capsule_content');

-- CreateTable
CREATE TABLE "media_upload" (
    "id" UUID NOT NULL,
    "familyId" UUID NOT NULL,
    "uploaderId" UUID NOT NULL,
    "contextType" "media_upload_context_type" NOT NULL,
    "contextId" UUID NOT NULL,
    "purpose" "media_purpose" NOT NULL,
    "status" "media_upload_status" NOT NULL DEFAULT 'uploading',
    "tempKey" TEXT,
    "tempBytes" INTEGER,
    "declaredByteSize" INTEGER,
    "declaredMimeType" TEXT,
    "consentAttestation" BOOLEAN NOT NULL DEFAULT false,
    "aiGenerated" BOOLEAN NOT NULL DEFAULT false,
    "sourceMetadata" JSONB,
    "mediaId" UUID,
    "errorCode" TEXT,
    "expiresAt" TIMESTAMPTZ(3) NOT NULL,
    "completedAt" TIMESTAMPTZ(3),
    "failedAt" TIMESTAMPTZ(3),
    "cancelledAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "media_upload_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "media" (
    "id" UUID NOT NULL,
    "familyId" UUID,
    "uploaderId" UUID NOT NULL,
    "type" "media_type" NOT NULL,
    "purpose" "media_purpose" NOT NULL,
    "status" "media_status" NOT NULL DEFAULT 'processing',
    "visibility" "media_visibility" NOT NULL DEFAULT 'visible',
    "consentHold" BOOLEAN NOT NULL DEFAULT false,
    "hiddenAt" TIMESTAMPTZ(3),
    "primaryStorageKey" TEXT NOT NULL,
    "primaryBytes" INTEGER NOT NULL,
    "mimeType" TEXT NOT NULL,
    "width" INTEGER,
    "height" INTEGER,
    "durationSeconds" INTEGER,
    "sourceMetadata" JSONB,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "media_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "media_variant" (
    "id" UUID NOT NULL,
    "mediaId" UUID NOT NULL,
    "kind" "media_variant_kind" NOT NULL,
    "storageKey" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "bytes" INTEGER NOT NULL,
    "width" INTEGER,
    "height" INTEGER,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "media_variant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "media_reference" (
    "id" UUID NOT NULL,
    "mediaId" UUID NOT NULL,
    "ownerType" "media_reference_owner_type" NOT NULL,
    "ownerId" UUID NOT NULL,
    "slotKey" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "media_reference_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "media_upload_tempKey_key" ON "media_upload"("tempKey");

-- CreateIndex
CREATE UNIQUE INDEX "media_upload_mediaId_key" ON "media_upload"("mediaId");

-- CreateIndex
CREATE INDEX "media_upload_familyId_uploaderId_idx" ON "media_upload"("familyId", "uploaderId");

-- CreateIndex
CREATE INDEX "media_upload_expiresAt_status_idx" ON "media_upload"("expiresAt", "status");

-- CreateIndex
CREATE UNIQUE INDEX "media_primaryStorageKey_key" ON "media"("primaryStorageKey");

-- CreateIndex
CREATE INDEX "media_familyId_createdAt_idx" ON "media"("familyId", "createdAt");

-- CreateIndex
CREATE INDEX "media_familyId_status_idx" ON "media"("familyId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "media_variant_storageKey_key" ON "media_variant"("storageKey");

-- CreateIndex
CREATE INDEX "media_variant_mediaId_idx" ON "media_variant"("mediaId");

-- CreateIndex
CREATE UNIQUE INDEX "media_variant_mediaId_kind_key" ON "media_variant"("mediaId", "kind");

-- CreateIndex
CREATE INDEX "media_reference_mediaId_idx" ON "media_reference"("mediaId");

-- CreateIndex
CREATE UNIQUE INDEX "media_reference_ownerType_ownerId_slotKey_key" ON "media_reference"("ownerType", "ownerId", "slotKey");

-- AddForeignKey
ALTER TABLE "media_upload" ADD CONSTRAINT "media_upload_familyId_fkey" FOREIGN KEY ("familyId") REFERENCES "family"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "media_upload" ADD CONSTRAINT "media_upload_uploaderId_fkey" FOREIGN KEY ("uploaderId") REFERENCES "auth_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "media_upload" ADD CONSTRAINT "media_upload_mediaId_fkey" FOREIGN KEY ("mediaId") REFERENCES "media"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "media" ADD CONSTRAINT "media_familyId_fkey" FOREIGN KEY ("familyId") REFERENCES "family"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "media" ADD CONSTRAINT "media_uploaderId_fkey" FOREIGN KEY ("uploaderId") REFERENCES "auth_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "media_variant" ADD CONSTRAINT "media_variant_mediaId_fkey" FOREIGN KEY ("mediaId") REFERENCES "media"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "media_reference" ADD CONSTRAINT "media_reference_mediaId_fkey" FOREIGN KEY ("mediaId") REFERENCES "media"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

