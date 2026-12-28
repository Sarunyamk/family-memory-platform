# ADR-0067 — Member Management UI Slice 2: mandatory initial relationships + profile relationship management

วันที่: 2026-12-25
สถานะ: committed 2026-12-25 (`efeeb5d`, `42c4429`, `ee9b38e`) — implemented + local checks; ไม่เปลี่ยน schema/API contract
เกี่ยวข้อง: [ADR-0050](0050-it008-members-tree-life-book-assumptions.md), [ADR-0066](0066-member-management-ui-create-and-edit-profile.md), [ADR-0015](0015-required-member-birth-year.md), [requirements.md](../requirements.md), [coding-conventions.md](../coding-conventions.md)

## บริบท

- IT-008 มี backend relationship อยู่แล้วครบ: `POST /api/families/{familyId}/relationships` (K1, `graph.manage`), `PATCH/DELETE .../relationships/{relationshipId}` (K1, `graph.manage`), `POST .../restore` (K2 required, Family Owner/Super Admin, ภายใน 30 วัน), sibling-order/generation คำนวณจากกราฟ, cycle guard, warning `CONFIRM_REQUIRED` (`MORE_THAN_TWO_BIOLOGICAL_PARENTS`, `PARTNER_BLOOD_RELATIVE`), `expectedTreeRevision` conflict — แต่ยังไม่มี UI
- ผู้ใช้เลือกแนวทาง **A (2026-12-25):** ใส่ส่วน “ความสัมพันธ์เริ่มต้น” ในหน้าเพิ่มสมาชิก **แบบบังคับตั้งแต่ตอนสร้าง/เพิ่มสมาชิก** + มีหน้าจัดการความสัมพันธ์ในหน้าโปรไฟล์ด้วย
- ข้อจำกัดสำคัญ: `POST /members` ไม่รับ relationship และไม่มี endpoint สร้างสมาชิก+ความสัมพันธ์แบบ atomic; backend contract/schema ยังไม่เปลี่ยนใน slice นี้ จึงต้อง orchestrate ฝั่ง client อย่างปลอดภัยและไม่สร้างสมาชิกซ้ำเมื่อบาง relation ล้มเหลว
- ข้อมูลส่วนบุคคล: เก็บเฉพาะปี พ.ศ. ของ partner start/end ไม่เก็บวัน/เดือน; roleLabel เป็นข้อความสั้น ≤60 ตัวอักษร

## การตัดสินใจ

1. **ความสัมพันธ์เริ่มต้นแบบบังคับในหน้าเพิ่มสมาชิก (`/families/[familyId]/members/new`):**
   - `loadMemberCreatePageData` ตรวจ `graph.manage` (ไม่ผ่าน → generic 404) และโหลดรายชื่อสมาชิก active ทั้งหมด (id/nickname/alias) เรียงตามชื่อเล่นไทย
   - `InitialRelationshipsSection` แสดงหัวข้อ `ความสัมพันธ์เริ่มต้น (บังคับ)` + แถวเริ่มต้น 1 แถว; เพิ่ม/ลบแถวได้ (แถวสุดท้ายลบไม่ได้ถ้ายังไม่มีการบันทึกสำเร็จ); ทิศทางเทียบกับสมาชิกใหม่: เป็นลูกของ / เป็นพ่อแม่ของ / เป็นคู่สมรสหรือคู่ครองของสมาชิกที่เลือก; subtype ตาม kind; `roleLabel` ไม่บังคับ; ปีเริ่ม/สิ้นสุด partner ใช้ `BuddhistYearPicker` (purpose `partnerStart`/`partnerEnd`, clearable, disabled ระหว่างส่ง)
   - Client validation (`validateInitialRelationships`) ก่อนยิง `POST /members`: ต้องมีอย่างน้อย 1 แถวที่สมบูรณ์เมื่อมีสมาชิกคนอื่นในครอบครัว; ตรวจคู่ซ้ำ/พ่อแม่-ลูกสวนทาง, subtype, roleLabel ≤60, ปี 1–9999 และ ended ≥ started; error แสดง inline + summary + focus ช่องแรก
   - **ข้อยกเว้นสมาชิกคนแรก:** ถ้าครอบครัวยังไม่มีสมาชิก active เลย จะผูกความสัมพันธ์ไม่ได้ — แสดงข้อความอธิบายและข้ามการบังคับเฉพาะกรณีนี้เพื่อไม่ให้สร้างสมาชิกแรกไม่ได้
   - **การบังคับเป็นระดับ UI:** ไม่แก้ contract `POST /members`; ผู้เรียก API ตรงยังสร้างสมาชิกโดยไม่ผูก relation ได้ (documented limitation) — ถ้าต้องการ atomic/server-enforced ต้องเปิด backend contract ใหม่แยก approval
2. **ลำดับการสร้างสมาชิก + ความสัมพันธ์ (`useMemberProfileForm`):**
   - ตรวจ relation ก่อน แล้วจึงเรียก `POST /members` (duplicate nickname 409 flow เดิม: warning + explicit confirm)
   - สำเร็จ → ใช้ `treeRevision` จาก response แล้วส่ง `POST /relationships` ตามลำดับแถวด้วย `expectedTreeRevision` ล่าสุด + fresh K1 `Idempotency-Key` ต่อครั้ง
   - `409 CONFIRM_REQUIRED` → หยุดชั่วคราว แสดง `RelationshipWarningPanel` ของแถวนั้น; ยืนยันแล้วส่งซ้ำแถวเดิมด้วย `confirmWarnings:true` (ไม่ auto-confirm)
   - หลังสร้างสมาชิกแล้วหาก relation ล้มเหลว (validation/state conflict/network): ซ่อนฟิลด์โปรไฟล์ (กันแก้ข้อมูลที่ไม่ถูกบันทึก), แสดง partial-state `สร้างสมาชิกแล้ว แต่ยังบันทึกความสัมพันธ์ไม่ครบ` + รายการที่บันทึกสำเร็จ + แถวที่ค้าง; ปุ่ม `บันทึกความสัมพันธ์ที่เหลือ` ส่งเฉพาะแถวที่ค้างโดย **ไม่สร้างสมาชิกซ้ำ**; มีลิงก์ `ไปที่โปรไฟล์สมาชิก` เป็นทางออก
   - `409 REVISION_CONFLICT` ระหว่างผูก relation → อ่าน `treeRevision` ล่าสุดจาก `GET /tree` (read-only endpoint เดิม), อัปเดต state แล้วแจ้งให้กดบันทึกอีกครั้ง
   - สำเร็จครบทุกแถว → redirect ไปหน้าโปรไฟล์สมาชิกใหม่ + `router.refresh()`; ฟิลด์โปรไฟล์ถูกซ่อนและ submit หลักไม่ทำงานหลังสร้างสมาชิกแล้ว (กัน Enter ในแถว relation ไปเรียก create ซ้ำ)
   - ลบ `treeRevision` ที่ไม่จำเป็นออกจาก create loader หลังพบว่าใช้ response จาก `POST /members` ได้โดยตรง
3. **หน้าจัดการความสัมพันธ์ของโปรไฟล์ (`/families/[familyId]/members/[memberId]/relationships`):**
   - Server Component + `loadMemberRelationshipsPageData`: ตรวจ `graph.manage` (generic 404), โหลดสมาชิกเป้าหมาย, สมาชิก active อื่นเป็นตัวเลือก, relationships active ที่เกี่ยวข้อง, `treeRevision`, และรายการที่ลบภายใน 30 วัน (เฉพาะ Family Owner/Super Admin และทั้งสองฝั่งยัง active) เพื่อกู้คืน
   - ปุ่ม `จัดการความสัมพันธ์` แสดงในส่วน `ครอบครัว` ของหน้าโปรไฟล์เมื่อมี `graph.manage`
   - แสดงความสัมพันธ์เป็นข้อความอ่านง่าย (`from เป็นพ่อแม่ของ to` หรือ `from กับ to`) + subtype/role/ปี; **เพิ่ม** ความสัมพันธ์ผ่าน `RelationshipFormFields`, **แก้ไข** เฉพาะ subtype/roleLabel/ปี partner (ผู้ร่วมความสัมพันธ์คงที่), **ลบ** แบบยืนยันในบรรทัด, **กู้คืน** เฉพาะ Owner/SA
   - ทุก mutation ใช้ API เดิมพร้อม expectedTreeRevision + K1/K2 idempotency; warning ใช้ panel ยืนยันร่วม; `REVISION_CONFLICT` → banner `ข้อมูลผังถูกแก้ไขจากที่อื่น` + คงค่าฟอร์ม + ล็อกฟิลด์/ปุ่ม + ปุ่ม `โหลดข้อมูลล่าสุด` (`router.refresh` ระหว่าง transition) แล้วจึงบันทึกใหม่
   - Local list อัปเดตจาก response ที่สำเร็จทันที; snapshot จาก server props จะมาแทน local เฉพาะเมื่อ `server.treeRevision >= local.treeRevision` — แก้บั๊กที่พบใน browser test: refresh ของ delete (revision เก่ากว่า) มาทับผล restore ใหม่ชั่วคราวทำให้ active count แสดง 2/ deleted section ยังค้าง
   - ข้อผิดพลาด duplicate/cycle ฝั่ง client ตรวจกับ relationships ปัจจุบัน; server ยังเป็นผู้ตัดสินสุดท้าย (รวม cycle ลึก/state conflict)
4. **Shared helpers/components (ไม่เพิ่ม dependency):**
   - `constants/member-relationship-content.ts` รวมข้อความไทยทั้งหมด; `utils/member-relationship-form.ts` เป็น pure helpers (direction/kind, payload builders create/update, validation add/edit/initial, duplicate/cycle local checks, warning/field-error mapping, presentation labels/date, row merge, ID prefixes) + unit tests
   - Components: `relationship-form-fields.tsx`, `relationship-edit-form.tsx`, `relationship-warning-panel.tsx`, `initial-relationships-section.tsx`, `member-relationship-manager.tsx`; hooks: `use-member-relationship-manager.ts`, `use-member-profile-form.ts` (ขยาย)
   - Request utils: `request-create-relationship.ts`, `request-update-relationship.ts`, `request-delete-relationship.ts`, `request-restore-relationship.ts`, `request-family-tree-revision.ts` ผ่าน `sendJsonEnvelope`/`getJsonEnvelope`
   - `BuddhistYearPicker` รองรับ `partnerStart`/`partnerEnd` และ `disabled`; ยังเก็บเฉพาะปี พ.ศ.
   - Server loaders: `load-member-create-page-data.ts`, `load-member-relationships-page-data.ts`; `MemberRelativesSection` รับ `manageHref`
   - A11y: fieldset/legend, label/aria-describedby/aria-invalid, 48px targets, no raw hex, ไม่มี `if (`/`switch (` ใน `.tsx`, ข้อความผิดพลาดเป็นภาษาไทย

## ไฟล์

- ADR/spec/docs: `docs/adr/0067-member-relationship-management-and-mandatory-initial-relationships.md`, `.scratch/member-management-ui/spec.md`, `docs/{STATUS,PROGRESS,coding-conventions,shared-code-registry}.md`, `README.md`
- Pages: `src/app/families/[familyId]/members/[memberId]/relationships/page.tsx`; แก้ `src/app/families/[familyId]/members/new/page.tsx`, `src/app/families/[familyId]/members/[memberId]/page.tsx`
- Feature: `src/features/members/{constants/member-relationship-content.ts,hooks/use-member-relationship-manager.ts,hooks/use-member-profile-form.ts,components/{initial-relationships-section,member-relationship-manager,relationship-edit-form,relationship-form-fields,relationship-warning-panel,member-relatives-section,member-profile-form,buddhist-year-picker}.tsx,utils/{member-relationship-form.ts (+test),buddhist-year.ts (+test),request-create-relationship,request-update-relationship,request-delete-relationship,request-restore-relationship,request-family-tree-revision}.ts,server/{load-member-create-page-data,load-member-relationships-page-data}.ts,types.ts}`
- ไม่แก้: `prisma/schema.prisma`, migrations, API routes, backend services

## หลักฐาน local (2026-12-25)

- `pnpm format:check`, `pnpm lint` (0 warnings/errors), `pnpm typecheck`, `pnpm build` → ผ่าน
- `pnpm test` → **189 passed / 46 skipped** (59 passed / 14 skipped files; +10 vs Slice 1: relationship helper tests 9 + default Buddhist base-year test 1)
- `pnpm test:e2e` → **11 passed** (rerun หลังเพิ่ม UI)
- Browser fixture (dev DB, real API/DB, logged-in fixture Owner/custodian, ไม่มี route mock):
  - Create page 1280 axe 0; มือถือ 390 overflow 0/axe 0; section `ความสัมพันธ์เริ่มต้น (บังคับ)` แสดง
  - กดสร้างโดยยังไม่เลือกสมาชิกที่เกี่ยวข้อง → error `กรุณาเลือกสมาชิกที่เกี่ยวข้อง`; URL คง `/new`; จำนวนสมาชิก 11 ไม่เปลี่ยน (ไม่มี POST member)
  - สร้างด้วย 2 ความสัมพันธ์: (1) สมาชิกใหม่เป็นลูกของ สมปอง ใจดี (biological, role `พ่อทดสอบ`) (2) เป็นคู่สมรสของ สมปอง (married, role `คู่ทดสอบ`, ปี 2510–2550) → `POST /members` 201 (`memberId c...`), relation แรกบันทึกสำเร็จ, relation ที่สอง 409 `CONFIRM_REQUIRED` (`PARTNER_BLOOD_RELATIVE`) → partial state title + saved list + warning แสดง, ฟิลด์โปรไฟล์ถูกซ่อน; กด `ยืนยันและบันทึกต่อ` → redirect หน้าโปรไฟล์สมาชิกจริง (nickname, `birthYearUnknown=true`, `profileRevision=1`)
  - Profile page มีปุ่ม `จัดการความสัมพันธ์`; หน้าจัดการแสดง 2 รายการ; แก้ไข parent → adoptive + role `พ่อผู้เลี้ยงดู` (PATCH 200, meta อัปเดต); แก้ไข partner → partnered + ล้างปีสิ้นสุด (PATCH 200, meta `เริ่ม พ.ศ. 2510` เท่านั้น)
  - Add form validation: required, duplicate pair, reverse parent-child cycle แสดงข้อความถูกต้อง; มือถือ 390 (ฟอร์มเปิด) overflow 0/axe 0
  - Conflict จริง: external `POST /relationships` (K1) เพิ่ม treeRevision เป็น 9 → UI add ส่งด้วย revision เก่า → 409 banner `ข้อมูลผังถูกแก้ไขจากที่อื่น` + input คงอยู่ (`471beeba…`) + input/save disabled → กด `โหลดข้อมูลล่าสุด` → ฟิลด์กลับมาใช้งาน → บันทึกซ้ำ 201 (active 3 รายการ)
  - Delete confirmed → 200, active 2, deleted section แสดง `สมศรี ใจดี เป็นพ่อแม่ของ ...` + `ลบเมื่อ 25 ธ.ค. 2569`; Restore → 200, active **3 ทันที**, deleted section หายไป (ยืนยัน snapshot sync fix)
  - Final manager desktop axe 0; `pageerror` ว่าง
  - Duplicate nickname regression: ชื่อเล่นซ้ำ + relation ครบ → warning `พบชื่อเล่นนี้ในครอบครัวแล้ว` + ปุ่ม `ยืนยันสร้างชื่อเล่นซ้ำ`, URL คง `/new`, สมาชิก 11 ไม่เปลี่ยน
  - Cleanup fixture: ลบ test member/relationships (รวม external pair) คืน `Family.treeRevision=3`, จำนวนสมาชิก 11, relationships active 14, sibling order/generation ที่เกี่ยวข้องถูก prune; เคลียร์ `rateLimit`; append-only audit/deletion ledger rows คงอยู่ตามข้อกำหนด
  - Real media fixture เดิมยังอยู่ (`35d97fab-8765-46e0-b134-c0570be4334a` portrait สมปอง revision 2; pool used 42,930/reserved 0/pending 0)

## ข้อจำกัด / งานถัดไป

- ไม่มี atomic create-member-with-relations: ถ้า relation ล้มเหลวหลังสร้างสมาชิกแล้ว สมาชิกจะอยู่จริงและต้อง retry/เพิ่มต่อที่โปรไฟล์; API-level mandatory relation ยังไม่ถูกบังคับ (ต้องแก้ backend contract แยก)
- ตัวเลือกสมาชิกในฟอร์มโหลดสมาชิก active ทั้งหมดมาใน `<select>` (ยังไม่มี async search/pagination) — อาจต้องปรับเมื่อครอบครัวใหญ่ขึ้น
- แก้ไขความสัมพันธ์เปลี่ยนผู้ร่วมไม่ได้ (ต้องลบแล้วเพิ่มใหม่); restored list แสดงเฉพาะความสัมพันธ์ที่ทั้งสองฝั่งยัง active และภายใน 30 วัน; Editor (ไม่ใช่ Owner/SA) ลบได้แต่กู้คืนไม่ได้ตาม API
- ไม่มี realtime invalidation/optimistic concurrency อัตโนมัติ; conflict ต้องกดโหลดข้อมูลล่าสุดก่อนลองใหม่
- ยังไม่มี automated authenticated e2e สำหรับ create/edit/relationship flows (ใช้ unit + browser fixture); ยังไม่ทำ manual Firefox/Safari/device/200% zoom/LCP, CI `gh` ยังตรวจไม่ได้
- Production/proof migration deploy (`20261225030000_it011_media_input_sha256`) และ HEIC/device proof ยังรอ; งานถัดไป: Member UI Slice 3 (image picker on create, generation override, helpers/custodian, sibling order, member delete/restore), Life Book Memories IT-015, Boards/Realtime, IT-011 Slice 2C consent/cleanup/audience
