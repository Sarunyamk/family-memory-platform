# ADR-0149 — IT-014B increment 3 Sheet placement undo/redo + unified per-board LIFO history

วันที่: 2026-12-30
สถานะ: implemented + verified + committed 2026-12-30 (code `b4b5477`); docs commit แยก topic
เกี่ยวข้อง: [ADR-0019](0019-board-object-edit-reservation-and-safe-undo.md), [ADR-0020](0020-server-authoritative-board-commands.md), [ADR-0137](0137-it013c-boards-canvas-ui-and-media-selection.md), [ADR-0140](0140-it014b-active-edit-sessions-and-undo-redo.md), [ADR-0148](0148-it014b-object-create-delete-layer-undo-and-page-scoped-history.md), [board-collaboration.md](../board-collaboration.md), [work-plan.md](../work-plan.md) ขั้น 2, [OPEN-08](../open-questions.md)

## บริบท / ขอบเขต

- ต่อจาก IT-014B increment 2 (`0834030`, ADR-0148) ซึ่ง per-board history ครอบ object create/delete/layer/transform/payload/lock แล้ว แต่ยังไม่ครอบ **การจัดตำแหน่ง/ขนาดแผ่นบอร์ด (`sheet-layout`)** ตาม ADR-0019 ("ย้อนคำสั่งของตน...รวมจัดตำแหน่ง/ขนาดแผ่นตามสิทธิ์; ตรวจสิทธิ์แผ่นปัจจุบัน ไม่ย้อนทั้งพื้นที่รวมทับคนอื่น"):
  - **Sheet history entry:** การย้ายแผ่นบอร์ดด้วย drag handle หรือปุ่มลูกศรบน canvas (`useBoardSheetPlacement.commitPosition`) push entry `kind: "sheet"` เก็บ snapshot `{x, y, width, height}` ก่อน/หลังลงใน per-board history stack เดียวกับ object entries (unified LIFO)
  - **Canvas controls:** แต่ละแผ่นแสดงปุ่มย้อน/ทำซ้ำการจัดวาง (44px, กลุ่ม `role="group"` `ประวัติการจัดวางแผ่น: {ชื่อบอร์ด}`) เมื่อ top ของ undo หรือ redo stack ของบอร์ดนั้นเป็น `sheet` entry; ถ้า top เป็น object command (ใหม่กว่า) ปุ่ม canvas จะซ่อนตาม LIFO — ต้องย้อน object นั้นใน overlay ก่อน (overlay รองรับทั้งสองชนิด)
  - **Overlay controls:** `BoardHistoryControls` เดิมใช้ stack เดียวกัน; `useBoardObjectEditor` รองรับ `kind: "sheet"` โดยเรียก `PUT /sheet-layout` ด้วย snapshot เป้าหมาย + `expectedSpaceRevision` ปัจจุบันของบอร์ด แล้วอัปเดต board detail + list item ผ่าน `onBoardUpdated(view, "")` (`onSheetUpdated`)
  - **Conflict/precondition:** ตรวจ local sheet snapshot ว่าตรงกับ state ที่คาด (undo คาด `after`, redo คาด `before`) มิฉะนั้น drop entry + แจ้ง conflict notice โดยไม่ยิง; ยิงแล้ว server ตอบ 409 `REVISION_CONFLICT` (spaceRevision เปลี่ยนจากคนอื่น) → drop entry + แจ้ง notice "ไม่สามารถย้อนกลับ/ทำซ้ำรายการนี้ได้ เนื่องจากข้อมูลถูกแก้ไขจากที่อื่น" ไม่เขียนทับ; Canvas error panel มีปุ่ม "โหลดข้อมูลล่าสุด" (placement reload) เดิม
  - **ไม่รวม:** auto-scatter ตอนสร้างบอร์ด (`handleBoardCreated`) ไม่บันทึก history (เป็น lifecycle/metadata ของการสร้างบอร์ด), ปุ่ม keyboard shortcut ใน canvas (มีปุ่มต่อแผ่น + overlay Ctrl/Cmd+Z เดิม), UI resize แผ่น (ไม่มีอยู่ในฟีเจอร์; snapshot เก็บ width/height ไว้รองรับอนาคต)
- **ไม่มีการเปลี่ยน:** backend/schema/migration/dependency/Worker (ใช้ `PUT sheet-layout` + `expectedSpaceRevision` + 409 `REVISION_CONFLICT` เดิม)
- **ไม่อยู่ในรอบนี้ / ค้างต่อ:** full e2e/integration/Firefox/Safari/device/real screen reader/mobile-reduced-axe ของ sheet controls, IT-014C increment 7/production, M4 Card Shuffle/mood triggers, IT-011 media 2C, IT-016 security/CSP, proof/staging/production migration deploy

## การตัดสินใจ / Implementation

### 1. Unified per-board history store (`board-history-store.ts`)

- `BOARD_HISTORY_MAX_ENTRIES = 50` ย้ายมาเป็นค่ากลางใน store (hook เดิมใช้ 50)
- Types: `BoardObjectHistoryEntry` (objectId/kind/before/after เดิม) | `BoardSheetHistoryEntry` (`kind: "sheet"`, `before`/`after` = `BoardSheetSnapshot {x,y,width,height}`) → `BoardHistoryEntry` union; `BoardObjectHistoryKind` = transform/payload/lock/layer/create/delete; `BoardHistoryEntryKind` รวม `"sheet"`
- `boardSheetSnapshotsEqual(a, b)`; `pushBoardSheetHistoryEntry({state, before, after, maxEntries})` สร้าง entry (uuid) แล้ว push ผ่าน `pushBoardHistoryEntry`
- `pushBoardHistoryEntry` ยังคง: ตัด undo stack ≤ max, เคลียร์ `redo` ของบอร์ดนั้นทุกครั้ง (ทั้ง object และ sheet commands), อัปเดต `latestRevisions[objectId]` เฉพาะ object entries (`sheet` entry ไม่แตะ)
- Store ยังคง page-scoped per boardId ที่ `BoardsExplorer` (`useState(createBoardHistoryStore)`); board delete → `remove(boardId)`; refresh/ออกหน้า Boards → reset

### 2. Sheet placement hook (`use-board-sheet-placement.ts`)

- รับ `historyStore: BoardHistoryStore`; `commitPosition` เก็บ `beforeSnapshot` (sheet ปัจจุบัน) ก่อนยิง, หลัง PUT สำเร็จ push sheet entry ด้วย `envelope.data.sheet` (ถ้าไม่เท่าเดิม), bump local history tick, `onBoardUpdated(envelope.data)`
- `applyHistoryMove(board, "undo"|"redo")`: ตรวจ `canMoveBoard` + ไม่กำลัง saving; top stack ต้องเป็น `sheet`; `expectedCurrent = undo ? entry.after : entry.before`, `target = undo ? entry.before : entry.after`; local snapshot ไม่ตรง → drop entry + `setErrorMessage(undo/redoConflictNotice)`; ตั้ง saving, `PUT sheet-layout` `{...target, expectedSpaceRevision: board.spaceRevision}` + idempotency key; 409 `REVISION_CONFLICT` → drop entry + conflict notice; error อื่น → `placementErrorPrefix` + notice (entry คงอยู่); สำเร็จ → ย้าย entry ระหว่าง stack, bump tick, `updatePreview(null)`, `onBoardUpdated(envelope.data)`
- `canUndoSheet(board)` / `canRedoSheet(board)` true เมื่อ canMoveBoard, ไม่ saving, และ top ของ stack เป็น `sheet`; return `undoSheet`/`redoSheet`
- `BoardsCanvas` รับ `historyStore` (จาก `BoardsExplorer`) ส่งเข้า hook; render `.our-board-sheet-history` ใน `.our-board-canvas-sheet-wrap` เมื่อ `canUndoSheet || canRedoSheet` เท่านั้น: ปุ่ม 44px ไอคอน SVG original (aria-hidden) `aria-label` `ย้อนการจัดวาง: {name}` / `ทำซ้ำการจัดวาง: {name}`, `disabled` ตาม can*; `onPointerDown`/`onClick` `stopPropagation` กัน pan/drag; CSS `.our-board-sheet-history`/`-button`/`-icon` top-right offset ซ้ายของ drag handle + `transform: scale(var(--canvas-inv-zoom, 1))`; reduced-motion ปิด transition ของปุ่ม (เพิ่มใน selector เดิม)
- Copy ใหม่ `boards-content.ts`: `sheetHistoryControlsLabel`, `sheetUndoAction`, `sheetRedoAction`

### 3. Overlay editor support (`use-board-object-editor.ts`)

- Param ใหม่ `onSheetUpdated: (view: BoardView) => void`; workspace ส่ง `(view) => onBoardUpdated(view, "")` (`applyBoardUpdate` อัปเดต detail + sync list item ผ่าน `onSyncedRef` -> `wall.syncBoardDetail`) — notice ใช้ `savedNotice` ของ editor (`undoSuccessNotice`/`redoSuccessNotice`)
- `applySheetHistory(target, expectedCurrent)`: archived → handled; local sheet snapshot ไม่ตรง → drop; `setPendingId("sheet-history")` กันปุ่ม/reentrancy; `PUT sheet-layout` ด้วย `expectedSpaceRevision: boardRef.current.spaceRevision`; 409 → drop + conflict notice; error อื่น → error notice; สำเร็จ → `onSheetUpdated(envelope.data)` (entry ถูกย้าย stack โดย `finishHistoryAction`)
- `undo()`/`redo()` branch `entry.kind === "sheet"` ก่อน create/delete/object branches; `finishHistoryAction` รองรับ union: `entryPatch` ใช้เฉพาะ object entry, อัปเดต `latestRevisions`/`onObjectAdded/Updated/Deleted` เฉพาะ object results; sheet entry แค่ย้าย stack + notice
- `canUndo/canRedo` ใน overlay = stack ของบอร์ดมีความยาว > 0 (ทั้ง object/sheet) และไม่ archived; preview/lock/undo/redo conflict logic เดิมไม่เปลี่ยน

## หลักฐาน

- Unit: **470 passed / 47 skipped** (149 passed / 14 skipped files; +1 test unified stack sheet/object, redo clearing, snapshot compare, latestRevisions untouched) — `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test`, `pnpm build` ผ่าน; ไม่มี dependency/migration/Worker change
- Targeted smoke `smoke-it014b-inc3-sheet-undo.mjs` (production build + dev DB `foundation_dev` + dev Worker; owner fixture + temp `family_owner` `tmp_board_owner_it014bu3`; log `smoke-it014b-inc3-run1.log`) — **PASS**:
  - fixtures: board A sheet `(120,90,960,640)` spaceRevision 2, board B `(1140,90)` spaceRevision 2
  - canvas drag A (+90,+55) → PUT sheet-layout expectedSpaceRevision 2 → sheet `(319,212)` spaceRevision 3; per-sheet history group แสดง undo enabled / redo disabled; canvas undo → PUT target A0 expectedSpaceRevision 3 → API A0 spaceRevision 4, DOM กลับ A0, undo disabled/redo enabled; canvas redo → PUT target A1 expectedSpaceRevision 4 → API A1 spaceRevision 5, DOM A1
  - overlay A: history undo enabled (sheet entry) → PUT target A0 expectedSpaceRevision 5 → API A0 spaceRevision 6 + notice "ย้อนกลับรายการแล้ว"; close overlay → DOM A0; canvas group redo enabled; reopen overlay redo → PUT target A1 expectedSpaceRevision 6 → API A1 spaceRevision 7 + notice "ทำซ้ำรายการแล้ว"; DOM A1
  - unified LIFO: สร้างข้อความใน overlay (POST 201) → close overlay → canvas sheet history group ซ่อน (`count 0`); reopen overlay undo object (DELETE 204) → close → canvas group กลับมา (undo enabled, redo disabled เพราะ top redo เป็น object create); canvas undo sheet → PUT target A0 expectedSpaceRevision 7 → DOM A0; canvas redo sheet → PUT target A1 expectedSpaceRevision 8 → DOM A1
  - conflict skip: drag B → B1 `(1070,155)` spaceRevision 3; manager (`family_owner`) PUT external sheet `(910,235)` expectedSpaceRevision 3 → 200 spaceRevision 4; owner canvas undo (local stale) → PUT target B0 expectedSpaceRevision 3 → **409 `REVISION_CONFLICT`**; notice "ไม่สามารถย้อนกลับรายการนี้ได้ เนื่องจากข้อมูลถูกแก้ไขจากที่อื่น"; canvas group หาย (entry drop), API B ยังเป็น external sheet spaceRevision 4 (ไม่ overwrite); กด "โหลดข้อมูลล่าสุด" → DOM อัปเดตเป็น external sheet
  - refresh หน้า Boards → `.our-board-sheet-history` count 0 + overlay A undo/redo disabled (history reset)
  - ไม่มี page errors; cleanup DB: fixtureBoards 0, familyBoards 0, orphanUploads 0, existingMedia 1, rateLimit 0, orphanBoardObjects 0, outbox orphans 0, idempotency รอบนี้ 0, manager user 0; screenshots `boards-smoke-it014b-u3/01-sheet-moved.png`, `02-sheet-conflict.png`
- **ยังไม่รัน:** full e2e/integration, mobile/touch/reduced/axe ของปุ่ม sheet history ใหม่, Firefox/Safari/device/real screen reader/perf, production deploy

## ข้อจำกัด / ต่อไป

- **Canvas sheet controls แสดงเฉพาะเมื่อ top stack เป็น sheet entry:** ถ้ามี object command ใหม่กว่าบนบอร์ดเดียวกัน ปุ่มจะซ่อนจนกว่าจะย้อน object นั้นใน overlay (LIFO ถูกต้อง; ไม่มี keyboard shortcut สำหรับ sheet undo ใน canvas — ใช้ปุ่มต่อแผ่นหรือเปิด overlay แล้ว Ctrl/Cmd+Z)
- **Conflict skip ใน overlay ไม่ auto-reload detail:** หลัง 409 `REVISION_CONFLICT` entry ถูก drop + notice แสดง แต่ board detail อาจยังเป็น sheet เก่าจนกว่าจะ reload/เปิดใหม่; ใน canvas มีปุ่ม "โหลดข้อมูลล่าสุด" ใน error panel (smoke พิสูจน์แล้ว)
- **UI ยังไม่มี sheet resize:** snapshot เก็บ width/height และ undo/redo ส่งครบทั้ง 4 ค่า รองรับเมื่อมี resize UI; ปัจจุบันทดสอบการย้ายตำแหน่ง (x/y) เท่านั้น; auto-scatter ตอนสร้างบอร์ดไม่เข้า history (สร้าง/ลบบอร์ด/metadata ไม่อยู่ใน Undo ตาม ADR-0019)
- History ยังเป็น in-memory ต่อหน้า Boards (reset เมื่อ refresh/ออกหน้า; แยกต่อแท็บ/หน้า; หลายหน้าของ user เดียวกันไม่ปนกัน); archived ซ่อนปุ่ม/คีย์ลัดและ canUndo false; board delete removes history
- **ค้าง:** IT-014C increment 7/production (`ROOM_APP_URL`+cron จริง, alert/metrics exporter, profile-photo upload UI+CSP, DO Hibernation proof, production Worker deploy/free-tier proof), M4 Card Shuffle/mood triggers, IT-011 media 2C/consent hold, IT-016 security/CSP, full e2e/integration/Firefox/Safari/device/real screen reader/perf, proof/staging/production migration deploy
