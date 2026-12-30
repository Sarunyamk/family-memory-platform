-- IT-014C command result lookup + durable realtime outbox.
-- boardId on idempotency_record ties a commandId (Idempotency-Key) to one
-- board per actor so GET .../commands/{commandId} can verify board access.
-- board_room_outbox retains post-commit room events until the Worker accepts
-- them (best-effort reconciliation; no FK because board_deleted events must
-- outlive the board row).

-- AlterTable
ALTER TABLE "idempotency_record" ADD COLUMN "boardId" UUID;

-- CreateTable
CREATE TABLE "board_room_outbox" (
    "id" UUID NOT NULL,
    "boardId" UUID NOT NULL,
    "eventType" TEXT NOT NULL,
    "boardRevision" INTEGER NOT NULL,
    "payload" JSONB NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "leaseUntil" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "board_room_outbox_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "idempotency_record_actorScope_boardId_keyHash_key" ON "idempotency_record"("actorScope", "boardId", "keyHash");

-- CreateIndex
CREATE INDEX "board_room_outbox_boardId_createdAt_idx" ON "board_room_outbox"("boardId", "createdAt");
