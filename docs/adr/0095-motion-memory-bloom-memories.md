# ADR-0095 — Motion backlog §15: Memory Bloom entrance on Memories cards

วันที่: 2026-12-26
สถานะ: committed 2026-12-26 (`237b96b`) — implemented + local checks + targeted browser smoke; ไม่มี migration/dependency ใหม่
เกี่ยวข้อง: [motion-requirements.md](../motion-requirements.md) §4, §9, §15.5, §15.8; [ADR-0094](0094-motion-ambient-photo-float-memories.md)

## การตัดสินใจ

- เพิ่ม **Memory Bloom** entrance ให้การ์ดในรายการ Memories (`MemoryCard`):
  - CSS `@keyframes memory-bloom-in` — opacity 0→1, translateY 14px→0, scale 0.94→1; ใช้ transform/opacity เท่านั้น (ไม่มี layout shift)
  - รันเฉพาะใน `@media (prefers-reduced-motion: no-preference)`; `prefers-reduced-motion: reduce` → `animation: none; opacity: 1; transform: none`
  - ใช้ token กลางจริงผ่าน `buildMemoryBloomStyle(index)` (`src/features/memories/utils/build-memory-bloom-style.ts` + test):
    - duration/easing จาก `MOTION_MOODS.reflective` (0.9s, `ease-in-out` แปลงเป็น CSS easing)
    - stagger delay จาก `MOTION_LEVELS.micro.seconds` × (index mod 4)
    - ส่งค่าเป็น CSS variables `--memory-bloom-duration` / `--memory-bloom-ease` / `--memory-bloom-delay` บน `<article>`
  - `MemoryCard` เปลี่ยน prop `floatVariant` → `itemIndex` ใช้ทั้ง bloom style และ `AmbientPhotoFloat` variant (ไม่กระทบไฟล์อื่นนอก Memories)
- Bloom เล่นตอนการ์ด mount (initial load / เปลี่ยนแท็บตัวกรอง / โหลดเพิ่ม) และไม่เล่นซ้ำเมื่อ like toggle (key เดิม) — ไม่บล็อกการอ่านหรือปุ่มใด ๆ

## Evidence

- `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test` (**235 passed / 46 skipped**, 73 passed / 14 skipped files; +2 tests), `pnpm build` ผ่าน
- targeted browser smoke production build + dev DB ผ่าน:
  - รายการ Memories (desktop 1280): 2 การ์ด `.memory-bloom`, `animationName=memory-bloom-in`, duration `0.9s`, delay `0s`/`0.18s`; ตรวจ intermediate frame (pause ที่ 150ms) ได้ opacity `0.056` + transform `matrix(0.943…, 13.21…)`; หลังจบ opacity `1` + identity matrix; `document.getAnimations()` มี `memory-bloom-in` 2 รายการ (finished)
  - ambient photo float ยังทำงาน (`animationName=ambient-photo-float`)
  - mobile 390: `scrollWidth=390`, ไม่มี overflow
  - `prefers-reduced-motion: reduce`: `animationName=none`, opacity `1`, `transform=none`
  - ไม่มี page errors
- **ไม่ได้รัน e2e/integration/axe รอบนี้ตามกฎ lightweight**; ยังไม่มี real-device performance/FPS proof; Fan Spread/Pull-out/Page Curl/Cover Closing (§15.4) ยังไม่ทำ

## สถานะ backlog

- ปิด §9 signature “Memory Bloom” สำหรับ Memories list cards — ดู `motion-requirements.md` §4/§9/§15.5
- §15.8 Motion Levels/Moods adoption: เริ่มใช้ `MOTION_MOODS.reflective` + `MOTION_LEVELS.micro` ใน `buildMemoryBloomStyle` แล้ว แต่ component อื่นยังใช้ `MOTION_DURATIONS` เดิม — คงข้อนี้เปิดไว้
- ยังไม่ทำ: Living Stories ambient, Fan Spread/Pull-out/Page Curl, Family Tree motion, mascot triggers/timeout, emotional triggers, Easter eggs, real-device performance proof ฯลฯ
