# ADR-0130 — Member birth month required, birth day optional + birthday trigger rules (แทนข้อจำกัดเดิม “เก็บเฉพาะปี พ.ศ.”)

วันที่: 2026-12-28
สถานะ: accepted + **implemented + committed 2026-12-28 (work-plan 1C.0; code `d813b47`, docs `09e9c05`)**; migration applied dev DB `foundation_dev`; production/proof migrations ยังไม่ deploy
เกี่ยวข้อง: [ADR-0002](0002-member-profile-and-generation-year-be.md), [ADR-0015](0015-required-member-birth-year.md), [ADR-0046](0046-v1-freeze-and-phase0-gate.md), [ADR-0128](0128-motion-priority-and-living-tree-plan.md), [motion-requirements.md](../motion-requirements.md) §11/§12/§15.6/§15.10, [open-questions](../open-questions.md) (OPEN-04 resolved), [requirements](../requirements.md)

## บริบท / คำสั่งผู้ใช้ 2026-12-28

- เดิม Member เก็บเฉพาะ **ปีเกิด พ.ศ.** (`birthYear`) หรือเลือก “ไม่ทราบปีเกิด” (`birthYearUnknown`) — ไม่เก็บวัน/เดือนเกิด (ADR-0002/ADR-0015, `.scratch/product-docs/map.md`)
- ก่อนหน้านี้มีข้อเสนอจะเพิ่มวัน/เดือนเกิดแบบไม่บังคับ (OPEN-04) เพื่อปลดล็อก birthday trigger/Easter egg
- ผู้ใช้ตัดสินใหม่ 2026-12-28: **บังคับเดือนเกิดกับปีเกิด, วันที่ไม่บังคับ** — ถ้ามีเฉพาะเดือนกับปี ให้ใช้ช่วงเดือนเกิดเป็นเงื่อนไขแจ้งเตือน/อีสเตอร์เอก; ถ้ามีวันด้วยให้แจ้งตรงวัน
- ต้องไม่ขัดหลัก privacy/visibility ของ Member profile และต้องรองรับข้อมูลเดิมที่มีเฉพาะปี

## การตัดสินใจ

1. **ฟิลด์ข้อมูล Member (เพิ่มจากเดิม):**
   - คง `birthYear: Int?` (ปี พ.ศ.) + `birthYearUnknown: Boolean` (default `false`) ตาม ADR-0015
   - เพิ่ม `birthMonth: Int?` (1–12) และ `birthDay: Int?` (1–31, optional)
2. **Validation (create/update profile):**
   - ถ้า `birthYearUnknown = true` → `birthYear`, `birthMonth`, `birthDay` ต้องเป็น `null` ทั้งหมด
   - ถ้า `birthYearUnknown = false` → `birthYear` บังคับ (ช่วงปีเดิมตาม ADR-0015) และ **`birthMonth` บังคับ 1–12**
   - `birthDay` ไม่บังคับ; ถ้าระบุ ต้องเป็นวันที่ถูกต้องของเดือนนั้น (คำนวณปี ค.ศ. = พ.ศ. − 543; วันที่ 29 ก.พ. อนุญาตเฉพาะปีอธิกสุรทิน)
   - ข้อความ validation ภาษาไทย-first แยก field (`birthMonth`, `birthDay`) และส่ง error path ให้ตรง
3. **ข้อมูลเดิม (legacy backfill):**
   - แถวเดิมที่มี `birthYear` แต่ `birthMonth = null` ยังอ่าน/แสดงได้ (แสดงเฉพาะปี/“ไม่ระบุเดือน”) — ห้ามเดาเดือนให้เอง
   - เมื่อแก้ไขโปรไฟล์/บันทึกครั้งถัดไป ต้องกรอก `birthMonth` (หรือเปลี่ยนเป็น “ไม่ทราบปีเกิด”) ก่อนบันทึก; UI ต้องมีข้อความบอกเหตุผลและค่าเริ่มต้นไม่แอบเดา
   - migration เพิ่มคอลัมน์ nullable ทั้งสอง + backfill `null`; ไม่มี migration ที่สร้างข้อมูลเท็จ
4. **Birthday trigger / แจ้งเตือน/Easter egg (ใช้กับ M6.3–M6.4 และ mascot `birthday`):**
   - อ้างอิงเวลา **Asia/Bangkok** ตามนโยบาย timezone ของระบบ (family timezone default)
   - **มี `birthDay`:** ตรงกับวันและเดือนเกิดเท่านั้น (เช่น 15 มี.ค. → 15 มี.ค. ทุกปี)
   - **ไม่มี `birthDay` (มีแค่เดือน+ปี):** eligible ตลอดเดือนเกิด (เข้าเดือนเกิดแล้วแจ้ง/แสดงได้)
   - ใช้กับสมาชิก `lifeStatus = living` (หรือ `unknown` ที่ยังไม่ระบุเสียชีวิต) — `deceased` ไม่ใช้ birthday celebration/แจ้งเตือนวันเกิด; ถ้าต้องการ remembrance สำหรับผู้ล่วงลับให้แยกเป็น motion อีกแบบใน M6.4 (ไม่ใช่ celebration)
   - ไม่บังคับ/ไม่บล็อกการอ่าน, ไม่ autoplay เสียง, ไม่สร้าง queue สะสม, แสดงซ้ำไม่ถี่ (ครั้งแรกต่อวันต่อ member ต่อ surface), reduced motion = ข้อความ/สถานะ static, และไม่แสดงผลก่อนยืนยันข้อมูลจริงถ้าเป็น action
   - การแจ้งเตือน/Easter egg เห็นเฉพาะผู้ใช้ที่มีสิทธิ์เห็น Member profile นั้นภายใน Family เดียวกัน (ไม่มีการแจ้งเตือนภายนอก/อีเมล/LINE ใน v1)
5. **ขอบเขตที่ได้รับผลกระทบตอน implement (ยังไม่ทำในรอบเอกสารนี้):**
   - Prisma schema + migration (`Member.birthMonth`, `Member.birthDay`) และ seed/fixture
   - Zod form schema/server validation/API DTO (`Member` create/update/read/export) + error codes/messages
   - Member create/edit/profile display + media-independent UI; `member-profile-form-schema.test.ts` และเทสต์ server ที่เกี่ยวข้อง
   - export (IT-017) และ privacy/export contract ต้องมีฟิลด์ใหม่ตามกฎเดิม; audit ไม่เพิ่มเหตุการณ์ใหม่เว้นแต่นโยบาย audit กำหนด
   - เอกสาร API/field/enums (ฉบับ frozen) ถูก **supersede โดย ADR นี้** เฉพาะส่วนฟิลด์วัน/เดือนเกิดของ Member — ไม่แก้ย้อนหลังเอกสารประวัติ; บันทึกใน ADR/spec รอบ implement
6. **OPEN-04 resolved:** คำถาม “จะเก็บวัน/เดือนเกิดหรือไม่” ปิดแล้วตามข้อ 1–4

## ผลกระทบต่อแผน

- เป็น **increment แรกก่อน M6.1–M6.4/Boards** (work-plan ขั้น 1C) เพื่อให้ Member model/API/UI นิ่งก่อนงาน Living Tree/Easter eggs/Boards member_tag
- งาน motion ที่ต้องใช้ birthday data: M6.3 (ลูกโป่ง/confetti Profile, mascot `birthday`) และ M6.4 (birthday trigger) ปลดล็อก dependency เดิม OPEN-04 (resolved แล้ว)
- ไม่ลดทอนสิทธิ์/privacy/consent เดิม; ข้อมูลวัน/เดือนเกิดเป็นข้อมูลโปรไฟล์ที่เห็นตามสิทธิ์ Member profile เดิม

## การ implement (2026-12-28 — 1C.0 committed `d813b47`/`09e9c05`, ADR-0130)

- **Schema/migration:** `prisma/schema.prisma` Member เพิ่ม `birthMonth Int?`, `birthDay Int?`; migration `20261228000000_it008_member_birth_month_day` (nullable columns; legacy คง null); apply dev DB `foundation_dev` ผ่านแล้ว
- **Domain rules:** `src/domain/members/birth-date.ts` — `resolveMemberBirthDateState` (unknown→month/day null; known→month required 1–12, day optional valid per month/Gregorian leap year จาก พ.ศ.-543), `formatMemberBirthDate`, `resolveBirthdayTriggerOnDate` (ADR-0130 exact-day vs birth-month; living/unknown; deceased excluded)
- **API validation/service:** `src/domain/schemas/member.ts` (create requiring birthMonth when known; reject month/day with birthYearUnknown; validate day; update allows partial + service validates combined state), `src/server/members/members.ts` (create/update use resolver + persist fields; legacy save ต้องกรอกเดือนหรือเลือกไม่ทราบปีเกิด), `member-projection.ts` + member API views return `birthMonth`/`birthDay`
- **UI:** `MemberProfileForm` + `member-management-content.ts` + `member-profile-form-schema.ts` + `use-member-profile-form.ts` — ช่องเดือนเกิด (บังคับ, select 1–12 เดือนไทย) + วันที่เกิด (ไม่บังคับ, ตัวเลือกวันตามเดือน/ปี), validation ไทย, payload/create/update ส่งฟิลด์ใหม่; profile/list card facts ใช้ `formatMemberBirthDate` (เช่น “25 ธันวาคม พ.ศ. 2537”, legacy แสดง “พ.ศ. 2537”, unknown “ไม่ทราบปีเกิด”)
- **Tests:** `birth-date.test.ts` (leap/validity/format/trigger), `members-tree.test.ts` (API schema), `member-profile-form-schema.test.ts`, `member-profile-form.test.ts`, `member-card-view.test.ts`, `member-image-view.test.ts`, `read-conflict-latest-member.test.ts`; unit **330 passed / 47 skipped** (107 passed / 14 skipped files)
- **Checks:** `pnpm format:check` ✅, `pnpm lint` (0 warnings) ✅, `pnpm typecheck` ✅, `pnpm test` ✅, `pnpm build` ✅; targeted browser smoke `smoke-birth-date-20261228.mjs` (dev DB + production build; fixture member `mink`): edit legacy member เดือนว่าง → validation “กรุณาเลือกเดือนเกิดเมื่อระบุปีเกิด” → เลือก ธ.ค. + วันที่ 25 → บันทึกสำเร็จ → profile แสดง “25 ธันวาคม พ.ศ. 2537” → API คืน birthMonth 12/birthDay 25 → restore fixture กลับค่าเดิม; no page errors
- **ยังไม่ได้รัน:** integration DB suite (it008 integration ถูกปรับ helper ให้ส่ง birthMonth แล้ว แต่ไม่ได้รัน full), production/proof migration deploy, device/a11y full smoke

## หลักฐาน

- ดูหลักฐาน implementation ด้านบน (unit + targeted browser smoke; committed `d813b47`/`09e9c05`; ยังไม่ deploy production)
