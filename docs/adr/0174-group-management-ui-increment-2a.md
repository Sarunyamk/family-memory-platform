# ADR-0174 — Group management UI increment 2a (memberships + owner)

วันที่: 2026-12-31
สถานะ: implemented + verified + committed 2026-12-31 (code `46bd398`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0173](0173-group-management-ui-increment-1.md), [ADR-0162](0162-inline-delete-confirm-keyboard-and-escape.md), [ADR-0006](0006-authorization-permission-matrix-and-audit.md), [work-plan.md](../work-plan.md) Phase 2

## บริบท / ขอบเขต

- ต่อจาก ADR-0173 (group list/create/edit): increment 2a เพิ่มหน้า **จัดการสมาชิกกลุ่ม** `/families/[familyId]/groups/[groupId]` ครอบคลุม:
  - แสดงรายการสมาชิกกลุ่ม + role + เจ้าของกลุ่ม
  - เพิ่มสมาชิกจากสมาชิกครอบครัว (active membership) พร้อมเลือก role (`group_editor` / `group_viewer`)
  - เปลี่ยน role ของสมาชิก (non-owner)
  - นำสมาชิกออกจากกลุ่ม (non-owner; มี inline confirm alertdialog)
  - กำหนดเจ้าของกลุ่มจากสมาชิกในกลุ่ม
- ใช้ mutation APIs เดิม: `POST /groups/{groupId}/memberships`, `PATCH/DELETE /groups/{groupId}/memberships/{userId}`, `POST /groups/{groupId}/group-owner`; **ไม่แก้ backend API/schema/migration/dependency/Worker** — server loader ใหม่/queries อ่านสมาชิกกลุ่ม + รายชื่อสมาชิกครอบครัวเพื่อสร้าง UI
- **ไม่อยู่ในรอบนี้ (increment 2b):** ลบกลุ่ม, `leave` กลุ่ม, ตั้ง tree root ของกลุ่ม; การเพิ่ม/แก้ role แบบหลาย role พร้อมกัน (UI เลือก role เดียวต่อสมาชิก), การแก้ role ของ owner

## การตัดสินใจ / Implementation

### 1. Shared inline confirm hook (refactor เล็ก)

- ย้าย `useInlineConfirmDialog` จาก `src/features/boards/hooks/use-inline-confirm-dialog.ts` → `src/components/hooks/use-inline-confirm-dialog.ts` (comment generalize); อัปเดต import ใน `board-lifecycle-panel.tsx`/`board-object-inspector.tsx` — behavior เดิมทุกประการ (focus cancel, คืน trigger, Tab trap, Escape cancel/hold)
- ใช้ hook เดียวกันกับ alertdialog "ยืนยันนำออกจากกลุ่ม" ของกลุ่ม (`GroupMemberItem`) เพื่อให้ focus/Escape/Tab trap ตรงตาม ADR-0162

### 2. Server loader (`src/features/groups/server/load-group-detail-page-data.ts`)

- ตรวจ `isUuid(groupId)` + group exists ใน family → `notFound()` ถ้าไม่มี
- `canManage` = `isPlatformSuperAdmin(actor)` หรือ `evaluateMemberCapabilitiesInFamily({db,familyId,userId,groupId}).capabilities["group.manage"]` (group scope รวม `group_owner`/override; family owner ได้ด้วย preset)
- ถ้าไม่มีสิทธิ์คืน `{ canAccess:false }` (ไม่โหลดรายชื่อ)
- อ่าน `group` + `memberships` (userId, roles, username) → `members` เรียงตาม username, `ownerUserId` = สมาชิกที่มี `group_owner`; อ่าน active family memberships เป็น `candidates` (userId, username) สำหรับเพิ่มสมาชิก
- หน้า `src/app/families/[familyId]/groups/[groupId]/page.tsx` (`force-dynamic`, Server Component): `loadFamilyPageContext` → loader; manager เห็น `GroupMembersManager`; คนอื่นเห็น `EmptyState` "ไม่มีสิทธิ์จัดการสมาชิกกลุ่มนี้" + ปุ่มกลับ `/families/{familyId}/groups`; header กลับรายการกลุ่ม + ชื่อ/คำอธิบายกลุ่ม (fallback "ยังไม่มีคำอธิบายกลุ่ม")
- `GroupItem`: เพิ่ม `ButtonLink` "จัดการสมาชิก" (`variant="primary"`) สำหรับ `canManage` ไปหน้า detail (ข้างปุ่มแก้ไขชื่อ/คำอธิบาย)

### 3. Client manager (`src/features/groups/**`)

- Types: `GroupRoleValue`, `GroupMemberView`, `GroupMemberCandidate`, `GroupDetailView`, `GroupMembershipMutationData`, `GroupOwnerMutationData`
- Content: `constants/group-members-content.ts` (copy ไทยทั้งหมด; role labels ใช้ `GROUP_ROLE_LABELS_TH`)
- Request helpers: `request-add-group-member.ts` (POST `{userId, roles:[role]}`), `request-update-group-member.ts` (PATCH `{roles:[role], expectedGroupRevision}`), `request-assign-group-owner.ts` (POST `{userId, expectedGroupRevision}`) ผ่าน `sendJsonEnvelope` + Idempotency-Key/CSRF; `request-remove-group-member.ts` (DELETE + `expectedGroupRevision` + Idempotency-Key; จัดการ 204 เป็น success เหมือน requestDeleteBoard)
- Hook `hooks/use-group-members-manager.ts`:
  - state `group`, `notice`, `error {title,message}`, `conflict`, `pendingAction` (`"add" | "owner" | "role:{id}" | "remove:{id}" | null`), selections (`addUserId`, `addRole`, `ownerUserIdSelection`) + effective fallback
  - `addMember` → POST; สำเร็จ append member + update `groupRevision`; error 409 → `conflict`; อื่นๆ → error notice; `updateMemberRole` → PATCH; อัปเดต roles + revision; `removeMember` → DELETE; สำเร็จลบ member + `groupRevision + 1` (204 ไม่มี body); `assignOwner` → POST; อัปเดต owner + mirror server rules (target ได้ `group_owner` + roles เดิม, owner เดิมเสีย `group_owner` เหลือ roles เดิมหรือ `group_viewer`); 409 → conflict state; `reloadLatest` = `window.location.reload()`
  - `submitAddMember`/`submitAssignOwner` จัดการ selection/reset
- Components (`"use client"` leaves):
  - `group-member-item.tsx`: owner → Badge "เจ้าของกลุ่ม" + note ต้องมอบหมาย owner ใหม่ก่อนนำออก + role badges (ไม่ซ้ำ group_owner), ไม่มี select/remove; non-owner → select role (`group_viewer`/`group_editor`) + "บันทึก role" (disabled เมื่อไม่เปลี่ยน/busy) + "นำออกจากกลุ่ม" → alertdialog "ยืนยันนำออกจากกลุ่ม" (focus "ยกเลิก", Tab อยู่ใน alertdialog, Escape ยกเลิก + focus กลับ trigger; ยืนยันแล้วเรียก `onRemove`)
  - `group-members-manager.tsx`: banners (conflict notice + reload latest / error alert / success role=status), Card เจ้าของกลุ่ม (เจ้าของปัจจุบัน/ยังไม่ได้กำหนด, select + "กำหนดเจ้าของกลุ่ม" disabled เมื่อเท่าเดิม/ไม่มีสมาชิก), Card สมาชิกในกลุ่ม (count + empty state หรือ list), Card เพิ่มสมาชิก (select candidate + role + "เพิ่มสมาชิก" หรือ note เมื่อไม่มี candidate)
  - ไม่มี `if (`/`switch (` ใน `.tsx` ตาม glob convention
- Tests: `components/group-members-manager.test.tsx` (+1 SSR test: owner/member role controls/add form/ไม่มี role select สำหรับ owner)

## หลักฐาน

- Unit: **575 passed / 50 skipped** (186 passed / 14 skipped files; +1 test: group-members-manager SSR) — `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test`, `pnpm build` ผ่าน; ไม่มี dependency/schema/migration/Worker change
- Targeted browser smoke `smoke-group-members-ui.mjs` (production build `next start` + dev DB `foundation_dev`; temp family + group + owner/memberA/memberB/scoped fixtures 4 users; log `smoke-group-members-ui-run2.log`) — **PASS**:
  - owner groups list → "จัดการสมาชิก" → detail; initial empty state/owner unset/add form; add memberA as `group_viewer` (DB roles `group_viewer`, revision 2; candidate removed), add memberB as `group_editor` (count 2 คน); update memberA role → `group_editor` (rev 4); assign owner memberA (DB roles `group_owner, group_editor`, rev 5; owner card ไม่มี role select/remove)
  - external SQL bump revision → update memberB role → 409 conflict notice "ข้อมูลกลุ่มถูกแก้ไขจากที่อื่น" (DB roles ไม่เปลี่ยน) → reload latest → หน้าโหลดใหม่; assign owner memberB → memberA ถูกลดเป็น `group_editor`, memberB เป็น `group_owner, group_editor` (rev 7)
  - remove memberA: alertdialog focus "ยกเลิก", Tab → "ยืนยันนำออก" ยังใน alertdialog, Escape ยกเลิก + focus กลับ "นำออกจากกลุ่ม", สมาชิกยังอยู่; confirm → notice "นำ <memberA> ออกจากกลุ่มแล้ว", สมาชิกหาย, DB count 1/rev 8; owner memberB แสดง note ห้ามนำออก
  - **9 full-page axe states 0 violations**: empty detail, with owner, conflict, remove confirm, after removal, 200% zoom equivalent (640×450), mobile 390×844, non-manager no-access, group-owner scoped
  - 200% zoom overflow 0; mobile 390 overflow 0; page errors 0
  - non-manager (removed memberA, family_viewer) เข้า URL ตรงเห็น EmptyState "ไม่มีสิทธิ์จัดการสมาชิกกลุ่มนี้" ไม่มีฟอร์ม; group-scoped `group_owner` (family_viewer + group_membership `group_owner`) เข้า detail ได้เห็น manager UI
  - cleanup temp users/sessions/policy/account/membership/group_membership/temp group/family/idempotency + `auth_rate_limit` → cleanup checker 0 ทุกตัว (`existingMedia` 1); audit_event `group_membership_change`/`group_owner_change` เป็น append-only จึงคงใน dev DB
  - run1: smoke assert `roles` เป็น array แต่ Neon คืน enum array เป็น string `{group_viewer}` (ไม่ใช่บั๊กแอป) → เพิ่ม parser + run2 ผ่าน
- **ยังไม่รัน:** full e2e/integration/security suites, Firefox/Safari/device/real screen reader/perf, manual keyboard-only flow, UI path platform superadmin, increment 2b (delete/leave/tree root)

## ข้อจำกัด / ต่อไป

- UI เลือก role ได้ครั้งละ 1 role (`group_editor` หรือ `group_viewer`) ต่อสมาชิก; API รองรับ additive roles หลายตัว; owner แสดง role badge อื่นๆ แต่แก้ไม่ได้ (ต้องเปลี่ยน owner หรือใช้ API)
- owner ไม่สามารถนำออกได้จนกว่าจะมอบหมาย owner คนใหม่ (server guard `LAST_GROUP_OWNER` + UI ซ่อนปุ่ม/แสดง note)
- หน้า detail จำกัดเฉพาะผู้มี `group.manage` ที่ group scope (family owner/superadmin/group_owner/override); สมาชิกทั่วไปยังดูได้เฉพาะรายการกลุ่มใน `/groups` ไม่เห็นรายชื่อสมาชิกกลุ่ม
- DELETE membership คืน 204 ไม่มี revision → client เพิ่ม `groupRevision + 1` เอง; server ตรวจ `expectedGroupRevision` ทุก mutation (ยกเว้น add ที่ออกแบบไม่ใช้ revision แต่คืน revision ใหม่)
- conflict เป็น page-level: disable ฟอร์มทั้งหมดจนกด reload latest (full page reload); ไม่มี unsaved-changes warning; ไม่มี realtime sync
- `useInlineConfirmDialog` ย้ายเป็น shared hook แล้ว; ADR-0162 ยังอ้าง path เดิมในประวัติ (ไม่แก้ historical ADR)
- audit events append-only ของ smoke คงใน dev DB; งาน IT-016 / IT-014C increment 7 / IT-011 2C / deploy ยังค้างตามเดิม
- increment 2b ยังไม่ทำ: ลบกลุ่ม, leave group, tree root ของกลุ่ม
