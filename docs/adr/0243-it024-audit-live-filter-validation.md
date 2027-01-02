# ADR-0243 — IT-024 increment 11: Audit filter live validation after submit

วันที่: 2027-01-02
สถานะ: implemented + verified + committed 2027-01-02 (code `761b2a2`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0242](0242-it024-audit-manual-refresh.md), [ADR-0241](0241-it024-audit-filter-focus-and-zoom-audit.md), [ADR-0239](0239-it024-audit-filter-validation.md), [ADR-0238](0238-it024-audit-date-range-filters.md), [work-plan.md](../work-plan.md)

## บริบท / ขอบเขต

- increment 7/9 เพิ่ม validation error รายช่อง + focus ช่องผิดแรก แต่ error ถูกล้างทันทีที่แก้ input แม้ค่ายังผิดอยู่ และต้องกด "กรอง" ซ้ำเพื่อให้ error กลับมา — ADR-0239/0241 ระบุ "validate while typing" เป็นข้อจำกัด
- รอบนี้ทำให้ **validation ทำงานสด (live) หลัง submit ครั้งแรกที่ผิด** — error คงอยู่/อัปเดตตามค่าปัจจุบัน และหายทันทีเมื่อแก้เป็นค่าที่ถูกต้อง โดยไม่แสดง error ก่อนผู้ใช้ลองส่งฟอร์ม
- **ไม่มี schema/migration/dependency/API route contract/Worker/backend change; ไม่แก้ component/UI เพิ่ม**
- ไม่อยู่ในรอบนี้: validation ตอน blur, debounce, focus server error/retry, canonicalize invalid URL, polling, actor username resolution, retention/purge

## การตัดสินใจ / Implementation

1. **Derived validation state (`useAuditExplorer`):**
   - ลบ state `filterErrors` และ wrapper setter ที่เคลียร์ error รายช่อง; ใช้ state setters ตรง (`actionInput`, `familyIdInput`, `fromInput`, `toInput`)
   - เพิ่ม `validationActive` (เริ่ม `false`); เมื่อ `true` คำนวณ `validationResult = validateAuditFilterInputs(currentInputs, timeZone)` ทุก render และใช้ `validationResult.errors` เป็น `filterErrors` (เมื่อ `false` ใช้ empty errors)
   - `applyFilter`: ถ้า invalid → `setValidationActive(true)` แล้วคืนช่องผิดแรก (`familyId`→`from`→`to`) ให้ component focus เหมือนเดิม; ถ้า valid → `setValidationActive(false)` + `loadFirstPage(result.filters)`
   - `clearFilter`: รีเซ็ต input ทั้งสี่ + `setValidationActive(false)` + โหลดแบบไม่มี filter
   - ผลลัพธ์: ก่อน submit ครั้งแรกไม่แสดง error ระหว่างพิมพ์; หลัง submit ผิด error แสดง/อัปเดตสดทุก keystroke (คงอยู่ถ้ายังผิด, หายเมื่อถูกต้อง) โดยไม่ต้องส่ง request หรือกดกรองซ้ำ
2. **Component:** `AuditExplorer` ใช้ `familyIdError`/`fromError`/`toError` จาก hook เดิม (TextField `error`/`aria-invalid`/`role="alert"` ไม่เปลี่ยน); focus first invalid + clear focus restore + refresh/URL flows เดิมไม่กระทบ
3. **Tests:** ไม่มี unit test ใหม่ (logic ใช้ validator เดิมที่มี unit ครอบคลุมอยู่แล้ว); ขยาย browser smoke `smoke-admin-audit-ui.mjs` ตรวจ live behavior:
   - หลัง familyId error → แก้เป็นค่ายังผิด (`not-a-uuid-still`) แล้ว error ยังแสดง; แก้เป็น UUID ถูกต้อง → error หายทันทีโดยไม่ submit
   - หลัง reversed date range error → แก้ `to` เป็น 2030-01-02 → range error หายทันที; แก้กลับเป็น 2020-01-02 → range error แสดงกลับทันที; แล้วจึง clear

## ไฟล์

- `src/features/audit/hooks/use-audit-explorer.ts`
- Docs: ADR-0243, README/STATUS/PROGRESS/work-plan/shared-code-registry/implementation-tasks-draft
- **ไม่มี:** schema/migration/dependency/API route contract/Worker/backend change; ไม่มี component/test file ใหม่

## หลักฐาน

- `pnpm format:check` ผ่าน
- `pnpm lint` ผ่าน 0 warnings
- `pnpm typecheck` ผ่าน
- Targeted audit tests **8 files / 24 tests passed**
- `pnpm test` **801 passed / 79 skipped** (260 passed / 26 skipped files)
- `pnpm build` ผ่าน
- Browser smoke `smoke-admin-audit-ui.mjs` — **PASS run10**:
  - live validation: invalid familyId error คงอยู่เมื่อแก้เป็นค่ายังผิด และหายทันทีเมื่อแก้เป็น UUID ถูกต้อง (ไม่ submit); reversed range error หายทันทีเมื่อ `to` เป็น 2030-01-02 และกลับมาเมื่อ `to` กลับเป็น 2020-01-02
  - flow เดิมทั้งหมดยังผ่าน: action/familyId/date filters + URL persistence + reload restore (0 API request) + invalid range keeps URL + clear/focus restore + manual refresh + 200% zoom
  - axe **9 states 0 violations**, overflow **4 checks 0**, pageErrors 0; cleanup users/memberships/rateLimit = 0; server log ไม่มี secrets
- `git -c core.whitespace=cr-at-eol diff --check` — clean

## ข้อจำกัด / ต่อไป

- live validation เริ่มหลัง submit ครั้งแรกที่ผิดเท่านั้น (ไม่ validate ระหว่างพิมพ์ก่อน submit และไม่มี blur validation); เมื่อ submit สำเร็จหรือ clear จะปิด `validationActive` จนกว่าจะผิดอีกครั้ง
- ถ้ามี draft ที่ผิดค้างอยู่แล้วกด "รีเฟรชรายการ" error ของ draft จะยังแสดงอยู่ (refresh ใช้ applied filters ไม่ใช่ draft) — เป็นพฤติกรรมที่ตั้งใจแต่ยังไม่มี test แยก
- การ validate ทำงานทุก keystroke แบบ synchronous (รวม Intl timezone conversion) — เบาและไม่มี debounce; ยังไม่มี profiling
- focus ยังไม่ย้ายไป error panel/retry เมื่อ server error; ยังไม่ทำ validate while typing ก่อน submit แบบ real-time/batching
- browser smoke ตรวจ live validation บน admin viewer; family viewer ใช้ shared hook/component เดียวกันแต่ยังไม่มี browser smoke แยก
- ยังไม่ทำ canonicalize invalid URL, cursor/limit ใน URL, polling/auto-refresh, actor username resolution, retention/purge/export, keyboard Tab/Enter audit, full e2e/Firefox/Safari/device
- งาน IT-016/IT-018/IT-017 list route/cancel/Ops/deploy ยังค้างตามเดิม
