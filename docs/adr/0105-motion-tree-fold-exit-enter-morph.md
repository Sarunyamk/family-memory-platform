# ADR-0105 — Motion backlog M1.2: Family Tree fold exit/enter morph

วันที่: 2026-12-27
สถานะ: implemented + local checks + targeted browser smoke — committed 2026-12-27 (code `7813de5`); ไม่มี migration/dependency ใหม่
เกี่ยวข้อง: [motion-requirements.md](../motion-requirements.md) §10, §15.1, §15.10 M1.2; [ADR-0103](0103-motion-tree-layout-morph.md)

## การตัดสินใจ

- เพิ่ม fold motion ฝั่ง client เท่านั้นบน layout/visible members เดิม (`computeTreeFoldView` ยังเป็นแหล่งตัดสินว่าการ์ดใดแสดง/ซ่อนและ badge นับเท่าไร) — ไม่แตะ server layout/API/schema:
  - Types: `TreeFoldPosition`, `TreeFoldMotionDescriptor` (`collapse`: `targets`; `expand`: `starts` + `delaysMs`) ใน `src/features/tree/types.ts`
  - Pure utils `src/features/tree/utils/build-tree-fold-motion.ts`:
    - `collectMissingMembers` / `collectNewMembers` เทียบ visible members ก่อน–หลัง fold
    - `buildCollapseFoldMotion`: ghost ทุกใบเคลื่อนกลับ anchor ของกิ่ง (representative parent) หรือ anchor ที่ส่งเข้า; คืน `null` เมื่อไม่มี hidden
    - `buildExpandFoldMotion`: การ์ดที่เปิดใหม่เริ่มที่ anchor ที่ส่งเข้า (ปุ่มพับ/ขยาย) หรือ nearest previously visible parent/partner/root ผ่าน BFS (`findNearestVisibleAnchorPosition`); stagger delay = `(generation − minGeneration) × TREE_FOLD_GENERATION_STAGGER_MS (70ms) + siblingIndex × TREE_FOLD_SIBLING_STAGGER_MS (28ms)` เรียงตาม generation → x → y → id; คืน `null` เมื่อไม่มี revealed/anchor
    - ค่าคงที่ stagger อยู่ใน `src/features/tree/constants/tree-display.ts`
  - `useTreeFoldMotion` (`src/features/tree/hooks/use-tree-fold-motion.ts`):
    - Collapse: คง node ที่หายไปเป็น ghost ชั่วคราว (`position = anchor`, class `our-tree-node--fold-exit`, ปิด drag/select/focus/connect, inline `transitionDelay: 0ms`) โดยอ้าง node ก่อน fold; ลบ ghost หลัง `TREE_MOTION_DURATION_MS + 20ms`; badge/visible ใช้ state ใหม่ทันที
    - Expand: mount การ์ดที่เปิดใหม่ที่ anchor/nearest visible parent (`our-tree-node--fold-enter` + inline `transitionDelay`), หลัง 2 animation frames (`moved`) สลับไปตำแหน่ง layout จริงให้ CSS transform transition ทำงาน; เคลียร์ class หลัง `maxDelay + TREE_MOTION_DURATION_MS + 100ms`
    - Reduced motion: ไม่สร้าง ghost/enter/start; คืน nodes ตรงทันที (CSS media query ปิด transition อยู่แล้ว)
  - `TreeWorkspace`: คำนวณ descriptor จาก `foldView` ปัจจุบัน → next view ทั้งใน `handleToggleFold` (anchor = representative parent) และ `handleFocusMember` (anchor = nearest previously visible); ส่งผ่าน `TreeBoard` (`foldMotion`) → `TreeCanvas`; `foldFitNonce` ทำงานเหมือนเดิม
  - `TreeCanvas`: ใช้ `foldMotionState.displayNodes` เป็น nodes ของ ReactFlow; เปิด `data-tree-fold-exiting` / `data-tree-fold-entering` บน `.our-tree-stage`
    - **ปิด `onlyRenderVisibleElements` ชั่วคราวระหว่าง fold motion** (`!hasFoldEnter && !hasFoldExit`): React Flow จะ cull node ที่ย้ายไปนอก viewport ปัจจุบันก่อน `fitView` pan ไปหา ทำให้ node หลุด DOM แล้ว remount ที่ตำแหน่งสุดท้าย (การ์ดที่ delay สูงจึงกระโดดแทนการ glide — พบใน browser smoke: 3 ใบสุดท้ายที่ x=792/978/1164); หลัง motion จบ (`fitView` 340ms < enter clear 548ms) คืนค่า culling ตามเดิม
  - CSS (`src/app/globals.css`, ใต้ `prefers-reduced-motion: no-preference`): `.react-flow__node-member` ใช้ `transition-delay: var(--tree-fold-enter-delay, 0ms)`; `.our-tree-node--fold-enter` `z-index: 4`; `.our-tree-node--fold-exit` `z-index: 5` + `pointer-events: none`; inner `.our-tree-card` เล่น `our-tree-fold-card-exit` 280ms (scale 1→0.72, opacity 1→0)
  - ไม่มี `if (`/`switch (` ใน `.tsx` (logic อยู่ใน `.ts` utils/hooks); ไม่เพิ่ม dependency
- Unit test `src/features/tree/utils/build-tree-fold-motion.test.ts` (+3 tests) ครอบคลุม collapse targets/null, expand anchor + stagger (sibling/generation), nearest visible anchor ของ focus expansion

## Evidence

- Unit: `pnpm test` → **255 passed / 47 skipped** (80 passed / 14 skipped files; +3 tests)
- Checks: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm build` ผ่าน
- Targeted browser smoke production build + dev DB (desktop 1280×1000, `smoke-motion-tree-fold-morph.mjs`):
  - root branch: 9 visible → พับซ่อน 7 → เหลือ 2; ghost 7 ใบมี 17 distinct transforms ทุกใบ (เริ่ม `matrix(1,0,0,1,48,340)` → `…48,48.07`) + inner card `our-tree-fold-card-exit` (opacity ~0, scale 0.72) แล้ว unmount; badge `ซ่อน 7 คน`, ปุ่ม `ขยายลูกหลาน (แสดง 7 คน)`
  - ขยายกลับ 9 visible; inline delays `0s, 0.028s, 0.056s, 0.084s, 0.112s, 0.14s, 0.168s`; การ์ดใหม่ทั้ง 7 ใบมี 16–17 distinct transforms เริ่มที่ `matrix(1,0,0,1,48,48)` และจบตรงตำแหน่ง layout เดิมทุกใบ
  - `prefers-reduced-motion: reduce`: พับ/ขยายทันที ไม่มี ghost/enter class, computed transition duration `1e-05s`; ไม่มี page errors
- Targeted browser smoke production build + dev DB (mobile 390×844 touch, `smoke-motion-tree-fold-mobile.mjs`): initial rendered 5 (culling) → พับเหลือ 2 + badge `ซ่อน 7 คน` → ขยาย rendered 9 (fitView); overflow 0 ทั้ง 3 สถานะ; axe 0 (WCAG 2 A/AA + 2.1 A/AA) ทั้ง 3 สถานะ; ไม่มี page errors
- **ไม่ได้รัน:** full e2e/integration/axe/device/perf, Firefox/Safari/200% zoom; browser smoke ครอบคลุม fold/expand ของ root branch เท่านั้น — nested branch และ `handleFocusMember` (nearest visible anchor) มี unit test รองรับแต่ไม่ได้รัน browser smoke ในรอบนี้; ไม่มี DB mutation (clear rate limit เท่านั้น)

## สถานะ backlog

- ปิด §15.1 bullet “Fold exit/enter morph” (M1.2)
- §10: พับกิ่งลูกหลาน = Implemented (exit morph + anchor + badge/fitView); ขยายกิ่งลูกหลานยัง Partial เพราะ line growth / Growing Roots อยู่ใน M1.4–M1.5
- ถัดไปใน M1: M1.3 Camera animation root/group + fitView (decision gate: View Transitions API vs คง canvas/FLIP) → M1.4 Edge draw/fade → M1.5 Growing Roots/card deal/expand line growth → M1.6 Card-to-Book (decision gate) → M1.7 outside-branch polish/reduced-motion audit
