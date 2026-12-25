-- Memories member tags + self-untag re-tag consent guard (IT-015 Slice 3).

-- CreateTable
CREATE TABLE "memory_tag" (
    "id" UUID NOT NULL,
    "memoryId" UUID NOT NULL,
    "memberId" UUID NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "memory_tag_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "memory_tag_guard" (
    "id" UUID NOT NULL,
    "memoryId" UUID NOT NULL,
    "memberId" UUID NOT NULL,
    "selfUntaggedAt" TIMESTAMPTZ(3) NOT NULL,
    "reconsentedAt" TIMESTAMPTZ(3),
    "reconsentedByUserId" UUID,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "memory_tag_guard_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "memory_tag_memberId_idx" ON "memory_tag"("memberId");

-- CreateIndex
CREATE UNIQUE INDEX "memory_tag_memoryId_memberId_key" ON "memory_tag"("memoryId", "memberId");

-- CreateIndex
CREATE INDEX "memory_tag_guard_memberId_idx" ON "memory_tag_guard"("memberId");

-- CreateIndex
CREATE INDEX "memory_tag_guard_reconsentedByUserId_idx" ON "memory_tag_guard"("reconsentedByUserId");

-- CreateIndex
CREATE UNIQUE INDEX "memory_tag_guard_memoryId_memberId_key" ON "memory_tag_guard"("memoryId", "memberId");

-- AddForeignKey
ALTER TABLE "memory_tag" ADD CONSTRAINT "memory_tag_memoryId_fkey" FOREIGN KEY ("memoryId") REFERENCES "memory"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "memory_tag" ADD CONSTRAINT "memory_tag_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "member"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "memory_tag_guard" ADD CONSTRAINT "memory_tag_guard_memoryId_fkey" FOREIGN KEY ("memoryId") REFERENCES "memory"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "memory_tag_guard" ADD CONSTRAINT "memory_tag_guard_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "member"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "memory_tag_guard" ADD CONSTRAINT "memory_tag_guard_reconsentedByUserId_fkey" FOREIGN KEY ("reconsentedByUserId") REFERENCES "auth_user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Domain checks for IT-015 member tags
ALTER TABLE "memory_tag_guard" ADD CONSTRAINT "memory_tag_guard_reconsent_check" CHECK (
  ("reconsentedAt" IS NULL AND "reconsentedByUserId" IS NULL)
  OR ("reconsentedAt" IS NOT NULL AND "reconsentedByUserId" IS NOT NULL AND "reconsentedAt" >= "selfUntaggedAt")
);
