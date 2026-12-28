# ADR-0097 — Motion backlog §15: Scene player prev/next transition

วันที่: 2026-12-26
สถานะ: committed 2026-12-26 (`62d05fe`) — implemented + local checks + targeted browser smoke; ไม่มี migration/dependency ใหม่
เกี่ยวข้อง: [motion-requirements.md](../motion-requirements.md) §4, §15; [ADR-0086](0086-it015-slice6d-b2b2a-scene-player-ui.md)

## การตัดสินใจ

- เพิ่ม transition เมื่อเปลี่ยนฉากใน `MemoryScenePlayer` (`ฉากก่อนหน้า`/`ฉากถัดไป`):
  - `useMemoryScenePlayer` เก็บ `direction` (`initial | forward | backward`) โดยใช้ pure helper `resolveMemorySceneDirection(fromIndex, toIndex)` (`src/features/memories/utils/resolve-memory-scene-direction.ts` + test)
  - content wrapper (`media + ข้อความฉาก`) ใช้ `key={scene.sceneId}` และ class `memory-player-scene--forward` / `--backward`
  - CSS: `@keyframes memory-player-forward` (opacity 0→1, translateX 14px→0) และ `@keyframes memory-player-backward` (opacity 0→1, translateX -14px→0) duration 0.3s `cubic-bezier(0.2, 0.8, 0.2, 1)`; ปุ่ม/ตัวเลขฉาก/หัวข้อไม่กระพริบ
  - `prefers-reduced-motion: reduce` → `animation: none; opacity: 1; transform: none` (เปลี่ยนฉากทันที)
  - ใช้ transform/opacity เท่านั้น; `AmbientPhotoFloat` ของรูปยังทำงานต่อ; รองรับทั้งรูปและวิดีโอเพราะครอบ wrapper เดียวกัน
- อัปเดต `docs/motion-requirements.md` §4 เพิ่มแถว “เปลี่ยนฉากใน Memory Player”

## Evidence

- `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test` (**239 passed / 46 skipped**, 75 passed / 14 skipped files; +2 tests), `pnpm build` ผ่าน
- targeted browser smoke production build + dev DB (เพิ่มชั่วคราว `memory_published_scene` แถวที่ 2 เพื่อให้มี 2 ฉาก แล้วลบออกหลังทดสอบ) ผ่าน:
  - เริ่มต้น: counter `ฉากที่ 1 จาก 2`, ไม่มี animation (`animationName=none`)
  - กด `ฉากถัดไป`: wrapper เป็น `memory-player-scene--forward`, `animationName=memory-player-forward`, duration `0.3s`, running; pause ที่ 60ms ได้ opacity `0.682` + translateX `4.45px`; หลัง 400ms settled opacity `1` + identity matrix; counter `ฉากที่ 2 จาก 2` + ข้อความฉากใหม่
  - กด `ฉากก่อนหน้า`: `memory-player-backward`, `animationName=memory-player-backward`, duration `0.3s`, เริ่ม translateX `-14px`, counter/ข้อความกลับฉากเดิม
  - mobile 390 ระหว่าง transition: `scrollWidth=390`, ไม่มี overflow
  - `prefers-reduced-motion: reduce`: class ยังเป็น forward แต่ `animationName=none`, opacity `1`, transform `none`, เนื้อหาเปลี่ยนทันที
  - ไม่มี page errors; ลบแถว published scene ชั่วคราว + clear rateLimit ใน `finally`
- **ไม่ได้รัน e2e/integration รอบนี้ตามกฎ lightweight**; ยังไม่มี real-device performance proof; not tested video scene transition (wrapper เดียวกัน)

## สถานะ backlog

- ปิดงาน scene player prev/next transition (บันทึกใน motion-requirements §4)
- ยังไม่ทำ: Member image upload Polaroid, Page Curl/Cover Closing, Fan Spread/Pull-out, Living Stories ambient, Family Tree motion, mascot triggers, emotional triggers, Easter eggs, device performance proof
