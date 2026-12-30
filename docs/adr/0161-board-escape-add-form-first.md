# ADR-0161 — Board overlay Escape closes add-object form first

วันที่: 2026-12-31
สถานะ: implemented + verified + committed 2026-12-31 (code `9374ff2`); docs commit แยก topic
เกี่ยวข้อง: [ADR-0159](0159-boards-full-page-axe-and-account-avatar-label-fix.md), [ADR-0160](0160-remaining-pages-full-page-axe-and-passphrase-toggle-fix.md), [ADR-0137](0137-it013c-boards-canvas-ui-and-media-selection.md), [ADR-0138](0138-it013d-board-editor-and-m4-first-slice.md)

## บริบท / ขอบเขต

- ADR-0159/0160 บันทึกไว้ในข้อจำกัดว่า Escape ขณะ add-object form เปิดอยู่ปิด board detail overlay ทั้งอัน (form ถูก unmount ไปด้วย) — เป็น UX follow-up ที่ค้าง
- รอบนี้เป็น quality/a11y increment เล็ก: ให้ Escape ปิด add-object form ก่อน; กด Escape อีกครั้งจึงปิด overlay; ระหว่างส่งคำขอสร้างวัตถุ (`pending`) ให้ form คงเปิดอยู่; ไม่มี backend/schema/migration/dependency/Worker change

## การตัดสินใจ / Implementation

### 1. Pure Escape resolver (`src/features/boards/utils/board-add-object-keydown.ts` + test)

- `resolveBoardAddObjectEscapeAction({ key, isOpen, pending })` → `"close" | "hold" | "ignore"`:
  - key !== Escape หรือ form ปิด → `ignore`
  - form เปิด + pending → `hold` (ไม่ปิด form/overlay)
  - form เปิด + ไม่ pending → `close`
- Tests 3 เคส: close เมื่อเปิด, hold เมื่อ pending, ignore เมื่อปิด/ปุ่มอื่น

### 2. Add-object form handler (`use-board-object-create.ts`, `board-add-object-bar.tsx`)

- `useBoardObjectCreate` เพิ่ม `handleKeyDown(event: KeyboardEvent<HTMLElement>)`:
  - ใช้ resolver; `ignore` → return
  - `preventDefault()` + `stopPropagation()` เสมอเมื่อ `hold`/`close`
  - `close`: focus ปุ่ม trigger (`button[aria-expanded="true"]`) ก่อนปิด form เพื่อให้ focus ยังอยู่ใน dialog หลัง form ถูก unmount แล้ว `close()`
- `BoardAddObjectBar` `<section onKeyDown={create.handleKeyDown}>` — event จาก input/ปุ่มในฟอร์ม bubble ถึง section ก่อน overlay

### 3. Dialog Escape handling (`use-board-dialog.ts`, `board-detail-overlay.tsx`)

- `useBoardDialog` เดิมดักฟัง `keydown` ที่ `document` แล้วปิด overlay ทันทีเมื่อ Escape (ทำให้ add form ปิดไม่ได้)
- เปลี่ยน: document listener เหลือแค่ **Tab focus trap**; Escape ย้ายมาเป็น React `onKeyDown` บน dialog root (`useBoardDialog` คืน `{ handleKeyDown }`) — child (add form) มีโอกาส `stopPropagation()` ก่อน
- Flow:
  - form เปิด + กด Escape → section handler ปิด form + focus trigger + stop propagation → overlay คงอยู่; กด Escape อีกครั้ง (focus อยู่บน trigger ใน dialog) → bubble ถึง dialog root → `preventDefault` + `onClose()` → overlay ปิด
  - form ปิด + กด Escape → bubble ถึง dialog root → overlay ปิดเหมือนเดิม
  - pending → section handler `hold` + prevent/stop → form คงเปิด (overlay ไม่ปิด)
- Focus trap/scroll lock/focus restoration เดิมใน `useBoardDialog` คงไว้

## หลักฐาน

- Unit: **530 passed / 50 skipped** (169 passed / 14 skipped files; +3 tests `board-add-object-keydown.test.ts`) — `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test`, `pnpm build` ผ่าน; ไม่มี dependency/schema/migration/Worker change
- Targeted browser smoke `smoke-quality-board-escape.mjs` (production build + dev DB `foundation_dev`; owner fixture + temp board `ESC-UX-%`; log `smoke-quality-board-escape-run5.log`) — **PASS**:
  - เปิด board overlay → คลิก "เพิ่มข้อความ" → กรอก `#board-add-text` → กด Escape ครั้งที่ 1: `#board-add-text` ถูก unmount (form ปิด), `role=dialog` count = 1 (overlay ยังอยู่), `.our-board-stage[data-editable='true']` ยังอยู่
  - กด Escape ครั้งที่ 2: `role=dialog` ถูก unmount (count 0), `.our-board-canvas-sheet-wrap` ยังแสดง (กลับไป canvas)
  - no page errors; cleanup temp board/idempotency/rate limit → cleanup checker 0 ทุกตัว (fixtureBoards 0, familyBoards 0, viewerUsers 0, orphanUploads 0, existingMedia 1, rateLimit 0, orphanBoardObjects 0)
  - หมายเหตุ runs 1–4: run1 idempotency key ใน smoke สั้นไป; run2 พบ document-level Escape listener ยังปิด overlay (แก้ย้าย Escape ไป dialog root); run4 พบ focus หลุดไป body หลัง form unmount ทำให้ Escape ครั้งที่ 2 ไม่ถึง dialog root (แก้ focus trigger ก่อน close) → run5 ผ่าน
- **ยังไม่รัน:** full-page axe re-run หลังเปลี่ยน keyboard flow, manual screen reader/keyboard audit, Firefox/Safari/200% zoom, device/perf, full e2e/integration/security suites

## ข้อจำกัด / ต่อไป

- ถ้าผู้ใช้เปิด add form แล้วคลิกย้าย focus ไปนอก section ของ add bar (เช่นไปปุ่มปิด overlay) แล้วกด Escape จะปิด overlay ทั้งอัน (dialog root handler) — keyboard flow ปกติ focus อยู่ในฟอร์ม/trigger จึงได้พฤติกรรมปิด form ก่อน; ถ้าต้องการเข้มกว่านี้ต้องมี escape-layer stack ใน dialog
- `alertdialog` ยืนยันลบวัตถุ/ลบ board ยังไม่ดัก Escape (Escape ยังปิด overlay) — เป็น follow-up ที่คล้ายกัน
- ขณะ `pending` การสร้างวัตถุ Escape ถูก hold (ไม่ปิด form/overlay) — ผู้ใช้ยังใช้ปุ่มยกเลิก/ปุ่มปิด overlay ได้ตามเดิม
- ไม่มี visual/CSS/layout change; axe ที่ผ่านมาก่อนหน้ายังใช้ได้แต่ยังไม่ได้รันซ้ำหลัง تغییرนี้
