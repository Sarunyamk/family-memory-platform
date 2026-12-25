# ADR-0066 — Member Management UI Slice 1: create member and edit profile

วันที่: 2026-12-25
สถานะ: committed 2026-12-25 (`efeeb5d`, `42c4429`, `ee9b38e`) — implemented + local checks; ไม่เปลี่ยน schema/API contract; Slice 2 อยู่ใน [ADR-0067](0067-member-relationship-management-and-mandatory-initial-relationships.md)
เกี่ยวข้อง: [ADR-0050](0050-it008-members-tree-life-book-assumptions.md), [ADR-0057](0057-real-app-shell-members-profile-life-book.md), [ADR-0059](0059-real-family-tree-ui-react-flow-and-root-setter.md), [requirements.md](../requirements.md), [api-action-contract.md](../api-action-contract.md) §5

## บริบท

- Backend IT-008 มี route จริงครบสำหรับ `POST /api/families/{familyId}/members` และ `PATCH /api/families/{familyId}/members/{memberId}` พร้อม validation/schema, duplicate nickname confirm, profile revision conflict (`details.latest`), audit และ idempotency แต่ UI มีเพียงหน้าอ่านรายชื่อ/โปรไฟล์/ผัง ยังไม่มีฟอร์มสร้างหรือแก้โปรไฟล์
- ข้อกำหนด D1/PP-03/PP-06–07/ADR-0015: ชื่อเล่นบังคับ, ปีเกิดต้องระบุ พ.ศ. หรือเลือก “ไม่ทราบปีเกิด” อย่างชัดเจน (ไม่เดา/ไม่ใส่ 0), deathYear ต้องไม่ก่อน birthYear, ไม่เก็บชื่อจริง/นามสกุล/วันเกิดเต็ม, แก้โปรไฟล์ได้เฉพาะ Owner/Custodian/Helper (FO/Editor ไม่ได้สิทธิ์แก้โปรไฟล์จากบทบาท), สร้างสมาชิกต้องมี `graph.manage` (FO/Editor/SA)
- Coding conventions: Server Components First, client leaf เฉพาะฟอร์ม, แยก constants/utils/schema/hook/component, Thai-first, 48px targets, WCAG 2.2 AA, reduced motion, mascot state machine กลาง, ห้าม `if (`/`switch (` ใน `.tsx`

## การตัดสินใจ

1. **ขอบเขต Slice 1 (ไม่แก้ backend/schema/migration):**
   - **สร้างสมาชิก:** หน้า `/families/[familyId]/members/new` (Server Component) + `MemberProfileForm` (client leaf); เข้าได้เมื่อ `family.effectiveCapabilities` มี `graph.manage`; ไม่มีสิทธิ์ → `notFound()` generic; ปุ่ม `เพิ่มสมาชิก` บนหัวหน้ารายชื่อแสดงตาม capability เดียวกัน; สำเร็จแล้ว redirect ไปหน้าโปรไฟล์สมาชิกใหม่
   - **แก้โปรไฟล์:** หน้า `/families/[familyId]/members/[memberId]/edit` + loader ใหม่ `loadMemberEditPageData` (getMember + `resolveProfileEditPermission`; error → notFound; ไม่มีสิทธิ์แก้ → notFound); ปุ่ม `แก้ไขโปรไฟล์` บนหน้าโปรไฟล์แสดงเมื่อ `canEditProfile` (owner/custodian/helper active); สำเร็จแล้ว redirect กลับหน้าโปรไฟล์ + `router.refresh()`
   - **ยังไม่ทำใน Slice 1:** เลือกรูปโปรไฟล์ตอนสร้าง (อัปโหลด/เลือกคลังทำต่อในหน้าโปรไฟล์ได้แล้ว), helper/custodian/relationship/generation/delete/restore UI → slice ถัดไป
2. **ฟอร์มและ validation ฝั่ง client (`member-profile-form-schema.ts` + `member-profile-form.ts`):**
   - ฟิลด์: `nickname` บังคับ ≤80; `alias` ≤120; `birthMode: known|unknown` (radio บังคับเลือก, default `known` แต่ปีว่างจะ validation error ไม่เดาปี); `birthYear` ตัวเลข พ.ศ. 1–9999 เมื่อ known; `deathYear` ว่าง/null หรือตัวเลข 1–9999 และต้องไม่ก่อน birthYear เมื่อ known; `lifeStatus` enum `living|deceased|unknown` default `unknown`; `occupation` ≤120; `hobbies` ≤300; `catchphrase` ≤200; `likes` ≤300; `dislikes` ≤300; `bio` ≤1000
   - ข้อความเสริม trim แล้ว empty → `null` ก่อนส่ง; ปีเกิด unknown ส่ง `{birthYearUnknown:true}` (create) / `{birthYear:null,birthYearUnknown:true}` (update); known ส่ง `birthYear:number` + `birthYearUnknown:false` (create ส่ง `birthYear` อย่างเดียวตาม schema); ข้อความ error ภาษาไทยจาก `member-management-content.ts`
   - `parseYearDigits` รับเฉพาะตัวเลข ASCII; client validation เป็น progressive enhancement — server ยังตรวจ schema/สิทธิ์/revision ซ้ำทุกครั้ง
   - **Year picker:** `birthYear`/`deathYear` ใช้ `BuddhistYearPicker` (ปฏิทินปี พ.ศ. แบบ decade grid 10 ปี + ปุ่มย้อน/ถัดไป 10 ปี + ช่องพิมพ์ปี 1–9999 สำรอง + ปุ่มล้างปีสำหรับ deathYear) ผ่าน `Controller` ของ RHF; เก็บเฉพาะปีเกิด/ปีเสียชีวิตเป็นตัวเลข พ.ศ. ไม่เก็บวัน/เดือน และไม่ใช้ full date picker; decade เริ่มต้นอิงปีปัจจุบัน สำหรับ birth/death, ปีที่เลือกแล้วจะเปิดที่ decade ของปีนั้น; ภายนอกคลิก/Escape ปิด panel; ไม่มี raw hex
   - เพิ่ม shared primitive `TextAreaField` (`src/components/ui/text-area-field.tsx` + `TEXT_AREA_INPUT_CLASSES`) สำหรับฟิลด์ข้อความยาว พร้อม label/hint/error/aria-describedby
3. **สร้างสมาชิก (`POST /api/families/{familyId}/members`, K1 `Idempotency-Key`):**
   - payload จาก `buildCreateMemberPayload(values, confirmDuplicateNickname)`; ไม่ส่ง `portraitMediaId/cardImageMediaId` ใน slice นี้
   - 409 `DUPLICATE_NICKNAME_CONFIRM_REQUIRED` → แสดง warning panel (`พบชื่อเล่นนี้ในครอบครัวแล้ว` + คำอธิบาย) คงค่าฟอร์มทั้งหมด, mascot `searching`; ปุ่ม `ยืนยันสร้างชื่อเล่นซ้ำ` ส่งซ้ำด้วย `confirmDuplicateNickname:true` (ไม่ auto confirm/merge); ถ้าแก้ชื่อเล่น warning ถูกล้าง
   - server fieldErrors (`BEFORE_BIRTH_YEAR`, birth codes, nickname, length) map เป็นข้อความไทยต่อช่อง; error อื่นแสดง summary `role="alert"` ใต้หัวข้อ
4. **แก้โปรไฟล์ (`PATCH /api/families/{familyId}/members/{memberId}`, K1 `Idempotency-Key`):**
   - ส่งทุกฟิลด์ที่แก้ได้ + `expectedProfileRevision` (initial จาก server profileRevision; เก็บเป็น React state); ปุ่มบันทึก disabled จนฟอร์ม dirty และ disabled ระหว่าง conflict
   - 409 `REVISION_CONFLICT`: parse `error.details.latest` ผ่าน `readConflictLatestMember` (shape check), แสดง banner `ข้อมูลโปรไฟล์ถูกแก้ไขจากที่อื่น` + ตารางสรุปค่าล่าสุดทุกฟิลด์ (buildLatestMemberSummary), **คงค่าที่ผู้ใช้กรอกไว้**, ปิดปุ่มบันทึกหลัก, mascot `error`; ผู้ใช้เลือกเอง:
     - `ใช้ค่าล่าสุดจากเซิร์ฟเวอร์` → reset ฟอร์มเป็นค่าล่าสุด + อัปเดต expected revision + ล้าง conflict/error
     - `บันทึกทับด้วยค่าของฉัน` → resubmit ค่าปัจจุบันพร้อม expected revision ล่าสุด (ยังตรวจสิทธิ์/revision ใหม่; ถ้ามีคนแก้ซ้ำจะ conflict ใหม่ ไม่มี force overwrite)
   - สำเร็จ → redirect หน้าโปรไฟล์; server ตัดสิน changedFields/no-op เอง
   - ไม่มี optimistic update; ไม่ autosave draft (ยังไม่ทำใน slice นี้)
5. **UX/A11y/Motion:**
   - หน้า Server Component + client form เดียว; ฟอร์มแบ่ง 2 fieldset (`ข้อมูลหลัก`, `เรื่องราวและตัวตน`) ตาม content; radio ปีเกิด/unknown ใช้ label 48px; ทุกช่องมี label, hint/error `aria-describedby`, `aria-invalid`; ปุ่ม 48px
   - `AtteeMascot` ใช้ state กลาง: `idle` → `saving` ระหว่างส่ง → `success` เมื่อสำเร็จ → `error` เมื่อ conflict/error → `searching` เมื่อพบชื่อเล่นซ้ำ; reduced motion handled by mascot เดิม
   - ใช้ `useWatch` แทน `watch()` ของ react-hook-form เพื่อไม่ให้ React Compiler lint warning; เก็บ expectedRevision ใน state (ไม่ใช้ ref) หลีกเลี่ยง react-hooks/refs
6. **Shared helpers:** `requestCreateMember` / `requestUpdateMemberProfile` ใช้ `sendJsonEnvelope` (K1, same-origin, frozen envelope) — ไม่มี dependency ใหม่

## ไฟล์

- Pages: `src/app/families/[familyId]/members/new/page.tsx`, `src/app/families/[familyId]/members/[memberId]/edit/page.tsx`; modified `src/app/families/[familyId]/members/page.tsx`, `src/app/families/[familyId]/members/[memberId]/page.tsx`
- Shared UI: `src/components/ui/text-area-field.tsx`, `src/lib/constants/ui/text-area-field.ts`
- Year picker: `src/features/members/components/buddhist-year-picker.tsx`, `src/features/members/utils/buddhist-year.ts` (+test), `src/features/members/hooks/use-outside-click-dismiss.ts`
- Members feature: `constants/member-management-content.ts`, `schemas/member-profile-form-schema.ts` (+test), `utils/member-profile-form.ts` (+test), `utils/read-conflict-latest-member.ts` (+test), `utils/request-create-member.ts`, `utils/request-update-member-profile.ts`, `hooks/use-member-profile-form.ts`, `components/member-profile-form.tsx`, `server/load-member-edit-page-data.ts`
- Docs: ADR-0066, `.scratch/member-management-ui/spec.md`, STATUS/PROGRESS/README/coding-conventions/shared-code-registry

## หลักฐาน local (2026-12-25)

- `pnpm format:check`, `pnpm lint` (0 warnings/errors), `pnpm typecheck`, `pnpm build` → ผ่าน
- `pnpm test` → **179 passed / 46 skipped** (57 passed / 14 skipped files; +13 unit tests: schema 4, form helpers 5, conflict parser 2, Buddhist year helpers 2)
- `pnpm test:e2e` → **11 passed** (rerun หลังเพิ่ม UI)
- Full-stack browser fixture (dev DB, logged-in FO/custodian fixture, real API/DB, ไม่มี route mock):
  - Members list: ปุ่ม `เพิ่มสมาชิก` แสดงสำหรับ FO ที่มี `graph.manage`
  - Create page `/new`: heading/ฟอร์ม/mascot `idle`; มือถือ 390 overflow 0/axe 0 (screenshot ตรวจด้วยตา); empty submit แสดง error ชื่อเล่น + ปีเกิด; toggle `ไม่ทราบปีเกิด` ซ่อน input ปีเกิด + แสดง note; deathYear 2500 ก่อน birthYear 2512 ถูก reject ฝั่ง client; กรอกครบ (alias/อาชีพ/งานอดิเรก/คำพูด/ชอบ/ไม่ชอบ/ประวัติ) → POST 201 สร้างสมาชิกจริง `profileRevision:1`, redirect หน้าโปรไฟล์ แสดง alias/ข้อมูลครบ, มีปุ่ม `แก้ไขโปรไฟล์`
  - Duplicate nickname confirm: สร้างชื่อเล่นซ้ำ → warning `พบชื่อเล่นนี้ในครอบครัวแล้ว`, mascot `searching`; กด `ยืนยันสร้างชื่อเล่นซ้ำ` → สร้างสมาชิกซ้ำสำเร็จ (id ใหม่, birthYear ต่าง) — ลบทั้งสอง test members หลังตรวจ
  - Edit page: prefill ครบ, ปุ่มบันทึก disabled เมื่อยังไม่แก้; แก้ alias/occupation/birthYear/deathYear/lifeStatus → PATCH 200 `profileRevision:2`, หน้าโปรไฟล์แสดง `ฉายา: ฉายาใหม่`; axe 0/overflow 0
  - Conflict: อีกแท็บ PATCH จริง (expected 2→revision 3) ระหว่างฟอร์มเปิด → UI 409 แสดง banner, คงช่อง `ค่าที่ผู้ใช้กรอก`, แสดง `ค่าจากอีกแท็บ`, ปุ่มบันทึก disabled, mascot `error`; กด `ใช้ค่าล่าสุดจากเซิร์ฟเวอร์` → alias เปลี่ยนเป็น `ค่าจากอีกแท็บ`, banner หาย, ปุ่ม disabled; แก้แล้วบันทึก → `profileRevision:4`
  - Conflict overwrite: อีกแท็บ PATCH revision 4→5; UI 409; กด `บันทึกทับด้วยค่าของฉัน` → PATCH ด้วย revision 5 สำเร็จ `profileRevision:6`, alias เป็นค่าผู้ใช้
  - Year picker (BuddhistYearPicker): เปิด panel แสดงช่วง `พ.ศ. 2520 – 2529` 10 ปุ่ม, next decade → `2530–2539`, prev กลับ, เลือก 2525 → trigger แสดง `พ.ศ. 2525` panel ปิด; manual invalid `0` แสดง error ใน panel; manual `2480` + Enter เลือกสำเร็จ; death picker เลือก 2555 แล้ว `ล้างค่าปีนี้` → `ยังไม่ได้เลือกปี`; มือถือ 390 panel เปิดอยู่ overflow 0/axe 0; สร้างสมาชิกผ่าน picker (2524) → birthYear 2524 ถูกบันทึกจริง (test member ถูกลบ + treeRevision 4→3 หลังตรวจ)
  - ไม่มี page error; console มีเฉพาะ 409 ที่คาดหวัง; request ที่ abort มาจากการเปลี่ยนหน้าหลัง redirect; หลังตรวจลบ test members 2 รายการ + คืน `Family.treeRevision` 5→3 + เคลียร์ rateLimit (fixture กลับ 11 สมาชิก)
- หมายเหตุ: หน้าโปรไฟล์มี entrance animation ทำให้ axe ที่รันทันทีระหว่าง opacity ต่ำอาจเห็น contrast ชั่วคราว; รอ settle แล้ว axe 0 (Existing behavior ไม่ได้แก้ใน slice นี้)

## ข้อจำกัด / Planned

- **ยังไม่ทำ:** ฟอร์มเลือก/อัปโหลดรูปตอนสร้าง (อัปโหลด/เลือกจากคลังในหน้าโปรไฟล์ใช้ได้แล้ว), relationship/sibling/รุ่น/helper/custodian/delete/restore UI
- **Permission:** หน้า edit accessible เฉพาะ Owner/Custodian/Helper; FO/Editor แก้โปรไฟล์คนอื่นไม่ได้ (ตาม ADR-0016) — create ต้องมี `graph.manage`
- **Unsaved changes:** ยังไม่มี beforeunload warning หรือ draft autosave
- **Tests:** ยังไม่มี automated e2e สำหรับ authenticated member create/edit (ใช้ browser fixture + unit tests); manual a11y/device/Firefox/Safari/LCP ยังไม่ทำ; CI ผ่าน `gh` ยังตรวจไม่ได้
- Production/proof DB migration ไม่มีการเปลี่ยนแปลงใน slice นี้ (migration ก่อนหน้า `20261225030000_it011_media_input_sha256` ยังรอ deploy)
- งานถัดไป: Relationship management UI + generation/helpers/custodian/delete/restore, Life Book Memories IT-015, Boards/Realtime
