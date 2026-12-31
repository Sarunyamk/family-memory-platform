# ADR-0173 — Group management UI increment 1 (list + create + edit)

วันที่: 2026-12-31
สถานะ: implemented + verified + committed 2026-12-31 (code `fde5bf3`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0005](0005-family-groups-audience-and-family-creation.md), [ADR-0006](0006-authorization-permission-matrix-and-audit.md), [ADR-0171](0171-account-family-settings-ui.md), [ADR-0172](0172-family-audit-viewer-ui.md), [work-plan.md](../work-plan.md) Phase 2

## บริบท / ขอบเขต

- Phase 2 ยังขาด UI จัดการกลุ่มครอบครัว (`groups/roles/capability override`) ทั้งที่ API พร้อม: `GET/POST /api/families/[familyId]/groups` และ `PATCH /api/families/[familyId]/groups/[groupId]` — `listGroups` ให้สมาชิกทุกคนในครอบครัวดูรายการได้; `createGroup` ต้องมี `group.manage` ระดับ family scope; `updateGroup` ต้องมี `group.manage` ที่ scope ของกลุ่มนั้น (family owner/superadmin รวมถึง `group_owner` ของกลุ่มหรือ override) + `expectedGroupRevision` → 409 `REVISION_CONFLICT` + audit `group_create`/`group_update`
- รอบนี้เป็น **Group management UI increment 1**: รายการกลุ่ม + สร้างกลุ่ม + แก้ชื่อ/คำอธิบายกลุ่ม; **ไม่แก้ backend API/schema/migration/dependency/Worker** (แยกค่าคงที่ชื่อ/คำอธิบายเป็น shared domain constants)
- **ไม่อยู่ในรอบนี้ (increment 2):** ลบกลุ่ม, จัดการสมาชิกกลุ่ม/roles, กำหนดเจ้าของกลุ่ม, ออกจากกลุ่ม, tree root ของกลุ่ม; การเลือกลุ่มในฟอร์มอื่น (audience ฯลฯ)

## การตัดสินใจ / Implementation

### 1. Domain constants

- ใหม่ `src/domain/constants/groups.ts`: `GROUP_NAME_MAX_LENGTH = 100`, `GROUP_DESCRIPTION_MAX_LENGTH = 500`
- `src/domain/schemas/group.ts` ใช้ค่าคงที่แทน literal (behavior เดิมทุกประการ)

### 2. Server loader + หน้า `/families/[familyId]/groups`

- ใหม่ `src/features/groups/server/load-family-groups-page-data.ts`:
  - `listGroups({actor, familyId, db})` (ต้องเป็นสมาชิก/superadmin)
  - `canCreate` = `isPlatformSuperAdmin(actor)` หรือ `evaluateMemberCapabilitiesInFamily({db,familyId,userId})` ให้ `group.manage` true (family scope)
  - `canManage` ต่อกลุ่ม = superadmin หรือ `evaluateMemberCapabilitiesInFamily({db,familyId,userId,groupId})` ให้ `group.manage` true (สะท้อน group-scoped role/override รวมถึง `group_owner` และ deny override)
  - คืน `{ canCreate, groups: GroupSummaryView[] }`; หมายเหตุ: ประเมิน capability ต่อกลุ่ม (มี query ต่อกลุ่ม) — ยอมรับได้สำหรับจำนวนกลุ่มเล็ก
- ใหม่ `src/app/families/[familyId]/groups/page.tsx` (`force-dynamic`, Server Component): `loadFamilyPageContext` → `loadFamilyGroupsPageData`; `FamilyAppShell activeNav={null}`; header "กลุ่มครอบครัว" + ชื่อครอบครัว; `GroupsExplorer`
- `FamilyCard`: เพิ่มลิงก์ "กลุ่มครอบครัว" (`/families/{id}/groups`) สำหรับสมาชิกทุกคน (ดูรายการกลุ่มได้ทุก role); คงลิงก์ "ตั้งค่าครอบครัว"/"ประวัติการใช้งาน" สำหรับ manager

### 3. Client group management (`src/features/groups/**`)

- `types.ts`: `GroupSummaryView` (+`canManage`), `GroupOwnerView`, `GroupCreatedData`, `GroupUpdatedData`
- `constants/groups-content.ts`: copy ไทย, validation messages, empty/read-only/conflict/error/success copy
- `schemas/group-form-schema.ts` (+test): `name` trim 1–100, `description` trim ≤500 (optional/empty ได้) — ตรงกับ domain schema
- `utils/request-create-group.ts` (POST + `Idempotency-Key` + CSRF ผ่าน `sendJsonEnvelope`), `utils/request-update-group.ts` (PATCH + `expectedGroupRevision` + `Idempotency-Key`)
- `hooks/use-group-create-form.ts`: RHF + zodResolver; success → reset + role=status "สร้างกลุ่มแล้ว" + `onCreated(data)`; error → role=alert
- `hooks/use-group-update-form.ts`: RHF + zodResolver (initial จาก group); ส่ง `{name, description: trimmed || null, expectedGroupRevision}`; 409 → `conflict` state; success → `onUpdated(data)`
- Components (`"use client"` leaves):
  - `group-create-form.tsx`: Card + `TextField` (`group-create-name`) + `TextAreaField` (`group-create-description`) + success/error + submit "สร้างกลุ่ม"
  - `group-item.tsx`: Card-like `<article>` แสดงชื่อ, description/fallback "ยังไม่มีคำอธิบายกลุ่ม", Badge จำนวนสมาชิก, เจ้าของกลุ่ม/fallback "ยังไม่ได้กำหนดเจ้าของกลุ่ม", role=status หลังแก้สำเร็จ, ปุ่ม "แก้ไขชื่อ/คำอธิบาย" เฉพาะ `canManage`, เปิด `GroupEditForm` inline
  - `group-edit-form.tsx`: `TextField`/`TextAreaField` ids `group-edit-name-{groupId}`/`group-edit-description-{groupId}`, ปุ่มบันทึก/ยกเลิก, conflict notice "ข้อมูลกลุ่มถูกแก้ไขจากที่อื่น" + ปุ่ม "โหลดข้อมูลล่าสุด" (`window.location.reload()`), error notice
  - `groups-explorer.tsx`: state รายการกลุ่ม; `canCreate` → `GroupCreateForm` ไม่งั้น read-only note; count "N กลุ่ม"; empty state (ข้อความต่างกัน manager/member); list; append กลุ่มใหม่ (owner null/memberCount 0/canManage true) และอัปเดต name/description/groupRevision หลังแก้
- Tests: `group-form-schema.test.ts` 2 เคส, `groups-explorer.test.tsx` 2 เคส (manager editable form, non-manager read-only)

## หลักฐาน

- Unit: **574 passed / 50 skipped** (185 passed / 14 skipped files; +4 tests: schema 2, explorer SSR 2) — `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test`, `pnpm build` ผ่าน; ไม่มี dependency/schema/migration/Worker change
- Targeted browser smoke `smoke-group-management-ui.mjs` (production build `next start` + dev DB `foundation_dev`; temp family + owner/viewer/group-scoped fixtures 3 users; log `smoke-group-management-ui-run1.log`) — **PASS**:
  - owner `/account` family card มีลิงก์ "กลุ่มครอบครัว" → `/families/{id}/groups`; empty state "ยังไม่มีกลุ่มในครอบครัวนี้"; create form แสดง; validation ว่าง → "กรุณากรอกชื่อกลุ่ม"
  - create กลุ่ม 1 (มีคำอธิบาย) → role=status + การ์ด name/description/"0 สมาชิก"/"ยังไม่ได้กำหนดเจ้าของกลุ่ม", DB `revision=1`; create กลุ่ม 2 (ไม่มีคำอธิบาย) → fallback "ยังไม่มีคำอธิบายกลุ่ม", count "2 กลุ่ม"
  - edit กลุ่ม 1 (rename + description) → role=status, การ์ด/DB อัปเดต name/description/revision=2
  - external `UPDATE "group"` bump revision → submit ชื่อค้าง → 409 conflict notice "ข้อมูลกลุ่มถูกแก้ไขจากที่อื่น"; reload latest → แสดงชื่อ/คำอธิบายจากที่อื่น
  - **8 full-page axe states 0 violations**: owner empty, create validation, owner edited, edit conflict, 200% zoom equivalent (640×450), mobile 390×844, viewer read-only, group-owner scoped
  - 200% zoom overflow 0; mobile 390 overflow 0; page errors 0
  - viewer (family_viewer): account card มีลิงก์ groups; groups page เห็น 2 การ์ด แต่ไม่มี create form/edit buttons, เห็น read-only note
  - group-scoped manager (family_viewer + `group_owner` เฉพาะกลุ่ม 1): ไม่มี create form, ปุ่มแก้ไขแสดงเฉพาะการ์ดกลุ่ม 1 (1 ปุ่ม) ไม่แสดงบนกลุ่ม 2
  - cleanup temp users/sessions/policy/account/membership/group_membership/temp family/idempotency/`auth_rate_limit`; cleanup checker 0 ทุกตัว (`existingMedia` 1); audit_event `group_create`/`group_update` ของ temp family เป็น append-only จึงคงใน dev DB
- **ยังไม่รัน:** full e2e/integration/security suites, Firefox/Safari/device/real screen reader/perf, manual keyboard-only flow, UI path platform superadmin (server loader/permission เดียวกับ family settings), increment 2 (delete/memberships/owner/leave/tree root)

## ข้อจำกัด / ต่อไป

- increment 1 เท่านั้น: ยังไม่มี delete group, จัดการสมาชิก/roles, กำหนดเจ้าของกลุ่ม, leave group, group tree root — API มีพร้อมแล้วสำหรับ increment 2
- สร้างกลุ่มยังไม่รองรับเลือกเจ้าของเริ่มต้น (`ownerUserId` ไม่ส่ง → owner ว่าง) ต้องรอ increment 2
- `loadFamilyGroupsPageData` ประเมิน `group.manage` ต่อกลุ่มด้วย query เพิ่ม N ครั้ง; อาจ optimize เป็น single query ในอนาคตถ้ามีกลุ่มจำนวนมาก
- รายการกลุ่มมองเห็นได้โดยสมาชิกครอบครัวทุกคน (ตาม API `listGroups`) รวมชื่อเจ้าของ/จำนวนสมาชิก; ไม่มี private/hidden groups ในรุ่นนี้
- conflict ใช้ full page reload; ไม่มี unsaved-changes warning; error 403 แสดง notice ในฟอร์มแต่ไม่ auto-redirect; group list ไม่อัปเดตจาก realtime (ต้อง reload)
- `group_create`/`group_update` audit records จาก smoke เป็น append-only (dev DB คงเหลือ)
- งาน IT-016 / IT-014C increment 7 / IT-011 2C / deploy ยังค้างตามเดิม
