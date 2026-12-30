# ADR-0162 — Inline delete confirm alertdialog: Escape, focus, and Tab trap

วันที่: 2026-12-31
สถานะ: implemented + verified + committed 2026-12-31 (code `d06bf63`); docs commit แยก topic
เกี่ยวข้อง: [ADR-0161](0161-board-escape-add-form-first.md), [ADR-0159](0159-boards-full-page-axe-and-account-avatar-label-fix.md), [ADR-0138](0138-it013d-board-editor-and-m4-first-slice.md)

## บริบท / ขอบเขต

- ADR-0161 แก้ Escape ของ add-object form ให้ปิด form ก่อน overlay และบันทึกข้อจำกัดว่า inline `alertdialog` ยืนยันลบวัตถุ/ลบ board ยังไม่ดัก Escape/focus (Escape ปิด overlay ทั้งอัน และ focus ไม่ถูกย้ายเข้า/คืนจาก confirm)
- รอบนี้เป็น quality/a11y increment ต่อเนื่อง: จัดการ focus/Keyboard สำหรับ confirm alertdialog ทั้งสองจุด (ลบวัตถุใน `BoardObjectInspector`, ลบบอร์ดใน `BoardLifecyclePanel`) โดยไม่แตะ backend/schema/migration/dependency/Worker
  - เปิด confirm → focus ปุ่มปลอดภัย (ยกเลิก) ภายใน alertdialog
  - Tab/Shift+Tab → focus trap อยู่ใน alertdialog (ไม่หลุดออกไปด้านหลัง)
  - Escape → ยกเลิก confirm เท่านั้น (preventDefault + stopPropagation) ไม่ปิด board overlay; ถ้า `busy` (กำลังลบ) → hold ไม่ปิด
  - ยกเลิก/ปิด confirm → คืน focus ให้ปุ่ม trigger เดิม ("ลบวัตถุ"/"ลบบอร์ดถาวร")

## การตัดสินใจ / Implementation

### 1. Inline confirm hook (`src/features/boards/hooks/use-inline-confirm-dialog.ts`)

- `useInlineConfirmDialog({ open, busy, onCancel, triggerRef, containerRef, cancelRef })` → คืน `handleKeyDown` (React KeyboardEvent<HTMLDivElement>)
- `useEffect`:
  - `open` false→true: focus `cancelRef.current` (safe default); จำ `wasOpenRef`
  - `open` true→false: focus `triggerRef.current` (ถ้า trigger ถูก unmount เช่นลบสำเร็จจะไม่ throw)
- `handleKeyDown`:
  - `Escape`: `preventDefault` + `stopPropagation`; ถ้า `!busy` เรียก `onCancel()`; ถ้า `busy` อยู่เฉย (hold)
  - `Tab`: รวม focusable elements ภายใน `containerRef` (`button/input/select/textarea/a[href]/[tabindex]` ที่ไม่ disabled); shift+Tab ที่ first → last; Tab ที่ last → first; ไม่มี focusable → preventDefault
- แยก refs ออกจาก hook return (ส่งเป็น params จาก component) เพื่อไม่ให้ React Hooks lint (`react-hooks/refs`) มองว่าเข้าถึง ref ระหว่าง render

### 2. `Button` primitive (`src/components/ui/button.tsx`)

- เพิ่ม prop `ref?: Ref<HTMLButtonElement>` (React 19 ref-as-prop) ส่งต่อให้ `<button ref={ref}>` — ใช้ผูก trigger/cancel/container refs; ไม่กระทบ caller เดิม (ไม่เปลี่ยน class/behavior)

### 3. Wiring

- `BoardObjectInspector` (`src/features/boards/components/board-object-inspector.tsx`):
  - refs `deleteTriggerRef` (ปุ่ม "ลบวัตถุ"), `deleteConfirmRef` (alertdialog), `deleteCancelRef` (ปุ่ม "ยกเลิก")
  - hook `{ open: confirmDelete && editable, busy: pending, onCancel: () => setConfirmDelete(false), ... }`
  - alertdialog `ref={deleteConfirmRef}` + `onKeyDown={confirmDialogKeyDown}`; cancel Button `ref`; delete trigger Button `ref`
- `BoardLifecyclePanel` (`src/features/boards/components/board-lifecycle-panel.tsx`):
  - refs `deleteTriggerRef` (ปุ่ม "ลบบอร์ดถาวร"), `deleteConfirmRef` (alertdialog), `deleteCancelRef`
  - hook `{ open: lifecycle.confirmDeleteOpen, busy: working, onCancel: lifecycle.cancelDelete, ... }`
  - alertdialog `ref` + `onKeyDown`; cancel/trigger Buttons `ref`
- Escape confirm handler อยู่ที่ alertdialog container (child ของ overlay) จึงได้ event ก่อน overlay dialog-root handler (ADR-0161) และ `stopPropagation()` กัน overlay ปิด

## หลักฐาน

- Unit: **530 passed / 50 skipped** (169 passed / 14 skipped files) — `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test`, `pnpm build` ผ่าน; รอบนี้ไม่มี unit test ใหม่ (hook เป็น DOM focus/keyboard behavior ตรวจด้วย browser smoke); ไม่มี dependency/schema/migration/Worker change
- Targeted browser smoke `smoke-quality-confirm-escape.mjs` (production build + dev DB `foundation_dev`; owner fixture + temp board `CONFIRM-ESC-%` + text object; log `smoke-quality-confirm-escape-run1.log`) — **PASS**:
  - Object delete confirm: หลังคลิก "ลบวัตถุ" → alertdialog `ยืนยันลบวัตถุ` เปิด, `document.activeElement` = ปุ่ม "ยกเลิก" และอยู่ใน `[role="alertdialog"]`; กด Tab → focus ยังอยู่ใน alertdialog (ปุ่ม "ยืนยันลบวัตถุ"); กด Escape → alertdialog ปิด, board `role=dialog` count ยัง 1, object ยังอยู่, focus กลับที่ปุ่ม "ลบวัตถุ"
  - Board delete confirm: คลิก "ลบบอร์ดถาวร" → alertdialog `ยืนยันลบบอร์ดถาวร` เปิด, focus = "ยกเลิก" ใน alertdialog; กด Escape → alertdialog ปิด, overlay ยังอยู่ 1, `GET board` ยัง 200, focus กลับที่ปุ่ม "ลบบอร์ดถาวร"
  - no page errors; cleanup temp board/object/idempotency/rate limit → cleanup checker 0 ทุกตัว (existingMedia 1)
- **ยังไม่รัน:** full-page axe re-run หลังเปลี่ยน focus flow, manual screen reader/keyboard audit, Firefox/Safari/200% zoom, device/perf, full e2e/integration/security suites

## ข้อจำกัด / ต่อไป

- Focus trap ครอบเฉพาะ alertdialog (ไม่ได้ inert ส่วนอื่นของ overlay) — Tab จะวนใน alertdialog แต่ screen reader virtual cursor ยังเข้าถึงเนื้อหาด้านหลังได้; ยังไม่ใช่ true modal inert
- ระหว่าง `busy` (pending delete) Escape ถูก hold และปุ่มใน confirm ถูก disable ทั้งคู่; overlay close button ยังใช้ได้ถ้าต้องการปิด
- ถ้าลบสำเร็จ component/trigger ถูก unmount → ไม่มีการคืน focus (คาดหมาย; focus ขึ้นกับ state ถัดไปของ overlay/canvas)
- ไม่มี visual/CSS/layout change; axe ที่ผ่านมาก่อนหน้ายังใช้ได้แต่ยังไม่ได้รันซ้ำหลังเปลี่ยน focus flow
- งาน IT-016 / IT-014C increment 7 / IT-011 2C / deploy ยังค้างตามเดิม
