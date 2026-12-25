# ADR-0073 — Member UI Slice 3B-D: sibling and child order management UI

วันที่: 2026-12-25
สถานะ: committed 2026-12-25 (`8592365`) — implemented + local checks; ไม่เปลี่ยน schema/API contract
เกี่ยวข้อง: [ADR-0050](0050-it008-members-tree-life-book-assumptions.md), [ADR-0072](0072-member-profile-helpers-and-custodian-ui.md), [tree-layout.md](../tree-layout.md), [requirements.md](../requirements.md), [coding-conventions.md](../coding-conventions.md)

## บริบท

- Backend IT-008 มี `PUT /api/families/{familyId}/sibling-orders/{parentSetKey}` อยู่แล้ว:
  - ต้องมี `graph.manage` (Family Owner / Family Editor ตาม scope / platform SA); `parentSetKey` canonical `ps_<parent uuid เรียง ascending>`; body `{ orderedChildMemberIds, expectedTreeRevision }` (K1 optional)
  - ต้องเป็น permutation ครบชุดของ active children ใน parent set ปัจจุบัน; ถ้าชุดสมาชิกไม่ตรง → `STATE_CONFLICT`; ถ้า `expectedTreeRevision` ไม่ตรง → `REVISION_CONFLICT`; ถ้าลำดับเหมือนเดิมทุกตัวตอบ 200 โดยไม่ bump revision; ถ้าเปลี่ยนจะ bump `SiblingOrder.revision` + `Family.treeRevision` + audit `sibling_order_change`
- `docs/tree-layout.md` กำหนดว่าพี่น้องเรียงพี่ไปน้อง ซ้ายไปขวา ปรับลำดับผ่าน **รายการ** โดยผู้มีสิทธิ์แก้ความสัมพันธ์ **ไม่ใช้การลาก**
- ยังไม่มี UI จัดลำดับ; tree layout ใช้ `SiblingOrder` + `computeEffectiveChildOrder` (ลำดับที่เก็บไว้มาก่อน แล้วต่อด้วยสมาชิกใหม่ตาม createdAt/id)

## การตัดสินใจ

1. **Server loader (`loadMemberSiblingGroups`):**
   - เรียกจาก `loadMemberRelationshipsPageData` (หน้าอยู่ใต้ `requireGraphManagerAccess` เดิม) รวมกับข้อมูล relationship เดิม
   - อ่าน active members, active `parent_child` edges (ทั้งสองฝั่งยัง active), และ `sibling_order` rows; จัดกลุ่มด้วย `buildParentSetKeysByChild` / `parseParentSetKey`
   - แสดงเฉพาะกลุ่มที่มี active children **ตั้งแต่ 2 คนขึ้นไป** และเกี่ยวข้องกับสมาชิกนี้ในฐานะ **ลูก** (`memberIsChild`) หรือ **พ่อแม่** (`memberIsParent`) — กลุ่มลูกคนเดียวไม่ต้องจัดลำดับ
   - ลำดับลูกคำนวณด้วย `computeEffectiveChildOrder` แบบเดียวกับ tree layout; parents เรียงตามชื่อไทยเพื่อแสดงผล; คืน `parentSetKey`, `parentMembers`, `childMembers` (ตามลำดับ effective), `storedRevision` (`null` ถ้ายังไม่มี row), `memberIsChild`, `memberIsParent`; เรียงกลุ่มที่สมาชิกเป็นลูกก่อน แล้วตามชื่อพ่อแม่
2. **UI (`MemberSiblingOrderManager` + `useMemberSiblingOrder`):**
   - แสดงในหน้า `/families/[familyId]/members/[memberId]/relationships` ใต้ relationship manager เดิม
   - การ์ดต่อกลุ่ม: หัวข้อ `ลำดับพี่น้อง (ซ้าย → ขวา)` หรือ `ลำดับลูก (ซ้าย → ขวา)` + `พ่อแม่: ...`; รายการลูกพร้อม Badge `ลำดับที่ N`, ชื่อ (nickname + alias), Badge `สมาชิกนี้` เมื่อเป็นสมาชิกเจ้าของหน้า; ปุ่ม `เลื่อนขึ้น`/`เลื่อนลง` (48px targets, disabled ที่ขอบ, ไม่มี drag)
   - มีการแก้ไขค้าง: Badge `ยังไม่บันทึก` + ปุ่ม `บันทึกลำดับ` / `ยกเลิก`; ถ้า `storedRevision === null` แสดง hint ว่ายังไม่เคยบันทึกลำดับ (ใช้ลำดับเริ่มต้น); ถ้าไม่มีกลุ่มที่เกี่ยวข้องแสดง empty state
   - `เลื่อนขึ้น/ลง` แก้เฉพาะ pending order ในเครื่องต่อกลุ่ม; ถ้าเลื่อนกลับเป็นลำดับที่บันทึกไว้ pending จะถูกลบอัตโนมัติ; `ยกเลิก` คืนลำดับที่บันทึกไว้
   - Error/notice alert ตาม pattern manager เดิม + mascot states; mobile-first, Thai-first, reduced-motion ใช้พื้นเดิม
3. **Mutation/state sync:**
   - `saveGroupOrder` ส่ง `PUT .../sibling-orders/{parentSetKey}` ด้วย `{ orderedChildMemberIds: pending, expectedTreeRevision: view.treeRevision }` + fresh K1 `Idempotency-Key`
   - สำเร็จ: อัปเดต local snapshot ด้วย `data.treeRevision` + `data.orderedChildMemberIds` (ผ่าน `applySiblingOrderToChildren`) + `storedRevision = data.revision`, ลบ pending ของกลุ่ม, แสดง notice `บันทึกลำดับในผังครอบครัวแล้ว`, `router.refresh()`
   - `REVISION_CONFLICT` → conflict alert (`ข้อมูลผังถูกแก้ไขจากที่อื่น`) + `โหลดข้อมูลล่าสุด`; `STATE_CONFLICT` (สมาชิกในกลุ่มเปลี่ยน) → conflict alert (`groupChangedDescription`) + `โหลดข้อมูลล่าสุด`; error อื่นแสดงข้อความ API
   - Snapshot sync `server.treeRevision >= local.treeRevision` กัน RSC refresh เก่าทับผลใหม่; `refreshLatest` ล้าง pending/conflict แล้ว `router.refresh()`; ระหว่าง busy/conflict ล็อกปุ่มทั้งหมด; manager แยก snapshot `treeRevision` จาก relationship manager บนหน้าเดียวกัน (เหมือน pattern generation/delete บน profile)
4. **Pure helpers/content/types:**
   - `member-sibling-order.ts` (+ `.test.ts`): `moveSiblingOrderItem`, `isSameSiblingOrder`, `applySiblingOrderToChildren`, `formatSiblingOrderMemberLabel`, `formatSiblingOrderParentsLabel`
   - `member-sibling-order-content.ts` รวมข้อความไทย; `request-set-sibling-order.ts` (`sendJsonEnvelope`, PUT, K1); `types.ts` เพิ่ม `MemberSiblingOrderMember`, `MemberSiblingOrderGroupView`, `MemberSiblingOrderSaveData` และ `siblingGroups` ใน `MemberRelationshipsPageData`
   - ไม่แก้ backend/schema/route/dependency; ไม่มี primitive ใหม่; `.tsx` ไม่มี raw hex / `if (` / `switch (`

## ไฟล์ (เพิ่มจาก `820963c`; committed `8592365`)

- Server/loader/types: `src/features/members/server/load-member-sibling-groups.ts` (ใหม่), `server/load-member-relationships-page-data.ts`, `src/features/members/types.ts`
- Content/utils/hook/component/page: `constants/member-sibling-order-content.ts`, `utils/member-sibling-order.ts` + `.test.ts`, `utils/request-set-sibling-order.ts`, `hooks/use-member-sibling-order.ts`, `components/member-sibling-order-manager.tsx`, `src/app/families/[familyId]/members/[memberId]/relationships/page.tsx`
- Docs: ADR-0073 (ใหม่), `.scratch/member-management-ui/spec.md`, STATUS/PROGRESS/README/coding-conventions/shared-code-registry

## หลักฐาน local (2026-12-25)

- `pnpm format:check`, `pnpm lint` (0 warnings/errors), `pnpm typecheck`, `pnpm build` → ผ่าน
- `pnpm test` → **204 passed / 46 skipped** (62 passed / 14 skipped files; +4 unit tests ใหม่ใน `member-sibling-order.test.ts`)
- ไม่ได้รัน `pnpm test:e2e` / integration/DB suites ตามกฎ lightweight testing (2026-12-25)
- **Browser smoke (production build + dev DB, Playwright):** หน้า relationships ของ `สมปอง ใจดี` (fixture Owner, `graph.manage`) แสดง 2 กลุ่ม:
  - `ลำดับพี่น้อง (ซ้าย → ขวา)` พ่อแม่ สมชาย/สมศรี: สมปอง → สมหมาย → สมบัติ → mink (มี stored order เดิม rev 1), Badge `สมาชิกนี้` ที่สมปอง
  - `ลำดับลูก (ซ้าย → ขวา)` พ่อแม่ มาลี/สมปอง: อรุณ → เพ็ญ + hint ยังไม่เคยบันทึกลำดับ
  - เลื่อน `สมหมาย` ขึ้น → pending `ยังไม่บันทึก`, ลำดับเปลี่ยนใน UI → `ยกเลิก` คืนลำดับเดิม
  - bump `family.treeRevision` ภายนอกเป็น 13 → `บันทึกลำดับ` ได้ 409 `REVISION_CONFLICT` → alert `ข้อมูลผังถูกแก้ไขจากที่อื่น` + `โหลดข้อมูลล่าสุด` → refresh สำเร็จ (pending ถูกล้าง)
  - เลื่อน `สมหมาย` ขึ้นแล้ว `บันทึกลำดับ` → PUT 200, notice `บันทึกลำดับในผังครอบครัวแล้ว`; DB `sibling_order` rev 1→2, ordered ids `[สมหมาย, สมปอง, สมบัติ, mink]`, `treeRevision` 13→14
  - กลุ่มลูก (ยังไม่มี row) เลื่อน `เพ็ญ` ขึ้นแล้ว `บันทึกลำดับ` → PUT 200; สร้าง `sibling_order` row ใหม่ rev 1, ordered ids `[เพ็ญ, อรุณ]`, `treeRevision` 14→15; hint default หายไป
  - มือถือ 390: overflow 0 px; `pageerror` ว่าง (มีเฉพาะ console error คาดหมายจาก response 409 ตอนทดสอบ conflict)
  - Cleanup: restore backup `sibling_order` เดิม 2 rows + `treeRevision` 12, เคลียร์ `auth_rate_limit`; append-only audit/idempotency rows คงอยู่; รักษาข้อมูลผู้ใช้เดิม (13 active members)
  - หมายเหตุ: smoke ใช้ production build (`pnpm build` + `pnpm start` ผ่าน `with-dev-db`) และไม่ได้รัน axe/e2e

## ข้อจำกัด / งานถัดไป

- UI แสดงเฉพาะกลุ่มที่มีลูก/พี่น้องร่วมพ่อแม่เดียวกันตั้งแต่ 2 คนขึ้นไป และเฉพาะ active members/edges; กลุ่มลูกคนเดียว/ยังไม่มีพ่อแม่ไม่แสดง
- อยู่เฉพาะหน้า relationships ของสมาชิก (`graph.manage`); ไม่มี drag บนผัง (ตาม `tree-layout.md`), ไม่มี realtime/auto-retry; หลัง conflict ต้องกด `โหลดข้อมูลล่าสุด` และ pending ที่แก้ค้างจะถูกล้าง
- Manager sibling order แยก `treeRevision` snapshot จาก relationship manager บนหน้าเดียวกัน; ถ้าแก้ relationship แล้วรีบแก้ sibling order ก่อน refresh อาจได้ `REVISION_CONFLICT` และต้อง refresh (ไม่มี shared state)
- ยังไม่ทดสอบ: automated authenticated e2e ของ sibling order, integration tests ของ flow นี้ (backend integration เดิมครอบคลุม PUT/permutation/mismatch), axe/manual a11y, Firefox/Safari/200% zoom/device
- งานถัดไป: Life Book Memories (IT-015) / Boards (IT-013/014) → IT-011 Slice 2C consent hold/cleanup/audience (product decisions pending) → deploy migrations production/proof + HEIC/device proof; Motion backlog §15 ยังเปิด
