# ADR-0240 — IT-024 increment 8: Audit filter URL persistence and timezone-aligned date inputs

วันที่: 2027-01-02
สถานะ: implemented + verified + committed 2027-01-02 (code `7b580d4`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0239](0239-it024-audit-filter-validation.md), [ADR-0238](0238-it024-audit-date-range-filters.md), [ADR-0237](0237-it024-admin-audit-family-filter.md), [ADR-0236](0236-it024-admin-platform-audit-viewer-ui.md), [api-action-contract.md](../api-action-contract.md) §Audit read, [work-plan.md](../work-plan.md)

## บริบท / ขอบเขต

- increment 6–7 เก็บ filter state ไว้ใน memory เท่านั้น — refresh/share/back แล้วตัวกรองหาย และ URL ไม่สะท้อนผลลัพธ์ที่เห็น; `datetime-local` ตีความตาม timezone ของอุปกรณ์ ขณะที่รายการแสดงตาม timezone ครอบครัว (หรือ Asia/Bangkok สำหรับ admin) ตามที่ ADR-0238 ระบุเป็นข้อจำกัด
- รอบนี้เพิ่ม **URL persistence** ของ audit filters และปรับ **date/time inputs ให้ตีความ/แสดงตาม timezone ที่ใช้แสดงรายการ** เพื่อให้ server render หน้าแรกตาม URL ได้ตรงกันและ restore input ได้โดยไม่เกิด hydration mismatch
- **ไม่มี schema/migration/dependency/API route contract/Worker/API backend change** — ใช้ `readAuditEvents` ที่รองรับ action/familyId/from/to อยู่แล้วผ่าน server page loaders
- ไม่อยู่ในรอบนี้: canonicalize/redirect URL ที่ผิด, เก็บ cursor/limit ใน URL, history entry ต่อการกรอง, polling, actor username resolution, retention/purge, keyboard/200% zoom audit

## การตัดสินใจ / Implementation

1. **Timezone-aligned date utilities:**
   - เพิ่ม `utils/get-audit-date-time-parts.ts` (Intl `formatToParts` ตาม IANA timeZone)
   - `toAuditDateTimeIso(value, timeZone)` แปลงค่า `datetime-local` (เวลาใน timezone ที่แสดง) → ISO UTC; รองรับ DST offset, ตรวจปฏิทินและเวลาที่ไม่มีอยู่จริง (เช่น 02:30 วันเริ่ม DST) → คืนค่าเดิมให้ validator แจ้งรูปแบบผิด; ค่า ISO absolute (`Z`/offset) คงค่าเป็น UTC ปกติ
   - `toAuditDateTimeInputValue(value, timeZone)` แปลง ISO กลับเป็น `YYYY-MM-DDTHH:mm` ใน timezone ที่แสดง สำหรับ initial input (deterministic ทั้ง server/client)
   - `validateAuditFilterInputs(input, timeZone)` ใช้ timezone ที่ส่งเข้าไปและตรวจว่า normalized date เป็น ISO `...Z`; hint ของ from/to แสดงชื่อ timezone ที่ใช้ (prefix/suffix ใน `FAMILY_AUDIT_CONTENT`)
   - `ADMIN_AUDIT_TIME_ZONE = "Asia/Bangkok"` ใช้ร่วม admin page/explorer
2. **URL parsing/initial server load:**
   - `utils/read-audit-filters-from-search-params.ts` อ่านค่าแรกของ `action`/`familyId`/`from`/`to` (ไม่สน `cursor`/`limit`/param อื่น), validate ด้วย validator + จำกัด action ≤100 ตัวอักษร; ถ้ามีค่าใดไม่ถูกต้องคืน empty filters ทั้งชุด
   - `/admin/audit` page รับ `searchParams`, parse แบบ `allowFamilyId: true` + `ADMIN_AUDIT_TIME_ZONE`; `/families/[familyId]/audit` page parse แบบ `allowFamilyId: false` + `context.family.timezone`
   - `loadAdminAuditPageData`/`loadFamilyAuditPageData` รับ `filters?: AuditFilterValues` และส่งเข้า `readAuditEvents` เป็นหน้าแรก (admin ส่ง familyId ได้; family loader ไม่ส่ง familyId)
   - page ส่ง `initialFilters` เข้า `AdminAuditExplorer`/`FamilyAuditExplorer` → `AuditExplorer` → `useAuditExplorer`; hook ตั้ง input (`action`/`familyId` ตรง, `from`/`to` ผ่าน `toAuditDateTimeInputValue(..., timeZone)`) และ `appliedFilters`/`latestFiltersRef` จาก initial filters
3. **URL synchronization:**
   - `utils/build-audit-filter-url.ts` สร้าง `pathname` + query จาก `buildAuditQueryString` เฉพาะ action/familyId/from/to (ไม่รวม cursor/limit)
   - หลัง `loadFirstPage` สำเร็จ (apply/clear/retry) hook เรียก `window.history.replaceState(window.history.state, "", url + hash)`; validation error/request error ไม่เปลี่ยน URL; `loadMore` ไม่เปลี่ยน URL
   - input errors/hints/clear behavior เดิมจาก increment 7 ยังคงอยู่
4. **Tests:** update/new unit tests สำหรับ timezone conversion/DST, input value conversion, URL parsing/building, validator timezone behavior, explorer initial filters; browser smoke `smoke-admin-audit-ui.mjs` ตรวจ URL หลัง action/familyId/date filters, reload แล้ว server render ตาม URL + input restore, invalid range ไม่เปลี่ยน URL, clear แล้ว URL ว่าง

## ไฟล์

- `src/features/audit/constants/audit-content.ts`
- `src/features/audit/utils/get-audit-date-time-parts.ts` (ใหม่)
- `src/features/audit/utils/to-audit-date-time-iso.ts` + test (แก้)
- `src/features/audit/utils/to-audit-date-time-input-value.ts` + test (ใหม่)
- `src/features/audit/utils/validate-audit-filter-inputs.ts` + test (แก้)
- `src/features/audit/utils/read-audit-filters-from-search-params.ts` + test (ใหม่)
- `src/features/audit/utils/build-audit-filter-url.ts` + test (ใหม่)
- `src/features/audit/hooks/use-audit-explorer.ts`
- `src/features/audit/components/audit-explorer.tsx`
- `src/features/audit/components/admin-audit-explorer.tsx` (+test)
- `src/features/audit/components/family-audit-explorer.tsx` (+test)
- `src/features/audit/server/load-admin-audit-page-data.ts`
- `src/features/audit/server/load-family-audit-page-data.ts`
- `src/app/admin/audit/page.tsx`
- `src/app/families/[familyId]/audit/page.tsx`
- Docs: ADR-0240, README/STATUS/PROGRESS/work-plan/shared-code-registry/implementation-tasks-draft
- **ไม่มี:** schema/migration/dependency/API route contract/Worker/API backend change

## หลักฐาน

- `pnpm format:check` ผ่าน
- `pnpm lint` ผ่าน 0 warnings
- `pnpm typecheck` ผ่าน
- Targeted audit tests **8 files / 24 tests passed**
- `pnpm test` **801 passed / 79 skipped** (260 passed / 26 skipped files)
- `pnpm build` ผ่าน
- Browser smoke `smoke-admin-audit-ui.mjs` — **PASS run7**:
  - action filter → URL `?action=...` → clear → URL ว่าง; familyId filter → URL `?familyId=...` → clear → URL ว่าง
  - date range (admin timezone Asia/Bangkok) from `2020-01-01T00:00` to `2020-01-02T00:00` → query `from=2019-12-31T17%3A00%3A00.000Z&to=2020-01-01T17%3A00%3A00.000Z` → 200 empty state + URL params ถูกต้อง
  - reload หน้า: heading + “แสดง 0 รายการ” + empty state แสดงจาก server load ตาม URL, inputs from/to กลับมาเป็นค่า Bangkok เดิม, **ไม่มี API request เพิ่ม** (`auditRequestCount` เท่าเดิม), axe restored state 0
  - from 2030 > to 2020 → field error + 0 API requests และ URL ยังคง from/to เดิม (2020); clear → URL ว่าง + error หาย + latest event กลับมา
  - existing client validation (invalid familyId 0 requests, error clears on edit) + action/family flows + SA desktop/mobile 390 + non-SA no-access ยังผ่าน
  - axe **8 states 0 violations**, overflow **3 checks 0**, pageErrors 0; cleanup users/memberships/rateLimit = 0; server log ไม่มี secrets
- `git -c core.whitespace=cr-at-eol diff --check` — clean

## ข้อจำกัด / ต่อไป

- ถ้า URL มีค่าผิด (familyId ไม่ใช่ UUID, from/to กลับลำดับ, action >100, วันที่ผิด) ทั้งชุด filter จะถูกละเลยและโหลดแบบไม่กรอง; URL เดิมไม่ถูก canonicalize/redirect จนกว่าผู้ใช้จะกดกรอง/ล้าง
- ใช้ `history.replaceState` — ไม่สร้าง history entry ต่อการกรอง (back จะออกจากหน้า ไม่ใช่ย้อน filter); cursor/load-more ไม่ถูกเก็บใน URL (refresh กลับหน้าแรก 20 รายการ)
- `datetime-local` แสดงระดับนาที; URL ที่เราสร้างมีวินาทีเป็น `:00` — URL ที่เขียนเองด้วยวินาทีจะถูกตัดเป็นนาทีเมื่อแสดงใน input และเมื่อกดกรองใหม่
- filter state ไม่ persist ข้ามแท็บ/อุปกรณ์ผ่าน storage อื่น; ใช้ URL เท่านั้น; ยังไม่มี polling/live refresh
- ลิงก์ที่มี filter query ที่ส่งให้ผู้ใช้ซึ่งยังไม่ล็อกอิน: redirect ไปหน้า login ใช้ `nextPath` เดิมที่ไม่มี query จึงกลับมาหน้าตรวจสอบแบบไม่กรองหลังล็อกอิน
- browser smoke ตรวจ URL persistence บน admin viewer; family viewer ใช้ shared component/hook/parser เดียวกันแต่ยังไม่มี browser smoke แยก
- ยังไม่ทำ focus first invalid field / validate while typing, actor username resolution, retention/purge/export, keyboard/200% zoom audit, full e2e/Firefox/Safari/device
- งาน IT-016/IT-018/IT-017 list route/cancel/Ops/deploy ยังค้างตามเดิม
