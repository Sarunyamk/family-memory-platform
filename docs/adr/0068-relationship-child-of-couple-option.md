# ADR-0068 — Relationship “child of couple” option ( spouse / partner / former partner )

วันที่: 2026-12-25
สถานะ: committed 2026-12-25 (`1db6c0f`) — implemented + local checks; ไม่เปลี่ยน schema/API contract
เกี่ยวข้อง: [ADR-0067](0067-member-relationship-management-and-mandatory-initial-relationships.md), [ADR-0050](0050-it008-members-tree-life-book-assumptions.md), [ADR-0066](0066-member-management-ui-create-and-edit-profile.md), [requirements.md](../requirements.md)

## บริบท

- หลังส่งตรวจ Member Management UI Slice 1–2 (committed+pushed `efeeb5d`, `42c4429`, `ee9b38e`, `1c139a4`) ผู้ใช้พบว่าเมื่อเลือก “เป็นลูกของ สมศรี” ระบบสร้าง parent-child edge จาก สมศรี คนเดียว ทำให้ยังไม่ได้ผูกกับคู่สมรส/คู่ครอง/อดีตคู่ของ สมศรี (เช่น สมชาย) ทั้งที่ในครอบครัวเป็นคู่พ่อแม่เดียวกัน
- ผู้ใช้ระบุเพิ่มเติม (2026-12-25): ควรมีตัวเลือก “ลูกของ” สำหรับ **คู่สมรส คู่ครอง หรืออดีตคู่** เพื่อให้เลือกคู่พ่อแม่และผูกความสัมพันธ์กับทั้งสองคนได้
- Backend IT-008 ยังเป็น edge ต่อครั้ง (`POST /relationships`) ไม่มี endpoint สร้างหลาย edge แบบ atomic และไม่เปลี่ยน contract/schema ในรอบนี้

## การตัดสินใจ

1. **เพิ่มตัวเลือกทิศทางใหม่:** `focus_is_child_of_couple` — label `${focusLabel} เป็นลูกของคู่สมรส/คู่ครองหรืออดีตคู่ (เลือกคู่)` แยกจาก “เป็นลูกของสมาชิกที่เลือก” (single parent) อย่างชัดเจน; **ไม่ auto เพิ่มคู่ให้การเลือกสมาชิกเดี่ยว** เพื่อคงความยืดหยุ่นกรณีต้องการผูกพ่อหรือแม่เพียงคนเดียว
2. **แหล่งข้อมูลคู่:** `loadActivePartnerCouples` (`src/features/members/server/load-relationship-couples.ts`) โหลด relationship kind `partner` ที่ยัง active และสมาชิกทั้งสองฝั่งยัง active ครอบคลุม subtype `married` / `partnered` / `former`; คืน `MemberRelationshipCouple { coupleId, subtype, members: [candidate, candidate] }` เรียงชื่อไทย; หน้าโปรไฟล์ relationship manager เพิ่ม `excludeMemberId` เพื่อกันคู่ที่มีสมาชิกเป้าหมายเอง (ไม่ให้เป็นลูกของตัวเอง)
3. **Form/validation (`member-relationship-form.ts`):**
   - `RelationshipFormValues` เพิ่ม `relativeCoupleId`; field id suffix `couple`; dropdown คู่แสดง `${ชื่อ-ฉายา} และ ${ชื่อ-ฉายา} (${subtypeLabel})`
   - `buildCreateRelationshipIntents` ขยาย 1 แถวเป็น 1 edge (single/partner) หรือ 2 edges (couple → parent-child จากสมาชิกแต่ละคนในคู่ไปยัง focus) พร้อม subtype/roleLabel เดียวกัน; `buildCreateRelationshipPayloadFromIntent` เติม `expectedTreeRevision`/`confirmWarnings`; `buildCreateRelationshipPayload` เดิมคงไว้สำหรับ single target
   - Validation ใช้ edge conflict semantics: same directed parent-child = duplicate, reverse = `reverseParentCycle`; partner เทียบทั้งสองทิศ; **Partial satisfaction:** ถ้า edge ของคู่มีอยู่แล้วบางส่วน (เช่น warning/partial failure รอบก่อน) จะถือว่า edge นั้นสำเร็จแล้วและส่งเฉพาะ edge ที่ขาด; ถ้ามีครบทั้งสองแล้วจึงแจ้ง duplicate; กรณีมี single-parent edge อยู่แล้ว การเพิ่มคู่จะผูกเฉพาะอีกฝ่ายที่ขาด
   - Initial relationships validation ตรวจคู่ซ้ำ/สวนทางข้ามแถวและ saved edges; saved entry เก็บ `rowId`, `edge` (normalized focus placeholder) เพื่อแยก “edge ของแถวเดียวกันที่สำเร็จแล้ว” ออกจาก “ซ้ำกับแถวอื่น”
4. **Create-member orchestration (`useMemberProfileForm`):**
   - หลังสร้างสมาชิก สำเร็จ แต่ละแถวขยายเป็น operations (1 หรือ 2 edges) ส่งตามลำดับด้วย `treeRevision` ล่าสุด + fresh K1 key
   - บันทึก saved summary ต่อ edge (key = `rowId|edgeKey`) และลบแถวออกเมื่อทุก edge ของแถวสำเร็จ; ถ้าคู่สำเร็จเพียงฝั่งเดียว แถวจะคงอยู่พร้อมข้อความ `บันทึกความสัมพันธ์บางส่วนของรายการนี้แล้ว...` และล็อกฟิลด์ของแถวนั้น (ลบแถวเพื่อข้ามส่วนที่เหลือได้)
   - Retry/confirm คำนวณ operations ใหม่โดยข้าม edge ที่ saved แล้วสำหรับ rowId เดิม จึงไม่สร้าง edge ซ้ำ; warning confirm ใช้ `confirmWarnings` กับ operation แรกที่ยังค้างของแถว; conflict อ่าน revision ล่าสุดจาก `GET /tree` เช่นเดิม
5. **Profile relationship manager (`useMemberRelationshipManager`):**
   - Add form ใช้ couple dropdown ผ่าน `RelationshipFormFields`; `submitAdd` ตรวจ validation, กรอง intent ที่ satisfied แล้วส่งเฉพาะที่เหลือตามลำดับ
   - Warning/partial: ถ้า edge แรกสำเร็จแล้ว edge ถัดไปเจอ `CONFIRM_REQUIRED`/error → local snapshot แสดง edge แรกทันที, form ยังเปิดและคงค่า; กดยืนยัน/บันทึกซ้ำจะ validation ผ่านเพราะ edge แรก satisfied และส่งเฉพาะ edge ที่เหลือ; รองรับหลาย warning ต่อเนื่อง (เช่น biological parent เกิน 2 ทั้งสองฝั่ง)
   - Edit/delete/restore เดิมไม่เปลี่ยน; เปลี่ยนผู้ร่วมความสัมพันธ์ยังไม่ได้ (ลบ+เพิ่มใหม่)
6. **ไม่แก้ backend/schema/route/dependency:** ใช้ API เดิมทั้งหมด; a11y คงรูปแบบเดิม, 48px targets, ไม่มี `if (`/`switch (` ใน `.tsx`, ไม่มี raw hex

## ไฟล์ (working tree เพิ่มจาก commit `1c139a4`)

- Server: `src/features/members/server/load-relationship-couples.ts` (new), `load-member-create-page-data.ts`, `load-member-relationships-page-data.ts`
- Types/content/utils: `src/features/members/types.ts`, `constants/member-relationship-content.ts`, `utils/member-relationship-form.ts` (+ `.test.ts`)
- Hooks: `src/features/members/hooks/use-member-profile-form.ts`, `use-member-relationship-manager.ts`
- Components: `relationship-form-fields.tsx`, `initial-relationships-section.tsx`, `member-profile-form.tsx`, `member-relationship-manager.tsx`
- Pages: `src/app/families/[familyId]/members/new/page.tsx`, `src/app/families/[familyId]/members/[memberId]/relationships/page.tsx`
- Docs: ADR-0068 (ใหม่), `.scratch/member-management-ui/spec.md`, STATUS/PROGRESS/README/coding-conventions/shared-code-registry (อัปเดต committed status)

## หลักฐาน local (2026-12-25)

- `pnpm format:check`, `pnpm lint` (0 warnings/errors), `pnpm typecheck`, `pnpm build` → ผ่าน
- `pnpm test` → **191 passed / 46 skipped** (59 passed / 14 skipped files; +2 tests: couple intents/payload + couple validation/partial satisfaction; มีการอัปเดตเทสต์ helper เดิมสำหรับ `relativeCoupleId` และ saved-edge shape)
- `pnpm test:e2e` → **11 passed**
- Browser fixture (real API/DB):
  - **Create:** เลือก direction `focus_is_child_of_couple`; ตัวเลือกคู่ `สมชาย ใจดี (ปู่ใหญ่) และ สมศรี ใจดี (ย่า) (คู่สมรส)` แสดง; สร้างสมาชิกใหม่ `ทดสอบ คู่พ่อแม่` → `POST /members` 201 + `POST /relationships` 2 ครั้ง (201, 201); tree API มี 2 parent-child edges (`สมศรี→new`, `สมชาย→new`, biological); หน้า relationship manager ของสมาชิกใหม่แสดง 2 แถวพ่อแม่ (สมชาย, สมศรี)
  - **Manager add (ไม่มี warning):** เพิ่มคู่ สมชาย+สมศรี เป็นพ่อแม่ของ `วิภา แสงดี` → POST 2 ครั้ง (201, 201); list 1→3 แถว; เปิดฟอร์ม couple บนมือถือ 390 → overflow 0 / axe 0 (screenshot ตรวจด้วยตา)
  - **Manager add (warning หลายครั้ง + partial):** เพิ่มคู่ สมชาย+สมศรี เป็นพ่อแม่ของ `อรุณ ใจดี` (มีพ่อแม่สายเลือดเดิม 2 คน) → ครั้งแรก 409 warning `MORE_THAN_TWO_BIOLOGICAL_PARENTS` (list ยัง 2); กดยืนยัน → edge แรก 201, edge ที่สอง 409 warning ซ้ำ (list เป็น 3 แถวระหว่างรอ); กดยืนยันอีกครั้ง → 201 สำเร็จ, list 4 แถว (มี สมชาย+สมศรี เป็นพ่อแม่ของ อรุณ), warning หาย
  - `pageerror` ว่าง; mobile manager axe 0/overflow 0
  - **Cleanup:** ลบเฉพาะ test member/relationships ที่สร้างในรอบนี้ (6 relationships) และคืน sibling order จาก snapshot; คืน `Family.treeRevision` เป็น 8 (ค่าก่อนรอบทดสอบ), คงผู้ใช้สร้าง `mink` (12 active members) และ deleted relationships เดิม (2 รายการ) โดยไม่แตะ; เคลียร์ rateLimit; ตรวจ 14 active relationships, siblingOrder 1 row
  - หมายเหตุ: ระหว่างทดสอบพบว่าผู้ใช้ได้สร้างสมาชิก `mink` ผ่าน UI ไว้ก่อนหน้า — เก็บรักษาไว้และไม่ถือเป็น fixture artifact

## ข้อจำกัด / งานถัดไป

- ตัวเลือกคู่มีเฉพาะทิศทาง “เป็นลูกของคู่...” เท่านั้น; ไม่ auto ผูกคู่เมื่อเลือกพ่อ/แม่คนเดียว; ยังไม่มี bulk edit เปลี่ยนผู้ร่วมความสัมพันธ์
- การสร้างสอง edge ไม่ atomic: หาก edge แรกสำเร็จและ edge ที่สองล้มเหลว/ต้องยืนยัน สมาชิกและ edge แรกจะอยู่จริง; UI แสดงบางส่วนและบันทึกเฉพาะที่เหลือโดยไม่สร้างซ้ำ (backend contract ไม่เปลี่ยน)
- การเพิ่มคู่ให้สมาชิกที่มีพ่อ/แม่อยู่แล้วจะเติมเฉพาะฝ่ายที่ยังขาด; ถ้ามีครบทั้งคู่จะแจ้ง duplicate; การเลือกคู่ที่มีสมาชิกเป้าหมายเองถูกตัดออกจากรายการ
- ต้องรออนุมัติ commit/push ก่อน; งานถัดไปยังเป็น Member UI Slice 3 (image picker on create, generation override, helpers/custodian, sibling order, member delete/restore) และ automated authenticated e2e/device proof
