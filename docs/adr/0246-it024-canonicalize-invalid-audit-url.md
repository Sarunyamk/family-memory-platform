# ADR-0246 — IT-024 increment 14: Canonicalize invalid audit filter URLs

วันที่: 2027-01-03
สถานะ: implemented + verified + committed 2027-01-03 (code `d3cad9e`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0245](0245-it024-audit-server-error-focus.md), [ADR-0240](0240-it024-audit-filter-url-persistence.md), [ADR-0239](0239-it024-audit-filter-validation.md), [work-plan.md](../work-plan.md)

## บริบท / ขอบเขต

- หลังทำ URL persistence (ADR-0240) ถ้า URL มี filter ค่าผิด (เช่น `familyId` ไม่ใช่ UUID, `from > to`, `action` ยาวเกิน 100) parser จะ fallback เป็นไม่กรอง แต่ URL เดิมยังคงค่าผิดอยู่ และหน้าแสดงข้อมูลทั้งหมดทั้งที่ URL บอกว่ามี filter — ผู้ใช้สับสนได้ (ADR-0240 ระบุเป็นข้อจำกัด)
- รอบนี้ **canonicalize invalid audit filter URLs** โดย redirect ไป clean pathname ก่อน query ข้อมูล — **ไม่มี schema/migration/dependency/API route contract/Worker/API backend change**
- ไม่อยู่ในรอบนี้: normalize URL ที่ valid แต่รูปแบบ/ลำดับ param ไม่ canonical, เก็บ cursor/limit ใน URL, polling, actor username resolution, retention/purge

## การตัดสินใจ / Implementation

1. **Parser rename/result shape:** เปลี่ยน `utils/read-audit-filters-from-search-params.ts` → `utils/parse-audit-filter-search-params.ts` (`parseAuditFilterSearchParams(searchParams, { allowFamilyId, timeZone })`) คืน `{ filters, invalid }`:
   - valid → `{ filters: normalizedFilters, invalid: false }`
   - invalid (validation ไม่ผ่าน หรือ action >100 ตัวอักษร) → `{ filters: EMPTY_FILTERS, invalid: true }`
   - ไม่มี filter params → valid empty, invalid false; param อื่น (`cursor`, `limit`) ยังถูก ignore; `familyId` บน family viewer ยังถูก ignore
2. **Server redirect helper:** เพิ่ม `server/redirect-if-invalid-audit-filters.ts` — `redirectIfInvalidAuditFilters(invalid, pathname)` เรียก `redirect(pathname)` ของ Next.js เมื่อ `invalid === true` (helper เป็น `.ts` เพื่อเลี่ยง `if (` ใน `.tsx`)
3. **Pages:** `/admin/audit` และ `/families/[familyId]/audit` เรียก `parseAuditFilterSearchParams` → `redirectIfInvalidAuditFilters(parsed.invalid, auditPath)` ก่อนส่ง filters เข้า loader/explorer; หลัง redirect ไป pathname เปล่า หน้าจะโหลดใหม่แบบไม่กรอง; URL ที่ valid ไม่ถูก redirect (URL persistence/reload เดิมทำงานเหมือนเดิม)
4. **Access log:** `withPageAccessLog` wrapper รู้จัก `NEXT_REDIRECT` เป็น control flow อยู่แล้ว จึงไม่ log เป็น unhandled error และไม่ log query string
5. **Tests:** update `parse-audit-filter-search-params.test.ts` 4 tests ให้ตรวจ `{ filters, invalid }` (invalid familyId/oversized action/reversed range → invalid true + empty filters); browser smoke `smoke-admin-audit-ui.mjs` เพิ่มการ `goto` URL ที่ผิด 2 แบบ (familyId ไม่ใช่ UUID + valid action; reversed date range ISO) แล้วตรวจ final URL เป็น clean pathname + ข้อมูลไม่กรอง + input ว่าง

## ไฟล์

- `src/features/audit/utils/parse-audit-filter-search-params.ts` (rename จาก `read-audit-filters-from-search-params.ts`) + test
- `src/features/audit/server/redirect-if-invalid-audit-filters.ts` (ใหม่)
- `src/app/admin/audit/page.tsx`
- `src/app/families/[familyId]/audit/page.tsx`
- Docs: ADR-0246, README/STATUS/PROGRESS/work-plan/shared-code-registry/implementation-tasks-draft
- **ไม่มี:** schema/migration/dependency/API route contract/Worker/API backend change

## หลักฐาน

- `pnpm format:check` ผ่าน
- `pnpm lint` ผ่าน 0 warnings
- `pnpm typecheck` ผ่าน
- Targeted audit tests **8 files / 24 tests passed**
- `pnpm test` **801 passed / 79 skipped** (260 passed / 26 skipped files)
- `pnpm build` ผ่าน
- Browser smoke `smoke-admin-audit-ui.mjs` — **PASS run13**:
  - `goto /admin/audit?familyId=not-a-uuid&action=<latest>` → redirect ไป `/admin/audit` (search ว่าง), unfiltered latest event แสดง, input familyId ว่าง
  - `goto /admin/audit?from=2030-01-01T00:00:00.000Z&to=2020-01-01T00:00:00.000Z` → redirect ไป `/admin/audit` (search ว่าง), unfiltered latest event แสดง, input from ว่าง
  - flow เดิมทั้งหมดยังผ่าน: action/familyId/date filters, URL persistence/reload restore, live/blur validation, clear focus restore, manual refresh, server error focus/retry, 200% zoom; axe **10 states 0 violations**, overflow **4 checks 0**, pageErrors 0; cleanup users/memberships/rateLimit = 0; server log ไม่มี secrets
- `git -c core.whitespace=cr-at-eol diff --check` — clean

## ข้อจำกัด / ต่อไป

- URL ที่มีค่าใดค่าหนึ่งผิดจะ **drop filter ทั้งชุด** (รวมค่าที่ถูกต้องใน query เดียวกัน) และ redirect ไป pathname เปล่า; ผู้ใช้ต้องกรอกใหม่
- URL ที่ valid แต่มี param เกิน/ลำดับ/encoding ไม่ canonical (เช่น `cursor`, `limit`, param อื่น) ยังไม่ถูก normalize/redirect; `familyId` บน family viewer ยังถูก ignore โดยไม่ redirect
- redirect ทำงานหลัง auth context resolution; ผู้ใช้ที่ยังไม่ล็อกอินจะถูกพาไป login ก่อน (nextPath ไม่มี query) แล้วกลับมาแบบไม่กรอง
- browser smoke ตรวจ invalid URL canonicalization บน admin viewer; family viewer ใช้ parser/helper เดียวกันแต่ยังไม่มี browser smoke แยก
- ยังไม่ทำ cursor/limit ใน URL, polling/auto-refresh, actor username resolution, retention/purge/export, full Tab-order/Enter audit, page/SSR error boundary, full e2e/Firefox/Safari/device
- งาน IT-016/IT-018/IT-017 list route/cancel/Ops/deploy ยังค้างตามเดิม
