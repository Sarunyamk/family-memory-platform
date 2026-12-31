# ADR-0177 — Group management UI increment 2c-2 (leave group + read-only member detail)

วันที่: 2026-12-31
สถานะ: implemented + verified + committed 2026-12-31 (code `cae1127`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0176](0176-group-management-ui-increment-2c-1.md), [ADR-0175](0175-group-management-ui-increment-2b.md), [ADR-0174](0174-group-management-ui-increment-2a.md), [api-action-contract.md](../api-action-contract.md) (Leave group), [work-plan.md](../work-plan.md) Phase 2

## บริบท / ขอบเขต

- ต่อจาก ADR-0176 (group tree root) — increment สุดท้ายของ group management UI ต่อจาก ADR-0173/0174/0175/0176: เพิ่ม UI **ออกจากกลุ่ม** และเปิดหน้า group detail ให้ **สมาชิกในกลุ่ม** เข้าดูแบบ read-only ได้ โดยใช้ `POST /api/families/[familyId]/groups/[groupId]/leave` เดิม:
  - body `{ expectedGroupRevision }`; K2 บังคับ `Idempotency-Key` + CSRF; สำเร็จตอบ `204 No Content`
  - authorization: ต้องเป็นสมาชิกครอบครัว (หรือ superadmin) + เป็นสมาชิกกลุ่ม; owner guard `LAST_GROUP_OWNER` (409) ถ้า `roles` มี `group_owner`
  - ลบ `group_membership` ของ actor, bump `group.revision` + `family.authorizationRevision`, audit `group_membership_change` (`change: "left"`, roles, groupRevisionBefore/After, authorizationRevisionAfter)
- **ไม่แก้ backend API/schema/migration/dependency/Worker**
- **ไม่อยู่ในรอบนี้:** group roles/capability override UI, quota/storage UI, admin/SA UI

## การตัดสินใจ / Implementation

### 1. Loader + access model

- `src/features/groups/types.ts`: เพิ่ม `GroupViewerAccess { canManage, isMember, isOwner }`
- `src/features/groups/server/load-group-detail-page-data.ts`:
  - คง `canManage` (superadmin หรือ `group.manage` ที่ group scope)
  - หา `viewerMembership` จาก `group.memberships` ของ actor → `isMember`, `isOwner` (`roles.includes("group_owner")`)
  - เปลี่ยน access: `if (!canManage && !isMember) return { canAccess: false }` (เดิม manager-only)
  - คืน `canManage/isMember/isOwner` ใน `canAccess: true` branch; members/candidates/treeRoot เดิม
- `constants/group-members-content.ts`: เปลี่ยน no-access copy เป็น `noAccessTitle = "ไม่มีสิทธิ์เข้าถึงข้อมูลกลุ่มนี้"`, `noAccessDescription = "เฉพาะสมาชิกในกลุ่มหรือผู้มีสิทธิ์จัดการกลุ่มจึงจะเข้าดูข้อมูลกลุ่มได้"`; เพิ่ม `readOnlyMemberNote = "คุณเป็นสมาชิกกลุ่มนี้ จึงดูข้อมูลกลุ่มได้แต่ไม่สามารถแก้ไขได้"`

### 2. หน้า group detail (`src/app/families/[familyId]/groups/[groupId]/page.tsx`)

- `canManage` → แสดง `GroupMembersManager` + `GroupTreeRootSection` เดิม
- `canAccess && !canManage` → แสดง `GroupReadOnlyDetails` (members/roles, owner label, current tree root badges/unset, read-only note; ไม่มีฟอร์ม/select)
- `isMember` → แสดง `GroupLeaveControl` (ทั้ง manager และ non-manager member)
- outsider (`!canAccess`) → EmptyState no-access ใหม่ + ปุ่มกลับรายการกลุ่ม
- `GroupLeaveControl` ใหม่เป็น client leaf; `GroupReadOnlyDetails` เป็น `"use client"` component ที่แสดงผลอย่างเดียว (ไม่มี state)

### 3. Leave control

- `constants/group-leave-content.ts`: copy ไทยทั้งหมด (section title/description, trigger/confirm/cancel/working/error, owner note, conflict notice)
- `utils/request-leave-group.ts`: `POST /api/families/{familyId}/groups/{groupId}/leave` body `{ expectedGroupRevision }` + `Idempotency-Key` + CSRF (ผ่าน `withCsrfHeader`); `204` → `{ ok: true, data: null }`; อื่น ๆ ผ่าน `readApiEnvelope`; network fallback envelope
- `hooks/use-group-leave-control.ts`: state `confirming/pending/errorMessage/conflict`; ใช้ shared `useInlineConfirmDialog` (รับ refs จาก component เพื่อเลี่ยง ref-access-during-render lint): focus "ยกเลิก", Tab trap, Escape cancel + focus กลับ trigger
  - `openConfirm` เคลียร์ error เดิม; `closeConfirm`; `reloadLatest = window.location.reload()`
  - `leaveGroup`: guard pending/conflict → เรียก `requestLeaveGroup`; 409 `REVISION_CONFLICT` → ปิด confirm + `conflict = true` (แสดง conflict notice + reload latest); error อื่น → ปิด confirm + `errorMessage = formatApiErrorNotice(error)` (แสดง role=alert "ออกจากกลุ่มไม่สำเร็จ"); สำเร็จ → `router.push("/families/{id}/groups")`
- `components/group-leave-control.tsx`: Card "ออกจากกลุ่ม" — conflict banner (role=alert + reload latest), error banner (role=alert), owner note (ไม่มีปุ่ม), non-owner ปุ่ม danger "ออกจากกลุ่ม" + inline `alertdialog` "ยืนยันออกจากกลุ่ม" (aria-labelledby, ปุ่มยืนยัน + ยกเลิก)

### 4. Tests

- `components/group-readonly-details.test.tsx` (+1 SSR): read-only note, owner/member names, role badge "เจ้าของกลุ่ม", root label, ไม่มี select/ปุ่มบันทึก role
- `components/group-leave-control.test.tsx` (+2 SSR; mock `next/navigation` `useRouter`): non-owner เห็นปุ่ม "ออกจากกลุ่ม" ไม่เห็น owner note; owner เห็น owner note ไม่มีปุ่มออก
- Unit รวม **580 passed / 50 skipped** (189 passed / 14 skipped files; +3 tests, +2 files จาก baseline 577)
- ไม่มี `if (`/`switch (` ใน `.tsx` (logic อยู่ใน hook/utils)

## หลักฐาน

- `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test` (580 passed/50 skipped), `pnpm build` ผ่าน; ไม่มี dependency/schema/migration/Worker change
- Targeted browser smoke `smoke-group-leave-ui.mjs` (production build `next start` + dev DB `foundation_dev`; temp family + 3 groups A/B/C + 1 Member row + 6 users: ownerA, memberA (group_viewer), ownerC (group_owner), memberB (group_editor), managerF (family_owner + group_viewer), outsiderE (family_viewer no group); log `smoke-group-leave-ui-run4.log`) — **PASS**:
  - **10 full-page axe states 0 violations**: member read-only desktop, leave confirm dialog desktop, post-leave no access desktop, memberB read-only desktop, conflict desktop, 200% zoom equivalent 640×450, mobile 390×844, owner note desktop, outsider no access desktop, manager non-owner desktop
  - memberA (non-manager member): read-only note + owner label + tree root unset, no manager select/บันทึกจุดเริ่มต้นผัง; leave alertdialog initial focus "ยกเลิก" → Tab "ยืนยันออกจากกลุ่ม" (wrap) → Shift+Tab "ยกเลิก" → Escape ปิด dialog + focus กลับปุ่ม "ออกจากกลุ่ม"
  - leave สำเร็จ (204): navigate ไป `/families/{id}/groups`; DB `group_membership` ถูกลบ, `group.revision` 1→2, `family.authorizationRevision` 1→2; audit `group_membership_change` actor/target = memberA, outcome success, change `left`, roles `["group_viewer"]`, groupRevisionBefore 1/After 2; idempotency `families.groups.leave` state completed; กลับเข้า detail ใหม่ → no-access state
  - conflict: external bump `group.revision` → memberB confirm → 409 → conflict notice "ข้อมูลกลุ่มถูกแก้ไขจากที่อื่น" + URL คงที่ + membership/revision ไม่เปลี่ยน → reload latest → notice หาย + ปุ่มออกใช้งานได้
  - 200% zoom overflow 0; mobile overflow 0; page errors 0
  - ownerC (family_viewer + group_owner): manager UI + owner note "เจ้าของกลุ่มต้องมอบหมายเจ้าของคนใหม่ก่อนจึงจะออกจากกลุ่มได้" ไม่มีปุ่มออก; membership คงอยู่
  - managerF (family_owner + group_viewer): manager UI + ปุ่ม "ออกจากกลุ่ม" (ไม่ใช่ owner); ไม่มี owner note
  - outsiderE: no-access EmptyState ใหม่ + description, ไม่เห็นชื่อกลุ่ม/หัวข้อหรือปุ่มออก/read-only note
  - cleanup temp users/family/groups/idempotency + `auth_rate_limit` → cleanup checker 0 ทุกตัว (`existingMedia` 1); audit_event append-only คงใน dev DB
  - smoke รอบก่อนหน้าแก้เฉพาะ smoke script: wait ก่อน axe หลัง route fade (กัน color-contrast จาก opacity ระหว่าง PageTransition), เพิ่ม Member row ให้ tree-root form แสดง, outsider ใช้ no-access page โดยไม่รอ heading ชื่อกลุ่ม (หน้า no-access ใช้ titleFallback), server background timeout 10 นาทีระหว่าง run3 → restart แล้ว run4 ผ่าน

## ข้อจำกัด / ต่อไป

- Owner guard ฝั่ง server บล็อก **ทุก** membership ที่มี role `group_owner` (ไม่ใช่แค่ owner คนสุดท้าย) — UI `isOwner` ตรงกับ guard นี้ (owner เห็น note ไม่มีปุ่ม); multiple-owners edge ไม่ได้ smoke
- Generic network/500 error path ของ leave ไม่ได้ smoke (มี role=alert UI + `formatApiErrorNotice`); conflict 409 และ success 204 smoke แล้ว
- Read-only member detail แสดงเฉพาะ members/roles/owner/current tree root; ไม่มี preview เนื้อหา/Board/Memory ของกลุ่ม (ยังไม่มีใน product รอบนี้)
- Manager ที่เป็นสมาชิกแต่ไม่ใช่ owner เห็นทั้ง manager UI และปุ่มออกจากกลุ่ม; manager ที่ไม่ใช่สมาชิกไม่เห็น leave control; superadmin UI path ไม่ได้ smoke
- ไม่มี unsaved-changes warning; reload latest เป็น full page reload; หลัง leave หน้า groups list ยังแสดงกลุ่มทั้งหมดตาม policy เดิม (กลุ่มยังไม่ถูกลบ)
- manual keyboard-only flow เต็มหน้า, Firefox/Safari/device/real screen reader/perf, full e2e/integration/security suites ยังค้าง Phase 6 QA
- งานที่เหลือ: Foundation management UI อื่น (admin/SA accounts & invitations, family switcher, roles/capability override, quota/storage requests & approval), IT-011 Slice 2C, IT-016 ส่วนที่เหลือ, IT-014C increment 7/deploy/production proofs
