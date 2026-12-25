# ADR-0064 — IT-011 Slice 2B: Exact duplicate detection and explicit choice on profile upload

วันที่: 2026-12-25
สถานะ: accepted — implemented + committed+pushed 2026-12-25 (`c9b6cf8`…`87d7058`, 4 topic commits; ดู ADR-0065 สำหรับ real R2/CORS proof)
เกี่ยวข้อง: [ADR-0032](0032-web-image-primary-and-video-admission.md), [ADR-0033](0033-media-library-visibility-and-bounded-reuse.md), [ADR-0034](0034-profile-image-sources-and-derived-life-book.md), [ADR-0048](0048-media-foundation-r2-and-processing-assumptions.md), [ADR-0062](0062-it011-profile-image-management-slice1.md), [ADR-0063](0063-it011-slice2a-media-library-reuse-metadata-hide.md), [media.md](../media.md), [requirements.md](../requirements.md)

## บริบท

- IT-011 Slice 1 (`e94568c`…`b3db57b`) และ Slice 2A (`3ba2a12`…`981a5e8`) committed+pushed แล้ว: มี profile image manager, คลังสื่อ, reuse รูปเดิมผ่านปุ่ม `เลือกจากคลัง`, source metadata และ hide/unhide
- ข้อกำหนด MED-24/25: เมื่ออัปโหลดรูปแล้วพบไฟล์เดิมที่ผู้ใช้มีสิทธิ์เห็นและใช้กับ target ได้ ต้องแจ้งพร้อมตัวเลือก **ใช้รูปเดิม** หรือ **อัปโหลดใหม่**; ไม่ auto merge ไฟล์/เจ้าของ/metadata; ไม่เผยไฟล์ซ้ำที่ผู้ใช้ไม่มีสิทธิ์; ถ้าสิทธิ์ถูกถอนหลังแจ้งต้องใช้ cached ตัวเลือกเดิมไม่ได้; อัปโหลดใหม่ยังผ่าน validation/ขนาด/ชนิด/consent/พื้นที่ปกติ; exact duplicate เท่านั้น (ไม่รับรองรูปที่แก้ไข/บีบอัดใหม่)
- Schema เดิมยังไม่มี fingerprint ของไฟล์ที่อัปโหลด (มีแค่ primaryStorageKey/variants ของฉบับเว็บ) จึงต้องเพิ่มคอลัมน์เก็บ hash ของ input bytes (ไม่เก็บ raw file)

## การตัดสินใจ

1. **Schema migration `20261225030000_it011_media_input_sha256`:**
   - เพิ่ม `Media.inputSha256 String? @db.VarChar(64)` + index `[familyId, inputSha256]`; row เดิมเป็น `null` (ไม่ match duplicate)
   - เก็บเฉพาะ SHA-256 hex ของ **bytes ที่อัปโหลดเข้า temp** คำนวณฝั่ง server ด้วย `sha256HexOfBytes` หลังดึง temp object (client กำหนดไม่ได้); ไม่เก็บ raw original เพิ่ม (ยังเก็บเฉพาะ web primary/variants ตาม ADR-0032)
   - ใช้ `inputSha256` ตรวจ duplicate เฉพาะ exact byte-identical file; ไม่มี perceptual similarity/AI similarity (ไม่รับรองตามข้อกำหนด)
2. **ขอบเขต duplicate detection รอบนี้: member profile uploads เท่านั้น:**
   - เงื่อนไข: `MediaUpload.contextType = "member"` และ purpose เป็น `profile_portrait`/`profile_card_image` (`MEDIA_DUPLICATE_POLICY.maxCandidates = 5`)
   - Candidate query: `familyId` เดียวกัน, `inputSha256` ตรง, `type=image`, `status=ready`, `visibility=visible`, `consentHold=false`, purpose เป็น profile, `upload.contextType=member` + purpose profile, เรียงใหม่ก่อน limit 5
   - Candidate projection: `{ mediaId, purpose, width, height, sourceMetadata: { name, photoDate } }` — ไม่มี signed URL, object key, tag ids หรือข้อมูลบัญชี; ไฟล์ซ่อน/พัก consent/ต่าง Family/ไม่ใช่ profile media ไม่ถูกเสนอ
   - Upload contexts อื่น (Board/Memories/Capsule) ยังไม่ทำ duplicate detection ในรอบนี้ (โมดูลปลายทางยังไม่ implement/ยังไม่มี audience resolver); `inputSha256` ถูกบันทึกให้ไฟล์ใหม่ทุกชนิดเพื่อให้ต่อยอดได้
3. **Complete flow (`POST .../media-uploads/{uploadId}/complete`) — คงสัญญาเดิมเมื่อไม่มี duplicate:**
   - หลัง fetch temp + ตรวจขนาด + resize reservation: คำนวณ `inputSha256`
   - ถ้าเป็น profile upload และพบ candidate → **revert upload status `processing` → `uploading`**, เก็บ temp object + reservation ไว้ (ไม่ประมวลผล/ไม่สร้าง Media/MediaVariant), ตอบ HTTP 200 envelope `{ status: "duplicate_choice_required", uploadId, purpose, duplicateCandidates }`
   - ถ้าไม่พบ duplicate หรือไม่ใช่ profile upload → ทำงานเดิม (ประมวลผล, สร้าง Media/Variant, commit reservation, ลบ temp, ตอบ 201 `{ status: "ready", mediaId, ... }`) + บันทึก `inputSha256` ใน Media row
   - Idempotency replay ของ complete response: ถ้า stored result เป็น `duplicate_choice_required` → `assertMediaUploadCompleteReplayAccess` ตรวจ owner/active membership + upload ยัง `uploading` มี tempKey + candidate ทุกตัวยัง visible/eligible ปัจจุบัน; ถ้า candidate ถูกซ่อน/ถอนสิทธิ์ → 404 generic; ถ้า upload สถานะเปลี่ยน → 409; ถ้าเป็น ready response ใช้ `assertMediaUploadReplayAccess(requireReadyMedia:true)` เดิม
4. **Duplicate-choice route `POST /api/families/{familyId}/media-uploads/{uploadId}/duplicate-choice` (ใหม่):**
   - K2 บังคับ `Idempotency-Key` (`IDEMPOTENCY_ACTIONS.mediaUploadDuplicateChoice`), origin guard + fresh session, schema discriminated union:
     - `{ choice: "use_existing", existingMediaId: uuid }`
     - `{ choice: "upload_new" }`
   - ตรวจ owner upload + active membership + context permission ปัจจุบัน (`authorizeMemberMediaUploadContext` → Profile Owner/Custodian/Helper) ทุกครั้ง; upload ต้องอยู่ `uploading` + profile context + tempKey
   - **use_existing:** recompute hash จาก temp object; หา candidate ตาม `existingMediaId` + `familyId` + `inputSha256` + ready/visible/no consentHold/profile/member upload context; ถ้าไม่พบ/ถูกซ่อน/ไม่ตรง hash → 409 `STATE_CONFLICT` ข้อความกลาง `"ไม่สามารถใช้รูปเดิมนี้ได้ กรุณาเลือกอัปโหลดใหม่"` (ไม่เผยสถานะไฟล์ที่เข้าไม่ได้); ลบ temp object; transaction เปลี่ยน upload `uploading` → `cancelled`, ล้าง tempKey/tempBytes, ตั้ง `cancelledAt` + `expiresAt` 24 ชม., `releaseUploadStorageReservation`, audit `media_upload_duplicate_use_existing`; คืน `{ choice: "use_existing", status: "ready", mediaId, type, purpose, mimeType, width, height }` — **ไม่สร้าง Media/Variant/Reference ใหม่**; การผูกกับโปรไฟล์ทำต่อผ่าน `PUT .../members/{memberId}/images/{kind}` เดิม (ตรวจ profile edit permission + expectedProfileRevision + สร้าง MediaReference)
   - **upload_new:** เรียก `completeMediaUpload({ skipDuplicateCheck: true, recordDuplicateUploadNewAudit: true })` กับ upload เดิม → ประมวลผล/สร้าง Media ใหม่พร้อม `inputSha256`, ลบ temp, commit reservation, audit `media_upload_complete` + `media_upload_duplicate_upload_new`; คืน `{ choice: "upload_new", ...readyResult }`
   - Replay guard (`assertMediaUploadDuplicateChoiceReplayAccess`): owner/membership + context permission ปัจจุบัน; ถ้า stored result เป็น `use_existing` ตรวจว่า existing media ยัง visible/ready/no consentHold/profile/member context (ไม่ผ่าน → 404 generic); ถ้า `upload_new` ตรวจ upload.mediaId + media ยัง ready/visible/no consentHold (ไม่ผ่าน → 404)
   - Failure ระหว่าง upload_new ทำให้ upload ถูก mark failed ตาม complete flow เดิม; temp/cleanup ใช้กติกาเดิม (24 ชม.)
5. **Frontend (`MemberImageManager` + `useMemberImageManager`):**
   - `requestCompleteMediaUpload` คืน union `MediaUploadCompleteData | MediaUploadDuplicateRequiredData`; hook เพิ่ม phase `"duplicate"`, state `pendingDuplicate { kind, uploadId, candidates }`, `duplicateBusy`, actions `chooseDuplicateExisting`, `chooseDuplicateUploadNew`, `cancelDuplicate`
   - UI ใน slot card: panel `พบรูปนี้ในคลังแล้ว` แสดง candidate list (thumbnail ผ่าน `MediaImage` variant thumbnail + fallback, ชื่อ/วันที่), ปุ่ม `ใช้รูปเดิม` ต่อ candidate, ปุ่ม `อัปโหลดเป็นรูปใหม่`, ปุ่ม `ยกเลิก`; ระหว่าง pending แสดง blob preview เดิม, ปุ่ม upload/picker/slot อื่นถูก disable (`busy` รวม phase duplicate), mascot อยู่ `idle` ระหว่างรอเลือก → `success` หลังบันทึกสำเร็จ
   - `ใช้รูปเดิม`: เรียก duplicate-choice (K2 key) ด้วย `{choice:"use_existing", existingMediaId}` → เรียก `PUT member image` ด้วย `mediaId` ที่ได้ + `expectedProfileRevision` ปัจจุบัน → notice `ใช้รูปเดิมจากคลังเรียบร้อยแล้ว`, clear local preview (แสดงรูปจริงจาก signed URL), ปิด prompt, mascot success; ถ้า choice หรือ set image ล้มเหลวแสดง error/prompt ตามสถานะ (upload ถูก cancel แล้วเมื่อ choice สำเร็จแต่ set image ล้ม → error + clear preview)
   - `อัปโหลดเป็นรูปใหม่`: เรียก duplicate-choice `{choice:"upload_new"}` → ใช้ `mediaId` ใหม่เรียก `PUT member image` → notice `บันทึกรูปเรียบร้อยแล้ว`, คง blob preview ตามพฤติกรรม upload เดิม
   - `ยกเลิก`: เรียก `DELETE .../media-uploads/{uploadId}` เดิม (upload ยัง uploading จึง cancel ได้), clear preview, ปิด prompt, กลับ idle (ไม่เรียก duplicate-choice)
   - Client file validation (JPEG/PNG/WebP/HEIC/HEIF ≤20MB), consent checkbox, AI declaration และ server processing ยังทำงานเหมือนเดิมทุกกรณี; duplicate prompt ไม่ใช่การข้าม validation/สิทธิ์
6. **ไม่มี action ใหม่สำหรับ auto-merge/แทนที่ไฟล์อื่น:** ไม่เปลี่ยนเจ้าของ/metadata/audience/consent; use_existing ใช้ไฟล์เดิมผ่าน reference ของโมดูลปลายทางเท่านั้น

## ไฟล์

- Schema/migration: `prisma/schema.prisma` (`Media.inputSha256`, index), `prisma/migrations/20261225030000_it011_media_input_sha256/migration.sql`
- Domain: `src/domain/constants/{media,idempotency}.ts` (`MEDIA_DUPLICATE_POLICY`, audit/idempotency actions), `src/domain/schemas/media.ts` (`mediaDuplicateChoiceInputSchema`)
- Server: `src/server/media/media-uploads.ts` (`findMediaDuplicateCandidates`, `chooseMediaUploadDuplicate`, `assertMediaUploadCompleteReplayAccess`, `assertMediaUploadDuplicateChoiceReplayAccess`, complete/media create/audit changes)
- Routes: `src/app/api/families/[familyId]/media-uploads/[uploadId]/complete/route.ts` (union result / replay guard), `.../duplicate-choice/route.ts` (new)
- Frontend: `src/features/media/types.ts`, `src/features/media/utils/request-media-upload-duplicate-choice.ts`, `src/features/members/utils/request-complete-media-upload.ts`, `src/features/members/hooks/use-member-image-manager.ts`, `src/features/members/components/member-image-manager.tsx`, `src/features/members/constants/member-image-content.ts`
- Tests: `src/server/media/media-duplicate.integration.test.ts`, adjusted unique-byte fixtures in `src/server/media/media-library.integration.test.ts`

## หลักฐาน local (2026-12-25)

- `pnpm format:check`, `pnpm lint` (0 warnings/errors), `pnpm typecheck`, `pnpm build` → ผ่าน
- Migration `20261225030000_it011_media_input_sha256` apply กับ dev DB ผ่าน (`prisma migrate deploy`); production/proof DB ยังไม่ได้ deploy
- `pnpm test` → **166 passed / 46 skipped** (54 passed / 14 skipped files; 3 duplicate integration tests skipped ใน unit run; ไม่มี unit test ใหม่เพิ่ม)
- `pnpm exec vitest run src/server/media/media-duplicate.integration.test.ts` (dev DB, `RUN_DB_TESTS=1`) → **3 passed** (~4.9 นาที):
  - exact duplicate: upload แรก ready + `inputSha256` 64 hex; upload ครั้งที่สอง complete คืน 200 `duplicate_choice_required` + candidate `{mediaId, purpose, width, height, sourceMetadata:{name,photoDate}}`; upload ยัง `uploading` + temp ยังอยู่ + Media count ไม่เพิ่ม; replay key เดิมคืน candidate; ซ่อน candidate → replay 404 และ upload ใหม่ไหลผ่านได้ Media ใหม่พร้อม hash เดียวกัน; viewer เรียก complete ไม่ได้ 404
  - use_existing: candidate hash อื่น → 409 `STATE_CONFLICT`; ไม่มี Idempotency-Key → 400 `IDEMPOTENCY_KEY_REQUIRED`; valid → 200 `{choice:"use_existing", mediaId}`; Media count ไม่เปลี่ยน; upload `cancelled` + temp ถูกลบ + audit `media_upload_duplicate_use_existing` 1 ครั้ง; replay key เดิม 200; ซ่อน candidate → replay 404; candidate ถูกซ่อนระหว่างแจ้งเตือนกับเลือก → 409 ข้อความกลางไม่มีคำว่า hidden; `PUT member images/portrait` ด้วย media เดิมสำเร็จ + MediaReference 1
  - upload_new: duplicate → `{choice:"upload_new"}` → 200 ready Media ใหม่ mediaId ต่างจากเดิม + inputSha256; upload `ready` ผูก mediaId ใหม่ + temp ถูกลบ; audit `media_upload_duplicate_upload_new` 1 ครั้ง; errorCode null
- `pnpm test:e2e` → **11 passed** (rerun หลังเพิ่ม UI/route; รอผลท้ายรอบ)
- Full-stack browser fixture (profile page; API จริงสำหรับ member/profile; upload initiate/PUT/complete/duplicate-choice/cancel เป็น route mock เพราะ env ไม่มี R2; signed access URL mock เช่นเดิม):
  - Flow 1 duplicate → use_existing: panel `พบรูปนี้ในคลังแล้ว` แสดง title/ชื่อ `ภาพครอบครัวตัวอย่าง`/วันที่ `2510`/thumbnail 1 รูป/ปุ่ม `ใช้รูปเดิม`+`อัปโหลดเป็นรูปใหม่`+`ยกเลิก`; blob preview 1; mascot `idle`; เลือกใช้รูปเดิม → duplicate-choice body `{choice:"use_existing",existingMediaId:MEDIA_A}` + `Idempotency-Key`; PUT member image body `{mediaId:MEDIA_A,expectedProfileRevision:1}` + key; member `cardImageMediaId=MEDIA_A`, `profileRevision=2`; notice `ใช้รูปเดิมจากคลังเรียบร้อยแล้ว`, mascot `success`, panel ปิด, preview blob เคลียร์เป็น 0
  - Flow 2 duplicate → upload_new: duplicate-choice body `{choice:"upload_new"}` + key; PUT member image body `{mediaId:MEDIA_B,expectedProfileRevision:2}`; member `portraitMediaId=MEDIA_B`, `cardImageMediaId=MEDIA_A`, `profileRevision=3`; notice `บันทึกรูปเรียบร้อยแล้ว`, mascot `success`, panel ปิด, blob preview คงอยู่ 1 (portrait)
  - Flow 3 duplicate → ยกเลิก: mobile 390 panel visible, overflow 0, axe 0; กดยกเลิก → DELETE upload 1 ครั้ง, duplicate-choice count ไม่เพิ่ม, panel ปิด, preview ของ slot นั้นเคลียร์ (เหลือ portrait preview 1), member revision ยัง 3; desktop final overflow 0/axe 0; ไม่มี page error; หลังตรวจ reset refs/profileRevision ของ father กลับเป็น null/1 และคง seeded review media 2 รายการไว้ให้ตรวจ UI
- Tests integration เดิม `media-library.integration.test.ts` ถูกปรับให้แต่ละ upload ใช้ภาพคนละ seed (เพื่อไม่ชน duplicate detection) และ rerun ผ่าน (ดูผลท้ายรอบ)

## ข้อจำกัด / Planned

- **Exact bytes เท่านั้น:** รูปที่บีบอัดใหม่/แก้ไข/resize ภายนอกจะไม่ถูกตรวจพบ (ไม่ใช่ perceptual hash ตามข้อกำหนด); ไฟล์เดิมที่มี `inputSha256=null` ไม่ถูก match
- **เฉพาะ member profile uploads:** Board/Memories/Capsule duplicate detection ยังไม่ทำ (จนกว่าโมดูล/audience rules จะพร้อม); policy นี้ตั้งใจให้แคบก่อน
- **Consent hold flow:** ยังไม่มี flow/route/UI สำหรับยื่นคำขอถอน consent หรืออนุมัติ/ปลด hold (Slice 2A guards ทำงานแล้ว)
- **Reference cleanup/orphan retention/bytes:** ยังไม่มี cleanup job; use_existing/cancel ลบ temp และคืน reservation ทันที แต่ Media ที่ไม่มี reference ยังรอ cleanup (ยกเว้นกรณี upload ล้มเหลว/ยกเลิก)
- **Temp ระหว่างรอเลือก:** upload ที่ค้างสถานะ `duplicate` จะถือ temp/reservation จนกว่าจะเลือก/ยกเลิก หรือ `cleanupExpiredMediaUploads` (24 ชม.) จัดการ; ยังไม่มี UI แจ้งเตือน/รายการ upload ค้าง
- Board/Memories/Capsule source audience ยังไม่เข้า library; real R2 server-side + browser CORS duplicate/use-existing/upload_new/cancel/access proof ผ่านแล้ว (ADR-0065) แต่ยังเหลือ HEIC/iPhone/device proof; Firefox/Safari/device/200% zoom/screen-reader/LCP; CI ผ่าน `gh`; production/proof migration deploy ยังไม่ทำ
- งานถัดไปหลังอนุมัติ: commit/push ตาม topic + deploy migration production/proof, HEIC/device proof, consent hold flow + cleanup/orphan retention, Member/Relationship UI, Life Book Memories (IT-015), Boards/Realtime
