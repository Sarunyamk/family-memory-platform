# ADR-0172 — Family audit viewer UI (Phase 2)

วันที่: 2026-12-31
สถานะ: implemented + verified + committed 2026-12-31 (code `a9ca65b`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0171](0171-account-family-settings-ui.md), [ADR-0038](0038-audit-log-immutability-and-retention.md), [api-audit-events-draft.md](../api-audit-events-draft.md), [work-plan.md](../work-plan.md) Phase 2

## บริบท / ขอบเขต

- Phase 2 ยังขาด UI ดู audit log ของครอบครัว (`audit viewer`) ทั้งที่ API พร้อมแล้ว: `GET /api/families/[familyId]/audit` — `requireFamilyManager` (family_owner หรือ platform_super_admin), `familyAuditQuerySchema` (`action`, `from`, `to`, `cursor`, `limit` ≤100), `readAuditEvents` คืน `{ events, pageInfo: { nextCursor, hasMore } }` เรียงใหม่→เก่า, `changeSummary` ถูก redact ด้วย `redactAuditChangeSummary` ก่อนคืน
- รอบนี้เป็น real feature UI increment (read-only): หน้า `/families/[familyId]/audit` + ลิงก์ "ประวัติการใช้งาน" ใน family card (manager) — **ไม่แก้ backend API/schema/migration/dependency/Worker**; audit events ยัง append-only เหมือนเดิม

## การตัดสินใจ / Implementation

### 1. Server loader + หน้า audit

- ใหม่ `src/features/audit/server/load-family-audit-page-data.ts`: เรียก `requireFamilyManager(db, actor, familyId)` (server authority) → ถ้า `ACTION_FORBIDDEN`/`NOT_FOUND_OR_NO_ACCESS` คืน `{ canView:false, events:[], pageInfo:{nextCursor:null,hasMore:false} }`; ถ้าผ่านอ่านหน้าแรกด้วย `readAuditEvents({scope:{kind:"family",familyId}, query:{limit:20}})` → `{canView:true, events, pageInfo}`
- ใหม่ `src/app/families/[familyId]/audit/page.tsx` (`force-dynamic`, Server Component): `loadFamilyPageContext` (login + membership/superadmin) → `loadFamilyAuditPageData`; header "ประวัติการใช้งาน" + ชื่อครอบครัว; ลิงก์กลับ `/account` และ "ตั้งค่าครอบครัว" (เฉพาะ manager); manager เห็น `FamilyAuditExplorer`, คนอื่นเห็น `EmptyState` "ไม่มีสิทธิ์ดูประวัติการใช้งานครอบครัว" + ปุ่มกลับ `/account`
- `FamilyCard`: manager links = "ตั้งค่าครอบครัว" + "ประวัติการใช้งาน" (prop renamed `canManageSettings` → `canManage`; `AccountPageView` อัปเดต; helper `canManageFamilySettings` เดิมยังใช้ตัดสินสิทธิ์ manager เดียวกัน)

### 2. Client audit explorer (`src/features/audit/**`)

- `lib/ui` primitives: reuse `Badge`, `Button`, `Card`, `TextField`, `EmptyState`; constants `AUDIT_PAGE_SIZE=20`, `AUDIT_OUTCOME_META` (success/denied/failed → Thai label + Badge tone), `FAMILY_AUDIT_CONTENT` (copy ไทยทั้งหมด)
- Types `AuditEventView`/`AuditPageInfo`/`FamilyAuditData`/`AuditQueryParams`; utils:
  - `buildAuditQueryString` (action/cursor/limit; ตัดค่าว่าง)
  - `requestListFamilyAudit` (`getJsonEnvelope` GET `/api/families/{id}/audit...`)
  - `formatAuditOccurredAt` (Intl `th-TH-u-ca-buddhist`, dateStyle medium/timeStyle short ตาม timezone ของครอบครัว; invalid → "—"; timezone ผิด fallback ISO)
  - `formatAuditChangeSummary` (pretty JSON; string ตรง; null/error → "—")
  - `resolveAuditRoleLabel` (family roles ผ่าน `resolveFamilyRoleLabel`, `platform_super_admin` → "ผู้ดูแลระบบแพลตฟอร์ม", null → null)
- `hooks/use-family-audit-explorer.ts`:
  - initial server events/pageInfo เป็นค่าเริ่มต้น; กรอง action ด้วยการ submit form → `loadFirstPage(action)` (phase loading/error/idle, stale response guard ด้วย request sequence), `clearFilter` โหลดใหม่ทั้งหมด, `retry` ลอง latest action เดิม
  - `loadMore` ใช้ `nextCursor` + applied action, กัน stale, dedupe ด้วย `auditEventId`, แยก `loadingMore`/`loadMoreError`
- `components/family-audit-explorer.tsx` (`"use client"` leaf):
  - Filter Card: `TextField id="family-audit-action-filter"` (maxLength 100, hint), ปุ่ม "กรอง", ปุ่ม "ล้างตัวกรอง" เมื่อมี input/applied action
  - States: loading role=status; error panel role=alert + retry; empty `EmptyState` (ข้อความต่างกันเมื่อมี filter); list `<ol>` การ์ดเหตุการณ์ `<article>` + load-more/error + retry
  - การ์ดเหตุการณ์: outcome Badge (สำเร็จ/ถูกปฏิเสธ/ล้มเหลว), `action`, เวลา `<time>`, `targetType · targetId`, actor UUID หรือ "ระบบ" + role label, `reason` (ถ้ามี), `requestId`, `<details>` "รายละเอียดการเปลี่ยนแปลง" แสดง `changeSummary` แบบ pretty JSON (ค่าที่ server redact แล้ว)

### 3. Tests

- `src/features/audit/utils/audit-format.test.ts` (+4 tests): query string, timestamp/timezone/fallback, change summary formatting, role labels
- `src/features/audit/components/family-audit-explorer.test.tsx` (+1 test): SSR markup แสดง filter id, action, outcome, role, change summary, requestId

## หลักฐาน

- Unit: **570 passed / 50 skipped** (183 passed / 14 skipped files; +5 tests: audit format 4, explorer SSR 1) — `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test`, `pnpm build` ผ่าน; ไม่มี dependency/schema/migration/Worker change
- Targeted browser smoke `smoke-family-audit-ui.mjs` (production build `next start` + dev DB `foundation_dev`; temp family + temp owner/viewer + membership; 2 real `family_settings_change` ผ่าน PATCH API + seed audit 19 แถว action `smoke_audit_bulk_<run>`; log `smoke-family-audit-ui-run3.log`) — **PASS**:
  - owner `/account` family card มีลิงก์ "ประวัติการใช้งาน" → `/families/{id}/audit`; initial 20 รายการ + ปุ่ม "โหลดเพิ่มเติม" → 21 รายการ (cursor page 2)
  - filter `smoke_audit_bulk_<run>` → 19 รายการตรงกัน; filter `family_settings_change` → 2 รายการ, เปิด `<details>` เห็น changeSummary (`timezoneBefore`); filter action ที่ไม่มี → EmptyState "ไม่พบประวัติการใช้งาน" + description filtered
  - route interception 500 → error panel "โหลดประวัติการใช้งานไม่สำเร็จ" + ปุ่ม retry → หลัง unroute กด retry โหลด 2 รายการกลับมา; ปุ่ม "ล้างตัวกรอง" กลับเป็น 20 รายการ
  - **9 full-page axe states 0 violations**: default, loaded-more, filtered-bulk, settings filter, empty filter, load error, 200% zoom equivalent (640×450), mobile 390×844, viewer no-access
  - 200% zoom overflow 0; mobile overflow 0; page errors 0
  - viewer `/account` ไม่มีลิงก์ "ประวัติการใช้งาน"/"ตั้งค่าครอบครัว"; เข้า URL audit ตรงเห็น EmptyState "ไม่มีสิทธิ์ดูประวัติการใช้งานครอบครัว", ไม่มีฟอร์ม/การ์ด; axe 0
  - cleanup temp users/sessions/policy/account/membership/temp family/idempotency + `auth_rate_limit`; cleanup checker 0 ทุกตัว (`existingMedia` 1); `audit_event` ของ temp family/owner (รวม seed 19 แถว) เป็น append-only จึงคงอยู่ใน dev DB
  - run1/run2: smoke ขาด `await` ใน `assert.equal(auditLink.getAttribute(...))` ทำให้ assertion fail/handled browser close (ไม่ใช่บั๊กแอป) + cleanup ไม่ได้ทำงาน; เพิ่ม cleanup ตาม prefix temp users/family และแก้ `await` → run3 ผ่าน
- **ยังไม่รัน:** manual keyboard-only/screen reader/Firefox/Safari/device/perf, full e2e/integration/security suites, UI path ของ platform super admin (server loader/helper เดียวกับ settings), filter `from`/`to` (API มีแต่ยังไม่ทำ UI), admin/platform audit view

## ข้อจำกัด / ต่อไป

- UI กรองได้เฉพาะ `action` (ยังไม่มี date range `from`/`to`, actor, outcome filter) — API รองรับ `from`/`to` แล้วสามารถเพิ่มภายหลังได้
- `changeSummary` แสดงเป็น JSON ดิบใน `<details>` (server-redacted แล้ว) ยังไม่มีการแปล key/ค่าเป็นภาษาไทย; event `reason`/`requestId` แสดงตามจริง
- ไม่มีปุ่มย้อนหน้ากลับ (forward cursor only) และไม่มี auto-load; ใช้ "โหลดเพิ่มเติม"
- การดู audit ยังไม่ถูกบันทึกเป็น audit event เอง (read-only GET); audit expansion/retention/purge/sign-off ยังเป็น IT-024
- superadmin ที่ไม่ใช่สมาชิกเข้า URL ได้ (server loader ใช้ requireFamilyManager + loadFamilyPageContext); viewer เห็น no-access state
- `FamilyCard` prop เปลี่ยนชื่อ `canManageSettings` → `canManage` (behavior เดิม; ใช้กับ settings + audit)
- งาน IT-016 / IT-014C increment 7 / IT-011 2C / deploy ยังค้างตามเดิม
