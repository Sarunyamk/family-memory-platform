# ADR-0244 — IT-024 increment 12: Audit filter blur validation

วันที่: 2027-01-02
สถานะ: implemented + verified 2027-01-02; committed 2027-01-03 (code `b8b86d0`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0243](0243-it024-audit-live-filter-validation.md), [ADR-0241](0241-it024-audit-filter-focus-and-zoom-audit.md), [ADR-0239](0239-it024-audit-filter-validation.md), [ADR-0238](0238-it024-audit-date-range-filters.md), [work-plan.md](../work-plan.md)

## บริบท / ขอบเขต

- increment 11 ทำให้ validation เป็น live หลัง submit ครั้งแรกที่ผิด แต่ยังไม่มี **blur validation** — ผู้ใช้ไม่เห็น error ของช่องที่กรอกผิดจนกว่าจะกด "กรอง" (ADR-0243 ระบุเป็นข้อจำกัด)
- รอบนี้เพิ่มการ validate รายช่องเมื่อออกจากช่อง (Tab/click) โดยยังคงพฤติกรรม live validation หลัง submit และไม่ยิง request จาก blur — **ไม่มี schema/migration/dependency/API route contract/Worker/backend change**
- ไม่อยู่ในรอบนี้: focus server error/retry, canonicalize invalid URL, cursor/limit ใน URL, polling, actor username resolution, retention/purge

## การตัดสินใจ / Implementation

1. **Touched-field state (`useAuditExplorer`):**
   - เพิ่ม `touchedFields` (`{ familyId, from, to }`) + `markFieldTouched(field)`; validationResult ถูกคำนวณทุก render (ไม่ผูกกับ validationActive อย่างเดียว)
   - `filterErrors` แสดงเฉพาะช่องที่มีสิทธิ์แสดง error:
     - `familyId` → เมื่อ `validationActive || touchedFields.familyId`
     - `from` → เมื่อ `validationActive || touchedFields.from`
     - `to` → เมื่อ `validationActive || touchedFields.from || touchedFields.to` (ช่วงวันที่เกี่ยวข้องทั้งสองช่อง)
   - `applyFilter` invalid → `validationActive(true)` (แสดง error ทุกช่อง + focus ช่องผิดแรกเหมือนเดิม); valid → `validationActive(false)` + reset `touchedFields` + โหลด
   - `clearFilter` → reset inputs + `validationActive(false)` + reset `touchedFields`
   - ก่อน submit: blur ช่องที่ผิดแล้ว error แสดงทันที; แก้ให้ถูกล้างแบบ live; ช่องที่ยังไม่ touched ไม่แสดง error
2. **Component (`AuditExplorer`):** เพิ่ม `onBlur={() => audit.markFieldTouched("familyId" | "from" | "to")}` ให้ `TextField` ทั้งสามช่อง; ไม่เปลี่ยน `TextField` primitive หรือ layout
3. **Tests:** ไม่มี unit test ใหม่ (validator/derived error logic ใช้ unit เดิม + browser smoke); ขยาย `smoke-admin-audit-ui.mjs` เพิ่ม:
   - invalid familyId → กด Tab (blur) → error แสดงก่อน submit + **0 API requests**; แก้เป็น UUID ถูกต้อง → error หาย live; จากนั้นทดสอบ submit invalid flow เดิม
   - reversed date range → blur ช่อง `to` → range error แสดงก่อน submit + **0 API requests**; จากนั้น submit invalid flow เดิม (focus to field)

## ไฟล์

- `src/features/audit/hooks/use-audit-explorer.ts`
- `src/features/audit/components/audit-explorer.tsx`
- Docs: ADR-0244, README/STATUS/PROGRESS/work-plan/shared-code-registry/implementation-tasks-draft
- **ไม่มี:** schema/migration/dependency/API route contract/Worker/backend change

## หลักฐาน

- `pnpm format:check` ผ่าน
- `pnpm lint` ผ่าน 0 warnings
- `pnpm typecheck` ผ่าน
- Targeted audit tests **8 files / 24 tests passed**
- `pnpm test` **801 passed / 79 skipped** (260 passed / 26 skipped files)
- `pnpm build` ผ่าน
- Browser smoke `smoke-admin-audit-ui.mjs` — **PASS run11**:
  - familyId invalid + Tab blur → error “familyId ต้องเป็น UUID 36 ตัวอักษร” แสดงก่อน submit, **0 API request**; แก้เป็น UUID ถูกต้อง → error หายทันที
  - reversed range (`from` 2030, `to` 2020) + Tab blur → error “เวลาสิ้นสุดต้องไม่ก่อนเวลาเริ่มต้น” แสดงก่อน submit, **0 API request**; submit ยัง focus `admin-audit-to-filter`
  - flow เดิมทั้งหมดยังผ่าน: live validation หลัง submit, URL persistence, reload restore (0 API request), invalid range keeps URL, clear/focus restore, manual refresh, 200% zoom; axe **9 states 0 violations**, overflow **4 checks 0**, pageErrors 0; cleanup users/memberships/rateLimit = 0; server log ไม่มี secrets
- `git -c core.whitespace=cr-at-eol diff --check` — clean

## ข้อจำกัด / ต่อไป

- Error ตอน blur ใช้ `role="alert"` + `aria-invalid`/`aria-describedby` ตาม `TextField` เดิม; **ไม่ย้าย focus** (ปล่อยให้ focus ไปช่องถัดไปตามธรรมชาติ)
- `to` date range error แสดงเมื่อ touched `from` หรือ `to` ช่องใดช่องหนึ่ง (เพราะช่วงเกี่ยวข้องทั้งคู่); touched fields รีเซ็ตเมื่อ submit สำเร็จหรือ clear
- การ validate คำนวณทุก render แบบ synchronous (รวม Intl timezone conversion) — เบา ไม่มี debounce/ยังไม่มี profiling
- ยังไม่ focus server error panel/retry; ยังไม่ทดสอบ Tab order ทั้งหน้า/Enter ที่ปุ่มแบบ script แยก; browser smoke ตรวจบน admin viewer (family ใช้ shared component/hook)
- ยังไม่ทำ canonicalize invalid URL, cursor/limit ใน URL, polling/auto-refresh, actor username resolution, retention/purge/export, full e2e/Firefox/Safari/device
- งาน IT-016/IT-018/IT-017 list route/cancel/Ops/deploy ยังค้างตามเดิม
