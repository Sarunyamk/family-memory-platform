# ADR-0140 — IT-014B Active edit sessions + per-page undo/redo (DO sessions, REST enforcement, editor UI)

วันที่: 2026-12-30
สถานะ: implemented + verified + committed 2026-12-30 (code `d70566e`); docs commit แยก topic
เกี่ยวข้อง: [ADR-0019](0019-board-object-edit-reservation-and-safe-undo.md), [ADR-0020](0020-server-authoritative-board-commands.md), [ADR-0035](0035-tech-stack-libraries-conventions-and-scaffold.md), [ADR-0135](0135-it013a-board-core-api-and-assumptions.md), [ADR-0136](0136-it013b-board-objects-reactions-and-media-references.md), [ADR-0138](0138-it013d-board-editor-and-m4-first-slice.md), [ADR-0139](0139-it014a-realtime-room-foundation.md), [board-realtime-contract-draft.md](../board-realtime-contract-draft.md), [board-collaboration.md](../board-collaboration.md), [api-action-contract-modules.md](../api-action-contract-modules.md), [work-plan.md](../work-plan.md) ขั้น 2

## บริบท / ขอบเขต

- ต่อจาก IT-014A (`7364f65`/`1a23557`) ตามแผน IT-014A/B/C: increment นี้คือ **IT-014B — active edit sessions + undo/redo ใน editor** บน dev Worker + dev DB เดิม โดยไม่เพิ่ม dependency/บริการเสียเงิน และไม่มี schema/migration ใหม่ใน Neon (ตาราง `edit_sessions` อยู่ใน DO SQLite ของ Worker)
- **อยู่ในรอบนี้:**
  - DO `BoardRoom` ตาราง `edit_sessions` + partial unique index หนึ่ง active session ต่อ `objectId` + internal endpoints `/internal/boards/{boardId}/edit-sessions` (GET list, POST `/acquire`, `/renew`, `/release`, `/release-all`, `/verify`)
  - Next server helper `src/server/boards/board-edit-session.ts` + `src/server/realtime/board-edit-session-room.ts` + `call-board-room-internal.ts` + API route `POST/PATCH/DELETE .../objects/{objectId}/edit-session`
  - Server-authoritative enforcement: object `PATCH`/`DELETE`/`PUT layer`/`POST replace-media` ต้องมี `editSessionId` + `clientInstanceId` ที่ verify กับ DO สำเร็จก่อน mutate; สำเร็จแล้ว auto-release หลัง commit; archive/board delete เรียก release-all
  - `/state` เติม `activeEditSummary` จาก DO (ไม่รวม expired/released; ไม่มี `clientInstanceId` ในผล summary)
  - Editor UI `useBoardObjectEditor` ผูก session กับหน้า/แท็บ (client instance UUID ต่อ hook mount): acquire ก่อน gesture/แก้ payload/lock/layer/delete/undo-redo, renew ทุก 10s, release เมื่อ deselect/สลับวัตถุ/pagehide/unmount/error; pointer gesture ที่ยัง acquire ไม่เสร็จจะรอแล้วจึง commit หรือยกเลิก
  - Per-page undo/redo สำหรับ transform (`move`/`resize`/`rotate`), payload, lock (สูงสุด 50 รายการ, in-memory) + `BoardHistoryControls` (ปุ่มย้อนกลับ/ทำซ้ำ) + keyboard Ctrl/Cmd+Z / Shift+Ctrl/Cmd+Z; conflict 409/known revision mismatch → ข้ามรายการนั้นโดยไม่เขียนทับของคนอื่น + notice
  - Worker `edit_session_changed` event (`state: "active" | "released"`, `releaseReason`) ใน event buffer เดิม
  - Unit tests + targeted browser/API smoke กับ production build + dev DB + deployed dev Worker
- **ไม่อยู่ในรอบนี้ (IT-014C / งานถัดไป):**
  - Undo/redo ของ create/delete/layer (delete undo ต้องนิยาม restore semantics; layer undo deferred), history ข้ามหน้า/รีโหลด, command result query endpoint (`.../commands/{commandId}`), durable command/idempotency store
  - Client WS consumption/apply event (`/state` + WS ยังไม่มี consumer ใน UI), WS disconnect → release ทันที (ตอนนี้พึ่ง TTL 30s + pagehide best-effort), presence/cursor/selection events
  - Periodic auth re-check, revoke/membership-removal close connections, per-connection rate limit/coalesce, client reconnect UX, multi-client capacity proof 10 editors+viewers/200 objects
  - Durable outbox/reconciliation ของ events, production Worker deploy/proof, image crop/replace-media UI, Motion M4 ที่เหลือ (Card Shuffle/mood triggers)

## การตัดสินใจ / Implementation

### 1. Worker + Durable Object (`workers/board-room/src/board-room-worker.ts`)

- **ตาราง `edit_sessions` (SQLite ใน DO):** `id TEXT PRIMARY KEY, object_id TEXT NOT NULL, actor_id TEXT NOT NULL, actor_display_name TEXT NOT NULL, client_instance_id TEXT NOT NULL, acquired_at INTEGER NOT NULL, expires_at INTEGER NOT NULL, released_at INTEGER NULL, release_reason TEXT NULL, ttl_ms INTEGER NOT NULL` + `CREATE UNIQUE INDEX idx_edit_sessions_active_object ON edit_sessions(object_id) WHERE released_at IS NULL` — กัน active ซ้อนที่ระดับ storage; หนึ่ง room ต่อ `boardId` จึงผูกกับบอร์ดโดยปริยาย
- **Lease:** default `BOARD_EDIT_SESSION_TTL_MS = 30_000`, client renew ทุก `BOARD_EDIT_SESSION_RENEW_INTERVAL_MS = 10_000`; internal `ttlMs` รับเฉพาะ integer และ clamp 100–60,000ms (ค่า 100 ใช้ทดสอบ expiry โดยไม่ต้องรอ 30s; endpoint ภายในมี secret เท่านั้น); `sweepExpiredSessions` ขี้เกียจ mark expired (`release_reason='expired'`) เมื่อ acquire/verify/renew/list; แถวที่ถูกปล่อยแล้วไม่ถูกลบ (audit ระยะสั้นใน DO) แต่ไม่นับ active
- **Internal routes (Bearer `ROOM_INTERNAL_SECRET`, เดิม):**
  - `GET .../edit-sessions` → `{ sessions: [{ objectId, editSessionId, actorUserId, actorDisplayName, expiresAt }] }` (ไม่คืน `clientInstanceId`)
  - `POST .../edit-sessions/acquire` `{ objectId, actorId, actorDisplayName, clientInstanceId, ttlMs? }` → 200 `{ editSessionId, objectId, expiresAt }`; ถ้ามี active session ของ object นั้น → 409 `ACTIVE_EDIT_BUSY` พร้อมข้อความไทยระบุชื่อผู้แก้ปัจจุบัน (ไม่ใช่ internal error)
  - `POST .../edit-sessions/verify` `{ editSessionId, objectId, actorId, clientInstanceId }` → 200 `{ editSessionId, objectId, expiresAt }` เมื่อตรงทุก field และยังไม่หมดอายุ/ไม่ถูกปล่อย; ไม่งั้น 409 `EDIT_SESSION_EXPIRED`
  - `POST .../edit-sessions/renew` (field เดียวกับ verify) → 200 `{ editSessionId, objectId, expiresAt }` ต่ออายุจาก `ttl_ms` ของ session; ไม่ emit event; หมดอายุ/ไม่ตรง → 409 `EDIT_SESSION_EXPIRED`
  - `POST .../edit-sessions/release` → 200 `{ released, editSessionId }`; idempotent (ถ้าไม่ตรง/ไม่มีอยู่คืน `released:false` ไม่ error); ถ้าเพิ่งปล่อย emit `edit_session_changed` released
  - `POST .../edit-sessions/release-all` → 200 `{ releasedCount, editSessionIds }`; ปล่อยทุก active ของ room + emit released event ต่อ session
- **Events:** `edit_session_changed` เพิ่มใน event type allowlist (domain + worker) payload `{ objectId, editSessionId, state, actorUserId, actorDisplayName, clientInstanceId, expiresAt, releaseReason? }`; acquire/release/release-all emit ผ่าน buffer/broadcast เดิม; renew/verify ไม่ emit; ยังไม่มี consumer UI ของ event เหล่านี้ (IT-014C)
- **Deploy:** Worker `family-memory-realtime-dev` อัปเดตเป็น migration tag `v4` (เพิ่มตาราง/index ใน DO เดิม; ค่า `v3→v4`), ตามด้วย code-only update (ไม่มี migrations key) ที่ตัด `clientInstanceId` ออกจาก list summary; secrets เดิมไม่เปลี่ยน; helper upload Worker ชั่วคราวถูกลบแล้ว; `family-memory-proof-room` ไม่ถูกแตะ

### 2. Shared domain

- `src/domain/constants/board-realtime.ts`: เพิ่ม `BOARD_EDIT_SESSION_TTL_MS = 30_000`, `BOARD_EDIT_SESSION_RENEW_INTERVAL_MS = 10_000`, `edit_session_changed` ใน `BOARD_ROOM_EVENT_TYPES`
- `src/domain/constants/api-errors.ts`: เพิ่ม `ACTIVE_EDIT_BUSY`, `EDIT_SESSION_EXPIRED` + ข้อความไทยกลาง (Worker mirror ข้อความไว้; unit คุมค่าคงที่ตรงกัน)
- `src/domain/schemas/board-edit-session.ts` (+test): strict Zod `acquire/renew/release` inputs (UUID `clientInstanceId`/`editSessionId`), `boardEditSessionViewSchema` (`{editSessionId, objectId, objectRevision, expiresAt}`), `boardEditSessionRenewViewSchema` (`{editSessionId, expiresAt}`), `boardEditSessionSummarySchema` (ไม่มี `clientInstanceId`)
- `src/domain/schemas/board-object.ts`: `update/delete/layer/replace-media` schemas รับ `editSessionId?` + `clientInstanceId?` (UUID) — optional ที่ schema เพราะ route บังคับเองผ่าน `requireBoardObjectMutationSession` (missing → 422 `VALIDATION_FAILED` field errors)
- `src/domain/schemas/board-realtime.ts`: `BoardActiveEditSummaryView` เพิ่ม `actorDisplayName`

### 3. Next server / API routes

- `src/server/http/api-errors.ts`: `activeEditBusyError(message?)` (409, คงข้อความจาก Worker ที่ระบุชื่อผู้แก้), `editSessionExpiredError()` (409)
- `src/server/realtime/call-board-room-internal.ts`: helper เรียก Worker internal (GET/POST, Bearer secret, timeout 5s, `readApiEnvelope`, error mapping เป็น `BoardRoomInternalResult`)
- `src/server/realtime/board-edit-session-room.ts`: `acquireRoomEditSession` / `renewRoomEditSession` / `verifyRoomEditSession` / `releaseRoomEditSession` / `releaseAllRoomEditSessions` / `listRoomEditSessions` — parse ผลด้วย schema, map `ACTIVE_EDIT_BUSY`/`EDIT_SESSION_EXPIRED` เป็น API error, อื่น ๆ เป็น 503; renew รับ `{editSessionId, objectId, expiresAt}` จาก Worker แล้วคืนเฉพาะ `{editSessionId, expiresAt}`
- `src/server/boards/board-edit-session.ts`:
  - `acquireBoardObjectEditSession`: ตรวจ `requireManagedBoardObject` (สิทธิ์แก้ current) + `assertBoardActive` แล้วจึง acquire ที่ DO; คืน `{editSessionId, objectId, objectRevision (จาก DB), expiresAt}`; display name ใช้ `username ?? displayUsername ?? "ผู้ใช้"`
  - `renewBoardObjectEditSession`: ตรวจสิทธิ์/สถานะบอร์ดซ้ำทุกครั้งก่อน renew (สิทธิ์หาย/ไม่ใช่ผู้จัดการ → ปฏิเสธก่อนถึง DO; archived คืน 409 `BOARD_ARCHIVED`)
  - `releaseBoardObjectEditSession`: idempotent release (actorId จาก session ที่ล็อกอิน; Worker ตรวจตรง actor/client)
  - `requireBoardObjectMutationSession`: บังคับ `editSessionId` + `clientInstanceId` (missing → 422 field errors) + verify กับ DO (ไม่ตรง/หมดอายุ → 409 `EDIT_SESSION_EXPIRED`)
  - `completeBoardObjectEditSession` / `cancelBoardEditSessions`: best-effort release หลัง commit (reason `saved`/`deleted`/`layer`/`replaced_media`/`board_archived`/`board_deleted`), catch + log แบบไม่มี secret; TTL ครอบคลุมถ้าล้มเหลว
  - `loadBoardActiveEditSummary`: เรียก list จาก DO; error → `[]` (degrade) แล้ว map เป็น `BoardActiveEditSummaryView`
- **Routes:**
  - ใหม่ `src/app/api/families/[familyId]/boards/[boardId]/objects/[objectId]/edit-session/route.ts`: `POST` (origin guard + `requireFreshUserSession` + strict acquire input), `PATCH` (origin guard + fresh session + renew input), `DELETE` (origin guard + `requireCurrentUserSession` + release input → 204); ตรวจ UUID board/object (404) และสิทธิ์ผ่าน service
  - `.../objects/[objectId]/route.ts` (PATCH/DELETE), `.../layer/route.ts`, `.../replace-media/route.ts`: เรียก `requireBoardObjectMutationSession` ใน `execute` ก่อน mutation (ไม่ตรวจ/ไม่กิน session บน idempotent replay), หลัง commit สำเร็จ (`!outcome.replayed`) เรียก `completeBoardObjectEditSession` ตาม reason; event emit เดิมยังอยู่
  - `.../archive/route.ts` + `boards/[boardId]/route.ts` (board delete): เรียก `cancelBoardEditSessions` หลัง commit (archive → `board_archived`, delete → `board_deleted`)
  - `state/route.ts` ผ่าน `loadBoardState` เติม `activeEditSummary` (cursor ยังอ่านก่อน DB เหมือนเดิม)
- **Error codes:** 409 `ACTIVE_EDIT_BUSY` (มี active session ของ object นั้น ไม่ว่าผู้ขอเป็นคนเดิมหน้าอื่นหรือคนอื่น), 409 `EDIT_SESSION_EXPIRED` (ไม่มี/ไม่ตรง/หมดอายุ/ถูกปล่อย/board archived ตอน renew), 422 `VALIDATION_FAILED` (missing fields), 409 `BOARD_ARCHIVED` (mutation บนบอร์ด archived) — ยังไม่มี rate limit (IT-014C)

### 4. Client editor + undo/redo UI

- `src/features/boards/utils/request-{acquire,renew,release}-board-edit-session.ts`: เรียก route ใหม่ผ่าน `sendJsonEnvelope` (release ใช้ `method: "DELETE"` + body)
- `request-delete-board-object.ts` / `request-set-board-object-layer.ts`: รับ/ส่ง `editSessionId` + `clientInstanceId` เพิ่ม (update/delete/layer/replace-media API ต้องมี)
- `src/features/boards/utils/build-board-object-undo-patch.ts` (+test): pure mapping `kind: "transform" | "payload" | "lock"` + target snapshot → `PATCH` fields (`transform`, payload field ตามชนิด object, `locked`); คืน `null` เมื่อไม่มี patch (ข้าม)
- `src/features/boards/hooks/use-board-object-editor.ts` (ปรับใหญ่):
  - `clientInstanceId` สร้างครั้งเดียวต่อ hook mount (`useRef` + `crypto.randomUUID()`) — ผูกกับหน้า/แท็บ ไม่ใช่แค่ userId; หน้าเก่า/แท็บอื่นจึงชน `ACTIVE_EDIT_BUSY` แม้เป็น user เดียวกัน
  - acquire ขี้เกียจ: เริ่มเมื่อ gesture pointer (move/resize/rotate), step/transform commit, payload save, lock/unlock, layer, delete, undo/redo — **selection อย่างเดียวไม่ acquire**; `acquireRef` dedupe คำขอซ้อนของ object เดียวกัน; pointer gesture เริ่มได้ระหว่าง acquire (collect pointer) แต่จะยังไม่ส่ง commit จน acquire สำเร็จ; ถ้า acquire ล้มเหลว gesture ถูกยกเลิก + แสดง notice (busy/start-session error)
  - renew timer ทุก 10s ระหว่างถือ session; release เมื่อ deselect/สลับ object/เปลี่ยน selection (`switch_object`), `pagehide`, unmount, mutation error, หรือก่อน acquire object อื่น; release เป็น best-effort (ถ้าพลาด TTL 30s ครอบคลุม); หลัง mutation สำเร็จ server auto-release แล้ว client ลืม ref (`forgetSession`) โดยไม่ยิง DELETE ซ้ำ; ถ้า error เป็น `ACTIVE_EDIT_BUSY`/`EDIT_SESSION_EXPIRED` จะลืม session ท้องถิ่น
  - payload edit ยังไม่ acquire จนกด save; step buttons/lock/layer/delete acquire ก่อนยิงจริง; error แสดงใน inspector/notice ตามเดิม (เพิ่ม prefix `objectEditSessionStartErrorPrefix`)
  - **History:** stack แยก undo/redo สูงสุด 50 รายการ ต่อ hook/หน้า/บอร์ด (in-memory, reset เมื่อ unmount/เปลี่ยนบอร์ด; ไม่ persist); บันทึก entry หลัง mutation transform/payload/lock สำเร็จ (รวม step/pointer/undo redo); `undo`/`redo` หา entry ล่าสุด → ถ้า object หายหรือ `latestKnownRevision !== current.revision` → drop entry + notice conflict โดยไม่ยิง; ถ้าไม่ตรง ส่ง PATCH ด้วย `expectedObjectRevision: current.revision` + patch `before`/`after` (acquire session ใหม่ทุกครั้งเพราะ session ถูกปล่อยหลัง save); 409 revision conflict → drop entry + notice (`undoConflictNotice`/`redoConflictNotice`) ไม่เขียนทับ; สำเร็จ → ย้าย entry ระหว่าง stack + อัปเดต object/revision + notice (`undoSuccessNotice`/`redoSuccessNotice`); conflict ไม่ล้าง stack ทั้งหมด (entry ของ object อื่นยังใช้ได้; entry เก่าของ object เดิมจะถูก skip ทีละรายการเมื่อลอง)
  - Keyboard: window `keydown` Ctrl/Cmd+Z (undo), Shift+Ctrl/Cmd+Z (redo), ไม่ทำงานใน input/textarea/select/contentEditable, ไม่ทำงานขณะ gesture/pending, archived → ignore; ปุ่มใน `BoardHistoryControls` disabled เมื่อ stack ว่างหรือ pending
- `src/features/boards/components/board-history-controls.tsx` (ใหม่, client leaf): กลุ่มปุ่ม `role="group"` `ประวัติการแก้ไข` + ปุ่ม `ย้อนกลับ`/`ทำซ้ำ` ใช้ `Button` เดิม; แสดงใน `board-detail-workspace.tsx` เฉพาะ `editor.editableBoard` (ไม่แสดงเมื่อ archived/read-only); `boards-content.ts` เพิ่มข้อความไทย; `globals.css` เพิ่ม `.our-board-history-controls` (flex wrap gap 8)
- **ไม่มี WS client sync:** editor ยังอ่าน/เขียนผ่าน REST + `router.refresh`/state เดิม; external change ตรวจผ่าน revision guard local + server 409; activeEditSummary/WS events ยังไม่มี UI consumer

## หลักฐาน

- Unit: **452 passed / 47 skipped** (143 passed / 14 skipped files; +6 tests: `board-edit-session.test.ts` 2, `build-board-object-undo-patch.test.ts` 4, worker constants alignment เพิ่ม 2 assertions) — `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test`, `pnpm build` ผ่าน (production build; ไม่มี dependency/migration ใหม่)
- Worker dev: `family-memory-realtime-dev.sarunya46mk.workers.dev` — `/health` 200, internal `GET .../edit-sessions` 200 `{sessions:[]}`, migration tag `v4`; helper upload ถูกลบ; worker เดิมไม่ถูกแตะ
- Targeted smoke `C:/Users/Mink/AppData/Local/Temp/opencode/smoke-it014b-edit-sessions-undo.mjs` (production build + dev DB `foundation_dev` + deployed dev Worker; owner fixture + temp viewer `tmp_board_ui_viewer_it014b`; board/2 objects ผ่าน API; **21 checks ผ่าน, EXIT=0**, log `smoke-it014b-run6.log`):
  - Backend/DO: acquire object A 200 (`{editSessionId, objectId, objectRevision:1, expiresAt}`) + WS event `edit_session_changed` active; `/state.activeEditSummary` แสดง session + `actorDisplayName`; user เดียวกันคนละ client instance → 409 `ACTIVE_EDIT_BUSY`; actor อื่น (viewer) acquire ขณะ owner ถือ → 409 message ระบุชื่อ owner; PATCH/DELETE ไม่มี session → 422; PATCH client ผิด → 409 `EDIT_SESSION_EXPIRED`; PATCH session ถูกต้อง → 200 revision 2 + event released (`releaseReason:"saved"`) + summary เคลียร์; ใช้ session ซ้ำ → 409; renew 200 + wrong client 409; release DELETE 204 + ซ้ำ 204; renew หลัง release 409; session TTL 300ms หมดอายุ → PATCH 409 `EDIT_SESSION_EXPIRED` + summary ว่าง; lock ด้วย session (owner) → 200 locked true, viewer acquire+unlock ด้วย session ใหม่ → 200 locked false; layer ไม่มี session 422 / มี session 200 + auto-release; archive (ขณะ viewer ถือ session) → renew ขณะ archived 409 (`BOARD_ARCHIVED`)/summary 0, unarchive 200, renew session เก่า 409 `EDIT_SESSION_EXPIRED` (พิสูจน์ release-all); delete object ด้วย session → 204 + summary 0
  - UI (Chromium desktop 1280×900, owner): เปิดบอร์ดจาก `/families/{familyId}/boards` → overlay/workspace, เลือก text object, history group + ปุ่มย้อนกลับ/ทำซ้ำ disabled เริ่มต้น; pointer drag → acquire session + PATCH 200 transform (300,200 → 371.32,241.49) + notice; ปุ่ม undo → กลับ (300,200) + revision +1, ปุ่ม redo → 371.32,241.49; step move right +24 → Ctrl+Z undo + Ctrl+Shift+Z redo ผ่าน; payload edit + save → undo กลับข้อความเดิม; lock → undo ปลดล็อกผ่าน session ใหม่; ตั้ง session ภายนอกถือ object (busy) → กด step แสดง notice เริ่มแก้ไขไม่สำเร็จ/กำลังถูกแก้ไข → release แล้วกด step ซ้ำสำเร็จ; external PATCH x=500 → undo conflict 409 + notice "ไม่สามารถย้อนกลับรายการนี้ได้ เนื่องจากข้อมูลถูกแก้ไขจากที่อื่น" + skip 3 stale entries จนปุ่ม undo disabled โดย x คงเป็น 500; ไม่มี page error ทั้ง owner/viewer
  - Cleanup ตรวจแล้ว (`check-it013d-cleanup.mjs`): `fixtureBoards:0, familyBoards:0, viewerUsers:0, orphanUploads:0, rateLimit:0, orphanBoardObjects:0`; media เดิมคงอยู่
- **ยังไม่ได้รัน:** full e2e/integration suites, mobile/touch/reduced-motion/axe ของ IT-014B UI (เดิมมีหลักฐาน IT-013D), multi-client 10 editors+viewers/200 objects capacity proof, Hibernation eviction/DO restart ระหว่างถือ session, expiry รอจริง 30s (ใช้ internal TTL 300ms), production/proof Worker deploy

## ข้อจำกัด / ต่อไป

- **Breaking change ภายในต่อ API เดิม:** object `PATCH`/`DELETE`/`PUT layer`/`POST replace-media` ต้องมี `editSessionId` + `clientInstanceId` แล้ว; client เก่า/สคริปต์เดิมที่ไม่มีจะได้ 422 `VALIDATION_FAILED`; UI editor ปรับแล้ว (smoke IT-013B/D เดิมไม่ได้รันซ้ำในรอบนี้)
- **Best-effort release/cancel:** `completeBoardObjectEditSession` และ `cancelBoardEditSessions` เรียก DO หลัง commit แบบ best-effort; ถ้า Worker ล่ม/ช้า session อาจยัง active ใน DO จนครบ TTL 30s (renew/verify ผูกกับสิทธิ์/สถานะบอร์ดที่ Next จึงไม่ทำให้ archived/revoked แก้ได้ แต่ `ACTIVE_EDIT_BUSY` อาจค้างชั่วคราว); ต้องมี durable outbox/reconciliation + internal cancel-on-revoke ใน IT-014C
- **ยังไม่มี WS/command integration:** editor ยังไม่ consume WS events หรือ `/state`; ไม่มี command query endpoint/ผลคำสั่งเดิม/idempotency store ใน DO; session ไม่ผูกกับ WebSocket connection โดยตรง (clientInstanceId ต่อหน้า + TTL/renew/pagehide แทน); การปิดแท็บแบบไม่ยิง `pagehide` (crash/เน็ตขาด) จะปล่อยเมื่อ TTL หมด; WS disconnect release ทันทีเป็น IT-014C
- **Undo/redo จำกัด:** รองรับเฉพาะ transform/payload/lock; create/delete/layer ไม่อยู่ใน history; stack เป็น in-memory ต่อหน้า (หายเมื่อ reload/unmount/เปลี่ยนบอร์ด); conflict skip ทีละ entry (ผู้ใช้อาจต้องกด undo ซ้ำเพื่อข้าม entry เก่าของ object เดิม); keyboard shortcut ใช้ Ctrl/Cmd+Z (ไม่รวม alternative เช่น Ctrl+Y)
- **Payload typing ไม่ acquire จนกด save:** ผู้อื่นอาจแก้ object ระหว่างพิมพ์ได้ (จะได้ 409 `REVISION_CONFLICT`/`EDIT_SESSION_EXPIRED` ตามลำดับ ไม่เขียนทับ); ไม่มี draft/unsaved sync
- **Worker self-contained:** ค่าคงที่/ข้อความ error mirror ระหว่าง domain กับ Worker (unit คุมค่าคงที่; ข้อความไทย mirror มือ); deploy ยังทำผ่าน compiled artifact + helper Worker ชั่วคราว (ไม่มี wrangler/cf ใน repo) — production deploy config ยังเป็น Phase 6
- **ค่า lease 30s/renew 10s, history 50, SSOT ของ active summary** เป็น v1 candidate รอ capacity/device proof (OPEN-06/IT-014C); `confirmActiveEdits` ของ archive ยังไม่บังคับใช้ (archive ตัดสินที่ server + ยกเลิก session ทันที; UI confirm เดิมยังใช้)
- ยังไม่รัน full e2e/integration/full-page axe/device/Firefox/Safari/real screen reader/perf/production-proof deploy; UI smoke ครอบเฉพาะ desktop Chromium; ยังไม่มี UI แสดง presence/ผู้กำลังแก้จาก `activeEditSummary` (แม้ `/state` จะคืนข้อมูลแล้ว)
