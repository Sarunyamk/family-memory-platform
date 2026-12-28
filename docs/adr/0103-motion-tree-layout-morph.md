# ADR-0103 — Motion backlog M1.1: Family Tree layout interpolation / relayout morph

วันที่: 2026-12-26
สถานะ: implemented + local checks + targeted browser smoke — committed 2026-12-26 (`d8d2693`); ไม่มี migration/dependency ใหม่
เกี่ยวข้อง: [motion-requirements.md](../motion-requirements.md) §10, §15.1, §15.10 M1.1; [ADR-0099](0099-motion-tree-edge-highlight.md)

## การตัดสินใจ

- การ์ด Family Tree เคลื่อนต่อเนื่องเมื่อตำแหน่ง layout เปลี่ยน (รวมถึงเปลี่ยน group/root ที่ทำให้ `FamilyTreeExperience` remount):
  - `useTreeLayoutMorph` (`src/features/tree/hooks/use-tree-layout-morph.ts`):
    - อ่านตำแหน่งที่ render ล่าสุดจาก module-level memory (`readTreeLayoutPositions(familyId)`) แล้วเลือกเฉพาะ node ที่มีอยู่และตำแหน่งเปลี่ยน (`selectMorphStartPositions`) เป็นตำแหน่งเริ่มต้น
    - หลัง mount 2 animation frames จึงสลับเป็นตำแหน่งเป้าหมาย เพื่อให้ CSS transform transition ทำงาน (ไม่ interpolate เองใน JS/ไม่แก้ layout server)
    - บันทึกตำแหน่งเป้าหมายล่าสุดด้วย `saveTreeLayoutPositions` สำหรับการ remount ครั้งถัดไป (ไม่แตะ localStorage/DB)
    - reduced motion (`reduceMotion` หรือ `matchMedia("(prefers-reduced-motion: reduce)")`) → ไม่ใช้ตำแหน่งเริ่มต้น กระโดดไปตำแหน่งสุดท้ายทันที
  - `TreeCanvas`: ส่ง `layoutMorph.displayNodes` ให้ ReactFlow, เพิ่ม `data-tree-layout-morphing` บน `.our-tree-stage` และเติม class `our-tree-node--morphing` ให้ node ที่กำลังเริ่มจากตำแหน่งเดิม
  - CSS: `.our-tree-flow .react-flow__node-member { transition: transform 280ms cubic-bezier(0.2, 0.8, 0.2, 1); }` ภายใต้ `prefers-reduced-motion: no-preference` (280ms ตรงกับ `TREE_MOTION_DURATION_MS`); reduced motion ใช้ค่า Tailwind global `1e-05s`
  - ไม่เปลี่ยน layout/geometry/ARIA ฝั่ง server; ไม่เพิ่ม dependency
- Unit test `tree-layout-morph.test.ts` (+2) ตรวจ start position selection, reduced-motion bypass, family cache isolation

## Evidence

- `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test` (**248 passed / 46 skipped**, 78 passed / 14 skipped files; +2 tests), `pnpm build` ผ่าน
- targeted browser smoke production build + dev DB ผ่าน:
  - family tree 9 visible nodes / group branch (`สาขาบ้านสวน`) 4 visible nodes; shared member `สมปอง` family position `(48,340)` → group `(48,48)`
  - เปลี่ยน family → group ผ่าน `TreeBranchSwitcher`: recorder เห็น 16 frames / 15 distinct transforms: เริ่ม `matrix(…,48,340)` + `our-tree-node--morphing=true` →  intermediates `48,269.6` / `48,121.1` → จบ `48,48` (~340ms); `data-tree-layout-morphing` กลับ `false`; transition duration `0.28s`
  - `prefers-reduced-motion: reduce`: เปลี่ยน group → family ได้ 1 transform (`48,340`) เท่านั้น, ไม่มี morphing class, computed transition duration `1e-05s`
  - ไม่มี page errors; ไม่มี DB mutation (local viewport storage เท่านั้น; clear rateLimit)
- **ไม่ได้รัน e2e/integration/axe รอบนี้ตามกฎ lightweight**; smoke ทดสอบการเปลี่ยน group (remount) เป็นหลัก; in-place relayout ใช้ CSS transition เดียวกันแต่ไม่มี fixture ที่ตำแหน่งเปลี่ยนโดยไม่ remount; ยังไม่มี mobile/device performance proof

## สถานะ backlog

- ปิด §15.1 bullet “Node layout interpolation / relayout morph” (M1.1)
- ถัดไปใน M1: M1.2 Fold exit/enter morph → M1.3 Camera animation root/group → M1.4 Edge draw/fade → M1.5 Growing Roots/card deal → M1.6 Card-to-Book decision gate → M1.7 outside-branch polish
