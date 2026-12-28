# ADR-0132 — Member Life Book color (`lifeBookColor`) + automatic readable text tone

วันที่: 2026-12-28
สถานะ: implemented + committed 2026-12-28 (code `98971ab`; shelf/book `e087461`, ADR-0131); migration applied dev DB `foundation_dev` เท่านั้น (production/proof ยังไม่ deploy)
เกี่ยวข้อง: [ADR-0128](0128-motion-priority-and-living-tree-plan.md), [ADR-0131](0131-motion-life-book-shelf-and-fullscreen-book.md), [work-plan.md](../work-plan.md) 1C.1, [motion-requirements.md](../motion-requirements.md) §15.10 M6.8

## บริบท / คำสั่งผู้ใช้

- ผู้ใช้ขอให้เลือก **สีหนังสือ Life Book** ได้ตอนสร้าง/แก้ไขสมาชิก; ถ้าไม่เลือกให้ใช้สีอัตโนมัติจาก palette เดิมของชั้นหนังสือ
- ถามว่ารหัสสีควรเป็นแบบใด (hex/rgb) → ตกลง **`#RRGGBB` (hex 6 หลัก)**; รองรับ native `<input type="color">` + ช่องพิมพ์รหัสสี + preview
- สีที่เลือกต้องแสดงบน **สันหนังสือ/ปกบนชั้นหนังสือ** และ **ปกหนังสือใน overlay**
- ถามว่ามีฟังก์ชันคำนวณความอ่อน/เข้มของสีหรือไม่ → ต้องมี: **พื้นสีอ่อน → ตัวอักษรโทนเข้ม, พื้นสีเข้ม → ตัวอักษรโทนอ่อน** โดยอัตโนมัติ

## การตัดสินใจ

- **Schema:** `Member.lifeBookColor String?` (nullable; ไม่มีค่า = ใช้ palette อัตโนมัติ) — migration `prisma/migrations/20261228010000_it008_member_life_book_color/migration.sql` (`ALTER TABLE "member" ADD COLUMN "lifeBookColor" TEXT;`), applied dev DB `foundation_dev`; existing members ทั้งหมดได้ `null`
- **Validation/normalization:**
  - Domain helper `src/domain/members/life-book-color.ts`: `isValidLifeBookColorInput` / `normalizeLifeBookColor` — รับ `#RRGGBB` หรือ `RRGGBB` (trim, case-insensitive) แล้ว normalize เป็น lowercase `#rrggbb`; ปฏิเสธ `#abc`, `rgb(...)`, ชื่อสี, ตัวอักษรอื่น; `memberLifeBookColorSchema` ใน `src/domain/schemas/member.ts` ใช้กับ create/update API (422 field error `lifeBookColor` เมื่อผิด), `null`/ไม่ส่ง = ล้าง/auto; `memberLifeBookColorSchema` ทำงานกับ `memberCreate`/`memberUpdate` idempotency payload ตามเดิม
  - Form: `MemberProfileFormValues.lifeBookColor: string` (empty = auto), `memberProfileFormSchema` ตรวจ empty หรือ hex 6 หลัก (`validation.lifeBookColorInvalid`), payload แปลง `null` เมื่อว่าง/auto (`normalizeLifeBookColor`); error field `lifeBookColor` map เป็นข้อความไทย; conflict latest shape ตรวจ `lifeBookColor` เป็น `string|null`; conflict summary เพิ่ม “สีหนังสือ Life Book ล่าสุด”
- **Server/API:** `createMember` บันทึก `lifeBookColor: input.lifeBookColor ?? null`; `updateMemberProfile` รองรับ patch/null และนับเป็น changed field (profileRevision bump/audit fields ตามเดิม); `projectMemberProfile`/`MemberProfileView` ส่ง `lifeBookColor`; `loadLifeBookShelfPageData` ส่งเข้า `LifeBookShelfBook.lifeBookColor`
- **UI ฟอร์มสมาชิก (`MemberLifeBookColorField`):** อยู่ใน `MemberProfileForm` ทั้ง create/edit (section “สีหนังสือ Life Book”) ประกอบด้วย
  - native `<input type="color">` (sync กับ hex; แสดง default picker color เมื่อ auto)
  - ช่อง hex (`maxlength=7`, placeholder `#RRGGBB`, uppercase display, error message)
  - ปุ่ม “ใช้สีอัตโนมัติ” (clear → `""` → payload `null`)
  - preview ปกหนังสือ mini + ข้อความอธิบาย tone ที่ระบบเลือก (“พื้นสีอ่อน → ตัวอักษรโทนเข้ม” / “พื้นสีเข้ม → ตัวอักษรโทนอ่อน” / auto note)
- **Auto text tone (luminance):**
  - `relativeLuminanceForLifeBookColor` คำนวณ WCAG relative luminance (sRGB channel linearization + `0.2126R + 0.7152G + 0.0722B`)
  - `resolveLifeBookTextTone` คำนวณ contrast ratio ของพื้นสีกับ `--or-ink` (`#223a30`, dark text) และ `--or-paper` (`#f7f3e9`, light text) แล้วเลือกฝั่งที่ contrast สูงกว่า → คืน `"dark"` (ตัวอักษรโทนเข้มบนพื้นอ่อน) หรือ `"light"` (ตัวอักษรโทนอ่อนบนพื้นเข้ม); invalid color → `null` (fallback palette)
  - CSS/inline: shelf slot/overlay cover front ได้ `data-book-custom="true"` + `data-book-ink="dark"|"light"` + inline `--book-custom: #rrggbb`; CSS ใช้ `color-mix` สร้าง gradient ปกจาก `--book-custom` และตั้ง `--book-c3`/`--cover-ink` เป็น `var(--or-ink)` หรือ `var(--or-paper)` ตาม tone; ไม่มี raw hex ใน `src/app`, `src/components`, `src/features` (`globals.test.ts` ผ่าน)
  - เมื่อ auto/`null`: shelf ใช้ palette class เดิม (`our-shelf-palette-1..6`), overlay ใช้ปก gradient เดิม, preview แสดง auto state
- **ไม่แตะ:** สิทธิ์การแก้โปรไฟล์ (owner/custodian/helper/graph manager) และ validation เดิม; Life Book content/ordering unchanged

## หลักฐาน

- Unit: `src/domain/members/life-book-color.test.ts` (normalize/validate/luminance/tone: `#ffffff`→dark, `#f0e4cc`→dark, `#000000`/`#223a30`/`#8c4b3b`→light, invalid→null), `src/domain/schemas/members-tree.test.ts` (create/update transform + reject `rgb()`/`#abc`), `src/features/members/utils/life-book-color.test.ts` (preview/style/attributes/fallback), `member-profile-form.test.ts` (payload create/update, form values, summary, field error), form schema test; รวม unit **341 passed / 47 skipped** (110/14 files)
- Checks: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test`, `pnpm build` ผ่าน
- Targeted browser smoke `smoke-m6-8-shelf-v2.mjs` (prod build + dev DB):
  - `/members/new` แสดง native color picker + hex input + preview (auto); `/members/[minkId]/edit` แสดง preview `data-custom=false`
  - พิมพ์ `#F0E4CC` → `data-custom=true`, `data-tone=dark`, ข้อความ “โทนเข้ม”; `#223A30` → `data-tone=light`, “โทนอ่อน”; native picker `#c98d2e` → hex field sync, tone dark; `#abc` → error ใต้ช่อง hex (ไม่ redirect/ไม่ save)
  - บันทึก `#223A30` (ต้องเลือก birth month ของ legacy fixture ชั่วคราว) → DB `#223a30` → shelf slot `data-book-custom=true`, `data-book-ink=light`, computed `--book-custom=#223a30`; overlay cover front `data-book-custom=true`, `data-book-ink=light`, computed color `rgb(247, 243, 233)`; screenshot `v2-shelf-colored.png`, `v2-book-colored.png` ตรวจแล้ว
  - API create (จาก page session) `POST /api/families/[familyId]/members` ด้วย `lifeBookColor: "F0E4CC"` → 201 + `lifeBookColor: "#f0e4cc"` (temp member ถูกลบ cleanup)
  - กด “ใช้สีอัตโนมัติ” → hex ว่าง/preview auto → save → DB null → shelf `data-book-custom=false`; restore fixture `mink` (`lifeBookColor=null`, `birthMonth=null`, `profileRevision=1`)
- **ยังไม่ได้ทดสอบ:** full integration/DB suite (ไม่รันตามกฎ lightweight), production/proof migration deploy, real-device/Firefox/Safari/200% zoom, manual screen-reader; visual review ของสีพื้นหลัง/contrast กับสีสุดขั้วอื่น ๆ นอกเหนือจาก test cases (มี unit luminance/contrast ครอบ)

## ข้อจำกัด / ต่อไป

- committed/pushed 2026-12-28 (code `98971ab`); migration apply แล้วเฉพาะ dev DB
- การแก้สีทำผ่านหน้าเพิ่ม/แก้ไขโปรไฟล์สมาชิกเท่านั้น (ไม่มีปุ่มแก้สีจากหน้า Shelf/Overlay โดยตรง — ตามที่ตกลง)
- Tailwind/CSS tokens ยังคงเป็นแหล่งสีหลัก; ค่า custom เก็บเป็น hex 6 หลักเท่านั้น (ไม่รองรับ rgb()/alpha ใน v1)
