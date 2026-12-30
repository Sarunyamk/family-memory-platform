# ADR-0148 — IT-014B increment 2 Object create/delete/layer undo + page-scoped per-board history

วันที่: 2026-12-30
สถานะ: implemented + verified + committed 2026-12-30 (code `0834030`); docs commit แยก topic
เกี่ยวข้อง: [ADR-0019](0019-board-object-edit-reservation-and-safe-undo.md), [ADR-0020](0020-server-authoritative-board-commands.md), [ADR-0136](0136-it013b-board-objects-reactions-and-media-references.md), [ADR-0138](0138-it013d-board-editor-and-m4-first-slice.md), [ADR-0140](0140-it014b-active-edit-sessions-and-undo-redo.md), [ADR-0147](0147-it013e-board-image-crop-and-replace-media-ui.md), [board-collaboration.md](../board-collaboration.md), [board-realtime-contract-draft.md](../board-realtime-contract-draft.md), [work-plan.md](../work-plan.md) ขั้น 2, [OPEN-08](../open-questions.md)

## บริบท / ขอบเขต

- ต่อจาก IT-014B (`d70566e`, ADR-0140) ซึ่ง undo/redo ครอบเฉพาะ transform/payload/lock และ history อยู่ใน hook (หายเมื่อปิด overlay/สลับบอร์ด):
  - **Object create undo/redo:** การสร้างวัตถุผ่านแถบเพิ่มวัตถุ (ข้อความ/โน้ต/แท็กสมาชิก/สติ๊กเกอร์) และ media panel (รูปภาพ) ถูกบันทึกเป็น history entry `create`; Undo = DELETE วัตถุที่สร้าง (ตรวจ revision/สิทธิ์/lock) แล้วเก็บ snapshot ไว้ทำ Redo; Redo = POST สร้างวัตถุใหม่ด้วย type/transform/payload/layer เดิม (id ใหม่, revision 1, creator = ผู้ทำ)
  - **Object delete undo/redo:** การลบวัตถุถูกบันทึกเป็น entry `delete`; Undo = `POST /objects/restore` คืนวัตถุจาก snapshot ที่ server เก็บไว้กับ DELETE idempotency record (K1 24 ชม.) โดยคง objectId, creator credit เดิม, transform, payload/crop, layer, MediaReference และ reactions; Redo = DELETE วัตถุที่คืนอีกครั้งผ่าน edit session
  - **Layer undo/redo:** `sendLayer` (front/back) push history entry `layer`; Undo/Redo = PATCH object ด้วย `layer` เดิม/ใหม่ (ค่า layer แม่นยำไม่ใช่แค่ front/back) โดยตรวจ revision/lock/สิทธิ์เดิม
  - **Per-board history คงอยู่ข้ามการกลับภาพรวม/สลับบอร์ดในหน้า Boards เดียวกัน:** ย้าย history stacks + known revisions ไป `BoardHistoryStore` ที่ `BoardsExplorer` เป็นเจ้าของ (`useState` ต่อการ mount ของหน้า `/boards`); ปิด overlay/เปิดบอร์ดอื่นแล้วกลับมาบอร์ดเดิมยัง undo/redo ได้; refresh/ออกจากหน้า Boards เริ่มใหม่; บอร์ดที่ถูกลบ removes history; conflict skip/deep revision guard เดิมยังใช้กับทุก entry kind
- **ไม่อยู่ในรอบนี้ / ค้างต่อ:**
  - Undo/redo ของ **การจัดตำแหน่ง/ขนาดแผ่นบอร์ด (`sheet-layout`)** ใน explorer ยังไม่ทำ (contract ระบุไว้ใน coverage; ต้องมี history ร่วมกับมุมมอง canvas)
  - History ข้าม refresh/ข้ามหน้าหรือแท็บ (ตาม ADR-0019 ต้องเริ่มใหม่) — ไม่ persist ที่ server/localStorage; หลายแท็บแยกกันโดยธรรมชาติ
  - Multi-client conflict/ordering แบบ WS ลึกกว่าเดิม, full e2e/integration/Firefox/Safari/device/real screen reader/perf, mobile/reduced smoke ของ undo flow ใหม่ (ใช้ interaction เดิมของ IT-013D/IT-013E)
  - IT-014C increment 7/production, M4 Card Shuffle/mood triggers, IT-011 media 2C/consent hold, IT-016 security/CSP, proof/staging/production migration deploy

## การตัดสินใจ / Implementation

### 1. Domain/API (`board-object-restore.ts`, `board-object.ts`, constants)

- `src/domain/constants/board-objects.ts`: `BOARD_OBJECT_AUDIT_ACTIONS.restore = "board_object_restore"`
- `src/domain/constants/idempotency.ts`: `IDEMPOTENCY_ACTIONS.boardObjectRestore = "families.boards.objects.restore"`
- `src/domain/schemas/board-object-restore.ts` (+test): `restoreDeletedBoardObjectInputSchema` (`{ objectId }` strict) และ `deletedBoardObjectSnapshotSchema` (server-generated snapshot: `familyId`, `boardId`, `object` raw row fields + createdAt, `reactions[{ userId, reaction, createdAt }]`)
- `src/domain/schemas/board-object.ts`: `updateBoardObjectInputSchema` เพิ่ม `layer` (layer bounds เดิม ±1e9) — `locked` ยังห้ามผสมกับ field อื่น; test ปรับ/เพิ่ม

### 2. Server: delete snapshot + restore route/service + layer PATCH

- `src/server/boards/board-objects.ts`: `updateBoardObject` รองรับ `input.layer` → set `layer` ตามค่าที่ขอ (ผ่าน lock/revision/สิทธิ์เดิม), audit update `fields: ["layer"]` + `layerBefore/layerAfter`, outbox `object_updated` เดิม
- `src/server/boards/board-object-lifecycle.ts`: `deleteBoardObject` คืน `DeletedBoardObjectSnapshot` (raw row + raw reactions) ก่อนลบ; ยังลบ MediaReference/object/audit/outbox เดิม
- `src/app/api/.../objects/[objectId]/route.ts` DELETE: เก็บ snapshot เป็น `data` ของ `executeIdempotentMutation` (response ยัง 204; snapshot ถูกเก็บใน idempotency_record.resultJson ของ DELETE)
- **ใหม่** `src/server/boards/board-object-restore.ts` + route `src/app/api/.../objects/restore/route.ts` (`POST`, origin guard, fresh session, strict `{objectId}`, K1 idempotency key):
  - ค้นหา DELETE idempotency record ล่าสุดของ actor นั้น (`actorScope = user:{actorId}`, action `families.boards.objects.delete`, resultResourceId = objectId, completed, ยังไม่หมดอายุ) → parse snapshot → ตรวจ family/board/objectId ตรง
  - ตรวจสิทธิ์ปัจจุบันด้วย `canManageBoardObject` (object creator เดิม / board creator / `board.manage_all` — actor ต้องเป็นผู้ลบและยังมีสิทธิ์), board active, active membership; วัตถุยังไม่มีอยู่
  - ตรวจ dependency: image media ต้องมีใน family และ aspect/geometry ยังอยู่ในแผ่น; sticker assetId ต้องถูกต้อง; member tag member หาย → `memberId = null` (placeholder เดิม); creator user ต้องมี
  - สร้าง `board_object` ด้วย `id` เดิม, creator เดิม, layer/transform/payload/mediaId/memberId เดิม, `revision = snapshot.revision + 1`, `createdAt` เดิม; คืน `media_reference` slot `image`; คืน raw reactions (เฉพาะ user ที่ยังมีอยู่)
  - Audit `board_object_restore` (metadata-only), outbox `object_created` event (flush หลัง route สำเร็จ), replay ผ่าน restore idempotency เดิม; เงื่อนไข restore ไม่ได้ (ไม่มี snapshot/หมดอายุ/วัตถุมีอยู่แล้ว/media หาย/geometry ใช้ไม่ได้) → 409 `REVISION_CONFLICT` (client conflict-skip)
  - **ไม่ใช่ trash/restore ถาวร:** ไม่มี route list/กู้คืนข้ามรอบ; ค้นได้เฉพาะ actor ที่ลบและภายใน K1 24 ชม.; ไม่มี migration/ตารางใหม่

### 3. Client history store + hook (`board-history-store.ts`, `use-board-object-editor.ts`)

- **ใหม่** `src/features/boards/utils/board-history-store.ts` (+test): `createBoardHistoryStore()` → `get/clear/remove` ต่อ boardId; `pushBoardHistoryEntry(state, entry, max)` จัดการ undo stack ≤50, clear redo, `latestRevisions` ต่อ objectId; `BoardHistoryEntryKind = "transform" | "payload" | "lock" | "layer" | "create" | "delete"`
- `src/features/boards/components/boards-explorer.tsx`: สร้าง store ต่อการ mount หน้า (`useState(createBoardHistoryStore)`) ส่งผ่าน `BoardDetailOverlay` → `BoardDetailWorkspace` → hook; ลบบอร์ด → `historyStore.remove(boardId)`; ปิด overlay/สลับบอร์ดไม่ล้าง
- `src/features/boards/utils/build-board-object-undo-patch.ts` (+test): เพิ่ม `kind: "layer"` → `{ layer: target.layer }`
- **ใหม่** `src/features/boards/utils/build-board-object-create-input-from-view.ts` (+test): แปลง snapshot เป็น `CreateBoardObjectInput` (text/sticky/sticker/image+mediaId+crop/member_tag+memberId + transform + layer); คืน `null` เมื่อ media/member placeholder หรือ sticker id ไม่ถูกต้อง (redo conflict-skip)
- `src/features/boards/utils/request-restore-board-object.ts` (ใหม่): `POST .../objects/restore` `{ objectId }` + `Idempotency-Key`
- `use-board-object-editor.ts`:
  - ใช้ store แทน ref stacks เดิม; `canUndo/canRedo` จาก `historyStoreInstance.get(board.boardId)` และ false เมื่อ archived; `clearHistory` = clear เฉพาะบอร์ด (`reloadBoard` เดิม); `recordObjectCreated(object)` → push entry `create` (เรียกจาก workspace เมื่อ add-object bar/media panel สร้างสำเร็จ)
  - `sendLayer` สำเร็จ → push `layer`; `deleteObject` สำเร็จ → push `delete` (`before = object, after = null`)
  - Undo/redo branches: `create` undo = `deleteHistoryObject(current)` (known revision + canManage + unlocked; DELETE ผ่าน edit session; เก็บ `after = current` ไว้ redo; ลบ object/selection) / redo = `requestCreateBoardObject` จาก `buildBoardObjectCreateInputFromView` → entry อัปเดต `objectId/after = created`, เพิ่ม/เลือกวัตถุใหม่; `delete` undo = `requestRestoreBoardObject` (409 conflict → drop + conflict notice) / redo = `deleteHistoryObject(current)`; `layer`/`transform`/`payload`/`lock` ใช้ `applyHistoryPatch` เดิม (PATCH + edit session; layer ส่ง `{layer}`)
  - `finishHistoryAction`: ย้าย entry ระหว่าง stack, อัปเดต known revision/ลบ key เมื่อลบ/สร้าง new id, เรียก `onObjectAdded(object, "")` + select เมื่อ restore/redo create, `onObjectDeleted` เมื่อ delete, notices เดิม (`undoSuccessNotice`/`redoSuccessNotice`/conflict notices); conflict skip = pop entry เดียว ไม่เขียนทับ
  - `onObjectAdded` callback prop เพิ่ม (workspace ส่ง `state.applyObjectAdded`); workspace `handleObjectCreated`/`handleMediaObjectAdded` เรียก `editor.recordObjectCreated(object)` ก่อน `onObjectAdded`

## หลักฐาน

- Unit: **469 passed / 47 skipped** (149 passed / 14 skipped files; +6 tests: restore schemas 2, history store 2, create-input-from-view 2; + layer undo-patch assertion / schema layer case ปรับ test เดิม) — `pnpm format:check`, `pnpm lint` (0 warnings; ปรับ hook ให้ ESLint react-hooks ผ่าน: refs updates ใน effect, local store ด้วย `useState`, helper `currentTimeMs`), `pnpm typecheck`, `pnpm test`, `pnpm build` ผ่าน
- Targeted smoke `smoke-it014b-inc2-object-undo.mjs` (production build + dev DB `foundation_dev` + dev Worker; owner fixture + temp `family_owner` manager `tmp_board_owner_it014bu2`; log `smoke-it014b-inc2-run2.log`) — **PASS**:
  - API delete→restore: image object (layer 0, crop 0.1/0.2/0.6/0.5, owner Like) DELETE 204 → media_reference 0 → restore 200 คืน objectId เดิม, creator เดิม, layer 0, revision +1 (2), crop/media เดิม, likeCount 1 + viewerReaction like, media_reference 1 แถว; restore replay key เดิม 200 ค่าเดิม; restore object ที่มีอยู่ด้วย key ใหม่ 409 `REVISION_CONFLICT`
  - API manager delete→restore: manager (`family_owner`) ลบ text object ของ owner (LIKE 1) → owner restore 409 (ไม่มี delete record ของตน) → manager restore 200 คง `creatorUserId = ownerId`, `creator.displayName = owner username`, payload text เดิม, `likeCount 1`, `viewerReaction null`; expiry: ลบ sticky แล้วแก้ `idempotency_record.expiresAt` เป็นอดีต → restore 409
  - UI create undo/redo: สร้างข้อความผ่าน toolbar (POST 201) → undo (DELETE 204) วัตถุหาย + notice "ย้อนกลับรายการแล้ว" → redo (POST 201) วัตถุใหม่ id ต่าง, ข้อความ/transform/layer เดิม, creator เดิม, layer `text1Layer`
  - UI conflict skip: สร้างข้อความใหม่แล้ว manager PATCH transform externally (revision 2) → undo create ขึ้น notice conflict, ไม่มี DELETE/PATCH, วัตถุยังอยู่ revision 2
  - UI layer: เลือก text object (`layer 1`) → "นำหน้า" (PUT layer 200 → layer 4) → undo (PATCH body `{layer:1}` 200) → redo (PATCH body `{layer:4}` 200) + notice
  - UI delete/undo/redo: image object → "ลบวัตถุ" + confirm (DELETE 204) → undo (POST `/objects/restore` body `{objectId}` 200) คืน object เดิมพร้อม crop/likeCount/layer + inspector รูปภาพ + notice → redo (DELETE 204) หายอีกครั้ง
  - UI page-scoped history: ปิด overlay → เปิดบอร์ด B (history ว่าง) → สร้างข้อความ (undo enabled) → กลับมาบอร์ด A (history ยังอยู่) → undo คืน image object ผ่าน restore 200; reload หน้า → ทั้งบอร์ด A/B undo/redo disabled (history reset)
  - ไม่มี page errors; cleanup DB: fixtureBoards 0, familyBoards 0, orphanUploads 0, existingMedia 1, rateLimit 0, orphanBoardObjects 0, outbox orphans 0, idempotency รอบนี้ 0, manager user/membership 0, orphan `media_reference` 0; screenshots `boards-smoke-it014b-u2/01-created.png` … `04-history-after-switch.png`
- **ยังไม่รัน:** full e2e/integration, mobile/touch/reduced-motion/axe ของ undo flow ใหม่ (ใช้ interaction เดิมของ IT-013D/E), sheet-layout undo, conflict/ordering หลาย client กับ restore, production deploy

## ข้อจำกัด / ต่อไป

- **Restore window ผูกกับ DELETE idempotency record (K1 24 ชม.) และต้องมี `Idempotency-Key` ตอน DELETE (UI ส่งเสมอ):** ถ้า DELETE ไม่มี key/record หมดอายุ/media หาย/geometry ใช้ไม่ได้/วัตถุมีอยู่แล้ว → restore ไม่ได้ (409 `REVISION_CONFLICT` → conflict skip); เฉพาะผู้ลบเท่านั้นกู้ได้ (ผู้ดูแลคนอื่นที่ไม่ได้ลบไม่ได้ record ของตน); restore bump revision เป็น `old+1`, คง createdAt เดิม, คืน reactions raw เท่าที่ user ยังมีอยู่; snapshot เก็บใน idempotency_record.resultJson (payload ข้อความ ≤2000 + reactions) ไม่มี retention เกิน K1
- **Redo create ได้ objectId ใหม่** (POST create ปกติ; content/transform/layer เดิมแต่ createdAt/updatedAt ใหม่, revision 1) — ไม่ได้คืน id เดิมเหมือน delete restore; ถ้า media/member placeholder ถูกใช้ระหว่างนั้นจะ conflict-skip
- **Layer undo ผ่าน PATCH object `{layer}`** (audit `board_object_update` fields `layer` ไม่ใช่ `board_object_layer`), ยังตรวจ lock/revision/สิทธิ์เดิม; front/back command ยังใช้ layer route เดิม
- **History scope:** per open Boards page ต่อบอร์ด (ไม่ persist ข้าม refresh/แท็บ; ไม่มี server history); ปิด overlay/สลับบอร์ดยังอยู่จนออกจากหน้า Boards; board delete removes history; archived ปิด controls/คีย์ลัด/server ปฏิเสธ แต่ถ้า unarchive ในหน้าเดิม history เดิมที่ยังผ่าน revision guard อาจใช้ได้ (ยังไม่ clear ตอน archive)
- **ยังค้าง:** sheet placement/resize undo (contract coverage), M4 Card Shuffle/mood triggers, IT-014C inc7/production (`ROOM_APP_URL`+cron จริง/alert exporter/profile-photo upload UI+CSP/DO Hibernation/production/free-tier proof), IT-011 media 2C/consent hold, IT-016 CSP/security, full e2e/integration/Firefox/Safari/device/real screen reader/perf, proof/staging/production migration deploy
