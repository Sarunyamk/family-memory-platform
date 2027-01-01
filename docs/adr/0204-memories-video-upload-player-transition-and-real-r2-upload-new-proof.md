# ADR-0204 — Memories verification: real-R2 `upload_new` persistence + video upload/player transition proof

วันที่: 2027-01-01
สถานะ: implemented + verified + committed 2027-01-01 (docs-only; no code change)
เกี่ยวข้อง: [spec IT-015](../../.scratch/it-015/spec.md), [ADR-0086](0086-it015-slice6d-b2b3-memory-scene-player-and-text.md), [ADR-0104](0104-it011-slice2c-3a-memory-upload-duplicate.md), [work-plan.md](../work-plan.md)

## บริบท / ขอบเขต

- ปิดหลักฐาน Phase 5 ที่ยังเปิดจาก `.scratch/it-015/spec.md` และ `STATUS.md`:
  1. **persistent real-R2 `upload_new` browser proof** — เดิม `smoke-memory-duplicate-ui.mjs` ทดสอบ duplicate `use_existing`/cancel ด้วย R2 จริง แต่ `upload_new` ใช้ mocked route
  2. **video upload/player transition** — ยังไม่เคยทดสอบ upload วิดีโอจริงผ่าน UI + player controls/transition
- **เอกสาร/หลักฐานเท่านั้น — ไม่มี code change, backend/API/schema/migration/dependency/Worker change**
- ไม่อยู่ในรอบนี้: full e2e/integration/security suites, Firefox/Safari/real device, HEIC/video ไฟล์จริงขนาดใหญ่/ครบ 10 นาที, perf/frame-rate trace, production R2/CDN proof

## หลักฐาน (browser smoke `smoke-memories-video-upload-new.mjs` — temp ไม่ commit; log `smoke-memories-video-upload-new-run1.log`)

- Production build `next start` + dev DB `foundation_dev` + R2 จริง; fixture owner/family/member ใหม่ + seed profile media (`nice-portrait-r2.jpg`) ผ่าน API; สร้าง memory draft ผ่าน UI; cleanup DB 0/0/0/0/0/0/0
- **Real-R2 duplicate `upload_new` (ไม่ mock):**
  - อัปโหลดไฟล์เดียวกับ seed profile media ผ่าน `#memory-scene-upload-file` + consent → duplicate group `พบไฟล์นี้ในคลังแล้ว` ปรากฏจริง
  - กด `อัปโหลดเป็นไฟล์ใหม่` → `POST .../duplicate-choice` 200 + `POST .../draft/scenes` 200
  - DB: scene ใหม่ใช้ `mediaId` ต่างจาก seed, media ใหม่ `type=image`, `purpose=memory_scene_image`, `inputSha256` เท่ากับ seed; reload detail แล้ว scene ยังอยู่ (persisted)
- **Video upload + player transition:**
  - อัปโหลด `proof-test.mp4` จริงผ่าน UI → scene POST 200; DB media `type=video`, `purpose=memory_scene_video`, `mimeType=video/mp4`, `durationSeconds=1`, มี `media_variant` poster
  - reload detail → player แสดง 2 ฉาก; กด `ฉากถัดไป`: wrapper `.memory-player-scene` เป็น `memory-player-scene--forward`, animation `memory-player-forward` duration `0.3s`; `<video controls playsinline aria-label="วิดีโอในความทรงจำ 2">` พร้อม signed R2 URL (TTL 60s, ไม่บันทึก URL ในเอกสาร/log), `readyState 0 → 4`, `errorCode null` หลังรอ
  - กด `ฉากก่อนหน้า`: `memory-player-scene--backward`, animation `memory-player-backward` `0.3s`
  - reduced-motion context: animationName `none`, opacity `1`, transform identity; video ยังแสดง
- **Accessibility/overflow/errors:** full-page axe desktop + mobile 390 (memory detail video scene) **2 states 0 violations**; overflow 3 states (desktop/mobile 390/reduced) doc/body 0, clipped 0; `pageErrors 0` (รวม CSP console errors)

## ข้อจำกัด / ต่อไป

- ทดสอบบน Chromium (desktop + mobile viewport) เท่านั้น — ยังไม่ทดสอบ Firefox/Safari/real device; video fixture เป็น MP4 1 วินาที ไม่ได้ทดสอบไฟล์ยาว/ขนาดใกล้ 100MB/10 นาที/ไฟล์เสีย/HEIC video
- ยังไม่รัน full e2e/integration/axe/security/perf suites, instrumented frame-rate/LCP/CLS/INP trace, production R2 CORS/CDN/HTTPS proof
- งานค้าง Phase 5 อื่นคงเดิม: IT-011 2C consent-hold/cleanup (OPEN-01), IT-016 security/privacy, IT-017 export, IT-018 privacy request, IT-024 audit expansion; production/proof migration deploy
