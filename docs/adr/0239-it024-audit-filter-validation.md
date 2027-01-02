# ADR-0239 — IT-024 increment 7: Client-side validation for audit filter inputs

วันที่: 2027-01-02
สถานะ: implemented + verified + committed 2027-01-02 (code `339614e`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0238](0238-it024-audit-date-range-filters.md), [ADR-0237](0237-it024-admin-audit-family-filter.md), [ADR-0236](0236-it024-admin-platform-audit-viewer-ui.md), [api-action-contract.md](../api-action-contract.md) §Audit read, [work-plan.md](../work-plan.md)

## บริบท / ขอบเขต

- increment 5–6 เพิ่ม `familyId` และ `from`/`to` filters ใน shared `AuditExplorer` แต่ไม่ได้ validate ฝั่ง client — ค่า `familyId` ที่ไม่ใช่ UUID หรือช่วง `from > to` จะยิงไป API แล้วได้ 422 แสดงเป็น error panel รวม (ADR-0237/ADR-0238 ระบุเป็นข้อจำกัด)
- รอบนี้เพิ่ม **client-side validation** ของ filter inputs ก่อนยิง request เพื่อให้ผู้ใช้เห็น error รายช่องทันทีและไม่เสีย request; server ยังคงเป็นผู้ตัดสินขั้นสุดท้าย
- **ไม่มี schema/migration/dependency/API route contract/Worker/backend change**
- ไม่อยู่ในรอบนี้: focus ย้ายไปช่องผิดช่องแรก, validation ขณะพิมพ์, URL persistence, polling, actor username resolution, retention/purge, keyboard/200% zoom audit

## การตัดสินใจ / Implementation

1. **Types:** `AuditFilterValues` (`{ action, familyId, from, to }` เป็น string ทั้งหมด) ใน `src/features/audit/types.ts` ใช้ร่วม hook/validator
2. **Pure validator:** `src/features/audit/utils/validate-audit-filter-inputs.ts` — `validateAuditFilterInputs(input)` คืน `{ filters, errors, valid }`:
   - trim `action`/`familyId`; แปลง `from`/`to` ผ่าน `toAuditDateTimeIso` (เวลาเครื่อง→ISO UTC)
   - `familyId` ไม่ว่างและ `!isUuid` (shared `src/lib/validation/is-uuid.ts`) → `errors.familyId = FAMILY_AUDIT_CONTENT.familyFilterError`
   - `from`/`to` ที่ไม่ว่างและ parse ไม่ได้ → `errors.from`/`errors.to = FAMILY_AUDIT_CONTENT.dateFilterFormatError`
   - `from`/`to` valid ทั้งคู่และ `Date.parse(from) > Date.parse(to)` → `errors.to = FAMILY_AUDIT_CONTENT.dateRangeOrderError`
   - `valid` true เมื่อไม่มี error ทั้งสาม
3. **Hook (`useAuditExplorer`):** เพิ่ม state `filterErrors` (`familyId`/`from`/`to`); `applyFilter` เรียก validator — ถ้าไม่ valid ตั้ง field errors แล้ว return โดยไม่เรียก `requestEvents` (ผลลัพธ์/applied filters เดิมคงอยู่); ถ้า valid เคลียร์ errors แล้ว `loadFirstPage(result.filters)`; การแก้ `familyId` เคลียร์ error ของ familyId, การแก้ `from` หรือ `to` เคลียร์ error ของ from/to; `clearFilter` เคลียร์ input/errors ทั้งหมด; คืน `familyIdError`/`fromError`/`toError`
4. **UI (`AuditExplorer`):** ส่ง `error={... ?? undefined}` เข้า `TextField` ของ familyId/from/to — `TextField` แสดง error แทน hint พร้อม `aria-invalid`, `aria-describedby` และ `<p role="alert">`; action field คงเดิม (maxLength 100 + trim)
5. **Tests:** `validate-audit-filter-inputs.test.ts` 4 tests (trim/blank, non-UUID, valid/equal/reversed range, invalid dates); browser smoke `smoke-admin-audit-ui.mjs` เพิ่ม invalid familyId และ reversed range — error แสดง, ไม่มี request ไป `/api/admin/audit?`, error หายเมื่อแก้/ล้าง

## ไฟล์

- `src/features/audit/types.ts`
- `src/features/audit/constants/audit-content.ts`
- `src/features/audit/utils/validate-audit-filter-inputs.ts` (ใหม่) + `validate-audit-filter-inputs.test.ts` (ใหม่)
- `src/features/audit/hooks/use-audit-explorer.ts`
- `src/features/audit/components/audit-explorer.tsx`
- Docs: ADR-0239, README/STATUS/PROGRESS/work-plan/shared-code-registry/implementation-tasks-draft
- **ไม่มี:** schema/migration/dependency/API route contract/Worker/backend change

## หลักฐาน

- `pnpm format:check` ผ่าน
- `pnpm lint` ผ่าน 0 warnings
- `pnpm typecheck` ผ่าน
- Targeted audit tests **5 files / 14 tests passed**
- `pnpm test` **791 passed / 79 skipped** (257 passed / 26 skipped files)
- `pnpm build` ผ่าน
- Browser smoke `smoke-admin-audit-ui.mjs` — **PASS run6**:
  - existing action/familyId/from-to flows ยังผ่าน: action filter 200 → clear; familyId valid filter 200 → clear; from/to 2020 range GET `/api/admin/audit?from=...&to=...` 200 → 0 รายการ/empty; clear date filters 200 → latest event กลับมา
  - **ใหม่:** familyId `not-a-uuid` → error "familyId ต้องเป็น UUID 36 ตัวอักษร" + **ไม่มี request**; แก้เป็น UUID → error หาย + กรองได้ 200; from 2030 หลัง to 2020 → error "เวลาสิ้นสุดต้องไม่ก่อนเวลาเริ่มต้น" + **ไม่มี request**; clear → error หาย + events กลับมา
  - axe **7 states 0 violations** (รวม 2 validation error states), overflow **3 checks 0**, pageErrors 0; cleanup users/memberships/rateLimit = 0; server log ไม่มี passphrase/usernames
- `git -c core.whitespace=cr-at-eol diff --check` — clean

## ข้อจำกัด / ต่อไป

- เป็น validation ฝั่ง client เพื่อ UX; server ยัง validate ซ้ำและตอบ 422 หากเรียกข้าม UI — error จาก server ยังแสดงผ่าน error panel เดิม
- error จะแสดงหลังกด "กรอง" (ไม่ validate ขณะพิมพ์) และไม่ย้าย focus ไปช่องแรกที่ผิด (ใช้ `role="alert"` + `aria-invalid`/`aria-describedby` ให้ screen reader)
- action field ไม่มี validation ฝั่ง client เพิ่มเติม นอกเหนือจาก maxLength 100 + trim (server ตรวจ min 1/max 100)
- browser smoke ตรวจ validation บน admin viewer; family viewer ใช้ shared component/hook/validator เดียวกันแต่ยังไม่มี browser smoke แยก
- ยังไม่ทำ URL persistence, polling/live refresh, actor username resolution, retention/purge/export, keyboard/200% zoom audit, full e2e/Firefox/Safari/device
- งาน IT-016/IT-018/IT-017 list route/cancel/Ops/deploy ยังค้างตามเดิม
