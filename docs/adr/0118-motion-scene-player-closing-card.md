# ADR-0118 — Motion backlog M2.8: Scene player closing card

วันที่: 2026-12-27
สถานะ: implemented + local checks + targeted browser smoke — committed 2026-12-27 (code `5a8a2a1`); ไม่มี migration/dependency ใหม่
เกี่ยวข้อง: [motion-requirements.md](../motion-requirements.md) §15.7, §15.11 M2.8; [ADR-0086](0086-it015-slice6d-b2b2a-scene-player-ui.md), [ADR-0097](0097-motion-player-scene-transition.md), [ADR-0114](0114-motion-like-heart-bloom.md), [ADR-0117](0117-motion-notice-enter-leave.md)

## Decision note

- **Closing card บนฉากสุดท้ายเท่านั้น:** `MemoryScenePlayer` แสดง `MemorySceneClosingCard` ต่อท้ายส่วนควบคุมเมื่อ `player.isLast` (`ฉากสุดท้าย`, รวมกรณีมีฉากเดียว) — หัวข้อ “จบความทรงจำ” + ข้อความ “ขอบคุณที่อ่านจนจบ”; ไม่มี auto-redirect/auto-advance/modal และไม่ปิดกั้นปุ่มฉากก่อนหน้า/ถัดไปเดิม → ผู้ใช้เลือกได้ว่าจะกลับรายการ ถูกใจ หรืออยู่ต่อ (ไม่บังคับผู้ใช้)
- **Animation เป็น CSS-only:** `.our-closing-card` + `@keyframes our-closing-card-in` (opacity 0→1, translateY 8px→0, 300ms `cubic-bezier(0.2, 0.8, 0.2, 1)`) เฉพาะ `@media (prefers-reduced-motion: no-preference)`; reduced motion `animation: none; opacity: 1; transform: none`; transform/opacity เท่านั้น ไม่มี blur/`display:none`/animation-delay และไม่หน่วงการอ่านหรือ aria-live
- **ปุ่มกลับรายการ:** `ButtonLink` ไป `/families/[familyId]/memories` ใช้ข้อความเดิม `MEMORIES_CONTENT.backToMemories` (48px touch target)
- **ปุ่มถูกใจใช้ state เดียวกับการ์ด Like ของหน้า detail:** เพิ่ม `MemoryLikeProvider` + `MemoryLikeContext` ครอบส่วน Like และส่วนฉากของหน้า detail; provider เรียก `useMemoryLikeControl` ครั้งเดียวแล้วแชร์ให้ `MemoryLikeControl` และ `MemorySceneClosingCard` → กดถูกใจจากปุ่มใดก็อัปเดตทั้งสองตำแหน่งพร้อมกัน, pending เป็น “กำลังบันทึก...” ทั้งคู่, bloom nonce ยัง advance หลัง server 200 เท่านั้น (ตาม ADR-0114)
- **แยก error ตามแหล่งที่กด:** `useMemoryLikeControl` เก็บ error พร้อม source (`section`/`closing`) แล้วคืน `sectionError`/`closingError`; error ที่เกิดจากปุ่มใน closing card แสดงเฉพาะใน closing card (และกลับกัน) จึงไม่มี alert ซ้ำสองที่; error notice ใช้ `.our-notice-reveal` ตาม ADR-0117
- **สถานะอ่านอย่างเดียว/ฉบับร่าง:** memory archived แสดง Badge สรุปยอดถูกใจแบบอ่านอย่างเดียว (ไม่ใช่ปุ่ม) ใน closing card; draft-only ที่ไม่มี Like state (`initialLikes === null`) แสดงเฉพาะข้อความจบ + ปุ่มกลับรายการ โดยไม่มีปุ่มถูกใจ/ส่วน Like
- **ไม่กระทบ API/ข้อมูล:** ไม่มี schema/API/migration/dependency ใหม่; `MemoryLikeControl` อ่าน context แทนการเรียก hook เอง; ไม่มี `if (`/`switch (` ใน `.tsx`; ไม่มี raw hex

## การเปลี่ยนแปลง

- `src/app/globals.css`: `@keyframes our-closing-card-in`, `.our-closing-card` under motion-safe + reduced override
- `src/features/memories/constants/memories-content.ts`: `playerClosingTitle` (“จบความทรงจำ”), `playerClosingNote` (“ขอบคุณที่อ่านจนจบ”)
- `src/features/memories/components/memory-scene-closing-card.tsx` (+`memory-scene-closing-card.test.ts` +2 tests): closing card component; heading/note, back link, `MemoryLikeChip`/read-only badge/error ตาม context
- `src/features/memories/components/memory-scene-player.tsx`: แสดง closing card เมื่อ `player.isLast`
- `src/features/memories/hooks/memory-like-context.ts` + `src/features/memories/components/memory-like-provider.tsx`: shared Like context/provider (single `useMemoryLikeControl` instance; null context สำหรับ draft)
- `src/features/memories/hooks/use-memory-like-control.ts`: error source (`section`/`closing`), `sectionError`/`closingError`, `canToggle`, `toggleLike(source)`
- `src/features/memories/components/memory-like-control.tsx`: consume `MemoryLikeContext`, no props, error จาก `sectionError`
- `src/app/families/[familyId]/memories/[memoryId]/page.tsx`: ห่อ likes section + scenes section ด้วย `MemoryLikeProvider`
- ไม่มี schema/API/migration/dependency ใหม่; ไม่มี `if (`/`switch (` ใน `.tsx`; ไม่มี raw hex

## Evidence

- Unit: `pnpm test` → **297 passed / 47 skipped** (93 passed / 14 skipped files; +2 tests)
- Checks: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm build` ผ่าน
- Targeted browser smoke production build + dev DB (`smoke-motion-closing-card.mjs`; fixture memory `ทริปเชียงใหม่` + แทรก published scene ที่ 2 ชั่วคราวแล้วลบ, restore fixture กลับ 1 ฉาก/2 memories, Like state กลับค่าเดิม):
  - **Desktop 1280×1000:** ฉากที่ 1 จาก 2 ไม่มี closing card; กด `ฉากถัดไป` → ฉากที่ 2 closing card ปรากฏ `animationName: our-closing-card-in`, duration `0.3s`; mid-frame `opacity 0.682` / `translateY 2.55px`; settled opacity 1 / identity; `animationstart`/`animationend` elapsed 300ms; heading “จบความทรงจำ”, note “ขอบคุณที่อ่านจนจบ”, back link href `/families/7546f770-…/memories` 48px, Like 48px
  - **Shared Like sync:** initial ทั้งสองปุ่มตรงกัน (pressed/count/nonce 0); กด Like ใน closing card (route delay 250ms) → ระหว่าง pending ทั้งสองปุ่ม “กำลังบันทึก...” และ nonce ยัง 0/ไม่มี bloom/ยังไม่มี response; 200 → ทั้งสองปุ่มเปลี่ยน pressed/count ตรงกัน, nonce 1, bloom `unliked`/heart beat ตามทิศทาง server, closing ไม่มี spark (unlike), response method DELETE; กด Like จากส่วน Like ด้านบน (delay 180ms) → pending ทั้งคู่; 200 → กลับสถานะเดิมทั้งคู่, nonce 2, bloom `liked` + 3 sparks, method PUT
  - **Closing error source:** route 503 จาก closing card → alert “ดำเนินการถูกใจไม่สำเร็จ: ทดสอบถูกใจการ์ดจบไม่สำเร็จ” แสดงใน closing card เท่านั้น (ส่วน Like ด้านบนไม่มี alert), pressed/nonce คงเดิม, bloom animations 0; overflow 0; axe `main` 0; no page errors
  - **Reduced motion desktop:** closing card `animationName: none`, `getAnimations()` 0 (รวม subtree), opacity 1/transform none; heading/back/Like ครบ; overflow 0; no page errors
  - **Mobile 390×844 touch:** closing card fade-in/rise ระหว่างเปิด (`opacity 0.225`, `translateY 6.20px`) → settled opacity 1/identity; box 33–357 ภายใน viewport, ปุ่ม 48px ทั้งคู่; overflow 0; axe `main` 0; screenshot ตรวจแล้ว (การ์ดอยู่ใต้ฉาก/ปุ่ม controls อ่านง่าย); no page errors
  - **Draft-only (ไม่มี Like state):** สร้าง draft ชั่วคราว + 1 ฉาก → closing card แสดงหัวข้อ/ปุ่มกลับรายการโดยไม่มีปุ่ม Like และไม่มีส่วน Like; overflow 0; axe `main` 0; no page errors; ลบ draft ผ่าน API
  - cleanup: fixture published scenes 1, family memories 2, Like state ของ fixture กลับค่าเดิม
- **ไม่ได้รัน:** full e2e/integration/axe full-page/device/perf, Firefox/Safari/200% zoom, real-device visual/frame-rate; video scene closing card; archived read-only closing card ใน browser (unit/source + shared logic); actual click-through กลับรายการ (ตรวจ href เท่านั้น); navigation/route change ระหว่างการ์ดเปิด; desktop screenshot ถูกถ่ายหลัง error state (ใช้ยืนยัน layout/alert); reduced motion ตรวจเฉพาะ desktop; performance/visual regression เต็มรูปแบบ

## สถานะ backlog

- ปิด §15.11 **M2.8 Scene player closing card** และอัปเดต §15.7 “เปิดอัลบั้มจนถึงหน้าสุดท้าย → ข้อความพิเศษท้ายเล่ม” เป็น partial (Memories scene player closing card ทำแล้ว; Life Book/album ยังเหลือ)
- ถัดไป: **M2.9 Memory detail scroll reveal** → M2.10 Seasonal/time mascot variants → M2.11 Mascot peek → M3 → M5; Boards IT-013/014 + M4 หลังปิด Memories + Motion
