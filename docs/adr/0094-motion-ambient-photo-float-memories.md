# ADR-0094 — Motion backlog §15: ambient photo float in Memories

วันที่: 2026-12-26
สถานะ: committed 2026-12-26 (`6bd0f1e`) — implemented + local checks + targeted browser smoke; ไม่มี migration/dependency ใหม่
เกี่ยวข้อง: [motion-requirements.md](../motion-requirements.md) §5, §15.3; [ADR-0093](0093-it015-slice6d-closure-verification.md)

## การตัดสินใจ

- เพิ่ม shared component `AmbientPhotoFloat` (`src/components/motion/ambient-photo-float.tsx`, client leaf) ห่อ frame รูปภาพแบบอ่านอย่างเดียว:
  - ใช้ `useAmbientActive` เดิม → `data-ambient-paused` หยุด animation เมื่อออกนอก viewport หรือซ่อน tab
  - รองรับ `variant` (stagger 0–3) ผ่าน CSS class `ambient-photo-float--1..3`
- CSS ใน `src/app/globals.css`: `@keyframes ambient-photo-float` translate3d ±4px + rotate ±0.4deg + scale 1.03, 9–12s ease-in-out alternate; ภายใต้ `prefers-reduced-motion: no-preference` เท่านั้น; `prefers-reduced-motion: reduce` → `animation: none; transform: none`
- ใช้กับ Memories surfaces ที่อ่านอย่างเดียวเท่านั้น: การ์ดในรายการ Memories (`MemoryCard` cover), การ์ดฉากรูปภาพในหน้า detail, รูปภาพใน `MemoryScenePlayer` — **ไม่ใช้**กับ video poster, ฟอร์ม/ตัวจัดการฉาก/อัปโหลด
- `MemoryCard` รับ `floatVariant` จาก index ของรายการเพื่อให้แต่ละการ์ดเหลื่อมจังหวะกัน; player ใช้ `key={scene.sceneId}` + `currentIndex` ให้ภาพเปลี่ยนตามฉาก
- เพิ่ม unit test `ambient-photo-float.test.ts` (+2) ตรวจการใช้ `useAmbientActive`, `data-ambient-paused`, variant classes และกฎ CSS reduced-motion/keyframes

## Evidence

- `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test` (**233 passed / 46 skipped**, 72 passed / 14 skipped files), `pnpm build` ผ่าน
- targeted browser smoke production build + dev DB ผ่าน:
  - รายการ Memories (desktop 1280): พบ 2 `.ambient-photo-float`, `animationName=ambient-photo-float`, play state `running`, `transform` เปลี่ยนภายใน 900ms, ไม่มี overflow
  - หน้า detail: พบ 2 floats; ตอนอยู่นอกจอ `data-ambient-paused=true` + play state `paused`; scroll เข้า view → `false` + `running` + `transform` เปลี่ยน; scroll กลับ → `paused` อีกครั้ง
  - mobile 390 (รายการ Memories): `scrollWidth=390`, ไม่มี overflow
  - `prefers-reduced-motion: reduce`: `animationName=none`, `transform=none`
  - ไม่มี page errors
- **ไม่ได้รัน e2e/integration/axe รอบนี้ตามกฎ lightweight**; ยังไม่ได้ทำ real-device GPU/FPS proof (§15.3 bullet performance ยังเปิด); Gallery page ยังไม่มีในระบบ

## สถานะ backlog

- ปิด §15.3 bullet “ภาพถ่ายเด่นลอยขึ้นลงเบา ๆ ใน Memories/Gallery จริง” สำหรับ Memories (list/detail/player) — ดู `motion-requirements.md` §5 / §15.3
- ยังไม่ทำ: ambient ใน Living Stories, mobile performance/device proof, Memory Bloom/Fan Spread/Pull-out/Page Curl, Family Tree motion, mascot triggers, Motion Levels adoption ฯลฯ ตาม §15
