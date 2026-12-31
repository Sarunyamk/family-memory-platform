# ADR-0180 — Family roles & capability overrides UI (`/families/[familyId]/access`)

วันที่: 2026-12-31
สถานะ: implemented + verified + committed 2026-12-31 (code `153e432`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0179](0179-quota-storage-request-and-approval-ui.md), [ADR-0178](0178-quality-new-forms-keyboard-and-zoom-audit.md), [api-capability-contract.md](../api-capability-contract.md), [api-action-contract.md](../api-action-contract.md) ข้อ 2, [permissions.md](../permissions.md), [work-plan.md](../work-plan.md) Phase 2

## บริบท / ขอบเขต

- ต่อจาก Foundation management UI (change-password, family settings, audit viewer, groups, quota/storage) — increment นี้ทำ **หน้าจัดการสิทธิ์และบทบาทของครอบครัว** ที่ `/families/[familyId]/access` สำหรับผู้จัดการครอบครัว (Family Owner / Platform Super Admin ตาม `requireFamilyManager` เดิม):
  1. **role ในครอบครัว:** แก้ role ของสมาชิกที่ไม่ใช่เจ้าของครอบครัวระหว่าง `family_editor` (ผู้แก้ไข) กับ `family_viewer` (ผู้ชม) ผ่าน `PATCH /api/families/[familyId]/memberships/[userId]` (`{ roles, expectedAuthorizationRevision }`, K2 + Idempotency-Key)
  2. **capability override:** ดูรายการ override, สร้าง/แก้ไข (PUT upsert) ผ่าน `PUT /api/families/[familyId]/capability-overrides/[userId]` (`{ capability, scope, groupId?, effect, expectedAuthorizationRevision, reason? }`) และลบผ่าน `DELETE /api/families/[familyId]/capability-overrides/[overrideId]` (`{ expectedAuthorizationRevision, reason? }`) — ใช้ catalog/scope/effect เดิม (`graph.manage`, `tree.root.manage`, `group.manage`, `board.manage_all`, `quota.manage`, `export.family`, `audit.read`)
- **ไม่แก้ backend API/schema/migration/dependency/Worker**; ใช้ server services (`listFamilyMemberships`, `listCapabilityOverrides`) ใน loader และ APIs เดิมสำหรับ mutation
- **ไม่อยู่ในรอบนี้:** แต่งตั้ง/ถอด Family Owner UI (route `POST/DELETE /owners/[userId]` มีอยู่แต่ยังไม่ทำ UI รอบนี้ — owner row ถูก lock พร้อม note), การลบ membership/เชิญ/ยกเลิกคำเชิญ, filter รายการ override ตาม userId, หน้า admin/SA accounts & invitations, family switcher, storage cap

## การตัดสินใจ / Implementation

### 1. Route + entry link + loader

- ใหม่ `src/app/families/[familyId]/access/page.tsx` (`force-dynamic`): `loadFamilyPageContext` → `loadFamilyAccessPageData` → `<FamilyAppShell>` + header + `<AccessExplorer>`; ถ้า `canAccess:false` แสดง `EmptyState` "ไม่มีสิทธิ์จัดการสิทธิ์และบทบาท" + ปุ่มกลับหน้าบัญชี
- `src/features/families/constants/family-content.ts`: เพิ่ม `familyAccessLinkLabel = "สิทธิ์และบทบาท"`; `FamilyCard` แสดงลิงก์ `/families/{id}/access` เฉพาะ manager (`canManage` เดิม = family_owner/superadmin) ควบคู่ settings/audit; อัปเดต `family-card.test.tsx` ให้ยืนยันว่าลิงก์แสดงเฉพาะ manager
- `src/features/access/server/load-family-access-page-data.ts`:
  - `listFamilyMemberships` → members (`userId`, `username`, `status`, `roles`, `joinedAt`) + `authorizationRevision`
  - `listCapabilityOverrides` (`limit: ACCESS_OVERRIDE_PAGE_SIZE = 20`) → overrides + pageInfo (FO ไม่เห็น override ของเจ้าของครอบครัวตาม service; SA เห็นทั้งหมด)
  - `db.group.findMany` → `AccessGroupOption { groupId, name, memberUserIds }` สำหรับกรองกลุ่มที่สมาชิกเป้าหมายเป็นสมาชิกอยู่ (group scope)
  - จับ `ApiError` (`ACTION_FORBIDDEN`/`NOT_FOUND_OR_NO_ACCESS`) → `{ canAccess: false }` (non-manager/นอก scope ไม่เห็นข้อมูล)
  - return `{ canAccess:true, isSuperAdmin, members, overrides, pageInfo, authorizationRevision, groups }`

### 2. State + mutation flow

- ใหม่ `src/features/access/utils/request-update-member-roles.ts`, `request-set-capability-override.ts`, `request-delete-capability-override.ts`, `request-list-capability-overrides.ts` (ใช้ `sendJsonEnvelope`/`getJsonEnvelope` + CSRF + Idempotency-Key K2), `resolve-primary-family-role.ts` (`family_editor` ถ้ามี ไม่งั้น `family_viewer`)
- `hooks/use-access-explorer.ts`: state members/overrides/pageInfo/**authorizationRevision** (อัปเดตจากทุก mutation response และจาก load-more read), loadingMore/loadMoreError; actions `updateMemberRole`, `setOverride` (upsert override list), `deleteOverride` (ลบออกจาก list), `loadMoreOverrides` (cursor + dedupe by overrideId)
- `hooks/use-member-role-form.ts`: select role ปัจจุบัน (`resolvePrimaryFamilyRole`), save disabled เมื่อไม่เปลี่ยน, PATCH ด้วย `authorizationRevision` ล่าสุด, สำเร็จอัปเดต member roles + notice, 409 `REVISION_CONFLICT` → conflict notice + reload latest, error อื่น → role=alert
- `hooks/use-capability-override-form.ts`: เลือก capability → scope เฉพาะที่ `CAPABILITY_SCOPES` รองรับ (`graph.manage`, `board.manage_all`, `quota.manage`, `export.family`, `audit.read` = family; `tree.root.manage`, `group.manage` = family/group), กรองกลุ่ม eligible จาก `memberUserIds` ของ target, effect allow/deny, reason ≤300; validation target/group/reason ใน hook; สำเร็จ `successMessage` + clear reason + parent อัปเดต overrides/revision; 409 → conflict notice + reload latest
- `hooks/use-delete-capability-override.ts`: ใช้ shared `useInlineConfirmDialog` (refs ส่งจาก component) — focus "ไม่ยกเลิก", Tab trap, Escape ปิด + focus กลับ "ลบ override"; confirm ลบด้วย `authorizationRevision`; สำเร็จ parent ลบการ์ด + list แสดง role=status "ลบ override แล้ว"; 409 → conflict notice + reload latest; error อื่น → role=alert
- ไม่มี optimistic update; ทุก mutation ใช้ response จาก server เป็นแหล่งจริง; ทุกการเปลี่ยน revision อัปเดต state กลางเพื่อให้ฟอร์มถัดไปใช้ revision ล่าสุด

### 3. UI components (`src/features/access/components/**`)

- `AccessExplorer` (client): รวม 3 ส่วน; `targetOptions` = สมาชิกทั้งหมดสำหรับ Super Admin, ไม่รวมเจ้าของครอบครัวสำหรับ Family Owner (ตรงกับ guard ของ server)
- `AccessMemberRoleList` + `AccessMemberRoleItem`: แสดง username, status badge (ใช้งานอยู่/ไม่ใช้งาน), role badges; เจ้าของครอบครัวแสดง note "เจ้าของครอบครัวมีสิทธิ์เต็มและไม่สามารถเปลี่ยน role ผ่านฟอร์มนี้ได้" ไม่มี select; สมาชิกอื่นมี select (`#access-role-{userId}`) + ปุ่ม "บันทึก role"
- `CapabilityOverrideFormSection`: target select (`#access-override-target`), note ว่าเจ้าของครอบครัวไม่แสดงสำหรับ FO, prompt เมื่อยังไม่เลือก, แสดง `CapabilityOverrideForm` (key ตาม target) เมื่อเลือก
- `CapabilityOverrideForm`: fields `#access-override-capability`, `#access-override-scope`, `#access-override-group` (เฉพาะ group scope; ถ้าไม่มีกลุ่ม eligible แสดง note และปุ่ม disabled), `#access-override-effect`, `#access-override-reason`, คำอธิบาย capability ปัจจุบัน, note deny precedence, banners
- `CapabilityOverrideList` + `CapabilityOverrideCard`: list การ์ด override (capability label+code, target username, scope `ครอบครัว` หรือ `กลุ่ม: <ชื่อ>`, effect badge อนุญาต/ปฏิเสธ, reason, updatedBy username), ปุ่ม "ลบ override" + alertdialog, empty state, ปุ่มโหลดเพิ่มเติม/retry
- ทุก `.tsx` ไม่มี `if (`/`switch (` (logic อยู่ใน hooks/utils; JSX ใช้ ternary); Server Components First — `"use client"` เฉพาะ leaf ที่มี state/event; ใช้ `Card`, `Badge`, `Button`, `TextAreaField`, `TEXT_FIELD_INPUT_CLASSES`, `useInlineConfirmDialog`, `formatApiErrorNotice`, `API_ERROR_CODES.revisionConflict`

### 4. Tests

- ใหม่ `utils/resolve-primary-family-role.test.ts` (+2), `components/access-explorer.test.tsx` (+2 SSR: manager view; non-SA excludes owner target vs SA includes owner target), `components/capability-override-form.test.tsx` (+1 SSR)
- แก้ `src/features/families/components/family-card.test.tsx` ให้ตรวจสิทธิ์ลิงก์ `/access` เฉพาะ manager
- Unit รวม **596 passed / 50 skipped** (+5 tests จาก 591)

## หลักฐาน

- Checks: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test` (596 passed/50 skipped), `pnpm build` ผ่าน; ไม่มี dependency/schema/migration/Worker change
- Targeted browser smoke `smoke-access-ui.mjs` (production build `next start` + dev DB `foundation_dev`; temp family + owner/editor/viewer users + group A ที่ viewer เป็นสมาชิก; log `smoke-access-ui-run3.log`) — **PASS run3**:
  - **9 full-page axe states 0 violations**: owner default desktop, role conflict desktop, override created desktop, override no-group note desktop, override delete confirm dialog desktop, override deleted desktop, owner 200% zoom (640×450), owner mobile 390, non-manager no-access desktop
  - owner: `/account` FamilyCard แสดงลิงก์ "สิทธิ์และบทบาท" → `/access`; เห็น role list, owner note + ไม่มี select ของ owner, select ของ editor/viewer; override target options ไม่มี owner (FO), override list empty state
  - role changes: viewer → `family_editor` (DB roles `[family_editor]`, authorizationRevision 2); editor → `family_viewer` (revision 3, ใช้ revision ใหม่จาก state); external bump family.authorizationRevision → viewer เปลี่ยน role → 409 conflict notice, DB roles ไม่เปลี่ยน → "โหลดข้อมูลล่าสุด" reload → editor → `family_editor` สำเร็จ (revision 5)
  - capability override: เลือก viewer, capability `group.manage` → scope options `[family, group]`, เลือก group → group option = กลุ่ม A (อัตโนมัติ), effect allow + reason "ทดสอบOverrideกลุ่ม" → บันทึกสำเร็จ; DB override 1 แถว (`group.manage`, scope group, groupId กลุ่ม A, allow, reason), revision 6; card แสดงชื่อ target/scope/effect/reason/updatedBy owner; upsert tuple เดิมเป็น deny + reason "เปลี่ยนเป็น deny" → DB ยัง 1 แถว overrideId เดิม effect deny, revision 7; target editor (ไม่เป็นสมาชิกกลุ่ม) + capability `group.manage` + scope group → note "สมาชิกคนนี้ยังไม่ได้อยู่ในกลุ่มใด จึงตั้ง override ระดับกลุ่มไม่ได้" + ปุ่มบันทึก disabled; ลบ override ผ่าน alertdialog (focus "ไม่ยกเลิก" → Tab "ยืนยันลบ override" → Escape ปิด + focus กลับ "ลบ override" → เปิดใหม่+ยืนยัน) → list empty state + role=status "ลบ override แล้ว", DB 0 แถว, revision 8
  - non-manager viewer: `/account` ไม่มีลิงก์ `/access`; เข้า `/access` ตรง → no-access EmptyState "ไม่มีสิทธิ์จัดการสิทธิ์และบทบาท" ไม่มี role select/target form
  - 200% zoom + mobile 390: overflow 0, axe 0, page errors 0; cleanup temp users/family/group/memberships/overrides/idempotency + `auth_rate_limit` → leftoverUsers/Families/Overrides 0; cleanup checker 0 ทุกตัว (`existingMedia` 1); audit rows append-only คงใน dev DB
  - run1–2 แก้เฉพาะ smoke assertions (getByText ชน option/แยก dt-dd) ไม่มี code fix จาก smoke

## ข้อจำกัด / ต่อไป

- **Owner appointment/removal UI ยังไม่ทำในรอบนี้:** owner row ถูก lock + note; route `POST/DELETE /api/families/[familyId]/owners/[userId]` มีอยู่แต่ยังไม่ผูก UI (last-owner guard/re-auth ตาม API เดิม); owner role ไม่สามารถถอด/เปลี่ยนผ่าน `PATCH memberships` ได้อยู่แล้ว
- Role editor ใช้ select เดียว (`family_editor` หรือ `family_viewer`) — ถ้าสมาชิกมีหลาย invitable roles อยู่เดิม การบันทึกจะเหลือ role ที่เลือกเพียงตัวเดียว (server merge เฉพาะ `family_owner` ที่มีอยู่); role owner ไม่แก้ผ่านฟอร์ม; สถานะ inactive แสดง badge แต่ยังแก้ role ได้ตาม API
- Override target ของ Family Owner ไม่แสดงเจ้าของครอบครัว (server guard) — Super Admin เห็น/จัดการ owner override ได้; **Super Admin UI path (non-member/owner target) ยังไม่ได้ smoke ใน browser** (unit ครอบ option owner สำหรับ SA + server integration tests เดิมครอบ)
- ยังไม่มี filter รายการ override ตาม userId/status; list 20 ต่อหน้า + load more (browser smoke ไม่ได้ทดสอบหน้า 2); หลังเพิ่ม/ลบ override หรือเปลี่ยน role ใช้ state ในหน้า (ไม่ realtime); conflict ใช้ full page reload; invalid/denied audit ไม่ได้ทดสอบใน UI
- ไม่มี reauth enforcement ใน backend ปัจจุบัน (UI ใช้ API/authorization เดิม); manual keyboard-only flow เต็มหน้า/screen reader/Firefox/Safari/device/perf/full e2e/integration/security suites ยังไม่ได้รัน
- งานที่เหลือ: owner transfer UI, admin/SA accounts & invitations UI, family switcher, storage request/cap UI (SA, OQ-11/12), IT-011 Slice 2C, IT-016 ส่วนที่เหลือ, IT-014C increment 7/deploy/production proofs
