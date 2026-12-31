# ADR-0202 — Member create: upload new profile/card images during creation

วันที่: 2027-01-01
สถานะ: implemented + verified + committed 2027-01-01 (code `c04a2c9`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0069](0069-member-create-profile-image-picker.md), [ADR-0062](0062-it011-profile-image-management-slice1.md), [ADR-0064](0064-it011-slice2b-duplicate-detection-and-choice.md), [ADR-0201](0201-security-csp-r2-upload-origin-connect-src.md), [spec](../../.scratch/member-management-ui/spec.md), [work-plan.md](../work-plan.md)

## บริบท / ขอบเขต

- ปิดรายการค้าง "Image upload on create" ใน `.scratch/member-management-ui/spec.md` — เดิมหน้า `/families/[familyId]/members/new` เลือกได้เฉพาะภาพจากคลัง profile ที่มองเห็น (ADR-0069) เพราะ upload API ผูกกับ `memberId` + profile edit permission
- increment นี้ทำ **UI-only** โดยใช้ API เดิมทั้งหมด: เลือกไฟล์ใหม่ตอนสร้างได้ และหลัง `POST /members` สำเร็จจะอัปโหลดผ่าน member-scoped upload endpoints (`POST .../members/{memberId}/media-uploads` → presigned `PUT` → `POST .../media-uploads/{uploadId}/complete` → `PUT .../members/{memberId}/images/{kind}`) ทันที ก่อน initial relationships แล้วจึง navigate ไปโปรไฟล์ `?profileCreated=1`
- **ไม่อยู่ในรอบนี้:** unsaved-changes warning/draft autosave (increment ถัดไป), backend/API/schema/migration/dependency/Worker change, account profile-photo upload UI
- พบ blocker CSP `connect-src` ของ browser `PUT` ไป R2 ระหว่าง browser smoke และแก้แยก topic ใน [ADR-0201](0201-security-csp-r2-upload-origin-connect-src.md)

## การตัดสินใจ / Implementation

1. **Create image fields (`src/features/members/components/member-create-image-fields.tsx`)** — แต่ละช่อง (portrait/cardImage) เลือกได้ทั้งไฟล์ใหม่หรือรูปจากคลัง (mutually exclusive; เลือกอย่างหนึ่งล้างอีกอย่าง):
   - ปุ่ม `อัปโหลดรูปใหม่` เปิด hidden file input (`member-create-image-file-{kind}`, accept เดิม), validate client ด้วย `validateMemberImageFile` แล้วแสดง error ต่อช่อง, preview ด้วย blob URL (`next/image` unoptimized), ปุ่ม `เปลี่ยนไฟล์รูป`/`ล้างรูป`
   - คง `MediaLibraryPicker`/`MediaImage` เดิมสำหรับรูปจากคลัง; สถานะ `จะอัปโหลดรูปใหม่เมื่อสร้างสมาชิก` / `เลือกรูปแล้ว` / `ยังไม่ได้เลือกรูป`
   - checkbox consent (`member-create-image-consent`) + AI-generated (`member-create-image-ai`) ใช้ข้อความเดิมจาก `MEMBER_IMAGE_CONTENT`; ต้องยืนยัน consent เมื่อมีไฟล์ใหม่ (ไม่ต้องใช้เมื่อเลือกรูปจากคลัง)
   - `canUploadNewImages` prop มาจาก loader: `access.membership !== null` (upload API ต้องมี active membership + profile edit permission; กรณี platform SA ไม่มี membership จะเห็นเฉพาะการเลือกรูปจากคลัง + ข้อความแจ้ง)
2. **Hook (`src/features/members/hooks/use-member-create-image-uploads.ts`, type `MemberCreateImageUploads`)** — รวม selection state + post-create pipeline:
   - `startAfterCreate({memberId, initialProfileRevision, onCompleted})` snapshot pending files, อัปโหลดตามลำดับ `portrait` → `cardImage`; update `profileRevision` ตามผล response ของ set image; เมื่องานครบ/ถูก skip เรียก `onCompleted` ครั้งเดียว (guard unmount)
   - duplicate (`status: "duplicate_choice_required"`) หยุดที่ phase `duplicate` + เก็บ candidate list; error หยุดที่ phase `error` พร้อม `readyMediaId` ถ้า complete สำเร็จแต่ set image ล้มเหลว (retry จะ attach ซ้ำโดยไม่อัปโหลดใหม่); init/PUT/complete fail จะ cancel upload เดิมแบบ best-effort และ retry เริ่มใหม่
   - actions: `resolveDuplicateExisting`, `resolveDuplicateUploadNew`, `cancelDuplicate` (skip รูปนั้น), `retryError`, `skipRemaining` (skip ที่เหลือแล้วไปต่อ relationships)
   - `blocksRelationships` = uploading/duplicate/error → กั้นการ submit/retry relationships และซ่อนปุ่ม retry relationships ระหว่างนั้น; `requiresAttention` ใช้แสดง panel
   - consent gate ใน `useMemberProfileForm.submitValues` ก่อน `POST /members`: ถ้ามีไฟล์ใหม่แต่ยังไม่ยืนยัน consent → `flagConsentRequired()` แสดง error ที่ checkbox + focus checkbox (หลัง submit busy เคลียร์) และไม่สร้าง member; error นี้ใช้ `role="alert"` + `aria-invalid`
3. **Upload helpers (1 ไฟล์ต่อ 1 shared function + test):**
   - `src/features/members/utils/attach-new-member-image.ts` — `attachNewMemberImage` ห่อ `requestSetMemberImage`, คืน `attached` (mediaId/profileRevision) หรือ `failed` พร้อม `readyMediaId`
   - `src/features/members/utils/upload-new-member-image.ts` — `uploadNewMemberImage` รัน init → PUT → complete → attach; จัดการ consent/duplicate/error messages เดิม; cancel upload เมื่อ PUT/complete fail
   - `src/features/members/utils/resolve-new-member-image-duplicate.ts` — `resolveNewMemberImageDuplicate` เรียก `requestMediaUploadDuplicateChoice` (`use_existing`/`upload_new`) แล้ว attach; แยก `unresolved` (choice fail, ยังเลือกซ้ำได้) กับ `failed` (attach fail, มี readyMediaId)
   - Tests ใหม่ (`attach-new-member-image.test.ts` 2, `upload-new-member-image.test.ts` 7, `resolve-new-member-image-duplicate.test.ts` 4) mock fetch ตรวจ payload/ลำดับ endpoint, duplicate, cancel, failure/readyMediaId, consent
4. **Post-create status UI (`src/features/members/components/member-create-image-upload-status.tsx`)** — panel `#member-create-image-upload-status` แสดงเฉพาะ phase duplicate/error:
   - duplicate: candidate list (thumbnail `MediaImage`, ชื่อ/วันที่เดิม), ปุ่ม `ใช้รูปเดิม` (aria-label ต่อรายการตัวเลือก), `อัปโหลดเป็นรูปใหม่`, `ข้ามรูปนี้`, error role=alert ถ้า duplicate-choice fail
   - error: role=alert `สร้างสมาชิกแล้ว แต่เพิ่มรูปไม่สำเร็จ` + ข้อความ error + `ลองอัปโหลดรูปอีกครั้ง` / `ข้ามรูปและดำเนินการต่อ`
   - focus container (`tabIndex={-1}`, `focus:outline-2 focus:outline-offset-2 focus:outline-focus`) ทุกครั้งที่ phase เข้า duplicate/error (mount + เปลี่ยน phase); ระหว่าง uploading แสดง `role="status"` `กำลังอัปโหลดรูปและบันทึกลงโปรไฟล์...`; ปุ่ม submit/relationship ถูก disable/ซ่อนตาม `blocksRelationships`
5. **Form orchestration (`src/features/members/hooks/use-member-profile-form.ts`, `member-profile-form.tsx`)** — แทน `createMediaIds`/`setCreateMediaId` เดิมด้วย `createImages`; เก็บ `initialRowsRef` ให้ callback หลัง upload ใช้ relationship rows ล่าสุด; หลัง create สำเร็จ: ถ้ามี pending files เริ่ม `startAfterCreate` แล้วค่อยรัน initial relationships ใน `onCompleted`; ถ้าไม่มี pending files ทำแบบเดิม; `busy` รวม `blocksRelationships`; `mascotState` แสดง error/searching ตาม phase
6. **Loader/page/types** — `MemberCreatePageData.canUploadProfileImages` (จาก `access.membership !== null`), `load-member-create-page-data.ts`, `src/app/families/[familyId]/members/new/page.tsx` ส่ง `canUploadProfileImages` → `MemberProfileForm` → fields
7. **Copy/constants** — `MEMBER_MANAGEMENT_CONTENT.createImages` เพิ่มข้อความ upload/duplicate/error/skip/note ภาษาไทย + `MEMBER_IMAGE_CONTENT` เดิมใช้ต่อ; ไม่มี raw hex, ไม่มี `if (`/`switch (` ใน `.tsx`

## หลักฐาน

- Checks: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test` **678 passed / 63 skipped**, `pnpm build` ผ่าน
- Browser smoke `smoke-member-create-image-upload.mjs` **PASS run7** (production build `next start` + dev DB `foundation_dev` + R2 จริง; fixture owner/family + member0 ผ่าน API + media เดียวสำหรับ duplicate; temp script ไม่ commit — log `smoke-member-create-image-upload-run7.log`):
  - Library picker regression: เปิด picker → เลือกรูป → `เลือกรูปแล้ว` → ล้าง → `ยังไม่ได้เลือกรูป`
  - Consent gate: เลือก 2 ไฟล์ใหม่แต่ยังไม่ติ๊ก consent → กดสร้าง → error แสดง, focus อยู่ที่ `member-create-image-consent`, `aria-invalid=true`, ไม่มี member ถูกสร้าง; กด Space ติ๊กได้, error หาย
  - Happy path (portrait + cardImage ใหม่ 2 รูปจริงผ่าน browser PUT ไป R2): navigate ไปโปรไฟล์ `?profileCreated=1`; DB `profileRevision 3` (create 1 + set 2), `portraitMediaId`/`cardImageMediaId` ต่างกัน, media purposes `profile_portrait`/`profile_card_image`, `media_reference` 2 แถว, initial relationship 1 แถว
  - Duplicate path (mobile 390, keyboard): อัปโหลดไฟล์เดียวกับ member0 → duplicate panel ปรากฏ + focus อยู่ที่ panel มี outline visible; `Tab` ไปปุ่ม `ใช้รูปเดิม: ...` แล้ว `Enter` → attach media เดิม (member ใหม่ `portraitMediaId = media0Id`, `profileRevision 2`, ไม่สร้าง media เพิ่ม), navigate สำเร็จ
  - Error retry (route complete fail 500 ครั้งแรก): member ถูกสร้างแล้ว, error panel แสดง + focus, `Tab` ไป `ลองอัปโหลดรูปอีกครั้ง` + `Enter` → init/PUT/complete ใหม่ + attach สำเร็จ (`profileRevision 2`)
  - Error skip (route complete fail): error panel → กด `ข้ามรูปและดำเนินการต่อ` → member ยังอยู่ (`profileRevision 1`, `portraitMediaId null`), initial relationship ถูกสร้างต่อ, navigate สำเร็จ
  - Mobile 390 / 200% zoom (640×450 dpr 2) / axe: 4 states (desktop create form with 2 pending uploads, 200% zoom create form with preview, duplicate panel mobile 390, error panel desktop) — overflow 0, clipped 0, axe **0 violations**, `pageErrors 0` (รวม CSP console errors)
  - Cleanup: users/families/members/media/media_upload/rateLimit = 0; audit rows append-only คงเหลือ
- งานนี้ทำให้ browser `PUT` ไป R2 ใช้ได้จริงหลังแก้ ADR-0201 (CSP `connect-src` R2 origin)

## ข้อจำกัด / ต่อไป

- Member ถูกสร้างก่อนอัปโหลดรูป/relationships (แบบเดิม); ถ้า reload/ออกจากหน้าหลัง `POST /members` สำเร็จก่อนจบ pipeline จะเหลือ member ที่ยังไม่มีรูป/relationship ต้องไปเพิ่มที่หน้าโปรไฟล์ — ยังไม่มี recovery state ข้าม reload
- ถ้า complete สำเร็จแต่ set image ล้มเหลวแล้วผู้ใช้เลือก skip/ออกจากหน้า จะมี Media ที่สร้างแล้วแต่ไม่ผูก member (ยังอยู่ในคลังตามปกติ); retry attach ใช้ `readyMediaId` เดิมได้
- Duplicate path ที่เลือก `อัปโหลดเป็นรูปใหม่` และ duplicate-choice failure ยังไม่ถูก browser smoke (unit test ครอบ helper แล้ว); error retry/skip ครอบเฉพาะ failure ที่ complete; ยังไม่ทดสอบ HTTP 429/413/network offline
- SA ที่ไม่มี membership ในครอบครัวจะไม่เห็นปุ่ม upload ใหม่ตอนสร้าง (เห็นแค่คลัง) — ไม่ได้ทดสอบ browser path นี้; ต้องมี active membership + custodian/profile edit permission จึงอัปโหลดได้
- ยังไม่ทำ: unsaved-changes warning/draft autosave (increment ถัดไป), manual screen reader / Firefox / Safari / real device / real browser zoom / perf / full e2e-integration-security suites; งานค้าง Phase อื่นคงเดิม (IT-011 2C, IT-014C increment 7/production, purge scheduler)
