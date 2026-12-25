# ADR-0069 — Member create profile image picker (existing Family media library reuse)

วันที่: 2026-12-25
สถานะ: committed 2026-12-25 (`9d4c7a2`) — implemented + local checks; ไม่เปลี่ยน schema/API contract
เกี่ยวข้อง: [ADR-0066](0066-member-management-ui-create-and-edit-profile.md), [ADR-0067](0067-member-relationship-management-and-mandatory-initial-relationships.md), [ADR-0068](0068-relationship-child-of-couple-option.md), [ADR-0063](0063-it011-slice2a-media-library-reuse-metadata-hide.md), [ADR-0064](0064-it011-slice2b-duplicate-detection-and-choice.md), [ADR-0050](0050-it008-members-tree-life-book-assumptions.md)

## บริบท

- Member Management UI Slice 1–2 ทำ create/edit profile, mandatory initial relationships, profile relationship manager และ child-of-couple option สำเร็จแล้ว (committed `efeeb5d`, `42c4429`, `ee9b38e`, `1c139a4`, `1db6c0f`, `d20eace`)
- หน้า `/families/[familyId]/members/new` ยังไม่มีส่วนเลือกรูปโปรไฟล์ ทำให้สมาชิกใหม่ไม่มีรูปจนกว่าจะกลับมาอัปโหลดที่หน้าโปรไฟล์
- Backend IT-008 `POST /api/families/{familyId}/members` รองรับ `portraitMediaId` / `cardImageMediaId` อยู่แล้ว: `assertProfileMediaEligible` ตรวจภาพ profile พร้อมใช้/มองเห็นได้/ไม่ถูกซ่อน/ไม่ติด consentHold และสร้าง `MediaReference` ให้ตอนสร้างสมาชิก; `createMember` audit บันทึก `hasPortrait`/`hasCardImage`
- การอัปโหลดรูปใหม่ (`POST .../members/{memberId}/media-uploads`) ต้องมีสมาชิกอยู่ก่อน (contextId = memberId + profile edit permission) จึงยังไม่ทำ upload ในหน้า create; รอบนี้ทำ **เลือกภาพเดิมจากคลังสื่อที่มองเห็นได้ของครอบครัว** (reuse โดยไม่คัดลอกไฟล์) และอัปโหลด/เปลี่ยน/ลบต่อได้ที่หน้าโปรไฟล์

## การตัดสินใจ

1. **Create page image fields (`MemberCreateImageFields`):**
   - fieldset `รูปโปรไฟล์ (ไม่บังคับ)` ภายในฟอร์มสร้างสมาชิก (เฉพาะ create mode ก่อน member ถูกสร้าง; ซ่อนเมื่อ partial relation state)
   - 2 ช่อง: `รูปโปรไฟล์` (portrait) และ `รูปการ์ดสมาชิก` (cardImage) โดยใช้ label/description เดิมจาก `MEMBER_IMAGE_CONTENT`; แต่ละช่องมี `role="group"` + `aria-label`, ตัวอย่างภาพ signed URL ผ่าน `MediaImage variant="preview"` พร้อม placeholder, สถานะ `ยังไม่ได้เลือกรูป` / `เลือกรูปแล้ว`
   - ปุ่ม `เลือกรูปจากคลัง` / `เปลี่ยนรูปจากคลัง` เปิด `MediaLibraryPicker` เดิม inline ภายในช่อง (visible library, search, load more, error states เดิม); เลือกแล้วผูก mediaId ใน state และปิด picker; ปุ่ม `ล้างรูป` ล้างค่าช่องนั้น
   - ไม่อัปโหลดไฟล์ใหม่ตอนสร้าง (ต้องมี memberId)；มีข้อความอธิบายให้อัปโหลดภายหลังที่หน้าโปรไฟล์
2. **State/payload (ไม่แตะ RHF text schema):**
   - `useMemberProfileForm` เก็บ `createMediaIds: Record<MemberImageKind, string | null>` (`portrait`, `cardImage`) และ `setCreateMediaId(kind, mediaId)` แยกจากค่าฟอร์ม RHF; เลือก/ล้างแล้วล้าง `submitError`
   - `buildCreateMemberPayload(values, confirmDuplicateNickname = false, media: MemberCreateMediaInput = {})` เพิ่ม `portraitMediaId` / `cardImageMediaId` เฉพาะเมื่อมีค่า (null/ไม่ส่ง = ไม่ใส่ field เหมือนเดิม); duplicate nickname confirm ใช้ media IDs ชุดเดิม
   - `buildUpdateMemberProfilePayload` ไม่เปลี่ยน (การแก้รูปยังใช้ `MemberImageManager` เดิม)
3. **Error handling:** field errors จาก server (`mediaId`, `portraitMediaId`, `cardImageMediaId`) แสดงข้อความไทย `createImages.invalidSelectionMessage`; error อื่น เช่น consentHold/not found ใช้ข้อความ API เดิม; ค่าที่เลือกคงอยู่ให้เลือก/ล้างใหม่ได้; `<fieldset>` ถูก disabled ระหว่างส่งฟอร์ม
4. **Shared/a11y:** ใช้ `MediaLibraryPicker`, `MediaImage`, `Button`, `Card` เดิม; 48px targets; ไม่มี raw hex; ไม่มี `if (`/`switch (` ใน `.tsx`; รองรับมือถือ 390 โดย picker overflow 0/axe 0
5. **ไม่แก้ backend/schema/route/dependency:** reuse API/contract เดิมทั้งหมด; backend ยังเป็นผู้ตรวจสิทธิ์/สถานะภาพ/hidden/consentHold ซ้ำตอนสร้างสมาชิก

## ไฟล์ (working tree เพิ่มจาก `d20eace`)

- `src/features/members/components/member-create-image-fields.tsx` (ใหม่)
- `src/features/members/components/member-profile-form.tsx` (แทรกส่วนรูปโปรไฟล์ใน create mode)
- `src/features/members/constants/member-management-content.ts` (`createImages` Thai copy)
- `src/features/members/hooks/use-member-profile-form.ts` (`createMediaIds`, `setCreateMediaId`, payload + media field-error mapping)
- `src/features/members/utils/member-profile-form.ts` (+test) (`MemberCreateMediaInput`, media fields ใน create payload)
- Docs: ADR-0069 (ใหม่), `.scratch/member-management-ui/spec.md`, STATUS/PROGRESS/README/coding-conventions/shared-code-registry (committed status)

## หลักฐาน local (2026-12-25)

- `pnpm format:check`, `pnpm lint` (0 warnings/errors), `pnpm typecheck`, `pnpm build` → ผ่าน
- `pnpm test` → **192 passed / 46 skipped** (59 passed / 14 skipped files; +1 test: selected library media IDs included in create payload)
- `pnpm test:e2e` → **11 passed**
- Browser fixture (real API/DB/R2):
  - `/families/7546f770-6c31-458f-bda0-46fa41285fe2/members/new`: ส่วน `รูปโปรไฟล์ (ไม่บังคับ)` + 2 ช่อง (portrait/cardImage) แสดง; เปิด picker จากช่อง portrait → เห็นภาพจริง `ภาพครอบครัวตัวอย่างบน R2` (`35d97fab-8765-46e0-b134-c0570be4334a`) → กด `ใช้รูปนี้` → สถานะ `เลือกรูปแล้ว`, ปุ่ม `เปลี่ยนรูปจากคลัง`/`ล้างรูป`, picker ปิด; **ภาพ preview จริงแสดงในหน้า (ยืนยันจาก screenshot)**
  - ช่อง cardImage: เลือกรูปเดียวกัน → `เลือกรูปแล้ว` → กด `ล้างรูป` → `ยังไม่ได้เลือกรูป`/ปุ่มล้างหาย, portrait ยังเลือกอยู่
  - มือถือ 390 เปิด picker รูปโปรไฟล์: overflow 0 / axe 0; screenshot ตรวจด้วยตา
  - สร้างสมาชิกจริง `ทดสอบ รูปตอนสร้าง` (birth unknown, mandatory relation 1 แถว child of สมปอง) → POST `/members` 201 + POST `/relationships` 201; DB member มี `portraitMediaId = 35d97fab-8765-46e0-b134-c0570be4334a`, `cardImageMediaId = null` และมี `MediaReference` 1 รายการ (`member_portrait`); หน้าโปรไฟล์แสดง `<img alt="รูปของ ทดสอบ รูปตอนสร้าง">`; `pageerror` ว่าง
  - Cleanup: ลบเฉพาะ test member + 1 relationship + 1 MediaReference; media ยังอยู่ในคลัง 1 รายการ; คืน `treeRevision = 12`, `siblingOrder` 2 แถว, 13 active members/17 active relationships ตาม pre-test snapshot (รักษาส่วนที่ผู้ใช้สร้างระหว่างตรวจไว้ทั้งหมด); เคลียร์ rateLimit

## ข้อจำกัด / งานถัดไป

- **ไม่มี upload ในหน้า create:** อัปโหลด/เปลี่ยน/ลบรูปใหม่ยังทำที่หน้าโปรไฟล์ (`MemberImageManager`) เพราะ backend upload route ต้องมี memberId + profile edit permission; หน้า create เลือกได้เฉพาะคลังสื่อ profile ที่มองเห็นได้ (คลังยังไม่รวม Board/Memories/Capsule)
- ถ้ารูปถูกซ่อน/เปลี่ยนสถานะ/ติด consentHold ระหว่างเลือกกับกดสร้าง เซิร์ฟเวอร์จะปฏิเสธ (403/404/409/422) — UI แสดงข้อความและให้เลือกรูปใหม่/ล้างรูป
- ยังไม่มี real-time sync ของคลังระหว่างฟอร์มเปิดอยู่; ยังไม่มี automated authenticated e2e; manual Firefox/Safari/device/200% zoom/LCP ยังไม่ทำ
- งานถัดไป: Member UI Slice 3B — generation override UI, profile helpers/custodian management, sibling order UI, member delete/restore UI; Life Book Memories IT-015 / Boards / IT-011 Slice 2C consent-cleanup-audience
