# ADR-0119 — Motion backlog M2.9: Memory detail scroll reveal

วันที่: 2026-12-27
สถานะ: implemented + local checks + targeted browser smoke — committed 2026-12-27 (code `a9b6fd3`); ไม่มี migration/dependency ใหม่
เกี่ยวข้อง: [motion-requirements.md](../motion-requirements.md) §15.11 M2.9; [requirements.md](../requirements.md) a11y/reduced-motion; [ADR-0095](0095-motion-memory-bloom-memories.md), [ADR-0118](0118-motion-scene-player-closing-card.md)

## Decision note

- **ใช้ `ScrollReveal` เดิมกับส่วนอ่านอย่างเดียวของหน้า Memory detail เท่านั้น:** ห่อเฉพาะ read-only presentation blocks 3 จุด — (1) hero header (`<header>` + แถว badges ในการ์ดเดียว คง `gap-6 sm:gap-8` เดิม), (2) `MemoryScenePlayer` (`delay={0.04}`), (3) scene list `<ol>` หรือ `EmptyState` เมื่อไม่มีฉาก (`delay={0.08}`)
- **ห้าม animate ฟอร์ม/editor:** `MemoryLifecycleActions`, `MemoryDraftMetadataForm`, `MemorySceneManager`, `MemoryTagActions`, ส่วน Like (`MemoryLikeControl`) ไม่ถูกห่อ `ScrollReveal` และไม่มีการแก้ component ฟอร์ม/editor เหล่านั้นเลย; draft-only page จึง animate เฉพาะ header/player/scenes
- **Once + transform/opacity only:** `ScrollReveal` เดิมใช้ `whileInView` + `viewport={{ once: true, amount: 0.2 }}`, `initial` opacity 0/y 18 → `whileInView` opacity 1/y 0, duration `MOTION_DURATIONS.activity` 0.6s, `MOTION_EASING.out`; wrapper ไม่ unmount → เลื่อนออก/กลับไม่ replay; ไม่มี blur/`display:none`/layout shift
- **Reduced motion static ตั้งแต่ paint แรก:** เพิ่ม `data-scroll-reveal="true"` ที่ root ของ `ScrollReveal` และ CSS override ใน `globals.css`:
  `@media (prefers-reduced-motion: reduce) { [data-scroll-reveal="true"] { opacity: 1 !important; transform: none !important; } }`
  แก้ปัญหา SSR/hydration flash ที่ `useReducedMotion()` ยังไม่ทราบค่าบน server แล้ว initial style เป็น opacity 0/y 18 — ผู้ใช้ reduced motion จึงเห็นเนื้อหานิ่งทันทีตั้งแต่ก่อน hydration, หลัง hydration ยัง duration 0/static; มีผลกับ consumer เดิมของ `ScrollReveal` (home/family/profile) ในทางที่ดีขึ้น
- ไม่เพิ่ม API/schema/migration/dependency; ไม่มี `if (`/`switch (` ใน `.tsx`; ไม่มี raw hex

## การเปลี่ยนแปลง

- `src/components/motion/scroll-reveal.tsx`: เพิ่ม `data-scroll-reveal="true"` ที่ `motion.div` (พฤติกรรม animation เดิมไม่เปลี่ยน)
- `src/app/globals.css`: reduced-motion override `[data-scroll-reveal="true"] { opacity: 1 !important; transform: none !important; }`
- `src/app/families/[familyId]/memories/[memoryId]/page.tsx`: import `ScrollReveal`; ห่อ header+badges, `MemoryScenePlayer`, scene `<ol>`/`EmptyState` เท่านั้น (ไม่ห่อ lifecycle/form/scene manager/tags/likes)
- `src/features/memories/components/memory-detail-scroll-reveal.test.ts` ( নতুন, +2 tests): ตรวจ `ScrollReveal` once/reduced/data attr/CSS override + ตรวจว่ามี 4 conditional/read-only blocks และไม่มี editor/form อยู่ใน reveal wrapper
- docs: ADR-0119 + updates

## Evidence

- Unit: `pnpm test` → **299 passed / 47 skipped** (94 passed / 14 skipped files; +2 tests)
- Checks: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm build` ผ่าน
- Targeted browser smoke production build + dev DB (`smoke-motion-scroll-reveal.mjs`; fixture detail `ทริปเชียงใหม่` + temp draft, cleanup กลับ 2 memories):
  - **Desktop 1280×800:** `[data-scroll-reveal="true"]` 3 wrappers (header/player/scenes). Header animates on load: `opacity 0.001 / translateY 18px` → `0.943 / 1.03px` → `1 / none`; player/scenes initially hidden `0.001 / 18px` outside viewport (`top 3185 / 4234px`); scroll → player `0.057 / 17.0px` → `0.95 / 0.89px` → `1 / none`; scenes `0.004 / 17.94px` → `0.946 / 0.97px` → `1 / none`. Scroll away/back: history lengths unchanged (39 each), `getAnimations()` 0 → **once/no replay**. overflow 0; axe `main` 0; no page errors
  - **Reduced desktop:** ทั้ง 3 wrappers computed `opacity 1 / transform none` ตั้งแต่ history frame แรก (1 frame), `getAnimations()` 0; หลัง scroll ยังคงเดิม; overflow 0; axe `main` 0; no page errors. (รอบแรกก่อนเพิ่ม CSS override พบ reduced context ถูก SSR render opacity 0.001 ชั่วคราวก่อน hydration — แก้แล้วทดสอบซ้ำผ่าน)
  - **Mobile 390×844 touch:** header `0.001 / 18px` → `0.951 / 0.88px` → `1 / none`; player/scenes reveal เมื่อ scroll ถึง `1 / none`; layout boxes 16–374 / 33–357 ภายใน viewport; overflow 0; axe `main` 0; screenshot ตรวจแล้ว; no page errors
  - **Draft-only editor:** สร้าง draft ชั่วคราว + 1 ฉาก → wrappers 3 (header/player/scene list); `MemoryDraftMetadataForm` และ `MemorySceneManager` ไม่อยู่ใน `[data-scroll-reveal="true"]` (`inReveal: false`), opacity 1 / transform none / 0 animations ทั้งก่อนและหลัง scroll; overflow 0; axe `main` 0; no page errors; ลบ draft ผ่าน API
- **ไม่ได้รัน:** full e2e/integration/axe full-page/device/perf, Firefox/Safari/200% zoom, real-device visual/frame-rate; empty-scenes state (EmptyState wrapper) ใน browser; regression ของ `ScrollReveal` consumer อื่น (home/family/profile) หลังเพิ่ม data attr/CSS override; reduced motion บน mobile; desktop screenshot; CLS/performance measurement เต็มรูปแบบ

## สถานะ backlog

- ปิด §15.11 **M2.9 Memory detail scroll reveal**
- ถัดไป: **M2.10 Seasonal & time-based mascot variants** → M2.11 Mascot peek → M3 → M5; Boards IT-013/014 + M4 หลังปิด Memories + Motion
