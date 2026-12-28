# ADR-0122 — Motion backlog M3.1: Memory scene fan spread & pull-out photo

วันที่: 2026-12-27
สถานะ: implemented + local checks + targeted browser smoke — committed 2026-12-27 (code `53efa35`); ไม่มี migration/dependency ใหม่
เกี่ยวข้อง: [motion-requirements.md](../motion-requirements.md) §8, §15.4, §15.10 M3; [ADR-0094](0094-motion-ambient-photo-float-memories.md), [ADR-0096](0096-motion-polaroid-scene-arrival.md), [ADR-0097](0097-motion-player-scene-transition.md), [ADR-0119](0119-motion-memory-detail-scroll-reveal.md), [ADR-0121](0121-motion-memory-empty-mascot-peek.md)

## Decision note

- **Surface:** Memory detail scenes section — เพิ่ม optional interactive `MemorySceneAlbumFan` ระหว่าง `MemoryScenePlayer` กับ scene grid เดิม; `<ol>` list เดิมยังอยู่ตลอดเป็นทางเลือกสำหรับ touch/keyboard/screen reader (ไม่แทนที่, ไม่แตะ `ScrollReveal` ของ M2.9 — fan เป็น interactive จึงไม่ห่อ reveal) และไม่แสดงเมื่อไม่มีฉาก (`EmptyState` + `MemoryMascotPeek` ของ M2.11 คงเดิม)
- **Interaction ไม่บังคับ/ไม่ auto:** ปิดเป็นค่าเริ่มต้น (`data-scene-fan-mode="closed"`), เปิด/ปิดด้วย `Button` จริง “เปิดพัดภาพ”/“ปิดพัดภาพ”; เมื่อเปิดจะแสดง stage `role="group"` (`aria-label="พัดภาพความทรงจำ"`) ที่มีปุ่มจริงต่อฉาก (`button type="button"`, `aria-pressed`, `data-scene-fan-card`) — touch/click/Enter/Space ใช้ได้ทั้งหมด; เปิด/ปิดไม่กระทบ player หรือรายการฉาก
- **Accessible name/content:** แต่ละปุ่มมีข้อความ `sr-only` “หยิบภาพ ” + ข้อความที่มองเห็น “ฉากที่ N” (accessible name มาจาก content โดยตรง), รูปใช้ `alt=""` และ fallback เป็น SVG ไอคอนไม่มีข้อความ — พบ axe `label-content-name-mismatch` (3 ปุ่ม) จาก `aria-label` เดิม + ข้อความ fallback “ความทรงจำ” ของ `MediaImage` ที่อยู่ใน DOM ใต้รูป; แก้ตามนี้แล้ว axe ผ่าน; ปุ่มเลือกแล้วแสดง `role="status"` `aria-live="polite"` caption “ภาพที่เลือก · ฉากที่ N” + ข้อความฉาก; กดซ้ำเพื่อยกเลิกการเลือกได้; focus-visible outline เดิม, ขนาดปุ่ม ≥48px
- **Geometry/`buildSceneFanStyle` (pure util):** จัดการ์ดจากกลางออกสองข้าง — step = `min(60, 208/(count-1))` px, ครึ่งกว้างสูงสุด 104px, rotation ±16°, ขอบล่าง drop 14px; selected ดึงออกมากลางด้านหน้า: `translateY(-24px) rotate(0) scale(1.08)` และ z-index `count+1`; คืน CSS vars `--scene-fan-transform`, `--scene-fan-z`, `--scene-fan-rotation`; จำนวนมากถูก clamp (unit 22 ใบ) และไม่ล้น stage
- **CSS-only motion:** `.our-scene-fan` (`perspective: 900px`) + `.our-scene-fan-card` (position absolute center, width `clamp(92px, 28vw, 112px)`, transform var, transition transform 280ms + box-shadow/opacity 220ms); เปิด fan ด้วย `@keyframes our-scene-fan-open` 420ms `cubic-bezier(0.2, 0.8, 0.2, 1)` `backwards` (จากกอง translateY 26px scale .9 opacity 0 → transform ของการ์ด) เฉพาะ `prefers-reduced-motion: no-preference`; reduced → `animation: none; transition: none` (การ์ดอยู่ตำแหน่ง fan static, pull-out เปลี่ยนทันที); transform/opacity เท่านั้น ไม่มี blur/dependency; stage `overflow-hidden` กัน overflow; ไม่มี schema/API/migration/dependency ใหม่; ไม่มี `if (`/`switch (` ใน `.tsx`; ไม่มี raw hex ใน component
- **ไม่ซ้ำ M2.8/M2.11:** ไม่แตะ closing card หรือ empty mascot; fan แสดงเฉพาะเมื่อมีฉาก ≥1

## การเปลี่ยนแปลง

- `src/features/memories/utils/build-scene-fan-style.ts` (+`build-scene-fan-style.test.ts` +2 tests): `buildSceneFanStyle(index, count, selected)`
- `src/features/memories/components/memory-scene-album-fan.tsx` (+`memory-scene-album-fan.test.ts` +2 tests): toggle, fan stage, per-scene buttons (`sr-only` “หยิบภาพ”, `aria-pressed`, `data-scene-fan-*`), text-free SVG fallback, `MediaImage` thumbnail/poster `alt=""`, status caption
- `src/features/memories/constants/memories-content.ts`: `sceneFanTitle/Description/Open/Close/PickLabel/SelectedLabel/Hint`
- `src/app/families/[familyId]/memories/[memoryId]/page.tsx`: import + แสดง `MemorySceneAlbumFan` หลัง player เมื่อ `display.scenes.length > 0` (list `<ol>` เดิมยังอยู่)
- `src/app/globals.css`: `@keyframes our-scene-fan-open`, `.our-scene-fan`, `.our-scene-fan-card`, selected shadow, motion-safe/reduced overrides
- docs: ADR-0122 + updates

## Evidence

- Unit: `pnpm test` → **308 passed / 47 skipped** (98 passed / 14 skipped files; +4 tests)
- Checks: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm build` ผ่าน
- Targeted browser smoke production build + dev DB (`smoke-motion-scene-fan.mjs`; fixture memory + แทรก published scenes เพิ่ม 2 ฉากชั่วคราวแล้วลบ, cleanup กลับ 1 scene):
  - **Desktop 1280×900:** closed default (stage 0, list 3 items); เปิด → 3 ปุ่มการ์ด, animationName `our-scene-fan-open`/duration 0.42s, mid frame opacity 0.750 + rotated/translated matrix; settled transforms ต่างกัน 3 แบบ, z-index 1/2/3, การ์ด 112×162.5 อยู่ภายใน stage 588–948; click การ์ด 2 → `aria-pressed=true`/selected, z-index 4, transform `matrix(1.08...)`, y 518.25 (ก่อน 555.25 → pulled up), caption “ภาพที่เลือก · ฉากที่ 2” + ข้อความ `ฉากทดสอบพัดภาพ 2`; focus การ์ด 1 + Enter → การ์ด 1 selected + focus ยังอยู่, การ์ด 2 false, caption ฉากที่ 1; ปิด → stage 0, list ยัง 3; overflow 0; axe `main` 0; no page errors
  - **Reduced desktop:** การ์ด `animationName: none`, transition 0s/1e-05s, 0 animations; click การ์ด 2 → selected/pull-out `matrix(1.08...)` z-index 4 + caption ทันที; overflow 0; axe `main` 0; no page errors (รอบแรกพบ `label-content-name-mismatch` 3 ปุ่ม แก้ตาม decision แล้วผ่าน)
  - **Mobile 390×844 touch:** stage 33–357 ใน viewport, การ์ดทุกใบ left/right ภายใน 0–390 และ ≥48px; tap การ์ด 3 → selected + caption “ภาพที่เลือก · ฉากที่ 3” + `ฉากทดสอบพัดภาพ 3`, overflow 0; axe `main` 0; screenshot ตรวจแล้ว (พัดการ์ดอ่านง่าย, การ์ดที่เลือกอยู่หน้ากลาง, list ด้านล่างยังอยู่); no page errors
  - screenshot desktop ตรวจแล้ว: fan 3 ใบอ่านง่าย ไม่ทับ player/ข้อความ, caption ตรงกับฉากที่เลือก
- **ไม่ได้รัน:** full e2e/integration/axe full-page/device/perf, Firefox/Safari/200% zoom, real-device visual/frame-rate; จำนวนฉากมากกว่า 3 ใน browser (helper unit ครอบ 22 ใบ/คล้อป), ฉากเดียวใน browser (unit ครอบ), วิดีโอ/สื่อ unavailable ใน fan browser, archived/draft page fan browser, screen reader จริง, drag gesture (ตั้งใจใช้ปุ่มเท่านั้น), CLS/perf measurement, reduced บน mobile, เลือกค้างหลังปิด/เปิดใหม่, list alternative interaction ใน browser

## สถานะ backlog

- ปิด §15.10 **M3.1 Fan Spread / Pull-out photo**
- ถัดไป: **M3.2 Page Curl / Cover Closing** → M3.3 Living Stories ambient/scroll → M3.4 Life Comes Alive → M5; Boards IT-013/014 + M4 หลังปิด Memories + Motion
