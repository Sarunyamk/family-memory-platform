# ADR-0237 — IT-024 increment 5: Admin audit viewer `familyId` filter

วันที่: 2027-01-02
สถานะ: implemented + verified + committed 2027-01-02 (code `03cd967`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0236](0236-it024-admin-platform-audit-viewer-ui.md), [ADR-0172](0172-family-audit-viewer-ui.md), [api-action-contract.md](../api-action-contract.md) §Audit read, [work-plan.md](../work-plan.md)

## บริบท / ขอบเขต

- increment 4 (ADR-0236) เพิ่มหน้า `/admin/audit` แต่ UI มีเพียง action filter; `GET /api/admin/audit` + `adminAuditQuerySchema` รองรับ `familyId`/`from`/`to`/`action`/`cursor`/`limit` และ `readAuditEvents` platform scope กรอง `familyId` ได้อยู่แล้ว
- รอบนี้เพิ่ม **familyId filter** ใน UI admin audit viewer เพื่อดูเหตุการณ์เฉพาะครอบครัวจากมุมมองแพลตฟอร์ม — **ไม่มี schema/migration/dependency/API route contract/Worker/backend change**
- ไม่อยู่ในรอบนี้: `from`/`to` filters UI, client-side UUID validation, actor username resolution, retention/purge

## การตัดสินใจ / Implementation

1. **Types/query:** `AuditQueryParams` เพิ่ม `familyId?: string`; `buildAuditQueryString` ใส่ `familyId` เมื่อมีค่า (`?action=...&familyId=...&cursor=...&limit=...`)
2. **Generic hook (`use-audit-explorer.ts`):**
   - เพิ่ม state `familyIdInput`/`appliedFamilyId` + `latestFamilyIdRef`
   - `loadFirstPage(action, familyId)` ส่ง `familyId` ใน query เมื่อไม่ว่าง; `applyFilter` ใช้ทั้งสอง input; `clearFilter` ล้างทั้งสอง; `retry`/`loadMore` ใช้ค่าที่ apply ไว้ทั้งคู่; คืน `familyIdInput`/`setFamilyIdInput`/`appliedFamilyId`
   - family viewer ไม่เปลี่ยนพฤติกรรม (ไม่ส่ง familyId เพราะ scope ถูก fix อยู่แล้ว)
3. **Generic component (`audit-explorer.tsx`):**
   - prop `showFamilyFilter?: boolean` (default false)
   - เมื่อ true แสดง `TextField` id `${filterIdPrefix}-family-filter` label "familyId (UUID)", placeholder UUID, hint "กรองเฉพาะเหตุการณ์ของครอบครัวนี้ (เว้นว่างเพื่อดูทุกครอบครัว)" maxLength 36
   - `hasActiveFilter` นับ `appliedAction` หรือ `appliedFamilyId`; ปุ่ม "ล้างตัวกรอง" แสดงเมื่อมี input/active อย่างใดอย่างหนึ่ง
   - `AdminAuditExplorer` ส่ง `showFamilyFilter={true}`; `FamilyAuditExplorer` คงเดิม
4. **Content/tests:**
   - `FAMILY_AUDIT_CONTENT` เพิ่ม `familyFilterLabel/Placeholder/Hint`
   - `admin-audit-explorer.test.tsx` ตรวจ `id="admin-audit-family-filter"`; `audit-format.test.ts` ตรวจ `buildAuditQueryString({ familyId, limit })`
   - browser smoke `smoke-admin-audit-ui.mjs` เพิ่ม flow: clear action filter → fill familyId = fixture family → filter → GET `/api/admin/audit?...familyId=...` 200 → clear button exists

## ไฟล์

- `src/features/audit/types.ts`
- `src/features/audit/utils/build-audit-query-string.ts` (+ existing test)
- `src/features/audit/hooks/use-audit-explorer.ts`
- `src/features/audit/components/audit-explorer.tsx`, `admin-audit-explorer.tsx` (+test)
- `src/features/audit/constants/audit-content.ts`
- Docs: ADR-0237, README/STATUS/PROGRESS/work-plan/shared-code-registry/implementation-tasks-draft
- **ไม่มี:** schema/migration/dependency/API route contract/Worker/backend change

## หลักฐาน

- `pnpm format:check` ผ่าน
- `pnpm lint` ผ่าน 0 warnings
- `pnpm typecheck` ผ่าน
- `pnpm test` **784 passed / 79 skipped**
- `pnpm build` ผ่าน
- Targeted audit + account + globals tests **5 files / 16 tests passed**
- Browser smoke `smoke-admin-audit-ui.mjs` — **PASS run4**:
  - existing SA desktop/mobile + non-SA no-access flows ผ่าน (axe 4 states 0, overflow 3 checks 0, pageErrors 0, cleanup 0, no secrets in log)
  - action filter 200 → clear 200 → familyId filter (`fixtureFamilyId`) GET `/api/admin/audit?familyId=...` **200** + clear button visible; summary `filterStatus:200`, `familyFilterStatus:200`
- `git -c core.whitespace=cr-at-eol diff --check` — clean

## ข้อจำกัด / ต่อไป

- familyId ไม่มี client-side UUID validation; ค่าผิดรูปแบบจะได้ 422 จาก API แสดงเป็น error alert ตาม `formatApiErrorNotice`
- ยังไม่ expose `from`/`to` filters ใน UI แม้ API รองรับ; family viewer ไม่มี family filter (scope ครอบครัวอยู่แล้ว)
- filter state อยู่ใน memory หน้า (ไม่ persist ใน URL/refresh); Loading 20/หน้า + load more cursor; ไม่มี polling/live refresh
- ไม่มี retention/purge/export ของ audit; audit read ไม่ถูกบันทึก; ยังไม่มี dedicated keyboard-only/200% zoom audit ของหน้าใหม่
- งาน IT-016/IT-018/IT-024 ส่วนที่เหลือ/Ops/deploy ยังค้างตามเดิม
