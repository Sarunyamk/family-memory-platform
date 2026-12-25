# ADR-0070 — Member UI Slice 3B-A: generation override and computed reset on profile

วันที่: 2026-12-25
สถานะ: committed 2026-12-25 (`c160f48`) — implemented + local checks; ไม่เปลี่ยน schema/API contract
เกี่ยวข้อง: [ADR-0067](0067-member-relationship-management-and-mandatory-initial-relationships.md), [ADR-0050](0050-it008-members-tree-life-book-assumptions.md), [ADR-0051](0051-it009-tree-read-layout-and-perf-assumptions.md), [ADR-0052](0052-ui-slice0-design-tokens-and-primitives.md)

## บริบท

- Backend IT-008 มี `PATCH /api/families/{familyId}/members/{memberId}/generation` (K1, `graph.manage`) รองรับ `{mode:"computed", expectedTreeRevision}` และ `{mode:"override", overrideValue 1–1,000,000, expectedTreeRevision, confirmConflict?}` อยู่แล้ว พร้อม audit `generation_override` และ bump `treeRevision`
- `computeGenerationStates` คง override ของสมาชิกไว้และคำนวณรุ่นลูกหลานต่อ; ถ้า override ไม่ตรงกับค่าที่กราฟคำนวณ sẽคืน `conflict=true`; ถ้า override ขัดและไม่ได้ส่ง `confirmConflict:true` backend จะตอบ `409 CONFIRM_REQUIRED` พร้อม `details {computedGeneration, effectiveGeneration, overrideValue}`
- Profile UI แสดง badge รุ่นที่ใช้อยู่และหมายเหตุ override/conflict ใน facts card แล้ว แต่ยังไม่มี UI ให้ผู้มี `graph.manage` ตั้ง/ล้าง override; `loadMemberProfilePageData` ยังไม่คืน `treeRevision`

## การตัดสินใจ

1. **Profile generation manager (`MemberGenerationManager`):**
   - แสดงเฉพาะผู้มี `graph.manage` ใน `MemberProfileOverview` (ถัดจาก `MemberImageManager`) คล้าย `canEditImages`; viewer ทั่วไปยังเห็น facts/badge เดิม
   - `loadMemberProfilePageData` เพิ่ม `treeRevision` (query Family เพิ่มใน Promise.all); หน้า profile ส่ง `canManageGeneration = effectiveCapabilities.includes("graph.manage")` + `treeRevision`
   - `MemberProfileDetailView` เพิ่ม `computedGeneration`/`hasOverride`/`generationConflict` (มาจาก `MemberProfileSource` เดิม) เพื่อให้ manager แสดงค่าปัจจุบัน
2. **UI:**
   - สรุป `รุ่นที่ใช้อยู่` / `รุ่นที่คำนวณจากกราฟ` + Badge: `คำนวณอัตโนมัติ` / `กำหนดรุ่นเอง` / `ขัดกับค่าที่คำนวณจากกราฟ` (tone warning/accent/primary) + คำอธิบายเมื่อ conflict
   - ช่อง `กำหนดรุ่นเอง (1–1,000,000)` (`TextField`, inputMode numeric) + ปุ่ม `บันทึกการกำหนดรุ่นเอง`; แสดงปุ่ม `ใช้รุ่นที่คำนวณอัตโนมัติ` เฉพาะเมื่อ `hasOverride`
   - Warning panel เมื่อ backend ตอบ `CONFIRM_REQUIRED`: แสดงรุ่นที่คำนวณได้และรุ่นที่จะกำหนด + ปุ่ม `ยืนยันกำหนดรุ่นนี้` (ส่ง `confirmConflict:true`) / `ยกเลิก`
   - Error alert + ปุ่ม `โหลดข้อมูลล่าสุด` (`router.refresh`) เมื่อ `REVISION_CONFLICT`; ค่าที่พิมพ์คงอยู่, ฟิลด์/ปุ่มถูกล็อกระหว่าง conflict/confirm/busy; notice สำเร็จเป็น `role=status`
   - Mobile-first, 48px targets, ใช้ `TextField`/`Button`/`Badge`/`AtteeMascot` เดิม; ไม่มี raw hex, ไม่มี `if (`/`switch (` ใน `.tsx`
3. **Client validation/payload (`member-generation-form.ts` + test):**
   - `parseGenerationOverride` รับเฉพาะตัวเลข ASCII 1–1,000,000 (trim ได้; ปฏิเสธ 0/เกิน/ทศนิยม/ข้อความ/ว่าง)
   - `buildOverrideGenerationPayload(raw, expectedTreeRevision, confirmConflict?)` และ `buildComputedGenerationPayload(expectedTreeRevision)`; `readGenerationConflictDetails` ตรวจ shape ของ `details` ก่อนแสดง confirm panel
   - `TextField` error ภาษาไทยแสดงทันทีโดยไม่เรียก API เมื่อค่าไม่ถูกต้อง; server ยังเป็นผู้ตัดสินสุดท้าย
4. **State sync (`useMemberGenerationManager`):**
   - local snapshot `{treeRevision,effectiveGeneration,computedGeneration,hasOverride,generationConflict}` แทนที่ด้วย server props เมื่อ `server.treeRevision >= local.treeRevision` ป้องกัน refresh เก่าทับผลใหม่
   - สำเร็จ → อัปเดต snapshot + input (`String(effectiveGeneration)`) + notice + `router.refresh()`; conflict → คง input + alert + refresh; confirm → ส่ง `confirmConflict:true`; computed reset ส่ง mode computed
   - Mascot states: saving/searching/error/success/idle

## ไฟล์ (working tree เพิ่มจาก `0500a54`)

- Component/hook: `src/features/members/components/member-generation-manager.tsx`, `src/features/members/hooks/use-member-generation-manager.ts`, `src/features/members/constants/member-generation-content.ts`
- API utils: `src/features/members/utils/request-set-member-generation.ts`, `src/features/members/utils/member-generation-form.ts` (+ `.test.ts`)
- Types/builders/loader/page: `src/features/members/types.ts`, `src/features/members/utils/build-member-profile-detail-view.ts` (+ `member-card-view.test.ts` assertion), `src/features/members/server/load-member-profile-page-data.ts`, `src/features/members/components/member-profile-overview.tsx`, `src/app/families/[familyId]/members/[memberId]/page.tsx`
- Docs: ADR-0070 (ใหม่), `.scratch/member-management-ui/spec.md`, STATUS/PROGRESS/README/coding-conventions/shared-code-registry (committed status)
- ไม่แก้ backend/schema/route/dependency; ใช้ `PATCH .../generation` เดิม (K1 Idempotency-Key)

## หลักฐาน local (2026-12-25)

- `pnpm format:check`, `pnpm lint` (0 warnings/errors), `pnpm typecheck`, `pnpm build` → ผ่าน
- `pnpm test` → **195 passed / 46 skipped** (60 passed / 14 skipped files; +3 generation form tests: parse override, payload builders, conflict details reader; + assertions for computed/override/conflict projection)
- `pnpm test:e2e` → **11 passed**
- Browser fixture (real API/DB):
  - Profile สมปอง (`a2d62538-943b-45cc-9dcc-5bc4c811205e`): manager แสดง `รุ่นที่ใช้อยู่ รุ่นที่ 2`, `รุ่นที่คำนวณจากกราฟ รุ่นที่ 2`, badge `คำนวณอัตโนมัติ`, input เริ่ม `2`, ไม่มีปุ่ม reset
  - กรอก `0` → error `กรุณากรอกตัวเลขรุ่นที่ต้องการ 1 ถึง 1,000,000`, ไม่มี PATCH request
  - External API PATCH generation ของ `วิภา แสงดี` (override 3 + `confirmConflict:true`) สำเร็จ treeRevision 12→13; UI เก่าส่ง override 5 → 409 `REVISION_CONFLICT` (alert `ข้อมูลผังถูกแก้ไขจากที่อื่น`, input 5 คงอยู่, input/ปุ่ม disabled, ปุ่ม `โหลดข้อมูลล่าสุด` แสดง) → กด refresh → input กลับมาใช้งาน, alert หาย
  - บันทึก override 5 อีกครั้ง → 409 `CONFIRM_REQUIRED`; confirm panel แสดง computed 2 / override 5 → กด `ยืนยันกำหนดรุ่นนี้` → PATCH 200; summary effective 5 / computed 2, badge `ขัดกับค่าที่คำนวณจากกราฟ`, ปุ่ม `ใช้รุ่นที่คำนวณอัตโนมัติ` แสดง; API member: `effectiveGeneration 5`, `computedGeneration 2`, `hasOverride true`, `generationConflict true`
  - มือถือ 390 ในสถานะ conflict: overflow 0 / axe 0 (screenshot ตรวจด้วยตา)
  - กด reset computed → PATCH 200; summary effective 2 / computed 2, badge `คำนวณอัตโนมัติ`, ปุ่ม reset หาย, input 2; API member: `effectiveGeneration 2`, `computedGeneration 2`, `hasOverride false`, `generationConflict false`; desktop axe 0; `pageerror` ว่าง
  - Cleanup: ลบ override เฉพาะที่สร้างในรอบทดสอบ (`วิภา`/`สมปอง`), คืน `treeRevision 12` (ค่าก่อนทดสอบ), `generationState` ว่างตาม snapshot, 13 active members/17 active relationships, เคลียร์ rateLimit; รักษาข้อมูลผู้ใช้เดิมทั้งหมด

## ข้อจำกัด / งานถัดไป

- Manager แสดงเฉพาะผู้มี `graph.manage`; การคำนวณ/ตรวจ override ยังเป็นของ backend ทั้งหมด; UI ไม่ได้เปลี่ยน formula
- Override ที่ขัดกับกราฟต้องยืนยันชัดเจนและคงสถานะ conflict จนกว่าจะกดใช้ค่าอัตโนมัติ; `REVISION_CONFLICT` ต้องกดโหลดข้อมูลล่าสุดก่อนลองใหม่ (ไม่มี auto-retry)
- ยังไม่มี realtime sync; ยังไม่มี automated authenticated e2e; manual Firefox/Safari/device/200% zoom/LCP ยังไม่ทำ
- งานถัดไป: Member UI Slice 3B-B — profile helpers/custodian management, sibling order UI, member delete/restore UI (30-day/root reference), Life Book Memories IT-015, Boards/Realtime, IT-011 Slice 2C consent/cleanup/audience, production/proof migration deploy + HEIC/device proof
