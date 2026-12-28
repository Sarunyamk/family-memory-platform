# ADR-0121 — Motion backlog M2.11: Mascot peek on Memory empty states

วันที่: 2026-12-27
สถานะ: implemented + local checks + targeted browser smoke — committed 2026-12-27 (code `1bf0088`); ไม่มี migration/dependency ใหม่
เกี่ยวข้อง: [motion-requirements.md](../motion-requirements.md) §15.2, §15.11 M2.11; [ADR-0113](0113-motion-memory-found-after-publish.md), [ADR-0118](0118-motion-scene-player-closing-card.md), [ADR-0119](0119-motion-memory-detail-scroll-reveal.md), [ADR-0120](0120-motion-mascot-seasonal-time-variants.md)

## Decision note

- **Surface decision (หลังตรวจ state wiring §15.2):** เลือกใช้ empty states กับ mascot `state="empty"` — (1) `MemoriesExplorer` empty state เมื่อตัวกรองได้ 0 รายการ และ (2) Memory detail scenes-empty state เมื่อ `display.scenes.length === 0` (เดิม `EmptyState` ไม่มี illustration)
- **ไม่ซ้ำกับ M2.3/M2.8:** `memoryFound` ยังคงอยู่เฉพาะ inline success notice หลัง publish 200 ใน `MemoryLifecycleActions` (M2.3) และไม่เพิ่ม mascot/handler ใด ๆ ใน `MemorySceneClosingCard` หรือท้าย player (M2.8) — จึงไม่มีการ์ด/notice ซ้ำหรือ trigger `memoryFound` เพิ่ม; `MemoryLifecycleActions` ไม่ถูกแก้
- **`MemoryMascotPeek` component:** wrapper server-safe (`src/features/memories/components/memory-mascot-peek.tsx`, ไม่มี `use client`) ครอบ `<AtteeMascot size="md" state="empty" />` ภายใน `div[data-memory-mascot-peek="empty"].our-mascot-peek.flex.h-36.justify-center.overflow-hidden`; mascot เป็น decorative `aria-hidden="true"` โดย default — ข้อความ empty state เป็นตัวสื่อความหมาย; seasonal/time overlay ของ M2.10 ยังทำงานภายใน mascot ตามปกติ (วันที่ปัจจุบันช่วงปีใหม่จึงเห็นธีมปีใหม่ใน peek)
- **CSS-only peek motion:** `.our-mascot-peek` + `@keyframes our-mascot-peek-in` — opacity 0→1, translateY 22px→0, 420ms `cubic-bezier(0.2, 0.8, 0.2, 1)` `both` เฉพาะ `@media (prefers-reduced-motion: no-preference)`; `overflow-hidden` ทำให้ mascot ดูโผล่ขึ้นมาจากขอบการ์ด; reduced motion override `animation:none; opacity:1; transform:none` = static ทันที; transform/opacity เท่านั้น ไม่มี blur/`display:none`/animation-delay/JS timer
- **Interaction กับ M2.9:** EmptyState ของ scenes-empty อยู่ใน `ScrollReveal` เดิม (`delay 0.08`) — ถ้า mount นอกจอ peek อาจจบก่อนแล้วเห็น mascot นิ่งตอน scroll เข้ามา; ไม่หน่วง/ไม่บล็อกเนื้อหาและ reduced motion static ทั้งคู่
- ไม่มี schema/API/migration/dependency ใหม่; ไม่มี `if (`/`switch (` ใน `.tsx`; ไม่มี raw hex

## การเปลี่ยนแปลง

- `src/features/memories/components/memory-mascot-peek.tsx` (ใหม่): `MemoryMascotPeek` wrapper `data-memory-mascot-peek="empty"` + `AtteeMascot state="empty"`
- `src/features/memories/components/memory-mascot-peek.test.ts` (ใหม่, +2 tests): CSS keyframes/motion-safe/reduced/no blur + wiring list/detail empty states/no `memoryFound` duplicate
- `src/features/memories/components/memories-explorer.tsx`: empty state illustration เปลี่ยนเป็น `<MemoryMascotPeek />` (error state ยังใช้ `state="error"` เดิม)
- `src/app/families/[familyId]/memories/[memoryId]/page.tsx`: scenes-empty `EmptyState` เพิ่ม `illustration={<MemoryMascotPeek />}`
- `src/app/globals.css`: `@keyframes our-mascot-peek-in`, `.our-mascot-peek` motion-safe + reduced override
- docs: ADR-0121 + updates

## Evidence

- Unit: `pnpm test` → **304 passed / 47 skipped** (96 passed / 14 skipped files; +2 tests)
- Checks: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm build` ผ่าน
- Targeted browser smoke production build + dev DB (`smoke-motion-mascot-peek.mjs`; list empty state ใช้ mocked empty `status=published` response กับ fixture family, detail empty ใช้ temp draft ไม่มีฉากแล้วลบ; cleanup กลับ 2 memories):
  - **Desktop 1280×900 list (mock):** กดแท็บ “เผยแพร่” → empty title “ยังไม่มีความทรงจำที่เผยแพร่”; `[data-memory-mascot-peek="empty"]` 1 จุด, mascot `state="empty"`/`aria-hidden="true"`; `.our-mascot-peek` animationName `our-mascot-peek-in`/duration `0.42s`, initial opacity 0/translateY 22px → mid `opacity 0.662 / translateY 7.44px` → settled `opacity 1 / identity`; overflow 0; axe `main` 0; no page errors
  - **Reduced desktop list:** animationName none, animations `[]`, opacity 1/transform none, mascot state empty/aria-hidden true; overflow 0; axe `main` 0; no page errors
  - **Mobile 390×844 touch list:** peek running → mid `0.662 / 7.44px` → settled 1/identity; box 143.6–246.4 width 102.8 height 144 ภายใน viewport; overflow 0; axe `main` 0; screenshot ตรวจแล้ว (mascot อยู่กลาง empty card + ธีมปีใหม่จาก M2.10); no page errors
  - **Detail scenes-empty (real draft ไม่มีฉาก):** peek 1 จุดใน scenes section, อยู่ใน `ScrollReveal` wrapper, animationName `our-mascot-peek-in`, mascot `state="empty"`; ไม่มี closing card, ไม่มี peek ใน draft metadata form/scene manager; scroll → settled opacity 1/identity; overflow 0; axe `main` 0; no page errors; cleanup draft ผ่าน API (family memories 2)
- **ไม่ได้รัน:** full e2e/integration/axe full-page/device/perf, Firefox/Safari/200% zoom, real-device visual/frame-rate; real empty family/list (ฝั่งรายการใช้ mocked empty API), reduced detail empty state, mobile detail empty state, empty state ของแท็บทั้งหมด/เก็บถาวร, desktop screenshot, performance/visual regression, peek replay เมื่อสลับตัวกรองหลายรอบ, state wiring ของ mascot states อื่นนอก `empty` (§15.2 ยังเปิดต่อ)

## สถานะ backlog

- ปิด §15.11 **M2.11 Mascot peek on Memory empty states** → M2.1–M2.11 ครบแล้ว (remaining motion: M3, M4 Boards, M5 QA/device)
- ถัดไป: **M3 Memories/Life Book physical & scroll** (Fan Spread/Pull-out, Page Curl/Cover Closing, Living Stories ambient, Life Comes Alive) → M5; Boards IT-013/014 + M4 หลังปิด Memories + Motion
