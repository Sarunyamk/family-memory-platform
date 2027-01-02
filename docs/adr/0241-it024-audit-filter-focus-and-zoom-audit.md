# ADR-0241 — IT-024 increment 9: Audit filter focus management and 200% zoom audit

วันที่: 2027-01-02
สถานะ: implemented + verified + committed 2027-01-02 (code `bf8c625`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0240](0240-it024-audit-filter-url-persistence.md), [ADR-0239](0239-it024-audit-filter-validation.md), [ADR-0238](0238-it024-audit-date-range-filters.md), [work-plan.md](../work-plan.md)

## บริบท / ขอบเขต

- increment 7 เพิ่ม validation error รายช่อง (`aria-invalid`, `role="alert"`) แต่หลังกด "กรอง" focus ยังอยู่ที่ปุ่ม submit ไม่ย้ายไปช่องแรกที่ผิด; ปุ่ม "ล้างตัวกรอง" ถูก unmount หลัง clear จึงทำให้ focus หายจากหน้าจอ (keyboard/screen reader ต้องเริ่มใหม่)
- ยังไม่มีหลักฐาน 200% zoom ของหน้า audit viewer (ADR-0239/0240 ระบุเป็นข้อจำกัด)
- รอบนี้ปรับ **focus management** ของ filter form และเพิ่ม browser smoke ที่ 200% zoom — **ไม่มี schema/migration/dependency/API route contract/Worker/backend change และไม่เปลี่ยน layout/behavior อื่นของ filter**
- ไม่อยู่ในรอบนี้: validation ขณะพิมพ์, focus หลัง server error panel/retry, keyboard flow อื่นนอกเหนือ focus ที่ทดสอบ, Firefox/Safari/real screen reader/device

## การตัดสินใจ / Implementation

1. **`applyFilter` คืนช่องผิดแรก:** `useAuditExplorer.applyFilter()` เปลี่ยนจาก `void` เป็น `"familyId" | "from" | "to" | null` (export type `AuditFilterField`) — ถ้า validation ไม่ผ่านคืนช่องแรกตามลำดับ DOM (`familyId` → `from` → `to`) หลังตั้ง `filterErrors`; ถ้าผ่านหรือไม่มี error คืน `null`
2. **Focus helper:** เพิ่ม `utils/focus-audit-filter-field.ts` (`focusAuditFilterField(elementId): void`) — no-op เมื่อไม่มี `document`/id ว่าง/ไม่พบ element; เรียก `element.focus()` เมื่อเป็น `HTMLElement`
3. **Submit focus:** `AuditExplorer` form `onSubmit` เรียก `audit.applyFilter()` แล้ว focus field ตาม id `${filterIdPrefix}-family-filter` / `-from-filter` / `-to-filter` ผ่าน helper (ไม่มี `if (` ใน `.tsx`)
4. **Clear focus restore:** เพิ่ม `focusAfterClearRef`; ปุ่ม "ล้างตัวกรอง" ตั้ง flag แล้วเรียก `audit.clearFilter()`; `useEffect` (DOM side effect เท่านั้น ไม่ setState) เมื่อ `audit.phase === "idle"` และ flag ถูกตั้ง จะ focus `action` filter input `${filterIdPrefix}-action-filter` หนึ่งครั้งแล้วเคลียร์ flag — หลีกเลี่ยงการ focus input ที่กำลัง disabled ระหว่าง loading และกู้ focus หลังปุ่ม clear ถูก unmount
5. **200% zoom audit:** ขยาย `smoke-admin-audit-ui.mjs` เพิ่ม context `640x450` DPR 2 (เทียบ 1280px ที่ 200%) login SA → `/admin/audit` → ตรวจ overflow และ axe; เพิ่ม assertions `document.activeElement.id` สำหรับ invalid familyId (`admin-audit-family-filter`), invalid range (`admin-audit-to-filter`), และ clear (`admin-audit-action-filter`)
6. **Tests:** ไม่มี unit test ใหม่ (DOM focus เหมาะกับ browser smoke); targeted audit tests เดิม 8 files / 24 tests ยังผ่าน; full unit คงที่ 801 passed/79 skipped

## ไฟล์

- `src/features/audit/hooks/use-audit-explorer.ts`
- `src/features/audit/components/audit-explorer.tsx`
- `src/features/audit/utils/focus-audit-filter-field.ts` (ใหม่)
- Docs: ADR-0241, README/STATUS/PROGRESS/work-plan/shared-code-registry/implementation-tasks-draft
- **ไม่มี:** schema/migration/dependency/API route contract/Worker/backend change

## หลักฐาน

- `pnpm format:check` ผ่าน
- `pnpm lint` ผ่าน 0 warnings
- `pnpm typecheck` ผ่าน
- Targeted audit tests **8 files / 24 tests passed**
- `pnpm test` **801 passed / 79 skipped** (260 passed / 26 skipped files)
- `pnpm build` ผ่าน
- Browser smoke `smoke-admin-audit-ui.mjs` — **PASS run8**:
  - invalid familyId → error + **focus อยู่ที่ `admin-audit-family-filter`**
  - reversed date range → error + **focus อยู่ที่ `admin-audit-to-filter`**
  - clear หลัง action filter และหลัง date filters → เมื่อ request 200 + URL ว่าง **focus กลับมาที่ `admin-audit-action-filter`**
  - **200% zoom (640x450 DPR 2)**: overflow doc/body 0 + axe 0
  - flow เดิมทั้งหมดยังผ่าน: action/familyId/date filters + URL persistence + reload restore (0 API request) + client validation (0 requests) + invalid range keeps URL + clear restores; axe **9 states 0 violations**, overflow **4 checks 0**, pageErrors 0; cleanup users/memberships/rateLimit = 0; server log ไม่มี secrets
- `git -c core.whitespace=cr-at-eol diff --check` — clean

## ข้อจำกัด / ต่อไป

- focus ย้ายเฉพาะตอน submit validation error และหลัง clear สำเร็จ; ยังไม่ validate/focus ขณะพิมพ์ และไม่ย้าย focus ไปที่ error panel/ปุ่ม retry เมื่อ server error (panel ยังเป็น `role="alert"`)
- ถ้า clear request ล้มเหลว (phase error) flag focus จะยังค้างและจะ focus action field เมื่อมี successful idle ครั้งถัดไป (เช่น retry สำเร็จ) — เป็น edge case ที่ยังไม่ทดสอบ
- 200% zoom ทดสอบผ่าน Chromium context 640x450 DPR 2 เท่านั้น ไม่ใช่ browser zoom จริง/Firefox/Safari/real screen reader/device; keyboard flow อื่น (Tab order, Enter ที่ปุ่ม) ยังไม่ได้ script แยก
- browser smoke ตรวจ focus/zoom บน admin viewer; family viewer ใช้ shared component/hook เดียวกันแต่ยังไม่มี browser smoke แยก
- ยังไม่ทำ validate while typing, canonicalize URL ที่ผิด, cursor/limit ใน URL, polling, actor username resolution, retention/purge/export, full e2e/Firefox/Safari/device
- งาน IT-016/IT-018/IT-017 list route/cancel/Ops/deploy ยังค้างตามเดิม
