# ADR-0150 — IT-014B increment 4 Sheet resize handle on canvas + size undo/redo coverage

วันที่: 2026-12-30
สถานะ: implemented + verified + committed 2026-12-30 (code `a6a5b13`); docs commit แยก topic
เกี่ยวข้อง: [ADR-0019](0019-board-object-edit-reservation-and-safe-undo.md), [ADR-0137](0137-it013c-boards-canvas-ui-and-media-selection.md), [ADR-0149](0149-it014b-sheet-placement-undo-and-unified-history.md), [board-collaboration.md](../board-collaboration.md), [work-plan.md](../work-plan.md) ขั้น 2, [OPEN-08](../open-questions.md)

## บริบท / ขอบเขต

- ต่อจาก IT-014B increment 3 (`b4b5477`, ADR-0149) ที่ sheet history entry เก็บ snapshot `{x, y, width, height}` ครบแล้ว แต่ UI canvas ยังย้ายแผ่นได้อย่างเดียว ไม่มี resize:
  - **Sheet resize handle บน canvas:** ปุ่มมุมล่างซ้ายของแผ่น (44px, inverse-zoom, `aria-label` `ปรับขนาดแผ่น: {ชื่อ}`) สำหรับผู้ดูแลบอร์ด (`canMoveBoard` เดิม: active board + board creator / `board.manage_all`); ลากปรับขนาดด้วย pointer (delta px / zoom) หรือโฟกัสแล้วใช้ปุ่มลูกศร: Right/Left เพิ่ม/ลด width, Down/Up เพิ่ม/ลด height (±24 หน่วย, Shift ±120) พร้อม debounce commit 350ms
  - **ขอบเขตขนาด:** clamp width 320–4096, height 240–4096 (`BOARD_LIMITS` เดิม), round เป็น integer; มุมซ้ายบน (x, y) คงที่; preview optimistic ระหว่าง drag/คีย์บอร์ด แล้ว commit ด้วย `PUT sheet-layout` เดิม (`expectedSpaceRevision` ปัจจุบัน)
  - **History/undo coverage:** การ resize ใช้ `commitSheet` เดียวกับการย้าย → push sheet entry (before/after snapshot ครบ 4 ค่า) เข้า unified per-board LIFO history; Canvas per-sheet undo/redo และ overlay undo/redo คืน/ทำซ้ำทั้งตำแหน่งและขนาด; conflict skip/local precondition/409 เดิมทำงานเหมือนกัน (increment 3)
  - **Object bounds safety:** ถ้าย่อขนาดแล้วมีวัตถุหลุดขอบแผ่น server ปฏิเสธ 409 (`STATE_CONFLICT` จาก `updateBoardSheetLayout` เดิม) → preview ถูกล้าง, placement error panel แสดงข้อความ, sheet/spaceRevision ไม่เปลี่ยน, ไม่ push history entry
- **ไม่อยู่ในรอบนี้ / ค้างต่อ:**
  - full e2e/integration/mobile/touch/reduced-motion/axe ของ resize handle ใหม่, Firefox/Safari/device/real screen reader/perf
  - auto-scatter ตอนสร้างบอร์ดยังไม่เข้า history (เหมือน increment 3: สร้าง/ลบบอร์ด/metadata ไม่อยู่ใน Undo ตาม ADR-0019)
  - IT-014C increment 7/production, M4 Card Shuffle/mood triggers, IT-011 media 2C/consent hold, IT-016 security/CSP, proof/staging/production migration deploy
- **ไม่มีการเปลี่ยน:** backend/schema/migration/dependency/Worker — ใช้ `PUT sheet-layout` (x/y/width/height + `expectedSpaceRevision`) และ `sheetWidthMin/Max`, `sheetHeightMin/Max` เดิม

## การตัดสินใจ / Implementation

### 1. Pure resize helpers (`board-sheet-resize.ts` + test)

- `clampBoardSheetWidth(value)` → `Math.round` clamp 320–4096; `clampBoardSheetHeight(value)` → clamp 240–4096
- `resizeBoardSheetByDelta({width, height, deltaX, deltaY, zoom})`: `zoom > 0 ? zoom : 1`; width/height + delta/zoom แล้ว clamp
- `resizeBoardSheetByKeyboard({width, height, key, step})`: ArrowRight +step width, ArrowLeft −step width, ArrowDown +step height, ArrowUp −step height; key อื่นคืน `null`; clamp ตามขอบเขต
- Tests 3 เคส: clamp/round, pointer delta + zoom + clamps, keyboard directions + ignore non-arrow

### 2. Sheet placement hook (`use-board-sheet-placement.ts`)

- `SheetPreview` ขยายเป็น `{boardId, x, y, width, height}`; `sheetForBoard` ใช้ preview ครบ 4 ค่า; `currentSheet(board)` อ่าน preview ปัจจุบันหรือ `board.sheet`
- รวม move/resize commit เป็น `commitSheet(board, target)`: clamp x/y/width/height → ถ้าเท่ากับ `board.sheet` ทั้ง 4 ค่าให้ล้าง preview เฉย ๆ; ตั้ง saving + PUT `sheet-layout` (`expectedSpaceRevision: board.spaceRevision`); error → ล้าง preview + `placementErrorPrefix` + notice (error panel เดิมมีปุ่ม "โหลดข้อมูลล่าสุด"); สำเร็จ → push sheet entry (snapshot before/after ครบ 4 ค่า) + `onBoardUpdated(view)`; history undo/redo เดิม (`applyHistoryMove`) ใช้ `target` snapshot เต็ม 4 ค่า + `expectedSpaceRevision` ปัจจุบัน
- Move pointer/keyboard: ใช้ preview width/height เดิม; `scheduleKeyboardCommit(board)` อ่าน `previewRef` ปัจจุบัน (ไม่ต้องส่ง x/y) แล้ว commit; timer ต่อ board เดิม
- Resize pointer: `handleResizePointerDown/Move` เก็บ `SheetResizeSession {startWidth, startHeight, zoom, ...}`; threshold 3px; preview x/y = current x/y คงที่, width/height = `resizeBoardSheetByDelta`; `finishResizeDrag` commit ถ้า moved; pointer cancel ล้าง preview
- Resize keyboard: `handleResizeKeyDown` เฉพาะปุ่มลูกศร (preventDefault/stopPropagation) → `resizeBoardSheetByKeyboard`; ถ้าไม่เปลี่ยนค่าจริง (ชนขอบ) ไม่ preview/commit; เปลี่ยน → update preview + `scheduleKeyboardCommit`
- `getResizeHandleProps(board)` คืน disabled/aria-busy/pointer/key handlers; return `getResizeHandleProps`
- `BoardsCanvas`: ใต้ `{canMove}` เดิมเพิ่มปุ่ม `.our-board-sheet-resize-handle` ข้าง drag handle (original SVG path มุมล่างซ้าย, `title` hint) พร้อม `aria-label` `ปรับขนาดแผ่น: {name}`
- `boards-content.ts`: เพิ่ม `resizeHandlePrefix`, `resizeHandleHint` (คำอธิบายปุ่ม+คีย์บอร์ด)
- `globals.css`: `.our-board-sheet-resize-handle` absolute **ล่างซ้าย** (เพื่อไม่ทับ `.our-board-canvas-controls` ที่มุมขวาล่าง z6), 44px, `cursor: nesw-resize`, `touch-action: none`, inverse-zoom scale origin bottom-left, focus-visible outline, disabled opacity; `.our-board-sheet-resize-icon` สไตล์เดียวกับ drag icon; reduced-motion ปิด transition ของปุ่ม (เพิ่มใน selector เดิม)

## หลักฐาน

- Unit: **473 passed / 47 skipped** (150 passed / 14 skipped files; +3 tests `board-sheet-resize.test.ts`) — `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test`, `pnpm build` ผ่าน; ไม่มี dependency/migration/backend/Worker change
- Targeted smoke `smoke-it014b-inc4-sheet-resize.mjs` (production build + dev DB `foundation_dev` + dev Worker; owner fixture; log `smoke-it014b-inc4-run2.log`) — **PASS**:
  - fixtures: board A sheet `(120,90,960,640)` spaceRevision 2; board B `(1140,90,960,640)` spaceRevision 2 + text object ที่ `x=700,width=220` (ขอบขวา 920)
  - drag resize handle A (+110,+70 px) → PUT sheet-layout 200 body x=120,y=90, width 1204, height 795, expectedSpaceRevision 2 → API A `(120,90,1204,795)` spaceRevision 3 + DOM wrap width/height ตรง; per-sheet history ปรากฏ undo enabled/redo disabled
  - canvas undo resize → PUT full snapshot A0 `(120,90,960,640)` expectedSpaceRevision 3 → API A0 spaceRevision 4 + DOM A0; redo → PUT A1 expectedSpaceRevision 4 → API A1 spaceRevision 5 + DOM A1
  - keyboard: focus resize handle A + ArrowRight → PUT width 1228 (=1204+24), height 795, x/y เดิม, expectedSpaceRevision 5 → API `(120,90,1228,795)` spaceRevision 6 + DOM 1228×795
  - overlay A undo (history เดียวกัน) → PUT width 1204 height 795 expectedSpaceRevision 6 → notice "ย้อนกลับรายการแล้ว"; close overlay → DOM A1
  - shrink blocked: drag resize handle B (−420,−260 px) → PUT width<920 height; response 409; placement error alert "บันทึกตำแหน่งแผ่นไม่สำเร็จ" แสดง; API B ยัง `(1140,90,960,640)` spaceRevision 2; DOM ยัง 960×640; B ไม่มี sheet history group; กด "โหลดข้อมูลล่าสุด" → error panel หาย
  - no page errors; cleanup DB: fixtureBoards 0, familyBoards 0, orphanUploads 0, existingMedia 1, rateLimit 0, orphanBoardObjects 0, outbox orphans 0, idempotency รอบนี้ 0; screenshots `boards-smoke-it014b-u4/01-sheet-resized.png`, `02-sheet-resize-blocked.png`
- **ยังไม่รัน:** full e2e/integration, mobile/touch/reduced-motion/axe ของ resize handle ใหม่, Firefox/Safari/device/real screen reader/perf, production deploy

## ข้อจำกัด / ต่อไป

- Resize เฉพาะมุมล่างซ้าย (top-left คงที่) และ clamp ตามขอบเขต; ถ้าย่อแล้ววัตถุจะหลุดขอบ server ปฏิเสธ 409 (ไม่ auto-fit/ย้ายวัตถุ) — UI แสดง error panel และไม่เปลี่ยนแผ่น; ต้องขยับวัตถุก่อนจึงย่อได้
- ปุ่ม resize อยู่มุมล่างซ้ายเพื่อเลี่ยงการทับ canvas zoom controls (ขวาล่าง); ระหว่าง saving ข้อความ `.our-board-canvas-saving` (ล่างซ้าย z5) อาจซ้อนทับปุ่มได้ชั่วคราว (ปุ่ม disabled อยู่แล้ว)
- Undo/redo ครอบ resize ผ่าน sheet snapshot เดิม (x/y/width/height) ทั้ง canvas และ overlay; conflict skip/local precondition/409 เหมือน increment 3; auto-scatter ตอนสร้างบอร์ดไม่อยู่ใน history
- ยังไม่รัน mobile/touch/reduced/axe/Firefox/Safari/device/real screen reader/perf; ไม่มี keyboard shortcut ระดับ canvas (ใช้ปุ่มต่อแผ่น/overlay Ctrl+Cmd+Z)
- **ค้าง:** IT-014C increment 7/production (`ROOM_APP_URL`+cron จริง, alert/metrics exporter, profile-photo upload UI+CSP, DO Hibernation proof, production Worker deploy/free-tier proof), M4 Card Shuffle/mood triggers, IT-011 media 2C/consent hold, IT-016 security/CSP, full e2e/integration/Firefox/Safari/device/real screen reader/perf, proof/staging/production migration deploy
