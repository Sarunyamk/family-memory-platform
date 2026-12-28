# ADR-0111 — Motion backlog M2.1: Pointer-aware AtteeMascot gaze

วันที่: 2026-12-27
สถานะ: implemented + local checks + targeted browser smoke — committed 2026-12-27 (code `c417252`); ไม่มี migration/dependency ใหม่
เกี่ยวข้อง: [motion-requirements.md](../motion-requirements.md) §15.2, §15.11 M2.1; [ADR-0100](0100-motion-mascot-long-idle.md), [ADR-0102](0102-motion-mascot-gaze-panning.md), [ADR-0109](0109-motion-card-to-book-shared-element.md)

## Decision note

- **Pointer-aware gaze เป็น enhancement ของ `idle`/`longIdle` เท่านั้น:** เมื่อ `effectiveState` เป็น `idle` หรือ `longIdle`, mascot อยู่ในจอ/ไม่ซ่อน tab, ไม่ใช่ reduced motion และ pointer เป็น **mouse** → ดวงตาทั้งสองมองตาม pointer แบบจำกัด **≤ 4 SVG units** (radial clamp) แล้วกลับสู่ scripted `att-e-gaze` เดิมเมื่อ pointer ออก/เป็น touch/ปิดการมองเห็น/state เปลี่ยน
- **ไม่ใช้ React state ต่อ pointermove:** คำนวณ offset ใน pure util + rAF throttle แล้วเขียน `data-mascot-gaze="pointer"` และ CSS variables `--attee-gaze-x`/`--attee-gaze-y` บน root ของ mascot; CSS ปิด `att-e-gaze` เฉพาะ pointer mode แล้วใช้ `transform: translate(var(--attee-gaze-x), var(--attee-gaze-y))` — ไม่ re-render ทั้ง tree ต่อการขยับ mouse และลด DOM/CSS conflict กับ scripted animation
- **Anchor ที่แนวตา:** ใช้จุดกลางแนวดวงตาใน viewBox 300×420 (`x=50%`, `y=160/420`) ไม่ใช่กลางลำตัว เพื่อให้ทิศทางการมองตรงกับตำแหน่งตาจริง; offset โตตามระยะ pointer ถึง `4` units ที่ระยะ `220px` จากนั้น clamp แบบรัศมี (แต่ละแกนอยู่ภายใน ±4 และระยะรวม ≤4) และ truncate 2 ตำแหน่งทศนิยมเพื่อไม่ให้ค่า CSS ปัดเกิน clamp
- **Touch/stylus/reduced/offscreen:** pointer ที่ไม่ใช่ `mouse` จะ clear pointer mode (กลับ scripted gaze), reduced motion ไม่ผูก pointer mode เลย (CSS `animation: none !important` เดิม + static), `active=false` (ออกนอกจอ/tab ซ่อนจาก `useAmbientActive`) และ state ที่ไม่ใช่ `idle`/`longIdle` จะ cleanup listener/attr/vars; ระหว่าง offscreen scripted gaze ยัง paused ตาม `data-mascot-active="false"` เดิม

## การเปลี่ยนแปลง

- `src/components/mascot/mascot-pointer-gaze.ts` (+`.test.ts`):
  - `MASCOT_POINTER_GAZE_MAX_SVG_UNITS = 4`, `MASCOT_POINTER_GAZE_FULL_DISTANCE_PX = 220`
  - `resolveMascotPointerGazeAnchor(rect)` → จุดแนวดวงตา; `computeMascotPointerGazeOffset({centerX, centerY, pointerX, pointerY})` → `{x, y}` clamped/truncated; `isMascotPointerGazePointerType(pointerType)` รับเฉพาะ `"mouse"`
  - unit tests +4 (anchor, ทิศทาง/clamp ±4, center/degenerate input, pointer type)
- `src/components/mascot/use-mascot-pointer-gaze.ts` (client hook):
  - effect ผูกเฉพาะเมื่อ `active && enabled && !reduceMotion`; ฟัง `pointermove`/`pointerdown` (window, passive) + `mouseout` (relatedTarget null) + `blur`; rAF throttle; mouse move → `data-mascot-gaze="pointer"` + CSS vars; non-mouse/leave/blur/cleanup → remove attr/vars + cancel rAF
  - cleanup ครบเมื่อ unmount/deps เปลี่ยน (state เปลี่ยน/offscreen/reduced); ไม่แตะ DOM อื่น
- `src/components/mascot/attee-mascot.tsx`: เรียก `useMascotPointerGaze({ active, enabled: effectiveState === "idle" || effectiveState === "longIdle", reduceMotion: Boolean(reduceMotion), containerRef: ref })`; ไม่เพิ่ม prop/API ภายนอก
- `src/app/globals.css` (ใน `@media (prefers-reduced-motion: no-preference)` เดิม): `[data-mascot-gaze="pointer"] .attee-eye-gaze { animation: none; transform: translate(var(--attee-gaze-x, 0px), var(--attee-gaze-y, 0px)); }` — ไม่แตะ reduced-motion block/keyframes เดิม
- `src/components/mascot/attee-mascot.test.ts`: +1 source/CSS wiring test
- ไม่มี schema/API/migration/dependency ใหม่; ไม่มี `if (`/`switch (` ใน `.tsx`; ไม่มี raw hex

## Evidence

- Unit: `pnpm test` → **282 passed / 47 skipped** (86 passed / 14 skipped files; +5 tests)
- Checks: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm build` ผ่าน
- Targeted browser smoke production build + dev DB (`smoke-motion-mascot-pointer-gaze.mjs`, หน้า Member edit ที่มี mascot `idle`):
  - **Desktop 1280×1000:** initial ไม่มี `data-mascot-gaze`, 2 ตา `.attee-eye-gaze` เป็น `att-e-gaze` running; ขยับ mouse ใกล้ (`1042,350`) → `data-mascot-gaze="pointer"`, animation `none`, offset `tx=-2.72, ty=1.27`; ไกล (`4,480`) → `tx=-3.94, ty=0.66` magnitude `3.995` (≤4); ฝั่งตรงข้าม (`1276, anchorY`) → `tx=1.51, ty=0.01` (ทิศกลับ); ตาทั้งสองได้ transform เท่ากัน
  - mouseout (`relatedTarget: null`) → attr ถูกล้าง, CSS vars ว่าง, `att-e-gaze` running กลับมา; pointer mode active แล้ว scroll ออกนอกจอ → `data-mascot-active="false"`, attr ถูกล้าง, `att-e-gaze` paused; scroll กลับ → active true + running + attr null; pointer mode แล้วส่ง touch pointermove → attr ถูกล้างกลับ scripted
  - **longIdle:** รอครบ 20s → `data-mascot-state="longIdle"`, zzz แสดง, ยัง track pointer (`tx=-2.18, ty=1.09` → หลังขยับ `tx=1.51, ty=-1`), touch pointermove → `att-e-gaze` running กลับมา; overflow 0; no page errors
  - **Mobile 390×844 touch:** initial `att-e-gaze`; tap + touch pointermove → ไม่มี `data-mascot-gaze`, CSS vars ว่าง, ยังเป็น `att-e-gaze`; overflow 0; no page errors
  - **Reduced motion desktop:** หลังขยับ mouse → ไม่มี `data-mascot-gaze`, CSS vars ว่าง, `.attee-eye-gaze` `animationName: none`, transform `none`, running animations 0; overflow 0; no page errors
- **ไม่ได้รัน:** full e2e/integration/axe/device/perf, Firefox/Safari/200% zoom, real-device frame rate/visual trace; ความลื่นไหวของ pointer tracking วัดแค่หลัง wait 120ms ไม่ได้วัด frame time จริง; ไม่ได้ทดสอบ pen/stylus ใน browser (util จัดเป็น non-mouse), tab hidden ขณะ pointer mode (ใช้ offscreen scroll แทน; `useAmbientActive` ครอบ visibilitychange เดิม), mascot idle หลายตัวพร้อมกัน, การเปลี่ยน state ระหว่าง pointer mode (เช่น form saving) ใน browser — โค้ด gate ด้วย `enabled`/cleanup

## สถานะ backlog

- ปิด §15.11 **M2.1 Pointer-aware mascot gaze**; M2.1 ไม่มี decision gate เพิ่ม
- ถัดไป: **M2.2 Mascot goodbye wave on sign-out** → M2.3 `memoryFound` หลัง publish → M2.4 Like heart bloom → M2.5 verified checkmark rollout → M2.6 MediaImage load-in settle → M2.7 notice micro-motion → M2.8 scene player closing card → M2.9 memory detail scroll reveal → M2.10 seasonal/time variants → M2.11 mascot peek on empty/end states; M3 → M5; Boards IT-013/014 + M4 หลังปิด Memories + Motion
