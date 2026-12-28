# ADR-0124 — Motion backlog M3.3: Living Stories reader ambient & scroll

วันที่: 2026-12-27
สถานะ: implemented + local checks + targeted browser smoke — committed 2026-12-27 (code `634bf69`); ไม่มี migration/dependency ใหม่
เกี่ยวข้อง: [motion-requirements.md](../motion-requirements.md) §5, §15.3, §15.10 M3; [ADR-0021](0021-story-published-edition-and-working-draft.md), [ADR-0024](0024-memories-audience-and-likes.md), [ADR-0094](0094-motion-ambient-photo-float-memories.md), [ADR-0119](0119-motion-memory-detail-scroll-reveal.md), [ADR-0121](0121-motion-memory-empty-mascot-peek.md)

## Decision note

- **Surface = Memory detail reader (Living Stories = Memories ตาม ADR-0021/0024):** mount `MemoryStoryAmbientScroll` เฉพาะ `storyReaderMode = !display.isDraftOnly` (published/archived story pages) — draft-only create/edit page ไม่มี ambient เลย; component อยู่ระดับหน้า (`<FamilyAppShell>` sibling) ไม่ได้ import/mount ใน `MemoryDraftMetadataForm`, `MemorySceneManager`, `MemoryCreateForm`; content wrapper เป็น `relative z-10` ส่วน ambient เป็น fixed `z-0` + `pointer-events: none` → อยู่หลังเนื้อหา ไม่บัง/ไม่แก้ฟอร์มหรือปุ่ม (หน้าของเจ้าของ published ที่มีฟอร์มแก้ไขเดิมยังมี ambient เป็นฉากหลังของหน้าอ่านเท่านั้น; archived reader ไม่มีฟอร์ม)
- **Ambient + scroll (`MemoryStoryAmbientScroll`):**
  - `useScroll()` วัด scroll หน้าปัจจุบัน → `useTransform`: far layer `y 0→-64px`, near layer `y 0→+92px` (parallax 2 ชั้น)
  - `useAmbientActive` ตั้ง `data-ambient-paused` เพื่อ pause CSS drift เมื่อ tab hidden/element offscreen (fixed element ยังใช้ pattern เดียวกับ ambient อื่น)
  - 6 mote ตกแต่ง (ใบไม้ 4 + จุดทอง/เขียว 2) อยู่ขอบ viewport; CSS `@keyframes our-story-mote-drift` (translate3d + rotate 11–18s alternate) เฉพาะ `prefers-reduced-motion: no-preference`; `::before` radial glow นุ่ม ๆ คงที่
  - แถบอ่าน progress `.our-story-progress` fixed top 3px (`md:left-16rem` ตรงแนว content นอก sidebar), `scaleX` ตาม `scrollYProgress`, z-index 40, `aria-hidden` — เป็น decorative ไม่ใช่ role=progressbar
  - Reduced motion: `useReducedMotion` ไม่ผูก style transform/scaleX; CSS `.our-story-progress { opacity: 0; transform: none !important }`, `.our-story-mote { animation: none }` → static; แก้ปัญหา SSR inline `scaleX(0)` ค้างหลัง hydration ใน reduced ด้วย `transform: none !important` (progress มองไม่เห็น/ไม่ขยับ)
  - `aria-hidden="true"`, `data-memory-story-ambient="true"`, `data-story-progress="true"`, `data-story-ambient-layer="far|near"`, `data-ambient-paused`; ไม่มี blur/dependency/API/schema; ไม่มี `if (`/`switch (` ใน `.tsx`; ไม่มี raw hex
- **ไม่แตะ editor/form:** ไม่มีการแก้ `MemoryDraftMetadataForm`/`MemorySceneManager`/`MemoryCreateForm` และ draft-only page ไม่มี ambient; การ scroll/reveal เดิม (M2.9) และ fan/peek (M3.1/M2.11) คงเดิม

## การเปลี่ยนแปลง

- `src/features/memories/components/memory-story-ambient-scroll.tsx` (ใหม่): ambient fixed layer, 2 parallax layers, 6 motes, progress bar, reduced fallback
- `src/features/memories/components/memory-story-ambient-scroll.test.ts` (ใหม่, +2 tests): CSS keyframes/motion-safe/reduced/progress override/no blur + wiring/`storyReaderMode = !display.isDraftOnly`/editor components untouched
- `src/app/families/[familyId]/memories/[memoryId]/page.tsx`: import + `{storyReaderMode ? <MemoryStoryAmbientScroll /> : null}`; content wrapper `relative z-10`
- `src/app/globals.css`: `.our-story-ambient*`, `.our-story-progress`, `.our-story-mote*`, `@keyframes our-story-mote-drift`, motion-safe/reduced overrides
- docs: ADR-0124 + updates

## Evidence

- Unit: `pnpm test` → **314 passed / 47 skipped** (101 passed / 14 skipped files; +2 tests)
- Checks: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm build` ผ่าน
- Targeted browser smoke production build + dev DB (`smoke-motion-story-ambient.mjs`; fixture published/archived memories + temp draft-only memory แล้วลบ, cleanup กลับ 2 memories):
  - **Desktop 1280×900 published detail:** ambient 1 จุด, `aria-hidden="true"`, pointer-events none, fixed, 6 motes `animationName: our-story-mote-drift`, progress opacity 1/height 3; top `scaleX 0`; scroll 55% → progress `scaleX 0.550`, far layer translateY `-35.2px`, near `+50.6px`, mote positions เปลี่ยน; overflow 0; axe `main` 0; no page errors; screenshot top/mid ตรวจแล้ว (ambient subtle หลังเนื้อหา)
  - **Reduced desktop:** progress opacity 0/computed transform none, motes animationName none, ambient animations 0; หลัง scroll computed transform progress/far/near คงเดิม (`none`), inline SSR `scaleX(0)` ถูก override; overflow 0; axe `main` 0; no page errors
  - **Mobile 390×844 touch:** progress offsetWidth 390/left 0/top 0/height 3, motes ภายใน viewport; scroll 55% → progress `scaleX 0.55`; overflow 0; axe `main` 0; screenshot ตรวจแล้ว; no page errors
  - **Draft-only vs archived:** draft-only temp memory → ambientCount 0, editForm/sceneManager present; archived fixture → ambientCount 1, editForm/sceneManager false, badge “เก็บถาวร” present; overflow 0; axe `main` 0; no page errors
  - รอบแรกพบปัญหา: reduced context ยังมี inline SSR `scaleX(0)` บน progress (computed transform จากสไตล์ inline) → เพิ่ม `.our-story-progress { transform: none !important }` ใน reduced override และปรับ smoke ตรวจ `offsetWidth`/computed transform; rerun ผ่านทั้งหมด
- **ไม่ได้รัน:** full e2e/integration/axe full-page/device/perf, Firefox/Safari/200% zoom, real-device visual/frame-rate; non-owner viewer published page (logic `!isDraftOnly`; archived reader ทดสอบแล้ว); reduced mobile; parallax ที่ scroll 100%/ย้อนกลับ; pause เมื่อ tab hidden (มี `useAmbientActive` pattern เดิม; ไม่ได้ simulate visibilitychange รอบนี้); performance/CLS/GPU; screenshot ช่วงเนื้อหา story โดยตรง (screens อยู่ top/55%/mobile); user opt-out สำหรับ ambient

## สถานะ backlog

- ปิด §15.3 **Ambient ในหน้าอ่านเรื่องราว Living Stories** และ §15.10 **M3.3 Living Stories ambient/scroll**
- ถัดไป: **M3.4 Life Comes Alive** → M5; Boards IT-013/014 + M4 หลังปิด Memories + Motion
