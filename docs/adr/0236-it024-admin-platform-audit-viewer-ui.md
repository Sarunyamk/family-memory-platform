# ADR-0236 — IT-024 increment 4: Super Admin platform audit viewer UI (`/admin/audit`)

วันที่: 2027-01-02
สถานะ: implemented + verified + committed 2027-01-02 (code `fb0c1f2`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0235](0235-it024-revoke-session-token-audit.md), [ADR-0234](0234-it024-auth-security-action-audits.md), [ADR-0233](0233-it024-account-session-revoke-audit.md), [ADR-0172](0172-family-audit-viewer-ui.md), [api-action-contract.md](../api-action-contract.md) §Audit read, [work-plan.md](../work-plan.md)

## บริบท / ขอบเขต

- API `GET /api/admin/audit` มีอยู่แล้ว (ADR-0172/IT-007; Super Admin only; scope platform + filter action/from/to/familyId/cursor) แต่ยังไม่มี UI — audit events ที่ไม่มี `familyId` เช่น `account_password_change` / `account_sign_out` / `account_session_revoke` (ADR-0233–0235) จึงดูได้เฉพาะผ่าน API ไม่ปรากฏในหน้า `/families/[familyId]/audit`
- Increment นี้เพิ่มหน้า **`/admin/audit`** (Super Admin only) ใช้ API เดิม; **ไม่มี schema/migration/dependency/API contract/Worker/backend change**
- Refactor audit UI เดิมเล็กน้อยเพื่อใช้ร่วมกันระหว่าง family viewer และ platform viewer (ไม่เปลี่ยนพฤติกรรม family viewer)
- ไม่อยู่ในรอบนี้: ตัวกรอง familyId/from/to ใน UI (API รองรับ), resolve actor เป็น username, polling/live refresh, retention/purge, dedicated keyboard/200% zoom audit

## การตัดสินใจ / Implementation

1. **Generic audit UI (refactor):**
   - `use-family-audit-explorer.ts` → `use-audit-explorer.ts` (git mv): `useAuditExplorer({ initialEvents, initialPageInfo, requestEvents })` โดย logic filter/load more/cursor เดิมไม่เปลี่ยน
   - ใหม่ `components/audit-event-card.tsx`: แยก `AuditEventCard` (Badge outcome/action/time/target/actor/reason/requestId/changeSummary) ใช้ร่วมกัน
   - ใหม่ `components/audit-explorer.tsx`: `AuditExplorer` รับ `timeZone`, `requestEvents`, `filterIdPrefix`, `emptyAllDescription`; ใช้ `FAMILY_AUDIT_CONTENT` labels กลาง + input id `<prefix>-action-filter`
   - `FamilyAuditExplorer` เหลือ wrapper เรียก `requestListFamilyAudit` + `emptyAllDescription` เดิม (test เดิมผ่าน)
   - ใหม่ `AdminAuditExplorer` wrapper เรียก `requestListAdminAudit` (`GET /api/admin/audit`), timezone `Asia/Bangkok`, filter prefix `admin-audit`
2. **Admin page/loader:**
   - `loadAdminAuditPageData({ actor })`: ตรวจ `isPlatformSuperAdmin` → false = `{canView:false,...}`; true → `readAuditEvents({ scope:{kind:"platform"}, query:{limit:20} })`
   - `/admin/audit/page.tsx` (`force-dynamic`, `withPageAccessLog`): `loadViewerPageContext("/admin/audit")` → loader; header + links `/account`, `/admin/accounts`, `/admin/storage`, `/admin/privacy-requests`; `AdminAuditExplorer` หรือ `EmptyState` no-access
3. **Account link/content:** `FAMILY_CONTENT` เพิ่ม `adminAuditTitle/Description/LinkLabel`; `AccountPageView` แสดงการ์ด "ประวัติการใช้งานแพลตฟอร์ม" → `/admin/audit` เฉพาะ `platform_super_admin`; `ADMIN_AUDIT_CONTENT` copy หน้า admin
4. **Tests:**
   - ใหม่ `admin-audit-explorer.test.tsx` 2 tests (admin filter id/event/role label; empty platform description)
   - update `account-page-view.test.tsx` ตรวจ link admin audit
   - existing `family-audit-explorer.test.tsx`/`audit-format.test.ts` ยังผ่าน
   - browser smoke `smoke-admin-audit-ui.mjs` (temp SA + temp non-SA viewer + fixture family): SA `/account` link → `/admin/audit` heading/events → filter action GET `/api/admin/audit?action=...` 200; mobile 390; non-SA `/account` ไม่มี link + `/admin/audit` แสดง no-access; axe 4 states 0, overflow 3 checks 0, pageErrors 0, cleanup users/memberships/rateLimit 0, server log no secrets

## ไฟล์

- New: `src/features/audit/components/audit-event-card.tsx`, `audit-explorer.tsx`, `admin-audit-explorer.tsx` (+test), `src/features/audit/utils/request-list-admin-audit.ts`, `src/features/audit/server/load-admin-audit-page-data.ts`, `src/app/admin/audit/page.tsx`
- Renamed/reworked: `src/features/audit/hooks/use-family-audit-explorer.ts` → `use-audit-explorer.ts`; `family-audit-explorer.tsx`
- Modified: `src/features/audit/constants/audit-content.ts`, `src/features/families/constants/family-content.ts`, `src/features/families/components/account-page-view.tsx` (+test)
- Docs: ADR-0236, README/STATUS/PROGRESS/work-plan/shared-code-registry/implementation-tasks-draft
- **ไม่มี:** schema/migration/dependency/API route contract/Worker/backend change

## หลักฐาน

- `pnpm format:check` ผ่าน
- `pnpm lint` ผ่าน 0 warnings
- `pnpm typecheck` ผ่าน
- `pnpm test` **784 passed / 79 skipped** (+2 unit)
- `pnpm build` ผ่าน
- Targeted audit + account tests: `src/features/audit` + `account-page-view.test.tsx` + `globals.test.ts` **5 files / 16 tests passed**
- Browser smoke `smoke-admin-audit-ui.mjs` — **PASS run3**:
  - SA desktop: `/account` link "ดูประวัติการใช้งานทั้งหมด" → `/admin/audit`; heading "ประวัติการใช้งานทั้งหมด"; latest event (`account_sign_out`) visible; filter action → GET `/api/admin/audit?action=...` 200, results visible, clear button; overflow 0, axe 0 ทั้ง initial/filtered
  - SA mobile 390×844: heading/events, overflow 0, axe 0
  - non-SA: `/account` ไม่มี link; `/admin/audit` แสดง "ไม่มีสิทธิ์ดูประวัติการใช้งานแพลตฟอร์ม", overflow 0, axe 0
  - axe **4 states 0 violations**, overflow **3 checks 0**, pageErrors 0; cleanup users/memberships/rateLimit = 0; server log ไม่มี passphrase/usernames
  - หมายเหตุ run1 SQL column `id` → `audit_event_id`; run2 EmptyState title เป็น `<p>` ไม่ใช่ heading → แก้ script; run3 PASS
- `git -c core.whitespace=cr-at-eol diff --check` — clean

## ข้อจำกัด / ต่อไป

- UI มีเฉพาะ action filter (API รองรับ `familyId`/`from`/`to` เพิ่มได้); การ์ดแสดง `targetType/targetId` แต่ไม่แสดง `familyId` และไม่ resolve `actorUserId` เป็น username (เหมือน family audit viewer เดิม)
- Loading 20 รายการ/หน้า + load more cursor ตาม hook เดิม; ไม่มี polling/live refresh; ต้องกดกรอง/โหลดใหม่
- ไม่มี retention/purge/export ของ audit; audit read ยังไม่ถูกบันทึกเป็น audit event (ตั้งใจ)
- ไม่ได้ทำ dedicated keyboard-only/200% zoom audit ของหน้าใหม่ (มี axe/overflow desktop/mobile); full e2e/Firefox/Safari/device ยังค้าง
- งาน IT-016/IT-018/IT-024 ที่เหลือ/Ops/deploy ยังค้างตามเดิม
