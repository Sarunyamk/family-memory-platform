# ADR-0087 — IT-015 Slice 6D-B2b2b1: Draft scene media upload UI

วันที่: 2026-12-26
สถานะ: committed 2026-12-26 (`df660b1`) — implemented + local checks; ไม่มี migration ใหม่
เกี่ยวข้อง: [ADR-0085](0085-it015-slice6d-b2b1-scene-manager-ui.md), [ADR-0075](0075-it015-slice2-draft-scenes-and-media.md)

## การตัดสินใจ

- เพิ่มส่วนอัปโหลดรูป/วิดีโอใหม่ใน `MemorySceneManager`: file input (`image/jpeg/png/webp/heic/heif`, `video/mp4`), checkbox ยืนยันสิทธิ์, ปุ่ม `อัปโหลดและเพิ่มฉาก`
- Hook `uploadAndAdd(file, consent)`: ตรวจ consent → `requestMemoryDraftMediaUpload` (`POST .../draft/media-uploads`, K1 key `crypto.randomUUID()`, purpose image/video, `consentAttestation:true`, `aiGenerated:false`) → `putMediaUploadFile` (signed PUT จาก `@/features/members/utils/put-media-upload-file`) → `requestCompleteMediaUpload` (`POST .../media-uploads/{uploadId}/complete`, K2 key) → รับ `mediaId` → `addScene(mediaId)` ผ่าน `POST .../draft/scenes` เดิม
- Error ทุกช่วงแสดงข้อความรวม; ระหว่างอัปโหลดมีปุ่ม `ยกเลิกการอัปโหลด` (เรียก `DELETE /api/families/{familyId}/media-uploads/{uploadId}` และหยุด flow ด้วย run token); PUT ล้มเหลวจะ discard upload best-effort; retry ทำได้โดยเลือกไฟล์เดิมแล้วกดอัปโหลดอีกครั้ง; ยังไม่รองรับ duplicate-choice/consent-hold flow (อยู่ใน 6D-B2b2b2 ถัดไป)
- ใช้ utils เดิมของ member upload flow ชั่วคราว (ไม่สร้างโค้ดซ้ำ) — ไม่มี dependency/migration; ไม่มี `if (`/`switch (` ใน `.tsx`

## ไฟล์

- `src/features/memories/{utils/request-memory-draft-media-upload.ts,hooks/use-memory-scene-manager.ts,components/memory-scene-manager.tsx,constants/memories-content.ts}`
- Docs: ADR-0087, spec/STATUS/PROGRESS/README/shared-code-registry

## หลักฐาน

- `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test` (**229 passed / 46 skipped**), `pnpm build` → ผ่าน
- Browser smoke production build + dev DB/R2 (2026-12-26) ครบ 2 รอบ:
  - **Cancel during upload:** route hold PUT ภายนอก → initiate 200 → กด `ยกเลิกการอัปโหลด` → notice `ยกเลิกการอัปโหลดแล้ว` → `media_upload.status = cancelled`, ฉากใน draft ไม่เปลี่ยน, `pageerror` ว่าง
  - **Video upload:** อัปโหลด `proof-test.mp4` + consent → initiate/PUT/complete/POST scenes 200 → ฉากเพิ่ม 1→2 (`mediaType: video`) → ลบฉากคืน + ลบ media/upload/variant record (`cleaned: true`) → `pageerror` ว่าง
  - หมายเหตุ: object บน R2 ของไฟล์ทดสอบ (jpg/video) อาจยังเหลือ 2 object เล็ก ต้อง cleanup ภายหลัง; ยังไม่ได้ทดสอบ duplicate/consent-hold error UI, mobile 390, axe, e2e/integration

## ข้อจำกัด / งานถัดไป

- ต้องทดสอบ upload จริง (R2 signed PUT → complete → add scene) และ duplicate/consent/retry/cancel/cleanup UI ใน 6D-B2b2b2
- ยังไม่มี self-untag/consent UI, event date/audience/cover edit, conflict handling, upload progress
