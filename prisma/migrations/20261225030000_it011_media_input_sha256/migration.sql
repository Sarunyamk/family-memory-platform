-- Exact duplicate detection for Family media uploads (IT-011 Slice 2B).
-- Stores only a SHA-256 hex digest of the uploaded bytes, never the raw file.
ALTER TABLE "media" ADD COLUMN "inputSha256" VARCHAR(64);

CREATE INDEX "media_familyId_inputSha256_idx" ON "media"("familyId", "inputSha256");
