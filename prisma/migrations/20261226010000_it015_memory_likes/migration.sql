-- Memories likes (IT-015 Slice 5).

-- CreateTable
CREATE TABLE "memory_like" (
    "id" UUID NOT NULL,
    "memoryId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "memory_like_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "memory_like_memoryId_userId_key" ON "memory_like"("memoryId", "userId");

-- CreateIndex
CREATE INDEX "memory_like_userId_idx" ON "memory_like"("userId");

-- AddForeignKey
ALTER TABLE "memory_like" ADD CONSTRAINT "memory_like_memoryId_fkey" FOREIGN KEY ("memoryId") REFERENCES "memory"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "memory_like" ADD CONSTRAINT "memory_like_userId_fkey" FOREIGN KEY ("userId") REFERENCES "auth_user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
