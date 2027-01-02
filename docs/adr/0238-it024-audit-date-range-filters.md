# ADR-0238 — IT-024 increment 6: Audit viewer `from`/`to` date range filters

วันที่: 2027-01-02
สถานะ: implemented + verified + committed 2027-01-02 (code `1bf0f6e`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0237](0237-it024-admin-audit-family-filter.md), [ADR-0236](0236-it024-admin-platform-audit-viewer-ui.md), [ADR-0172](0172-family-audit-viewer-ui.md), [ADR-0235](0235-it024-revoke-session-token-audit.md), [api-action-contract.md](../api-action-contract.md) §Audit read, [work-plan.md](../work-plan.md)

## บริบท / ขอบเขต

- `GET /api/families/{familyId}/audit` และ `GET /api/admin/audit` รองรับ `from`/`to` ผ่าน `familyAuditQuerySchema`/`adminAuditQuerySchema` (`Date.parse` ไม่ได้บังคับรูปแบบเขตเวลา, max 40 ตัวอักษร, ตรวจ `to` ต้องไม่ก่อน `from`) และ `readAuditEvents` ใช้ `occurredAt gte/lte` อยู่แล้ว
- increment 4 (ADR-0236) และ 5 (ADR-0237) เพิ่ม action/familyId filters แต่ UI ยังไม่มีช่องกรองช่วงวันที่เวลา
- รอบนี้เพิ่ม **from/to date range filters** ใน shared `AuditExplorer` ให้ทั้ง family audit viewer และ admin audit viewer ใช้ — **ไม่มี schema/migration/dependency/API route contract/Worker/backend change**
- ไม่อยู่ในรอบนี้: actor username resolution, client-side UUID/range validation, URL persistence, polling, retention/purge, dedicated keyboard/200% zoom audit

## การตัดสินใจ / Implementation

1. **Types/query:** `AuditQueryParams` เพิ่ม `from?: string` และ `to?: string`; `buildAuditQueryString` ใส่ `from`/`to` ตามลำดับ `action`, `familyId`, `from`, `to`, `cursor`, `limit` เมื่อมีค่า
2. **Date-time input conversion:** เพิ่ม `src/features/audit/utils/to-audit-date-time-iso.ts` (`toAuditDateTimeIso(value): string`) — ค่าความว่าง/ช่องว่าง → `""`; ค่า `datetime-local` ที่ parse ได้ของอุปกรณ์ผู้ใช้ → ISO UTC (`toISOString()`); ค่าที่ไม่ว่างแต่ parse ไม่ได้คง trimmed value ไว้ให้ server validation ตอบ 422
3. **Hook (`useAuditExplorer`):**
   - เพิ่ม `fromInput`/`toInput` + setters; เก็บ `appliedFilters` เป็น object `{action, familyId, from, to}` (ISO UTC ของ from/to) และ `latestFiltersRef`
   - `applyFilter` ใช้ trimmed action/familyId + `toAuditDateTimeIso(fromInput/toInput)`; `loadFirstPage` ส่ง `from`/`to` เมื่อไม่ว่าง
   - `clearFilter` ล้าง input ทั้งสี่และโหลดหน้าแรกแบบไม่มี filter; `retry` ใช้ `latestFiltersRef`; `loadMore` ใช้ `appliedFilters` ทั้งชุดพร้อม cursor
4. **UI (`AuditExplorer`):**
   - เปลี่ยน form เป็น `grid gap-3 sm:grid-cols-2` ภายใน `flex flex-col gap-3` (mobile-first, ไม่ล้นที่ 390px)
   - เพิ่ม `TextField` `type="datetime-local"` id `${filterIdPrefix}-from-filter` และ `${filterIdPrefix}-to-filter` ให้ทุก viewer (family + admin); `familyId` ยังแสดงเฉพาะ admin (`showFamilyFilter`)
   - `filterDescription` ระบุ action หรือช่วงวันที่เวลา; labels/hints ไทยใน `FAMILY_AUDIT_CONTENT` (`fromFilterLabel/Hint`, `toFilterLabel/Hint`) ระบุว่าใช้เวลาตามอุปกรณ์และ `to` รวมเวลานี้
   - `hasActiveFilter` นับ appliedAction/appliedFamilyId/appliedFrom/appliedTo; `hasDraftFilter` นับ input ทั้งสี่; ปุ่ม "ล้างตัวกรอง" แสดงเมื่อมี draft หรือ active filter ใด ๆ
5. **Tests:** `audit-format.test.ts` ตรวจ query string ครบ action/familyId/from/to/cursor/limit; `to-audit-date-time-iso.test.ts` 3 tests (blank, normalize, invalid preserved); admin/family explorer static tests ตรวจ id ของ from/to; browser smoke `smoke-admin-audit-ui.mjs` เพิ่ม date range empty → invalid range 422 error → clear date filters flows

## ไฟล์

- `src/features/audit/types.ts`
- `src/features/audit/utils/build-audit-query-string.ts`
- `src/features/audit/utils/to-audit-date-time-iso.ts` (ใหม่) + `to-audit-date-time-iso.test.ts` (ใหม่)
- `src/features/audit/utils/audit-format.test.ts`
- `src/features/audit/constants/audit-content.ts`
- `src/features/audit/hooks/use-audit-explorer.ts`
- `src/features/audit/components/audit-explorer.tsx`
- `src/features/audit/components/admin-audit-explorer.test.tsx`
- `src/features/audit/components/family-audit-explorer.test.tsx`
- Docs: ADR-0238, README/STATUS/PROGRESS/work-plan/shared-code-registry/implementation-tasks-draft
- **ไม่มี:** schema/migration/dependency/API route contract/Worker/backend change

## หลักฐาน

- `pnpm format:check` ผ่าน
- `pnpm lint` ผ่าน 0 warnings
- `pnpm typecheck` ผ่าน
- Targeted audit tests **4 files / 10 tests passed**
- `pnpm test` **787 passed / 79 skipped** (256 passed / 26 skipped files)
- `pnpm build` ผ่าน
- Browser smoke `smoke-admin-audit-ui.mjs` — **PASS run5**:
  - existing flows ยังผ่าน: SA `/account` link → `/admin/audit`; action filter 200; familyId filter 200; mobile 390; non-SA no link + no-access
  - ใหม่: clear family filter 200 → กรอก from/to = 2020-01-01 00:00 ถึง 2020-01-02 00:00 (เวลาเครื่อง) → GET `/api/admin/audit?from=<ISO>&to=<ISO>` 200 → แสดง 0 รายการ + empty state; ตั้ง from หลัง to → GET 422 → `role="alert"` + error title; ล้าง filters → 200 + latest event กลับมา
  - axe **6 states 0 violations** (รอ 350ms หลัง error notice reveal ก่อน scan), overflow **3 checks 0**, pageErrors 0; cleanup users/memberships/rateLimit = 0; server log ไม่มี passphrase/usernames
- `git -c core.whitespace=cr-at-eol diff --check` — clean

## ข้อจำกัด / ต่อไป

- `datetime-local` ตีความตาม timezone ของอุปกรณ์ผู้ใช้แล้วแปลงเป็น UTC ISO; รายการเหตุการณ์แสดงตาม timezone ของครอบครัว (หรือ Asia/Bangkok สำหรับ admin) — ถ้า timezone เครื่องต่างจาก timezone ที่แสดง ขอบเขตเวลาที่กรองอาจดูเยื้องกัน; ยังไม่มี timezone selector
- ไม่มี client-side validation ของช่วงเวลา; ค่า `from > to` หรือรูปแบบผิดได้ 422 จาก API แล้วแสดง error alert โดยคง input ไว้ (ปุ่มล้างตัวกรองยังใช้ได้)
- filter state อยู่ใน memory หน้า (ไม่ persist ใน URL/refresh); 20 รายการ/หน้า + load more cursor (hook ส่ง applied from/to ต่อใน loadMore แต่ browser smoke ยังไม่ทดสอบ load more ขณะใช้ from/to); ไม่มี polling/live refresh
- browser smoke ตรวจ from/to บน admin viewer; family viewer ใช้ shared `AuditExplorer`/hook เดียวกันและ unit ตรวจ field แล้ว แต่ยังไม่มี browser smoke แยกของ family viewer
- family viewer ไม่มี familyId filter (scope ครอบครัวอยู่แล้ว) แต่มี action/from/to filters
- ยังไม่ทำ actor username resolution, audit retention/purge/export, dedicated keyboard/200% zoom audit ของหน้าใหม่, full e2e/Firefox/Safari/device
- งาน IT-016/IT-018/IT-017 list route/cancel/Ops/deploy ยังค้างตามเดิม
