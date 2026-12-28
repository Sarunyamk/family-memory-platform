# ADR-0102 — Motion backlog §15.2: AtteeMascot gaze panning

วันที่: 2026-12-26
สถานะ: committed 2026-12-26 (`ace8185`) — implemented + local checks + targeted browser smoke; ไม่มี migration/dependency ใหม่
เกี่ยวข้อง: [motion-requirements.md](../motion-requirements.md) §5, §7, §15.2; [ADR-0100](0100-motion-mascot-long-idle.md)

## การตัดสินใจ

- เพิ่ม **gaze panning** ให้ดวงตาของ `AtteeMascot` เมื่ออยู่ใน state `idle` หรือ `longIdle`:
  - ครอบ pupil/highlights แต่ละข้างด้วย `<g className="attee-eye-gaze">` (2 ตา) ภายใน `.attee-eye`
  - CSS `@keyframes att-e-gaze` (11s ease-in-out infinite): มองตรง → ซ้าย `-3.2px` → ตรง → ขวา `+3.2px` → ตรง
  - ใช้กับ `[data-mascot-state="idle"]`/`[data-mascot-state="longIdle"]` เท่านั้น (state อื่นไม่ขยับตา)
  - `AtteeMascot` เพิ่ม `data-mascot-active` (จาก `useAmbientActive`) → CSS `[data-mascot-active="false"] .attee-eye-gaze { animation-play-state: paused; }` หยุดเมื่อออกนอกจอ/ซ่อน tab
  - `prefers-reduced-motion: reduce` → `.attee-eye-gaze { animation: none !important; }`
  - `transform-box: fill-box` + `transform-origin: center` ให้Translate ทำงานในพิกัด SVG ของตาแต่ละข้าง
- เพิ่ม test ใน `attee-mascot.test.ts` (+1) ตรวจ 2 gaze groups, `data-mascot-active`, CSS keyframes/paused/reduced-motion

## Evidence

- `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test` (**246 passed / 46 skipped**, 77 passed / 14 skipped files; +1 test), `pnpm build` ผ่าน
- targeted browser smoke production build + dev DB (หน้า member profile, mascot idle) ผ่าน:
  - 2 gaze groups ต่อ mascot, `animationName=att-e-gaze`, duration `11s`, play state `running`, `data-mascot-active="true"`
  - ตรวจ phase ด้วย Web Animations API: ที่ 2400ms → `translateX(-3.2px)`, ที่ 7200ms → `translateX(3.2px)`
  - scroll mascot ออกนอกจอ → `data-mascot-active="false"` + `animationPlayState="paused"`; scroll กลับ → `"true"` + `"running"`
  - `prefers-reduced-motion: reduce` (reload) → ทุก `.attee-eye-gaze` `animationName="none"`
  - ไม่มี page errors; ไม่มี DB mutation (clear rateLimit เท่านั้น)
- **ไม่ได้รัน e2e/integration/axe รอบนี้ตามกฎ lightweight**; ยังไม่มี visual/device performance proof ของ gaze panning

## สถานะ backlog

- ปิด §15.2 “Gaze panning (มองไปรอบ ๆ) และ Idle อัตโนมัติ” ครบ (ADR-0100 + ADR-0102)
- ยังไม่ทำ: state triggers (`birthday`, `memoryFound`, `timeCapsule`, `goodbye`) ตาม flow, rapid state transition audit, Family Tree camera/layout morph/edge draw, Living Stories ambient, Easter eggs, device performance proof
