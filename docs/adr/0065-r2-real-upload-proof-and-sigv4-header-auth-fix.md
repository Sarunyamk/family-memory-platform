# ADR-0065 — R2 real upload proof and SigV4 header-auth fix

วันที่: 2026-12-25
สถานะ: accepted — bugfix + real R2 proof + browser CORS upload proof (working tree; ยังไม่ commit/push; production/proof migration deploy และ HEIC/device ยังเปิด)
เกี่ยวข้อง: [ADR-0032](0032-web-image-primary-and-video-admission.md), [ADR-0048](0048-media-foundation-r2-and-processing-assumptions.md), [ADR-0062](0062-it011-profile-image-management-slice1.md), [ADR-0063](0063-it011-slice2a-media-library-reuse-metadata-hide.md), [ADR-0064](0064-it011-slice2b-duplicate-detection-and-choice.md), [media.md](../media.md), [proof-setup-checklist.md](../proof-setup-checklist.md)

## บริบท

- ผู้ใช้ตั้งค่า `R2_ACCOUNT_ID`, `R2_BUCKET_NAME`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` ใน `.env` (ไม่ echo ค่า) แล้ว จึงเริ่ม real R2 proof ของ IT-010/IT-011 แทน route mock
- ทดสอบ browser upload ตรงจาก UI (`PUT` ไป presigned R2 URL) → PUT ล้มเหลว `net::ERR_FAILED` เพราะ bucket ยังไม่มี CORS policy สำหรับ `http://localhost:3000` (preflight ถูกบล็อก)
- ทดสอบ server-side ผ่าน Node fetch (ไม่ติด CORS) → พบ bug จริงใน header-auth SigV4: R2 ตอบ 400 `InvalidRequest: Please use AWS4-HMAC-SHA256` ทั้ง GET/PUT ของ `R2MediaObjectStorage` (ส่วน presigned URL ทำงาน 200)

## การตัดสินใจ / การแก้ไข

1. **SigV4 header-auth fix (`src/server/media/r2-sigv4.ts`):**
   - เดิม `signAwsV4Headers` ประกอบ Authorization เป็น `"AWS4-HMAC-SHA256, Credential=..., SignedHeaders=..., Signature=..."` (มี comma หลัง scheme)
   - แก้เป็นรูปแบบ AWS มาตรฐาน: `AWS4-HMAC-SHA256 Credential=<accessKeyId>/<scope>, SignedHeaders=<...>, Signature=<hex>` (เว้นวรรคหลัง scheme, comma ระหว่างพารามิเตอร์)
   - `presignAwsV4Url` (query-string presign) ไม่เปลี่ยน; unit test `r2-sigv4.test.ts` ตรวจรูปแบบ Authorization แบบตรงทั้ง string (`^AWS4-HMAC-SHA256 Credential=... , SignedHeaders=..., Signature=...$`)
   - ผล: `getObject`/`putObject`/`deleteObject` ของ R2 adapter ทำงานกับ R2 จริง (ไม่ต้องเพิ่ม library/dependency)
2. **Real R2 server-side proof (dev DB + R2 bucket `family-memory-platform`):**
   - member profile upload: initiate → presigned PUT (Node fetch) 200 → complete 201 `ready`; `storage.getObject` (fixed header auth) + `putObject` primary/preview/thumbnail (640×800 JPEG; primary 18,236 bytes, thumbnail 6,458 bytes, preview 18,236 bytes) + `deleteObject` temp สำเร็จ
   - exact duplicate upload (bytes เดิม): complete 200 `duplicate_choice_required` + candidate `{mediaId, purpose:"profile_portrait", sourceMetadata:{name, photoDate}}`; `POST duplicate-choice {choice:"use_existing", existingMediaId}` 200 คืน mediaId เดิม, upload ถูก `cancelled`/temp ถูกลบ, ไม่สร้าง Media ใหม่
   - attach profile: `PUT member images/portrait` 200 `profileRevision: 2`; signed access (`POST .../access {variant:"preview"}`) → presigned GET 200 ได้ JPEG 640×800 (18,236 bytes)
   - browser `<img>` โหลด signed URL จาก `*.r2.cloudflarestorage.com` สำเร็จ: profile header (thumbnail 256×320), member list, tree card แสดงรูปจริง; ไม่มี page error
   - final dev fixture: คง Media จริง 1 รายการ `35d97fab-8765-46e0-b134-c0570be4334a` (`ภาพครอบครัวตัวอย่างบน R2`, portrait ของ `สมปอง ใจดี`, 3 variants) ให้ตรวจ UI; ลบ seeded fake media/upload เดิมและ test uploads ทั้งหมด (ลบ R2 objects ด้วย), `reconcileFamilyStoragePool` → `used=42930, reserved=0, pending=0`, reservations released
3. **CORS bucket (ผู้ใช้ตั้งผ่าน dashboard แล้ว 2026-12-25) — browser direct upload ผ่านจริง:**
   - bucket `family-memory-platform` → Settings → CORS Policy → policy สำหรับ origin `http://localhost:3000`:
```json
[
  {
    "AllowedOrigins": ["http://localhost:3000"],
    "AllowedMethods": ["PUT", "GET", "HEAD"],
    "AllowedHeaders": ["content-type"],
    "ExposeHeaders": ["ETag"],
    "MaxAgeSeconds": 3600
  }
]
```
   - เหตุผล: `putMediaUploadFile` ยิง `fetch(..., {method:"PUT", headers:{"Content-Type": file.type}})` จาก browser ตรงไป signed R2 URL จึงต้องมี preflight/`Access-Control-Allow-Origin: http://localhost:3000`; signed GET ผ่าน `<img>` ไม่ต้องใช้ CORS
4. **Browser real upload + duplicate-choice proof (หลังตั้ง CORS, real R2 ไม่มี route mock):**
   - อัปโหลดจริงจาก `MemberImageManager` (cardImage): browser PUT ไป R2 200 → complete 201 ready → set member image 200 `profileRevision: 3`; media ใหม่ปรากฏในคลังพร้อม thumbnail/preview จาก R2
   - อัปโหลดไฟล์เดิมซ้ำ → complete 200 `duplicate_choice_required` → UI panel `พบรูปนี้ในคลังแล้ว` แสดง candidate + thumbnail โหลดจาก R2 จริง (256×320) + blob preview 1 + mascot `idle`; กด `ใช้รูปเดิม` → duplicate-choice 200 → PUT member image 200 `profileRevision: 4` → notice `ใช้รูปเดิมจากคลังเรียบร้อยแล้ว`, mascot `success`, blob preview เคลียร์ (`0`), impact 1
   - อัปโหลดไฟล์เดิมซ้ำอีก → duplicate prompt → `อัปโหลดเป็นรูปใหม่` → duplicate-choice 200 + complete ใหม่สร้าง Media id ใหม่บน R2 → PUT member image 200 `profileRevision: 5` → notice `บันทึกรูปเรียบร้อยแล้ว`, mascot `success`, blob preview คงอยู่ 1
   - อัปโหลดไฟล์เดิมซ้ำอีก → duplicate prompt → `ยกเลิก` → `DELETE .../media-uploads/{id}` 204 (ลบ temp บน R2) → panel ปิด, blob preview เคลียร์ 0, mascot `idle`, ไม่เรียก duplicate-choice, member ยังเป็น media เดิม
   - หน้า `/media`: 3 การ์ด/3 รูปโหลดจาก R2 สำเร็จ (thumbnail 256×320), overflow 0; R2 PUT/GET status 200 ทั้งหมด; ไม่มี request failure/console error/page error
   - หลังตรวจลบ test media 2 รายการ/uploads 5 แถว + R2 objects และ reset fixture เหลือ Media จริง 1 รายการ `35d97fab-8765-46e0-b134-c0570be4334a` (`ภาพครอบครัวตัวอย่างบน R2`) portrait ของสมปอง `profileRevision: 2`, pool `used=42,930 / reserved=0 / pending=0`; เคลียร์ rateLimit ของ dev fixture

## ไฟล์

- `src/server/media/r2-sigv4.ts`, `src/server/media/r2-sigv4.test.ts`
- Docs: `docs/adr/0065-r2-real-upload-proof-and-sigv4-header-auth-fix.md`, อัปเดต ADR-0064 / spec / STATUS / PROGRESS / README / coding-conventions / shared-code-registry

## หลักฐาน local (2026-12-25)

- `pnpm exec vitest run src/server/media/r2-sigv4.test.ts src/server/media/r2-object-storage.test.ts` → **7 passed**
- real R2 Node script (dev DB; credentials จาก `.env` โดยไม่พิมพ์ค่า): login 200; complete new 201 ready; complete duplicate 200 `duplicate_choice_required` candidate 1; duplicate-choice use_existing 200 same mediaId; attach portrait 200 revision 2; preview signed fetch 200 640×800 JPEG 18,236 bytes; browser image loaded=true (profile/list/tree), naturalWidth 256×320 header (thumbnail), no page error
- browser direct upload ผ่านจริงหลังตั้ง CORS (real R2): PUT 200, duplicate prompt/use_existing/upload_new/cancel, signed image display, library 3 cards loaded; test artifacts ถูกลบและคง real media 1 รายการ (`35d97fab-8765-46e0-b134-c0570be4334a`) ไว้ให้ตรวจ
- Final checks (`pnpm format:check`, `lint`, `typecheck`, `test`, `build`, `test:e2e`) → ผ่าน; unit **166 passed / 46 skipped**, r2 unit 7 passed, integration duplicate 3 + media library 4 passed, e2e **11 passed**

## ข้อจำกัด

- HEIC/WebP/iPhone จริง ยังไม่ได้ทดสอบผ่าน R2 (ทดสอบจริงเป็น JPEG 640×800 + browser upload JPEG 360×450); ต้องมีไฟล์ HEIC/อุปกรณ์จริงก่อนปิด
- production/proof DB migration `20261225030000_it011_media_input_sha256` ยังไม่ deploy (apply เฉพาะ `foundation_dev` ผ่าน wrapper)
- ไม่มี automated CORS test (พิสูจน์ด้วย browser จริง); axe automated ไม่ใช่ manual a11y audit; CI ผ่าน `gh` ยังตรวจไม่ได้
