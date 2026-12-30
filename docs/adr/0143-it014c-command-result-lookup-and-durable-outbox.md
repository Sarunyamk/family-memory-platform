# ADR-0143 — IT-014C increment 3 Command result lookup + durable realtime outbox

วันที่: 2026-12-30
สถานะ: implemented + verified + committed 2026-12-30 (code `039c1cc`); docs commit แยก topic
เกี่ยวข้อง: [ADR-0019](0019-board-object-edit-reservation-and-safe-undo.md), [ADR-0020](0020-server-authoritative-board-commands.md), [ADR-0035](0035-tech-stack-libraries-conventions-and-scaffold.md), [ADR-0039](0039-audit-tiers-and-capability-guard-boundaries.md), [ADR-0139](0139-it014a-realtime-room-foundation.md), [ADR-0141](0141-it014c-realtime-client-sync-presence-and-revoke.md), [ADR-0142](0142-it014c-realtime-presence-cursor-session-revoke-and-capacity-proof.md), [board-realtime-contract-draft.md](../board-realtime-contract-draft.md), [work-plan.md](../work-plan.md) ขั้น 2

## บริบท / ขอบเขต

- ต่อจาก IT-014C increment 2 (`ad4ac70`/`f0ac3ee`) ปิดช่องว่าง unknown-result/durable command result และ event publication ที่ยัง best-effort:
  - **Command result lookup:** `GET /api/families/{familyId}/boards/{boardId}/commands/{commandId}` — ตรวจสิทธิ์ปัจจุบันแล้วคืนผลคำสั่งเดิม (`Idempotency-Key` = `commandId`) ที่เก็บไว้ K1 24 ชม.; ไม่พบ/หมดอายุ/ไม่มีสิทธิ์ → 404 generic เดียวกัน
  - **Command identity ผูกบอร์ด:** `idempotency_record.boardId` + unique `(actorScope, boardId, keyHash)`; ใช้ `commandId` เดิมกับ action อื่นหรือ payload ต่างในบอร์ดเดียวกัน → 409 `IDEMPOTENCY_KEY_REUSED` ไม่ mutate
  - **Durable outbox:** ตาราง `board_room_outbox` เก็บ event หลัง commit จนกว่า Worker จะรับ; `notifyBoardRoomEvent` enqueue + flush แบบเรียงลำดับ; `loadState`/`realtime-token` flush backlog เพื่อ reconcile หลัง Worker ล่ม
  - Migration `20261230000000_it014_board_commands_and_outbox` apply dev DB `foundation_dev` เท่านั้น
- **ไม่อยู่ในรอบนี้ / ค้างต่อ (increment 4 / Phase 6):**
  - Transactional outbox (เขียน outbox ใน transaction เดียวกับ mutation/audit), background retry scheduler/cleanup ของ outbox rows, outbox TTL/ops metrics
  - Presence avatar, revoke-session(s)/password-change smoke (hook มีแล้ว ทดสอบแค่ sign-out), DO Hibernation eviction proof, production Worker deploy/proof, Free-tier capacity/billing measurement
  - Full e2e/integration/Firefox/Safari/device/real screen reader/perf; create/delete/layer undo + history reload persistence (ค้าง IT-014B); image crop/replace-media UI; M4 Card Shuffle/mood triggers

## การตัดสินใจ / Implementation

### 1. Migration + Prisma

- `prisma/migrations/20261230000000_it014_board_commands_and_outbox/migration.sql`:
  - `ALTER TABLE "idempotency_record" ADD COLUMN "boardId" UUID;`
  - `CREATE UNIQUE INDEX "idempotency_record_actorScope_boardId_keyHash_key" ON "idempotency_record"("actorScope","boardId","keyHash");` — แถวเดิม/non-board มี `boardId = NULL` จึงไม่ชนกัน (Postgres unique มอง NULL ต่างกัน)
  - `CREATE TABLE "board_room_outbox"` (`id UUID PK`, `boardId UUID` ไม่มี FK เพราะ `board_deleted` ต้องอยู่หลังลบ board, `eventType TEXT`, `boardRevision INTEGER`, `payload JSONB`, `attempts INTEGER DEFAULT 0`, `leaseUntil TIMESTAMPTZ(3)`, `createdAt TIMESTAMPTZ(3) DEFAULT now()`) + index `(boardId, createdAt)`
- `prisma/schema.prisma`: `IdempotencyRecord.boardId String? @db.Uuid` + `@@unique([actorScope, boardId, keyHash])`; model `BoardRoomOutbox` (`@@map("board_room_outbox")`)
- Apply dev DB แล้ว (`foundation_dev`) + `pnpm prisma generate`; ยังไม่ apply proof/staging/production

### 2. Idempotency/command identity (`src/server/idempotency/execute-idempotent-mutation.ts`)

- `ExecuteIdempotentMutationParams.commandBoardId?: string` — เก็บเป็น `boardId` เมื่อเป็น UUID (route ส่ง `boardId` ของบอร์ด)
- `acquireRecord` รับ `boardId`:
  - ค้นหาเดิมด้วย `(actorScope, action, keyHash)` ก่อน; ถ้าไม่พบและมี `boardId` → ค้น `(actorScope, boardId, keyHash)`; ถ้าพบแต่ `action` หรือ `requestHash` ไม่ตรง → `idempotencyKeyReusedError()` (409 `IDEMPOTENCY_KEY_REUSED`) ก่อนสร้าง/แก้ข้อมูล
  - สร้างใหม่พร้อม `boardId`; P2002 ยัง retry loop เดิม (race)
- Routes ที่ส่ง `commandBoardId: boardId` (11 call sites / 9 ไฟล์): board `PATCH`/`DELETE` (`boards/[boardId]/route.ts`), `archive`, `unarchive`, `sheet-layout`, `media-uploads` (ผล replay ยังผ่าน `serializeResult` redaction เดิม), `objects` POST, `objects/[objectId]` PATCH/DELETE, `layer`, `replace-media`
- ไม่รวม: board create (ยังไม่มี boardId ตอนสร้างบอร์ด), reaction และ edit-session (ไม่มี idempotency flow ในเส้นทางปัจจุบัน)

### 3. Command result route

- `src/domain/schemas/board-commands.ts`: `BoardCommandResultView = { commandId, action, status, result, expiresAt }`
- `src/app/api/families/[familyId]/boards/[boardId]/commands/[commandId]/route.ts` (GET):
  - `requireCurrentUserSession` → ตรวจ UUID `familyId`/`boardId`/`commandId` (ไม่ผ่าน → 404 generic) → `requireActiveFamilyMembership` → `loadBoardOrThrow` (บอร์ดต้องมีอยู่และยังเข้าถึงได้; archived อ่านได้) → หา `idempotencyRecord` ด้วย `(actorScope: user:<actorId>, boardId, keyHash: sha256(commandId))`
  - ต้อง `state === "completed"` และ `expiresAt > now`; ไม่งั้น/ไม่พบ → 404 `NOT_FOUND_OR_NO_ACCESS` แบบ generic (ไม่แยกว่าไม่มี/หมดอายุ/ของ actor อื่น)
  - สำเร็จ → 200 `{commandId, action, status, result, expiresAt}` (`status` = `resultStatus`; `result` = `resultJson` ที่เก็บไว้ หรือ `null` สำหรับ 204/ไม่มี body; ผล media upload เป็น redacted ตาม `serializeResult`)
  - ผูกกับ actor: actor อื่น query commandId เดียวกันได้ 404; ไม่มี session → 401; board ถูกลบ/สมาชิกถูกถอด → 404
  - ยังไม่มี UI consumer/client helper (unknown-result retry UX เป็นงานถัดไป); REST replay ด้วย `Idempotency-Key` เดิมยังทำงานเหมือนเดิม

### 4. Durable outbox (`src/server/realtime/board-room-outbox.ts`)

- `enqueueBoardRoomOutboxEvent({db, boardId, eventType, boardRevision, payload})`: ถ้า realtime env ไม่ตั้ง → false (ไม่เขียน); insert row; error → log ไม่มี payload/secret + false (ไม่ throw หลัง commit)
- `flushBoardRoomOutboxForBoard(db, boardId)`:
  - Claim แถวเก่าสุดถึง 50 ด้วย CTE `FOR UPDATE` + lease 30 วินาที + `attempts+1`; เงื่อนไข `NOT EXISTS` แถวก่อนหน้าที่ยัง leased อยู่ → ไม่มีแถวใหม่แซงคิวระหว่าง concurrent flush (รักษา order ต่อบอร์ด)
  - Publish ทีละ row ผ่าน `publishBoardRoomEvent` ตาม `createdAt,id`; สำเร็จ → `deleteMany` row; ล้มเหลว → `updateMany` คืน `leaseUntil = null` ให้แถวที่เหลือ (ตั้งแต่ row ที่ล้ม) แล้วหยุด (order preserved); eventType ไม่อยู่ allowlist → ลบ row ทิ้ง
  - error ใด ๆ → log ไม่มี payload/secret + `{published, failed:true}` ไม่ throw
- `notifyBoardRoomEvent` เปลี่ยนเป็น enqueue → flush แทนการ publish ตรง; ยังคง skip เมื่อ env ไม่ตั้ง, resolve `boardRevision` เดิม, ข้าม replay (callers เรียกเฉพาะ `!outcome.replayed`), ไม่ throw หลัง commit
- Reconciliation: `loadBoardState` เรียก `flushBoardRoomOutboxForBoard` ก่อนอ่าน cursor/snapshot และ `/realtime-token` route เรียกก่อนออก ticket; backlog ที่ค้างหลัง Worker ล่มจะถูกส่งเมื่อมีคนโหลด state/ขอ token หรือ mutation ถัดไป
- `board_deleted` event ยังอยู่ได้หลังลบ board เพราะ outbox ไม่มี FK; cleanup/ops retention ของแถวค้างยังไม่มี (ดูข้อจำกัด)

## หลักฐาน

- Unit: **456 passed / 47 skipped** (144 passed / 14 skipped files) — `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test`, `pnpm build` ผ่าน; ไม่มี dependency/Worker change ในรอบนี้ (Worker dev ยังเป็นโค้ด increment 2)
- Migration: `20261230000000_it014_board_commands_and_outbox` apply dev DB `foundation_dev` + `prisma generate` ผ่าน
- Targeted smoke `smoke-it014c-command-query-outbox.mjs` (production build + dev DB + dev Worker; owner + temp viewer; log `smoke-it014c-command-query-outbox-run2.log`) — **8 checks ผ่าน, EXIT=0**:
  1. POST object create ด้วย `Idempotency-Key` (commandId) → 201; GET `.../commands/{commandId}` → 200 `{commandId, action:"families.boards.objects.create", status:201, result.objectId, expiresAt}` + WS ได้ `object_created`; outbox rows = 0
  2. Retry POST เดิม key+payload → 201 objectId เดิม; state objects = 1 (ไม่ซ้ำ)
  3. key เดิม payload ต่าง → 409 `IDEMPOTENCY_KEY_REUSED`
  4. key เดิมยิง board PATCH (action อื่น) → 409 `IDEMPOTENCY_KEY_REUSED`; ชื่อบอร์ดไม่เปลี่ยน
  5. viewer query command ของ owner → 404; unknown UUID → 404; invalid UUID → 404; ไม่มี session → 401
  6. board PATCH (rename) → query result 200 `action:"families.boards.update"`, result.name ใหม่ + WS `board_updated`
  7. แทรก `board_room_outbox` 2 rows (`access_changed` payload reconciliation 1/2, createdAt ต่างกัน) → GET `/state` → flush ตามลำดับ, WS ได้ seq 3→4, outbox rows กลับเป็น 0
  8. ตั้ง `expiresAt` ของ command record เป็นอดีต → query ได้ 404 generic
  - Cleanup: fixture boards 0, viewer 0, `board_room_outbox` 0, `idempotency_record.boardId` แถวทดสอบ 0, rate limit 0
- Regression smoke IT-014C increment 2 (`smoke-it014c-realtime-sync-presence-revoke.mjs`, log `smoke-it014c-regression-inc3.log`) — **15 checks ผ่าน** หลังเปลี่ยน event path เป็น outbox
- **ยังไม่ได้รัน:** full e2e/integration, concurrency stress ของ outbox flush หลาย instance, Worker outage ยิงจริง (จำลองด้วย pending row แทน), proof/staging/production migration deploy, production Worker deploy, DO Hibernation eviction, Free-tier capacity/billing

## ข้อจำกัด / ต่อไป

- **Outbox ยังไม่ transactional กับ mutation:** route เขียนข้อมูล/audit commit ก่อน แล้วจึงเรียก `notifyBoardRoomEvent` แยกอีก statement — ถ้า process ตาย/DB ล่มระหว่างสองขั้น event อาจหาย; ต้องย้าย enqueue เข้า transaction เดียวกับ mutation (หรือ dual-write pattern) ในงานถัดไป
- **ไม่มี background worker/scheduler:** การ retry เกิดเมื่อมี request (mutation ถัดไป/`/state`/`realtime-token`) เท่านั้น; ถ้าไม่มีคนเข้าใช้ บอร์ดที่ค้างจะไม่ถูก flush; แถว outbox ที่ publish ไม่สำเร็จสะสมได้ (ยังไม่มี TTL cleanup/metrics/ops alert)
- **Concurrency/ordering:** lease 30s + `NOT EXISTS` leased earlier block รักษาลำดับต่อบอร์ด; แต่ flush ที่ล้มเหลวจะหยุดที่ row แรกและปล่อย lease คืน; ยังไม่ได้ทดสอบหลาย instance พร้อมกันจริง; `FOR UPDATE` อาจทำให้ flush อื่นรอสั้น ๆ ระหว่าง claim statement
- **Command lookup ครอบเฉพาะรายการที่ใช้ `executeIdempotentMutation`:** board create ยังไม่ผูก boardId; reaction/edit-session ไม่มี result record; ยังไม่มี UI ใช้ query นี้หลัง network error; ผลถูกเก็บตาม K1 24 ชม. เดิม; หลังหมดอายุต้องโหลด `/state` ใหม่
- **Global constraint ใหม่:** `commandId` เดียวกันของ actor เดียวกันบนบอร์ดเดียวกันใช้ข้าม action ไม่ได้ (409) — เป็นเจตนา (command identity เดียว) แต่ client เก่าที่เคยใช้ key ซ้ำข้าม action จะเปลี่ยน behaviour
- **Migration ยังไม่ deploy proof/staging/production:** ต้องมีผู้อนุมัติ/env ตาม Phase 6; production Worker ยังไม่ deploy; presence avatar, revoke-session(s)/password-change smoke, DO Hibernation proof, free-tier billing ยังค้าง
- ค้างเดิม: create/delete/layer undo + history persistence (IT-014B), image crop/replace-media UI, M4 Card Shuffle/mood triggers, full e2e/device/a11y/perf
