# ADR-0071 — Member UI Slice 3B-B: soft delete member and blind restore list

วันที่: 2026-12-25
สถานะ: committed 2026-12-25 (`d09fa0d`) — implemented + local checks; ไม่เปลี่ยน schema/API contract
เกี่ยวข้อง: [ADR-0050](0050-it008-members-tree-life-book-assumptions.md), [ADR-0070](0070-member-generation-override-ui.md), [requirements.md](../requirements.md), [coding-conventions.md](../coding-conventions.md)

## บริบท

- Backend IT-008 มีอยู่แล้ว:
  - `DELETE /api/families/{familyId}/members/{memberId}` (K2 required Idempotency-Key, `graph.manage`/SA) รับ `{confirm:true, expectedTreeRevision}`; soft delete (`deletedAt`), ซ่อนสมาชิกและ edges จากกราฟ, ไม่ลบ User/membership/Media, เพิ่ม `treeRevision`, เขียน `DeletionLedger`+audit `member_delete`; ถ้าสมาชิกเป็น `TreeRoot` ของ Family/Group จะตอบ `409 MEMBER_IS_TREE_ROOT` พร้อม `details.references`
  - `POST /api/families/{familyId}/members/{memberId}/restore` (K2 required) เฉพาะ Family Owner, platform SA, หรือเจ้าของโปรไฟล์ที่ผูกบัญชี (active member); ภายใน 30 วัน; ตรวจ `expectedTreeRevision`; คืน **blind metadata เท่านั้น** (ไม่คืนชื่อ/รูป/เนื้อหา); restore profile + edges เดิม, เพิ่ม `treeRevision`, เขียน ledger+audit `blind_restore`
- ข้อกำหนด blind restore (ADR-0007/requirements): FO/SA/เจ้าของเห็นเฉพาะ non-content metadata ระหว่างกู้คืน — **ห้ามแสดงชื่อ รูป หรือเนื้อหา** ของรายการที่ถูกลบก่อนกู้คืน
- ยังไม่มี UI ลบสมาชิกจากหน้าโปรไฟล์ และไม่มีรายการสมาชิกที่ถูกลบ/ปุ่มกู้คืนในหน้ารายชื่อ; `loadMemberListPageData` ยังไม่คืน `treeRevision`/deleted metadata

## การตัดสินใจ

1. **Delete control บนหน้าโปรไฟล์ (`MemberDeleteSection` + `useMemberDelete`):**
   - แสดงเฉพาะ `graph.manage` (คำนวณจาก `context.family.effectiveCapabilities` ในหน้า profile และส่ง `canDeleteMember` เข้า `MemberProfileOverview`) โดยใช้ `treeRevision` จาก `loadMemberProfilePageData` ที่มีอยู่แล้ว (ADR-0070)
   - ปุ่ม `ลบสมาชิกนี้` (variant danger) → inline confirmation panel ระบุชื่อสมาชิก + คำอธิบายว่าจะถูกซ่อนและกู้คืนได้ภายใน 30 วัน → ปุ่ม `ยืนยันลบสมาชิก` / `ยกเลิก`
   - ส่ง `DELETE` พร้อม `{confirm:true, expectedTreeRevision}` + K2 Idempotency-Key ผ่าน `sendJsonEnvelope`; สำเร็จ → `router.push('/families/{familyId}/members?memberDeleted=1')` + `router.refresh()`
   - `MEMBER_IS_TREE_ROOT` → แสดงข้อความ server + hint `สมาชิกนี้เป็นจุดเริ่มต้นของผัง...` + ลิงก์ `ไปที่หน้าผังครอบครัว` (route `/families/{familyId}/tree`) โดยสมาชิกยังไม่ถูกลบ
   - `REVISION_CONFLICT` → alert `ข้อมูลผังถูกแก้ไขจากที่อื่น` + ปุ่ม `โหลดข้อมูลล่าสุด` (`router.refresh`) ล็อกปุ่มระหว่าง conflict/refresh; หลัง refresh ใช้ `treeRevision` ใหม่จาก server แล้วยืนยันลบซ้ำได้
   - error อื่นแสดงข้อความจาก API; mascot states idle/searching/saving/error; 48px targets; ไม่มี `if (`/`switch (` ใน `.tsx`
2. **Blind restore list บนหน้ารายชื่อ (`DeletedMembersSection` + `useDeletedMembersRestore`):**
   - `loadMemberListPageData` เพิ่ม `deletedMembers: { memberId, deletedAtLabel }[]` และ `treeRevision` (cached `force-dynamic` page):
     - Query เฉพาะ `deletedAt` ไม่เกิน 30 วัน (`MEMBER_RESTORE_WINDOW_DAYS`) และ **select เฉพาะ `id` กับ `deletedAt`** — ไม่ดึง nickname/alias/media/content
     - สิทธิ์ในการเห็นรายการ: platform SA หรือ membership role `family_owner` เห็นทุกรายการ; actor อื่นเห็นเฉพาะรายการที่ `ownerUserId === actor.id` (ตรงกับ backend restore owner rule)
     - `deletedAtLabel` format ภาษาไทย พ.ศ. ตาม timezone ของ Family (fallback Asia/Bangkok)
   - หัวข้อ `สมาชิกที่ถูกลบไว้ (กู้คืนได้)` + คำอธิบาย blind restore; แต่ละรายการแสดง `สมาชิกที่ถูกลบ #<id 8 ตัวแรก>` + `ลบเมื่อ <วันเวลา>` + ปุ่ม `กู้คืนสมาชิก` — **ไม่แสดงชื่อ รูป alias/content**
   - ส่ง `POST .../restore` ด้วย `{expectedTreeRevision}` + K2 Idempotency-Key; สำเร็จ → เอารายการออกจาก local snapshot, อัปเดต `treeRevision` จาก response, แสดง notice `กู้คืนสมาชิกแล้ว...`, `router.refresh()`; ถ้าเหลือศูนย์รายการจะซ่อนการ์ดและแสดง notice เดี่ยว
   - `REVISION_CONFLICT` → alert + `โหลดข้อมูลล่าสุด` (transition refresh); error อื่นแสดงข้อความ API; snapshot sync `server.treeRevision >= local.treeRevision` กัน refresh เก่าทับผลใหม่; ปุ่ม disable ระหว่าง busy/conflict
   - `MemberListExplorer` ใช้ `key={members-${treeRevision}}` เพื่อให้ RSC refresh หลัง restore/latest โหลดรายชื่อ active ใหม่ (รวมสมาชิกที่เพิ่งกู้คืน) — reset ตัวกรอง/คำค้นเป็นค่าเริ่มต้นหลัง restore
3. **Members page (`/families/[familyId]/members`):**
   - รับ `searchParams`; ถ้า `memberDeleted=1` แสดง notice `ลบสมาชิกแล้ว — ข้อมูลถูกซ่อนและสามารถกู้คืนได้ภายใน 30 วัน` (`role=status`)
   - แสดง `DeletedMembersSection` ใต้รายชื่อ; ถ้าไม่มีรายการ/notice/error จะไม่ render
4. **Types/requests/content:**
   - `MemberDeleteData`, `MemberRestoreData`, `DeletedMemberRestoreItem`; `requestDeleteMember`, `requestRestoreMember` (`sendJsonEnvelope`, K1/K2 keys); `member-deletion-content.ts` รวมข้อความไทย
   - ไม่เปลี่ยน backend/schema/API route/dependency; ไม่มี shared primitive ใหม่; ใช้ `Button`, `ButtonLink`, `Card`, `AtteeMascot` เดิม

## ไฟล์ (working tree เพิ่มจาก `7f55cd9`)

- Hooks/components: `src/features/members/hooks/use-member-delete.ts`, `use-deleted-members-restore.ts`; `components/member-delete-section.tsx`, `deleted-members-section.tsx`
- Content/requests/types: `constants/member-deletion-content.ts`, `utils/request-delete-member.ts`, `utils/request-restore-member.ts`, `types.ts`
- Loader/pages: `server/load-member-list-page-data.ts`, `src/app/families/[familyId]/members/page.tsx`, `src/features/members/components/member-profile-overview.tsx`, `src/app/families/[familyId]/members/[memberId]/page.tsx`
- Docs: ADR-0071 (ใหม่), `.scratch/member-management-ui/spec.md`, STATUS/PROGRESS/README/coding-conventions/shared-code-registry (committed status)

## หลักฐาน local (2026-12-25)

- `pnpm format:check`, `pnpm lint` (0 warnings/errors), `pnpm typecheck`, `pnpm build` → ผ่าน
- `pnpm test` → **195 passed / 46 skipped** (ไม่มีการเพิ่ม unit test ใหม่; ใช้ browser fixture + existing tests)
- `pnpm test:e2e` → **11 passed**
- Browser fixture (real API/DB, Owner fixture, test member `ทดสอบ ลบกู้คืน` สร้าง + ผูกเป็นลูกของสมปอง):
  - Profile test member: `ลบสมาชิก` section + ปุ่ม `ลบสมาชิกนี้` แสดง; เปิด confirm panel บนมือถือ 390 → overflow 0/axe 0
  - ตั้ง test member เป็น family tree root ผ่าน `PUT /tree/root` → กดยืนยันลบ → `DELETE 409 MEMBER_IS_TREE_ROOT`; alert แสดง, hint + ลิงก์ `ไปที่หน้าผังครอบครัว` แสดง, สมาชิกยัง active (GET 200)
  - คืน tree root เดิม (`สมชาย`,`สมศรี`) ผ่าน API → treeRevision 16; UI เก่า (revision 15) กดยืนยันลบ → `DELETE 409 REVISION_CONFLICT` + alert + ปุ่ม `โหลดข้อมูลล่าสุด` + ปุ่มยืนยัน disabled → กด refresh → ใช้งานได้
  - กดยืนยันลบอีกครั้ง → `DELETE 200`; redirect `/members?memberDeleted=1`; notice `ลบสมาชิกแล้ว` แสดง; GET member เป็น 404; `DeletedMembersSection` แสดง `สมาชิกที่ถูกลบ #<8 ตัว>` + `ลบเมื่อ 25 ธ.ค. 2569 ...` โดย **ไม่แสดงชื่อ/รูป** (`deletedHidesName true`, 1 รายการ); มือถือ 390 overflow 0/axe 0
  - กด `กู้คืนสมาชิก` → `POST /restore 200`; notice `กู้คืนสมาชิกแล้ว` แสดง; การ์ด deleted หาย (`deletedSectionGone true`); รายชื่อ active แสดง `ทดสอบ ลบกู้คืน` อีกครั้ง; GET member 200; tree แสดง edge `สมปอง→ทดสอบ` (biological) กลับคืน; root IDs ยังเป็น `สมชาย`/`สมศรี`; desktop axe 0; `pageerror` ว่าง
  - Cleanup: ลบ test member + relationship ที่สร้าง, คืน siblingOrder snapshot, treeRoot snapshot, `treeRevision 12`, 13 active members/17 active relationships, `treeRoots` เดิม (family+group), เคลียร์ rateLimit; append-only audit/deletion ledger rows คงอยู่ตามข้อกำหนด; รักษาข้อมูลผู้ใช้เดิม

## ข้อจำกัด / งานถัดไป

- Blind restore list แสดงเฉพาะ metadata (id 8 ตัวแรก + วันเวลาที่ลบ) **ไม่แสดงชื่อ/รูป** ตามข้อกำหนด; หลังกู้คืนสำเร็จจึงเห็นสมาชิกในรายชื่อตามสิทธิ์เดิม
- รายการที่ลบเกิน 30 วันจะไม่แสดงและกู้คืนไม่ได้ (scheduler/purge ยังไม่ทำ — Ops20); Editor/Helper/Custodian ที่ไม่ใช่เจ้าของโปรไฟล์ที่ผูกบัญชีไม่เห็นรายการ deleted
- การลบไม่ได้ลบ User/membership/Media/relationships (soft delete ตาม backend); root guard ต้องเปลี่ยน root ที่หน้าผังก่อน; conflict ต้องกดโหลดข้อมูลล่าสุดเอง (ไม่มี auto-retry/realtime)
- หลัง restore `MemberListExplorer` remount ทำให้ตัวกรอง/คำค้นรีเซ็ต (ยอมรับได้ในรอบนี้)
- ยังไม่มี automated authenticated e2e / device / Firefox / Safari / 200% zoom / LCP proof
- งานถัดไป: Member UI Slice 3B-C — profile helpers/custodian management, sibling order UI; Life Book Memories IT-015; Boards/Realtime; IT-011 Slice 2C consent/cleanup/audience; production/proof migration deploy + HEIC/device proof
