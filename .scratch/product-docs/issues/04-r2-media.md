# 04 — ตรวจสอบ Cloudflare R2 และ media pipeline

Type: research
Status: open
Blocked by: none
Created: 2026-12-17

## Question

ตรวจสอบความเป็นไปได้และข้อจำกัดของ media pipeline สำหรับ Our Roots:

- **Cloudflare R2:** private bucket, presigned PUT/GET, CORS, lifecycle, versioning, object size limits, free tier/egress/ops, signed URL expiry, checksum/metadata, การแยก original/derived
- **Image processing:** สร้าง thumbnail 400px และ preview 1200px, strip GPS/metadata สำหรับ preview, decode/validate magic bytes, ตรวจรูปเสีย; ทางเลือก Sharp บน Vercel vs worker/Cloudflare Images/บริการอื่น และข้อจำกัด runtime/ขนาด
- **Audio/Video:** ตรวจ metadata/codec/duration, thumbnail/poster, browser-compatible formats (MP4 H.264/AAC, WebM/Opus ถ้าจำเป็น) และข้อจำกัด MP4 ที่ browser เล่นไม่ได้; ทางเลือก ffprobe/ffmpeg, Cloudflare Stream, Mux หรือบริการอื่น; ผลกระทบต่อไฟล์ proposed limits (image 15MB, audio 30MB, video 100MB)
- **Captions/transcript:** แนวทางเก็บข้อความ caption/transcript (manual หรือบริการถอดเสียง) โดยไม่บังคับซื้อบริการ
- **Direct upload & cleanup:** ขั้นตอน presign → upload → finalize/validate → ready, failed upload cleanup, virus/executable/SVG/HTML denial
- **ต้นทุน/โควตา/license** ที่ต้องรู้ และข้อเสนอแนะสถาปัตยกรรมที่แบ่งงานระหว่าง Vercel กับบริการภายนอก

== โหมด: AFK ==
ทำโดย subagent เท่านั้น: ตรวจ official docs/pricing ปัจจุบัน บันทึกผลที่ `.scratch/product-docs/research/04-r2-media.md` แล้วเติม `## Answer` + ตั้ง `Status: resolved` โดยไม่แตะ `map.md` หรือ ticket อื่น

## Answer

<!-- เติมเมื่อ resolved -->
