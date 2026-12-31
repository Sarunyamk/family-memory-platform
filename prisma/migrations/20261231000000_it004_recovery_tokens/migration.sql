-- IT-004 admin-issued recovery link + 6-digit code (Phase 2).
-- Only SHA-256/HMAC hashes are stored; plaintext secrets are returned once
-- on issue/reissue and never persisted. Status is derived from
-- consumedAt/revokedAt/expiresAt (no status enum column).

-- CreateTable
CREATE TABLE "auth_recovery_token" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "codeHash" TEXT NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "expiresAt" TIMESTAMPTZ(3) NOT NULL,
    "consumedAt" TIMESTAMPTZ(3),
    "revokedAt" TIMESTAMPTZ(3),
    "createdByUserId" UUID NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "auth_recovery_token_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "auth_recovery_token_tokenHash_key" ON "auth_recovery_token"("tokenHash");

-- CreateIndex
CREATE INDEX "auth_recovery_token_userId_createdAt_idx" ON "auth_recovery_token"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "auth_recovery_token_createdByUserId_idx" ON "auth_recovery_token"("createdByUserId");

-- AddForeignKey
ALTER TABLE "auth_recovery_token" ADD CONSTRAINT "auth_recovery_token_userId_fkey" FOREIGN KEY ("userId") REFERENCES "auth_user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "auth_recovery_token" ADD CONSTRAINT "auth_recovery_token_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "auth_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
