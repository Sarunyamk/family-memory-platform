# ADR-0123 — Motion backlog M3.2: Life Book reader page curl & cover closing

วันที่: 2026-12-27
สถานะ: implemented + local checks + targeted browser smoke — committed 2026-12-27 (code `fbd6b67`); ไม่มี migration/dependency ใหม่
เกี่ยวข้อง: [motion-requirements.md](../motion-requirements.md) §8, §15.4, §15.10 M3; [ADR-0060](0060-shared-polish-home-login-transitions-and-profile-book.md), [ADR-0109](0109-motion-card-to-book-shared-element.md), [ADR-0115](0115-motion-verified-checkmark-rollout.md), [ADR-0122](0122-motion-memory-scene-fan-spread.md)

## Decision note

- **Surface:** Member profile Life Book section (`MemberLifeBookSection`) — เพิ่ม optional `MemberLifeBookReader` ระหว่าง header กับ `<ul>` การ์ดเดิม; รายการการ์ด Life Book เดิมยังอยู่ตลอดเป็น fallback/ทางเลือกสำหรับ touch/keyboard/screen reader และไม่ถูกแก้; reader ใช้ข้อมูลจริง `LifeBookMemoryView` (วันที่/เก็บถาวร/ชื่อเรื่อง/สรุปถูกใจ) + `ButtonLink` ไปหน้า Memory detail (`/families/[familyId]/memories/[memoryId]`)
- **Reader state (`useMemberLifeBookReader(memoryCount, reduceMotion)`):** ปิดเริ่มต้น; ปุ่ม toggle จริง “เปิดหนังสืออ่านทีละเรื่อง”/“ปิดหนังสือ” (`aria-expanded`, disabled ระหว่าง closing); เปิด → cover เปิด (`coverOpen = open && !closing`), แสดงหน้า + ปุ่ม “หน้าก่อนหน้า”/“หน้าถัดไป” (disabled ที่ขอบ) + counter `role="status"`/`aria-live="polite"` “หน้า X จาก N”; ปิด (motion-safe) → state `closing` คงหน้าไว้ 460ms ให้ cover ปิดทับแล้ว unmount หน้า (timer cleanup); reduced motion → เปิด/ปิดทันทีไม่รอ timer; `resolveLifeBookTurnDirection(from, to)` คืน `next`/`prev`/`null`; `turnNonce` key ให้ animation page curl เล่นใหม่ทุกครั้งที่เปลี่ยนหน้า
- **Shared `Button` primitive:** เพิ่ม optional `aria-expanded` passthrough (เดิม primitive ไมส่ง prop นี้ ทำให้ toggle ไม่มีสถานะ expanded ใน smoke) — backward compatible กับ caller เดิม
- **CSS 3D + fallback:**
  - `.our-life-book-stage { perspective: 1100px; overflow-hidden }`, `.our-life-book { transform-style: preserve-3d }`
  - Cover: `.our-life-book-cover` `transform-origin: left center`, `backface-visibility: hidden`, z-index 2, `translate`/`rotateY(0deg)` ↔ `rotateY(-108deg)` เมื่อ `[data-life-book-open="true"]`, transition transform 460ms `cubic-bezier(0.2, 0.8, 0.2, 1)`
  - Page curl: `.our-life-book-page` `transform-origin: left center`, backface hidden; `@keyframes our-life-book-page-next` (opacity 0.55 + `rotateY(26deg) translateX(12px)` → opacity 1 + rotateY(0) translateX(0)), `our-life-book-page-prev` (`rotateY(-22deg) translateX(-10px)` → 0), duration 460ms `cubic-bezier(0.2, 0.8, 0.2, 1) both`; `::after` curl shadow `our-life-book-curl-shadow` opacity 0.55→0 ด้วย `color-mix(var(--or-ink))` gradient; ไม่มี blur
  - Reduced motion: `.our-life-book-cover { transition: none }`, page curl `animation: none`, `::after` animation none/opacity 0 (`1e-05s` computed) — เปลี่ยนหน้าทันที/ปิดทันที; ไม่มี schema/API/migration/dependency; ไม่มี `if (`/`switch (` ใน `.tsx`; ไม่มี raw hex ใน component
- **ไม่แตะ M3.1/M2.9:** reader ใหม่แยกจาก fan/scroll reveal; การ์ด Life Book เดิมคงรูปแบบ; ไม่มี auto-open/forced page turn

## การเปลี่ยนแปลง

- `src/components/ui/button.tsx`: optional `"aria-expanded"?: boolean` passthrough
- `src/features/members/constants/member-life-book-content.ts` (ใหม่): copy ของ reader
- `src/features/members/utils/resolve-life-book-turn-direction.ts` (+`.test.ts` +2 tests) (ใหม่)
- `src/features/members/hooks/use-member-life-book-reader.ts` (ใหม่): state/timer/direction logic (`LIFE_BOOK_COVER_CLOSE_MS = 460`)
- `src/features/members/components/member-life-book-reader.tsx` (+`.test.ts` +2 tests) (ใหม่): cover + paged reader + controls + status + real memory link
- `src/features/members/components/member-life-book-section.tsx`: รับ `familyId`, แสดง reader เหนือ `<ul>` เดิม
- `src/app/families/[familyId]/members/[memberId]/page.tsx`: ส่ง `familyId` ให้ `MemberLifeBookSection`
- `src/app/globals.css`: `.our-life-book-*`, `@keyframes our-life-book-page-next/prev/curl-shadow`, cover transition + reduced overrides
- docs: ADR-0123 + updates

## Evidence

- Unit: `pnpm test` → **312 passed / 47 skipped** (100 passed / 14 skipped files; +4 tests)
- Checks: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm build` ผ่าน
- Targeted browser smoke production build + dev DB (`smoke-motion-life-book-reader.mjs`; fixture member `mink` + temp published memory tagged ผ่าน API แล้วลบ, cleanup กลับ 2 memories/1 tag):
  - **Desktop 1280×900:** closed (`เปิดหนังสืออ่านทีละเรื่อง`, `aria-expanded=false`, page 0, list 2); เปิด → state open, `aria-expanded=true`, cover `aria-hidden=true`, cover transition `0.46s`, cover final `matrix3d` rotateY(-108°), หน้า 1/2, prev disabled/next enabled, page link ถูกต้อง; next → mid `our-life-book-page-next` 460ms `opacity 0.872` + `matrix3d` rotate, settled opacity 1/identity, className `our-life-book-page--next`, status “หน้า 2 จาก 2”, next disabled/prev enabled, title/link เปลี่ยน; prev → `our-life-book-page--prev` 460ms, กลับหน้า 1; ปิด → ที่ 120ms state `closing` (cover `aria-hidden` ถูกลบ, หน้ายังอยู่ 1), หลัง 500ms state closed (label กลับ, `aria-expanded=false`, page 0, list 2); overflow 0; axe `main` 0; no page errors; screenshot ตรวจแล้ว
  - **Reduced desktop:** cover transition `1e-05s`, เปิดแล้ว cover transform เป็น rotateY(-108°) ทันที; next → `animationName: none`, duration `1e-05s`, transform none/opacity 1, status หน้า 2/2; ปิด → กลับ closed ภายใน 78ms (<300ms) ไม่รอ timer; overflow 0; axe `main` 0; no page errors
  - **Mobile 390×844 touch:** เปิด/next ได้; mid curl `our-life-book-page-next` 460ms `opacity 0.872` + matrix3d; reader box 38.6–357, page box 55.6–340 ภายใน viewport; ปุ่ม 48px ทุกปุ่ม; overflow 0; axe `main` 0; screenshot ตรวจแล้ว; no page errors
  - รอบแรกพบ publish validation ต้องมีฉาก (เพิ่ม scene ใน smoke fixture) และ `Button` ไม่ส่ง `aria-expanded` (แก้ primitive) — rerun ผ่านทั้งหมด
- **ไม่ได้รัน:** full e2e/integration/axe full-page/device/perf, Firefox/Safari/200% zoom, real-device visual/frame-rate; reader 1 หน้า/มากกว่า 2 หน้าใน browser; cover closed state screenshot (ตรวจ CSS/DOM/computed transform เท่านั้น); reduced mobile; screen reader จริง; keyboard focus หลังปุ่มขอบ disabled (browser ปกติเอา focus ออกจากปุ่ม disabled); 3D GPU/perf/CLS; การใช้งานรายการการ์ด fallback ใน browser; ปุ่มปิดระหว่าง closing (disabled)

## สถานะ backlog

- ปิด §15.10 **M3.2 Page Curl / Cover Closing** (Life Book reader)
- ถัดไป: **M3.3 Living Stories ambient/scroll** → M3.4 Life Comes Alive → M5; Boards IT-013/014 + M4 หลังปิด Memories + Motion
