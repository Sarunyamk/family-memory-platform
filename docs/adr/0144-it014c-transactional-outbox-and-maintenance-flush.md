# ADR-0144 — IT-014C increment 4 Transactional outbox + maintenance flush endpoint

วันที่: 2026-12-30
สถานะ: implemented + verified + committed 2026-12-30 (code `33544f5`); docs commit แยก topic
เกี่ยวข้อง: [ADR-0019](0019-board-object-edit-reservation-and-safe-undo.md), [ADR-0020](0020-server-authoritative-board-commands.md), [ADR-0035](0035-tech-stack-libraries-conventions-and-scaffold.md), [ADR-0139](0139-it014a-realtime-room-foundation.md), [ADR-0141](0141-it014c-realtime-client-sync-presence-and-revoke.md), [ADR-0142](0142-it014c-realtime-presence-cursor-session-revoke-and-capacity-proof.md), [ADR-0143](0143-it014c-command-result-lookup-and-durable-outbox.md), [work-plan.md](../work-plan.md) ขั้น 2

## บริบท / ขอบเขต

- ต่อจาก IT-014C increment 3 (`039c1cc`/`41bb390`) ปิดข้อจำกัดหลักของ outbox ที่ยัง enqueue หลัง commit แยก statement:
  - **Transactional outbox:** ย้ายการ enqueue event เข้าไปใน Prisma transaction เดียวกับ mutation + audit ของ board services ทุกตัวที่ emit realtime event (object create/update/delete/layer/replace-media, reaction set/clear, board update/sheet-layout/archive/unarchive/delete) — ถ้า insert outbox ล้มเหลว transaction ทั้งก้อน rollback (ไม่มีการบันทึก object/audit ค้างโดย event หาย)
  - **Maintenance flush endpoint:** `POST /api/internal/realtime/outbox/flush` (Bearer internal secret เดิม, constant-time hash compare) เรียก `flushAllPendingBoardOutbox` เพื่อให้ scheduler/ops retry แถวค้างแบบ on-demand; คืน `{boardsChecked, published, failedBoards, pendingRows}` และ log สรุปโดยไม่มี payload/secret
  - Tests: unit + smoke เดิมขยาย (transaction rollback proof, maintenance endpoint auth/flush, reaction events)
- **ไม่อยู่ในรอบนี้ / ยังค้าง:**
  - ตั้ง scheduler จริง (Vercel Cron/Ops/IT-019) ให้เรียก maintenance endpoint อัตโนมัติ, alerting/metrics ละเอียด, TTL/ops cleanup ของ outbox rows ที่ publish ไม่สำเร็จถาวร
  - Presence avatar, revoke-session(s)/password-change smoke, DO Hibernation eviction proof, production Worker deploy/proof, Free-tier capacity/billing measurement
  - Full e2e/integration/Firefox/Safari/device/real screen reader/perf; create/delete/layer undo + history persistence (ค้าง IT-014B); image crop/replace-media UI; M4 Card Shuffle/mood triggers; proof/staging/production migration deploy

## การตัดสินใจ / Implementation

### 1. Transactional enqueue

- `src/server/realtime/board-room-outbox.ts`:
  - `enqueueBoardRoomOutboxEvent` รับ `db: DbClient` (รองรับ Prisma transaction client), `boardRevision?` (ถ้าไม่ระบุ resolve จาก `db.board.findUnique`), `failTransactionOnError?: boolean` — เมื่อ true จะ rethrow error ให้ transaction rollback; เมื่อ false คง best-effort เดิม (log ไม่มี payload/secret)
  - `flushAllPendingBoardOutbox(db, {maxBoards?})`: เลือก distinct `boardId` ที่มีแถวใน `board_room_outbox` (สูงสุด 100/200) แล้วเรียก `flushBoardRoomOutboxForBoard` ต่อบอร์ด; log สรุปจำนวน (ไม่มี payload/secret); คืน `OutboxMaintenanceResult`
- Services ที่ enqueue ภายใน transaction เดียวกับ mutation + audit (`DB_TRANSACTION_OPTIONS`), ใช้ `failTransactionOnError: true`:
  - `board-objects.ts`: `createBoardObject` (`object_created`), `updateBoardObject` (`object_updated` รวม branch lock/unlock), `replaceBoardObjectImage` (`object_updated`) — คืน `BoardObjectView` ที่โหลดภายใน tx (view ที่ใช้ใน event เป็น committed view ชุดเดียวกับ response)
  - `board-object-lifecycle.ts`: `deleteBoardObject` (`object_deleted` `{objectId}`), `setBoardObjectLayer` (`object_updated`)
  - `board-object-reactions.ts`: `setBoardObjectReaction`/`clearBoardObjectReaction` (`reaction_changed` `{objectId, reactions}`) — compute reaction state ภายใน tx; กรณี idempotent (ค่าเดิม/ไม่มี reaction ให้ clear) ไม่ enqueue event
  - `boards.ts`: `updateBoard` (`board_updated`), `updateBoardSheetLayout` (`sheet_layout_updated`) — payload `{board: view}` + `boardRevision: view.boardRevision`
  - `board-lifecycle.ts`: `archiveBoard` (`board_archived`), `unarchiveBoard` (`board_unarchived`), `deleteBoard` (`board_deleted` `{boardId}`, `boardRevision: board.boardRevision`) — outbox ไม่มี FK จึงอยู่หลังลบ board ได้
- Routes ทั้ง 9 ไฟล์ (board PATCH/DELETE, archive, unarchive, sheet-layout, objects POST, objects PATCH/DELETE, layer, replace-media, reaction PUT/DELETE) เปลี่ยนจาก `notifyBoardRoomEvent(...)` หลัง commit เป็น `flushBoardRoomOutboxForBoard(db, boardId)` หลัง service สำเร็จ; logic อื่น (idempotent replay skip, edit session complete/cancel, revoke connections) คงเดิม; `notifyBoardRoomEvent` ยังเก็บไว้สำหรับเส้นทาง non-transactional ในอนาคต แต่ไม่มี route ไหนเรียกแล้ว
- `enqueue` ถูกเรียกเฉพาะเมื่อ realtime config ตั้งอยู่ (getBoardRoomConfig ไม่ null) — env ว่างไม่กระทบ transaction/พฤติกรรมเดิม

### 2. Maintenance endpoint

- `src/app/api/internal/realtime/outbox/flush/route.ts` (POST): ต้องมี `Authorization: Bearer <REALTIME_INTERNAL_SECRET>` เทียบด้วย SHA-256 hash + `timingSafeEqual`; config ไม่ตั้ง → 503; secret ผิด/ไม่มี → 401; สำเร็จ → 200 `OutboxMaintenanceResult` ผ่าน `runApiRoute`/`apiJsonResponse`; `dynamic = "force-dynamic"`
- ยังไม่มี cron/scheduler config ใน repo — Ops/IT-019 ต้องตั้ง Vercel Cron หรือ job ที่เรียก endpoint นี้พร้อม secret (ไม่เพิ่ม env ใหม่)

## หลักฐาน

- Unit: **456 passed / 47 skipped** (144 passed / 14 skipped files) — `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test`, `pnpm build` ผ่าน; ไม่มี dependency/migration/Worker change ในรอบนี้ (migration จาก increment 3 ใช้ต่อ)
- Targeted smoke `smoke-it014c-command-query-outbox.mjs` (production build + dev DB + dev Worker; owner + temp viewer; log `smoke-it014c-command-query-outbox-run7.log`) — **11 checks ผ่าน, EXIT=0** (8 checks เดิมจาก increment 3 + 3 ใหม่):
  - **Maintenance endpoint:** insert pending `access_changed` row → POST flush ไม่มี auth → 401; Bearer ผิด → 401; Bearer internal secret → 200 `{boardsChecked:1, published:1, failedBoards:0, pendingRows:0}` + WS ได้ event maintenance + outbox rows 0
  - **Transactional rollback:** เพิ่ม temporary CHECK constraint `it014c_smoke_block_object_created` บน `board_room_outbox` → POST object create (ไม่มี idempotency key) → 500 และ object count คงเป็น 1 (mutation + audit + outbox rollback พร้อมกัน); drop constraint แล้ว outbox rows 0
  - **Reaction events:** PUT reaction like → 200 likeCount 1 + WS `reaction_changed` likeCount 1; DELETE → 200 likeCount 0 + WS `reaction_changed` likeCount 0; outbox rows 0
  - Checks เดิมผ่านครบ: command result lookup/replay/different payload 409/cross-action 409/other actor-unknown-invalid 404/unauth 401/board update result/outbox 2 pending rows reconcile ordered seq 3→4 on `/state`/expired 404; cleanup DB 0
- Regression main smoke IT-014C inc2 (`smoke-it014c-realtime-sync-presence-revoke.mjs`, log `smoke-it014c-regression-inc4.log`) — **15 checks ผ่าน** หลัง refactor เป็น transactional outbox (object step move live sync, board_updated, presence/cursor, archive/revoke/sign-out ฯลฯ)
- Cleanup ตรวจแล้ว: `fixtureBoards:0, familyBoards:0, viewerUsers:0, orphanUploads:0, rateLimit:0, orphanBoardObjects:0`; `board_room_outbox:0`, `idempotency_record.boardId` แถวทดสอบ 0, temp users 0, test constraints 0
- **ยังไม่รัน:** full e2e/integration, scheduler/cron จริง, outbox flush หลาย instance พร้อมกัน, Worker outage จริง, proof/staging/production migration deploy, production Worker deploy, DO Hibernation, Free-tier capacity/billing

## ข้อจำกัด / ต่อไป

- **Transactional outbox ครอบเฉพาะ board mutation services ที่ระบุ:** board create/board media upload init (ไม่ emit event), edit-session (DO internal) และ future non-board callers ยังไม่ผ่าน outbox นี้; `notifyBoardRoomEvent` แบบ post-commit ยังมีอยู่สำหรับเส้นทางอื่น
- **ยังไม่มี scheduler ใน repo:** maintenance endpoint ต้องถูกเรียกโดย Ops/Cron (ยังไม่ตั้ง Vercel Cron/secret wiring); ถ้าไม่มีใครเรียก แถวค้างจะถูก flush เมื่อมี mutation/`/state`/`realtime-token` ของบอร์ดนั้น; ไม่มี alert/metrics ละเอียดหรือ TTL ลบแถวที่ publish ไม่สำเร็จถาวร (outbox อาจโตถ้า Worker ล่มยาว)
- **Outbox flush semantics:** claim batch ≤50, lease 30s, `NOT EXISTS` earlier leased rows รักษาลำดับ; หาก process ตายหลัง claim ก่อน publish ต้องรอ lease หมด 30s; ยังไม่ทดสอบ multi-instance concurrency จริง; `FOR UPDATE` อาจทำให้ flush อื่นรอสั้น ๆ ระหว่าง claim
- **Temporary constraint ใน smoke:** ใช้ dev DB constraint เพื่อจำลอง outbox insert failure; drop ใน `finally` และตรวจแล้วว่าไม่มี constraint ค้าง
- **ค้างเดิม/ต่อไป:** presence avatar, revoke-session(s)/password-change smoke, DO Hibernation proof, production Worker deploy/proof, Free-tier capacity/billing proof, full e2e/device/a11y/perf; create/delete/layer undo + history persistence (IT-014B); image crop/replace-media UI; M4 Card Shuffle/mood triggers; proof/staging/production migration deploy (migrations `20261230000000_it014_board_commands_and_outbox` ยังอยู่ dev DB เท่านั้น)
