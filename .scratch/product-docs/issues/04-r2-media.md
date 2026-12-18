# 04 — ตรวจสอบ Cloudflare R2 และ media pipeline

Type: research
Status: resolved
Blocked by: none
Created: 2026-12-17

## Progress

- Owner: research_media (subagent, coordinated by main agent)
- Claimed: 2026-12-18
- Scope: official-source research under zero-budget/free-library requirement; no provider selection or implementation
- Completed: 2026-12-18 — official docs/pricing checked; report covers all research questions and explicitly records unknown account/runtime facts
- Next action: main agent integrates report; media decisions and zero-budget provider fit remain open, no implementation/provider selection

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

ผลวิจัยและ sources ที่ตรวจวันที่ 2026-12-18: [รายงาน R2/media](../research/04-r2-media.md)

- Private R2/presigned upload และ derived ทำได้; CORS, checksum support, lifecycle delay, ไม่มี S3 versioning และ proposed 15/30/100 MB ต้องแยกจาก runtime feasibility
- R2 ฟรี 10 GB-month + 1M A + 10M B ต่อเดือนและ egress ฟรี แต่ไม่พบ hard cap รับประกันบิลศูนย์; Workers spend limit ไม่ครอบคลุม R2 ข้อกำหนดบัตร/checkout ของบัญชีจริงยังไม่ยืนยัน (product page กล่าว no card แต่ docs ให้ checkout subscription) ไม่อนุมัติ provider ด้วยเหตุว่ามี free tier
- Sharp/Node หรือ Images Free binding เป็นทางเลือกภาพ; Workers Free ไม่เหมาะ native processing/transcode เดิม; Vercel body 4.5 MB จึงต้อง direct upload รูปใหญ่และ fetch ฝั่ง processor
- MP4 ไม่รับประกัน H.264/AAC หรือเล่นได้; ffprobe/FFmpeg ต้องตรวจ codec/duration และ exact build/license/CPU; Stream storage มีค่าใช้จ่าย; Mux มี no-card Free จริงแต่เก็บเพียง 10 assets จึงยังไม่พอรับรองคลังครอบครัว ไม่เลือก library/provider
- บันทึก pipeline quarantine → validate → immutable original/derived → ready, cleanup 24 ชม., reference-aware purge, manual captions และ quota accounting รวม backup/export; พบ ADR-0006 TTL ≤5 นาทีขัด ADR-0007 export link 7 วันให้ decision owner ยืนยัน semantics
- Resolved หมายถึงงานวิจัยครบพร้อม unknowns ที่ระบุ ไม่ใช่ zero-budget feasibility ผ่านหรือ Phase 0 gate ผ่าน; ยังไม่มี benchmark/signup/scaffold/code และยังต้องคุย library/coding conventions กับผู้ใช้หลังเอกสารพร้อม
