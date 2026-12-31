# ADR-0176 — Group management UI increment 2c-1 (group tree root)

วันที่: 2026-12-31
สถานะ: implemented + verified + committed 2026-12-31 (code `2f80cb2`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0175](0175-group-management-ui-increment-2b.md), [ADR-0174](0174-group-management-ui-increment-2a.md), [api-action-contract.md](../api-action-contract.md) (Tree root), [work-plan.md](../work-plan.md) Phase 2

## บริบท / ขอบเขต

- ต่อจาก ADR-0175 (delete group) — increment 2c-1 เพิ่ม UI ตั้ง **จุดเริ่มต้นผัง (tree root) ของกลุ่ม** ในหน้า group detail `/families/[familyId]/groups/[groupId]` โดยใช้ `PUT /api/families/[familyId]/groups/[groupId]/tree/root` เดิม:
  - body `{ memberIds: [id] | [id,id], expectedTreeRevision }` (1–2 active Members ในครอบครัวเดียวกัน ไม่ซ้ำ; `TREE_LIMITS.rootMemberMin=1`, `rootMemberMax=2`), K1 (idempotency optional — ส่ง Idempotency-Key), audit `tree_root_change`, bump `family.treeRevision`
  - สิทธิ์: `requireGroupTreeRootAccess` = actor ต้องมี family membership และมี `tree.root.manage` ที่ group scope (family owner/group_owner มี preset; explicit deny override ใช้ได้; superadmin ต้องมี membership)
- **ไม่แก้ backend API/schema/migration/dependency/Worker**; server loader อ่าน `family.treeRevision` + `tree_root` row (`scopeKey=group:{groupId}`) + active family members เพิ่ม
- **ไม่อยู่ในรอบนี้:** leave group UI (increment 2c-2), family tree root UI, การแสดงต้นไม้ในหน้า group detail

## การตัดสินใจ / Implementation

### 1. Server loader + หน้า group detail

- `src/features/groups/types.ts`: เพิ่ม `GroupTreeRootMemberOption { memberId, nickname, alias }`, `GroupTreeRootState { canManage, treeRevision, rootMemberIds, memberOptions }`, `GroupTreeRootMutationData { scope:"group", familyId, groupId, memberIds, treeRevision }`
- `src/features/groups/server/load-group-detail-page-data.ts`:
  - คง `canManage` (group.manage) เดิม; เพิ่ม `canManageTreeRoot` = actor มี membership ใน family + `evaluateMemberCapabilitiesInFamily({db,familyId,userId,groupId})` ให้ `tree.root.manage` (จำลอง `requireGroupTreeRootAccess` — superadmin ที่ไม่มี membership ได้ false)
  - อ่าน `family.treeRevision`, `treeRoot` (`treeRootScopeKeyForGroup(groupId)`), active `member` rows (`deletedAt: null`, order nickname asc) → `memberOptions`; `rootMemberIds` กรองเฉพาะ id ที่ยังอยู่ใน active members
  - คืน `treeRoot: GroupTreeRootState` ใน `canAccess:true` branch
- หน้า `src/app/families/[familyId]/groups/[groupId]/page.tsx` แสดง `<GroupTreeRootSection ... />` ต่อจาก `<GroupMembersManager />` ใน `<div className="flex flex-col gap-5">` (เฉพาะ canAccess)

### 2. Client section (`src/features/groups/**`)

- `constants/group-tree-root-content.ts`: copy ไทยทั้งหมด (title/description, current/unset label, primary/secondary labels+placeholders, hint, submit/submitting/success/error, validation primary required/duplicate, readOnlyNote, noMembersNote, conflict title/description/reload)
- `utils/request-set-group-tree-root.ts`: `sendJsonEnvelope<GroupTreeRootMutationData>` PUT `/api/families/{familyId}/groups/{groupId}/tree/root` body `{memberIds, expectedTreeRevision}` + `Idempotency-Key` (+ CSRF ผ่าน helper เดิม)
- `hooks/use-group-tree-root-form.ts`: state `treeRevision`, `savedRootMemberIds`, `primaryMemberId`, `secondaryMemberId`, `saving`, `conflict`, `notice`, `error {title,message}`, `fieldError`; submit ตรวจ primary required + secondary ≠ primary → `requestSetGroupTreeRoot`; 409 `REVISION_CONFLICT` → `conflict=true`; error อื่น → error alert; สำเร็จอัปเดต treeRevision/saved roots/selections + role=status; `reloadLatest = window.location.reload()`
- `components/group-tree-root-section.tsx` (`"use client"` leaf): Card + current root Badges/`unsetLabel`; conflict/error/notice banners; ถ้า `!canManage` → readOnlyNote (ไม่มีฟอร์ม); ถ้าไม่มี active members → noMembersNote; ไม่งั้น form:
  - `select#group-tree-root-primary` (จุดเริ่มต้นหลัก, placeholder "เลือกสมาชิก", options `nickname (alias)`)
  - `select#group-tree-root-secondary` (จุดเริ่มต้นคู่ ไม่บังคับ, placeholder "ไม่เลือก (จุดเริ่มต้นเดี่ยว)")
  - hint 1–2 คน/ห้ามซ้ำ, ปุ่ม "บันทึกจุดเริ่มต้นผัง" disabled เมื่อ saving/conflict; fieldError role=alert
  - ไม่มี `if (`/`switch (` ใน `.tsx` ตาม glob convention
- Tests ใหม่ `components/group-tree-root-section.test.tsx` (+2 tests): manager แสดง selectors/current root/ปุ่ม; non-manager แสดง current/unset + readOnlyNote และไม่มี selectors

## หลักฐาน

- Unit: **577 passed / 50 skipped** (187 passed / 14 skipped files; +2 tests: group-tree-root-section SSR 2) — `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test`, `pnpm build` ผ่าน; ไม่มี dependency/schema/migration/Worker change
- Targeted browser smoke `smoke-group-tree-root-ui.mjs` (production build `next start` + dev DB `foundation_dev`; temp family + group + owner + 3 Member rows + group-scoped group_owner; log `smoke-group-tree-root-ui-run2.log`) — **PASS**:
  - default: section "จุดเริ่มต้นผังของกลุ่ม" + unset label + form + 3 member options
  - validation: primary ว่าง → "กรุณาเลือกจุดเริ่มต้นหลัก"; primary = secondary → "จุดเริ่มต้นหลักและจุดเริ่มต้นคู่ต้องเป็นคนละคนกัน"
  - save single root (member1): role=status, DB `tree_root.rootMemberIds=[member1]`, `family.treeRevision=2`, current root badge แสดงชื่อ
  - save pair (member1, member2): DB `[member1,member2]`, `treeRevision=3`, current แสดงทั้งสองชื่อ
  - external bump `family.treeRevision` → save member3/member2 → 409 conflict notice "ข้อมูลผังครอบครัวถูกแก้ไขจากที่อื่น" (DB roots ไม่เปลี่ยน) → reload latest → selects กลับเป็น member1/member2; save member3/member2 → DB `[member3,member2]`, `treeRevision=5`
  - **8 full-page axe states 0 violations**: default, validation, single saved, pair saved, conflict, 200% zoom equivalent (640×450), mobile 390×844, group-scoped group_owner
  - 200% zoom overflow 0; mobile overflow 0; page errors 0
  - group-scoped `group_owner` (family_viewer + group_membership group_owner) เข้า detail ได้และเห็น tree root form
  - cleanup temp users/members/family/group/tree_root/idempotency + `auth_rate_limit` → cleanup checker 0 ทุกตัว (`existingMedia` 1); audit_event `tree_root_change` เป็น append-only จึงคงใน dev DB
  - run1: smoke fixture member ขาด `birthYearUnknown=true` ทำให้ check constraint `member_birth_year_state_check` fail (ไม่ใช่บั๊กแอป) → แก้ fixture → run2 ผ่าน
- **ยังไม่รัน:** full e2e/integration/security suites, Firefox/Safari/device/real screen reader/perf, manual keyboard-only flow, superadmin UI path (read-only per implementation), increment 2c-2 (leave group)

## ข้อจำกัด / ต่อไป

- Root picker ใช้ active Members ทั้งครอบครัว (ไม่จำกัดเฉพาะสมาชิกกลุ่ม) ตาม service/contract (`Member ใน Family เดียวกัน`); รายการถูกกรอง deleted members ออก; รองรับ 1 หรือ 2 roots ผ่าน select คู่ ไม่มี search/alias resolver
- `canManageTreeRoot` ต้องมี family membership + `tree.root.manage` group scope; superadmin ที่ไม่มี membership เห็น read-only note (ตรงกับ server guard); explicit deny override ทำให้ read-only; superadmin UI path ไม่ได้ smoke
- conflict state แยกภายใน section นี้ (ไม่ผูกกับ conflict ของ members/delete sections); reload latest เป็น full page reload
- ไม่มี unsaved-changes warning; การเปลี่ยน root ไม่เปลี่ยน graph/relationship/สิทธิ์ (ตาม service); หน้า group list/tree ยังไม่แสดง root สรุป
- audit events append-only ของ smoke คงใน dev DB; manual keyboard-only/screen reader/Firefox/Safari/device/perf/full suites ยังค้าง Phase 6 QA
- increment 2c-2 (leave group UI) ยังไม่ทำ; งาน IT-016 / IT-014C increment 7 / IT-011 2C / deploy ยังค้างตามเดิม
