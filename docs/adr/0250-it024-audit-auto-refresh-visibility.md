# ADR-0250 — IT-024 increment 18: Auto refresh visibility catch-up

วันที่: 2027-01-03
สถานะ: implemented + verified + committed 2027-01-03 (code `a57740a`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0249](0249-it024-admin-audit-error-boundary.md), [ADR-0248](0248-it024-audit-auto-refresh.md), [ADR-0242](0242-it024-audit-manual-refresh.md), [work-plan.md](../work-plan.md)

## บริบท / ขอบเขต

- increment 16 เพิ่ม auto refresh แบบ opt-in ทุก 30 วินาที แต่ถ้า tab ซ่อนอยู่จะ skip request และเมื่อกลับมา visible ต้องรอ tick ถัดไป (ไม่เกิน 30 วินาที) — ADR-0248 ระบุเป็นข้อจำกัด
- รอบนี้ทำให้ **auto refresh catch-up ทันทีเมื่อ tab กลับมา visible** และนับรอบถัดไป 30 วินาทีใหม่จากเวลาที่กลับมา — **ไม่มี schema/migration/dependency/API route contract/Worker/API backend change**
- ไม่อยู่ในรอบนี้: persist toggle ข้าม reload, push/SSE/live stream, cursor/limit ใน URL, actor username resolution, retention/purge

## การตัดสินใจ / Implementation

1. เปลี่ยน polling effect ใน `useAuditExplorer` จาก `setInterval` เป็น recursive `setTimeout`:
   - `scheduleNext()` ตั้ง `window.setTimeout` 30 วินาที; เมื่อ tick ถึงเวลาจะเรียก `refreshRef.current()` เฉพาะเมื่อ `document.visibilityState === "visible"` แล้วตั้ง timeout รอบถัดไป
   - เพิ่ม `visibilitychange` listener ขณะ `autoRefresh === true`: ถ้า `document.visibilityState === "visible"` → `clearTimeout(timerId)` + `scheduleNext()` + เรียก `refreshRef.current()` ทันที (catch-up) → รอบถัดไปนับ 30 วินาทีจากตอนกลับมา visible
   - cleanup ลบทั้ง timeout และ `visibilitychange` listener เมื่อปิด toggle หรือออกจากหน้า
2. ยังคง guard เดิม: `refresh()` ข้ามเมื่อ `phase === "loading" || phase === "error"` — กัน request ซ้อนระหว่าง catch-up/interval และไม่ auto retry ขณะ error; hidden tab ยังไม่ยิง request
3. **Tests:** unit ไม่เปลี่ยน (`useAuditExplorer` DOM/timer behavior ตรวจผ่าน browser smoke); ขยาย smoke auto-refresh flow:
   - หลัง auto refresh รอบแรก (fastForward 30s) นับ 1 request → override `document.visibilityState = "hidden"` + fastForward 30s → ไม่มี request เพิ่ม
   - override กลับเป็น `"visible"` + dispatch `visibilitychange` → มี request ทันที (ไม่ต้อง fastForward) → 200 + latest event + จำนวน request เป็น 2

## ไฟล์

- `src/features/audit/hooks/use-audit-explorer.ts`
- Docs: ADR-0250, README/STATUS/PROGRESS/work-plan/shared-code-registry/implementation-tasks-draft
- **ไม่มี:** schema/migration/dependency/API route contract/Worker/backend change; ไม่มี component/constants/test file ใหม่

## หลักฐาน

- `pnpm format:check` ผ่าน
- `pnpm lint` ผ่าน 0 warnings
- `pnpm typecheck` ผ่าน
- Targeted audit + error tests **9 files / 25 tests passed**
- `pnpm test` **802 passed / 79 skipped** (261 passed / 26 skipped files)
- `pnpm build` ผ่าน
- Browser smoke `smoke-admin-audit-ui.mjs` — **PASS run17**:
  - auto refresh enabled + fake clock fastForward 30s → 1 request 200 + latest event + checkbox focus + axe enabled 0
  - hidden (`visibilityState = "hidden"`) + fastForward 30s → ไม่มี request เพิ่ม (count ยังเป็น 1)
  - visible + dispatch `visibilitychange` → request 200 ทันที + latest event (count 2) — catch-up โดยไม่ต้อง fastForward
  - flow เดิมทั้งหมดยังผ่าน; axe **11 states 0 violations**, overflow **4 checks 0**, pageErrors 0; cleanup users/memberships/rateLimit = 0; server log ไม่มี secrets
- `git -c core.whitespace=cr-at-eol diff --check` — clean

## ข้อจำกัด / ต่อไป

- smoke จำลอง visibility ด้วย `Object.defineProperty(document, "visibilityState", ...)` + dispatch `visibilitychange` ใน Chromium — ไม่ใช่การสลับ tab/minimize จริงบน OS/device
- visibility handler ยิง `refresh` ทุกครั้งที่ได้ `visibilitychange` เป็น visible — ถ้า browser ยิงซ้ำขณะ visible อาจมี request เพิ่ม (guard loading กันซ้อน; รอบ timeout ถูก reset); ยังไม่ debounce
- ยังเป็น opt-in ค่าเริ่มต้นปิดและไม่ persist ข้าม reload; ระหว่าง auto refresh ยังแสดง loading status และกลับหน้าแรก 20 รายการ (รายการ load more หาย); error ยังหยุด polling จนกว่าจะ retry สำเร็จ
- ยังไม่ทำ cursor/limit ใน URL, actor username resolution, retention/purge/export, full-page keyboard audit, full e2e/Firefox/Safari/device
- งาน IT-016/IT-018/IT-017 list route/cancel/Ops/deploy ยังค้างตามเดิม
