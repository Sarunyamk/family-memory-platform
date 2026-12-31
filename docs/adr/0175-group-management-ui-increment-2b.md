# ADR-0175 — Group management UI increment 2b (delete group)

วันที่: 2026-12-31
สถานะ: implemented + verified + committed 2026-12-31 (code `3304dc2`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0174](0174-group-management-ui-increment-2a.md), [ADR-0173](0173-group-management-ui-increment-1.md), [ADR-0162](0162-inline-delete-confirm-keyboard-and-escape.md), [api-action-contract.md](../api-action-contract.md) (groups DELETE), [work-plan.md](../work-plan.md) Phase 2

## บริบท / ขอบเขต

- ต่อจาก ADR-0174 (group memberships + owner) — increment 2b เพิ่ม **ลบกลุ่ม** ในหน้า group detail `/families/[familyId]/groups/[groupId]` โดยใช้ `DELETE /api/families/[familyId]/groups/[groupId]` เดิม (`expectedGroupRevision`, K2, audit `group_delete`)
- Contract `api-action-contract.md` ระบุ DELETE ต้องถูกบล็อกถ้ามีเนื้อหาอ้างอิง → 409 `GROUP_IN_USE`; ตรวจพบว่า service `deleteGroup` เดิมไม่มี catch FK violation (`P2003` จาก `memory.audienceGroupId`/`memory_published_edition.audienceGroupId` `ON DELETE RESTRICT`) ทำให้ Bubble เป็น 500 — แก้ server mapping เป็น `groupInUseError()` (409) โดยไม่เปลี่ยน API contract/schema/migration
- **ไม่อยู่ในรอบนี้:** `leave` group, group tree root, รายละเอียดรายการอ้างอิงใน `GROUP_IN_USE` (contract กล่าวถึงข้อเสนอ visible references)

## การตัดสินใจ / Implementation

### 1. Server: map FK violation → 409 GROUP_IN_USE (`src/server/families/groups.ts`)

- เพิ่ม helper `isForeignKeyConstraintError(error)` ตรวจ `Prisma` error code `P2003`
- ใน `deleteGroup` transaction: `try { await tx.group.delete(...) } catch (error) { if (isForeignKeyConstraintError(error)) throw groupInUseError(); throw error; }` — rollback transaction, คืน error envelope 409 `GROUP_IN_USE` ข้อความ "ไม่สามารถลบกลุ่มที่ยังมีเนื้อหาอ้างอิงอยู่ได้" (`src/domain/constants/api-errors.ts` เดิม); ไม่มี migration/dependency change

### 2. Client request helper + hook (`src/features/groups/**`)

- ใหม่ `utils/request-delete-group.ts`: `DELETE /api/families/{familyId}/groups/{groupId}` body `{ expectedGroupRevision }` + `Idempotency-Key` + CSRF (`withCsrfHeader`); `204` → `{ ok:true, data:null }`; error → `readApiEnvelope` (แบบเดียวกับ `requestDeleteBoard`)
- `hooks/use-group-members-manager.ts`:
  - `GroupMembersPendingAction` เพิ่ม `"delete"`
  - `deleteGroup()`: กันซ้ำเมื่อ pending/conflict; `requestDeleteGroup` ด้วย `group.groupRevision` + UUID key; error 409 `REVISION_CONFLICT` → `conflict` notice (shared `handleFailure`); error อื่น (`GROUP_IN_USE`/403/404/500) → error banner `{title:"ลบกลุ่มไม่สำเร็จ", message: formatApiErrorNotice}`; สำเร็จ → `router.push(\`/families/\${familyId}/groups\`)` (`useRouter`; หลีกเลี่ยง lint `window.location.assign` กับ internal route)
- `constants/group-members-content.ts`: copy ไทยส่วน delete (section title/description, trigger "ลบกลุ่ม", confirm title/description/action/cancel/working/error title)
- ใหม่ `components/group-delete-section.tsx` (`"use client"` leaf): Card ขอบ danger + ปุ่ม "ลบกลุ่ม" (`variant="danger"`) → inline `role="alertdialog"` "ยืนยันลบกลุ่ม" ใช้ shared `useInlineConfirmDialog` (focus "ยกเลิก" เมื่อเปิด, Tab trap, Escape ยกเลิก + focus กลับ trigger, ระหว่าง `busy` hold/disable) — confirm button เรียก `onDelete` (prop `deleteGroup`) แล้วปิด dialog เมื่อล้มเหลว
- `components/group-members-manager.tsx`: แสดง `GroupDeleteSection` ต่อท้าย (ส่ง `groupName`, `busy`, `conflict`, `onDelete={manager.deleteGroup}`) — เฉพาะ manager ที่เข้า detail ได้ (group-scope `group.manage`) จึงเห็นปุ่มลบ
- Test: อัปเดต `group-members-manager.test.tsx` (SSR) ให้ assert "ลบกลุ่ม" + mock `next/navigation` (`useRouter`) สำหรับ `useGroupMembersManager`

## หลักฐาน

- Unit: **575 passed / 50 skipped** (186 passed / 14 skipped files; test count เท่าเดิม — ปรับ SSR test เดิม + mock router) — `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test`, `pnpm build` ผ่าน; ไม่มี dependency/schema/migration/Worker change
- Targeted browser smoke `smoke-group-delete-ui.mjs` (production build `next start` + dev DB `foundation_dev`; temp family + group + owner + memory row ที่อ้าง group; log `smoke-group-delete-ui-run1.log`) — **PASS**:
  - owner detail เห็น section "ลบกลุ่ม" + ปุ่ม; cancel flow: focus "ยกเลิก" ใน alertdialog, Tab → "ยืนยันลบกลุ่ม" ยังใน alertdialog, Escape ยกเลิก + focus กลับ "ลบกลุ่ม", group ยังอยู่ (count 1)
  - group ถูกอ้างโดย memory → confirm delete → 409 `GROUP_IN_USE` → error alert "ลบกลุ่มไม่สำเร็จ" + "ไม่สามารถลบกลุ่มที่ยังมีเนื้อหาอ้างอิงอยู่ได้", group ยังอยู่
  - ลบ memory seed แล้ว bump revision จากภายนอก → confirm delete → conflict notice "ข้อมูลกลุ่มถูกแก้ไขจากที่อื่น", group ยังอยู่ → reload latest
  - 200% zoom equivalent (640×450) overflow 0; mobile 390 overflow 0
  - successful delete → navigate `/families/{familyId}/groups` + empty state "ยังไม่มีกลุ่มในครอบครัวนี้"; DB `group` count 0, `group_membership` count 0, audit_event `group_delete` count 1
  - **7 full-page axe states 0 violations**: detail with delete section, delete confirm, group-in-use error, conflict, 200% zoom, mobile 390, groups list empty after delete
  - page errors 0; cleanup temp user/family/memory/group/idempotency + `auth_rate_limit` → cleanup checker 0 ทุกตัว (`existingMedia` 1); audit_event `group_delete` เป็น append-only จึงคงใน dev DB
- **ยังไม่รัน:** full e2e/integration/security suites, Firefox/Safari/device/real screen reader/perf, manual keyboard-only flow, UI path platform superadmin, increment 2c (`leave`/tree root)

## ข้อจำกัด / ต่อไป

- `GROUP_IN_USE` คืนข้อความ generic ตาม API error เดิม ยังไม่มีรายการอ้างอิง/จำนวน/types (ตามข้อเสนอใน contract) — server mapping ตรวจ FK `P2003` จากตารางที่ `RESTRICT` (memory/published edition audience) โดยไม่ query เพิ่ม
- การลบที่ล้มเหลวไม่เขียน audit event (มีเฉพาะ `group_delete` เมื่อสำเร็จ); error banner ยังคงอยู่จนกว่าจะกดลบครั้งถัดไป/รีโหลด
- ปุ่มลบอยู่เฉพาะหน้า detail ของ manager; สมาชิกทั่วไปไม่เห็น; `leave` group / group tree root ยังไม่ทำ (increment 2c)
- หลังลบสำเร็จใช้ `router.push` ไปหน้า groups (server component โหลดใหม่; smoke ยืนยัน empty state); ไม่มี unsaved-changes warning; conflict ใช้ full page reload
- audit events append-only ของ smoke คงใน dev DB; manual keyboard-only/screen reader/Firefox/Safari/device/perf/full suites ยังค้าง Phase 6 QA
- งาน IT-016 / IT-014C increment 7 / IT-011 2C / deploy ยังค้างตามเดิม
