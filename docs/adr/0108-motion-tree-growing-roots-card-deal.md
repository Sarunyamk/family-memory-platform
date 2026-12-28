# ADR-0108 — Motion backlog M1.5: Growing Roots + card deal + expand branch line growth

วันที่: 2026-12-27
สถานะ: implemented + local checks + targeted browser smoke — committed 2026-12-27 (code `037b1d4`); ไม่มี migration/dependency ใหม่
เกี่ยวข้อง: [motion-requirements.md](../motion-requirements.md) §10, §15.1, §15.5, §15.10 M1.5; [ADR-0105](0105-motion-tree-fold-exit-enter-morph.md), [ADR-0107](0107-motion-tree-edge-draw-fade.md)

## การตัดสินใจ

- **Member arrival marker (cross-route ผ่าน sessionStorage):**
  - `src/features/tree/utils/tree-member-arrival.ts`:
    - `recordTreeMemberArrival({familyId, memberId, treeRevision})` เรียกจาก `useMemberProfileForm` หลังสร้างสมาชิกและ initial relationships สำเร็จ (ก่อน redirect ไป profile) — merge memberIds ต่อ Family (`our-roots:tree-member-arrival:${familyId}`)
    - `readTreeMemberArrival`/`clearTreeMemberArrival` validate payload
    - `buildTreeMemberDealPlan({tree, memberIds})` คำนวณ deck center จาก bounds ของ visible members (`x` กึ่งกลาง, `y` = ล่างสุดของ bounds + 36 flow px), จุดเริ่มการ์ด = deck center − ครึ่งการ์ด, และ delay ต่อใบ = `TREE_DEAL_BRANCH_LEAD_MS (160) + generationDiff × 70 + siblingIndex × 28` เรียง generation → x → y → id; คืน `null` ถ้าไม่มีสมาชิกใหม่ในผัง
    - `resolveMemberArrivalFolds({familyId, scopeKey, tree, baseCollapsedKeys})` ใช้ตอน resolve folded keys ของ scope: อ่าน marker, ขยายเฉพาะ folded branch ที่ซ่อนสมาชิกใหม่ (`expandTreeFoldsForMember`), บันทึก folded keys ใหม่, consume marker ครั้งเดียว; ถ้าเป็น group scope และไม่มีสมาชิกใหม่ในกลุ่มนั้นให้คง marker ไว้จนถึง family
  - `useMemberProfileForm` บันทึก `recordTreeEdgeArrival` (added) ต่อ initial relationship ที่สร้างสำเร็จ และ `recordTreeMemberArrival` เมื่อ sequence จบ (branch line growth ใช้ draw overlay ของ ADR-0107 ร่วมกัน)
- **`useTreeMemberArrivalMotion` (`src/features/tree/hooks/use-tree-member-arrival-motion.ts`):**
  - รับ `{nodes, tree, arrival, reduceMotion, ready}`; เมื่อ arrival nonce ใหม่ + motion enabled → สร้าง state `{armed:false, moved:false, deckCenter, deals}`; การ์ดใหม่แสดงที่ตำแหน่ง deck ด้วย class `our-tree-node--deal-pending` (ซ่อน opacity 0) จนกว่า `TreeCanvas` จะ `ready` (หลัง `handleInit` initial viewport + 2 rAF)
  - เมื่อ ready → render-phase ตั้ง `armed:true` (เปลี่ยนเป็น `our-tree-node--deal-enter`, inline `transitionDelay`/`--tree-deal-delay`), หลัง 2 rAF ตั้ง `moved:true` → node wrapper เคลื่อนจาก deck ไปตำแหน่ง layout จริงด้วย CSS transform transition 360ms ตาม delay; inner `.our-tree-card` เล่น `our-tree-deal-card` 360ms (fade/translate/rotate/scale จาก opacity 0)
  - timeout เคลียร์ state หลัง `maxDelay + 360 + 100ms`; reduced motion → ไม่สร้าง plan/state (การ์ดแสดงตำแหน่งสุดท้ายทันที ไม่มี deck/class/animation)
  - `seenNonce` กัน state ถูกสร้างซ้ำหลัง timer เคลียร์ ขณะ arrival prop ยังอยู่ (บั๊กที่พบระหว่าง debug)
- **`TreeCardDeck` (`src/features/tree/components/tree-card-deck.tsx`):** กองการ์ด 4 ใบ (การ์ดหลังใช้ token สี/พื้นผิวเดิม) ใน `ViewportPortal` ที่ตำแหน่ง deck center ระหว่าง deal; `aria-hidden`, pointer-events none, หายไปเมื่อ motion จบ
- **`TreeCanvas` + `TreeWorkspace`:**
  - `TreeCanvas` เพิ่ม `canvasReady` (ตั้งหลัง initial viewport/fit + 2 rAF) ส่ง `ready` ให้ member deal และ edge arrival hook; stage มี `data-tree-deal`; render `<TreeCardDeck center={memberDeal.deckCenter} />`; ใช้ `memberDeal.displayNodes` เป็น nodes ของ ReactFlow
  - `TreeWorkspace` ใช้ layout effect (แทน timer 0) sync stored folded keys + `resolveMemberArrivalFolds`, ตั้ง `memberArrival` event (`{nonce, memberIds}`) และเก็บ event ไว้ `TREE_MEMBER_ARRIVAL_EVENT_TTL_MS (4000ms)`; reset event เมื่อ identity เปลี่ยน; ส่ง `memberArrival` ผ่าน `TreeBoard` → `TreeCanvas`
- **Expand branch line growth (ต่อยอด ADR-0107):**
  - `computeTreeFoldEdgeGrowthEdgeIds({previousEdges, nextEdges})` ใน `tree-edge-arrival.ts` คืน edge ids ที่ใหม่หรือ geometry เปลี่ยน
  - `useTreeEdgeArrival` รับ `foldMotion` และ `ready` เพิ่ม: เมื่อ `foldMotion.kind === "expand"` nonce ใหม่ → ใช้ previous snapshot (ก่อน save) เทียบกับ edges ปัจจุบัน แล้ว mark draw overlay ให้ edge ที่ถูกเปิด; ยัง consume relationship intent เดิมได้พร้อมกัน; reduced motion ไม่ motion; `ready` gate ป้องกันการ consume/บันทึก snapshot ทับก่อน canvas พร้อม
- **CSS (`globals.css`):** `.our-tree-node--deal-pending`/`.our-tree-node--deal-enter` ซ่อนการ์ด; ใต้ `prefers-reduced-motion: no-preference`: node transition duration 360ms, `.our-tree-deal-card` keyframes (`opacity 0 + translateY/rotate/scale → settle`), deck stack styling/entrance opacity; `z-index` deal 6
- Constants: `TREE_DEAL_BRANCH_LEAD_MS=160`, `TREE_DEAL_DURATION_MS=360`, `TREE_DEAL_GENERATION_STAGGER_MS=70`, `TREE_DEAL_SIBLING_STAGGER_MS=28`, `TREE_DEAL_BUFFER_MS=100`, `TREE_MEMBER_ARRIVAL_EVENT_TTL_MS=4000`
- Unit tests: `tree-member-arrival.test.ts` (+5) และ `tree-edge-arrival.test.ts` (+1 fold growth)

## Evidence

- Unit: `pnpm test` → **270 passed / 47 skipped** (83 passed / 14 skipped files; +6 tests)
- Checks: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm build` ผ่าน
- Targeted browser smoke production build + dev DB — **desktop 1280×1000** (`smoke-motion-tree-member-arrival.mjs`):
  - สร้างสมาชิกใหม่ `ทดสอบกิ่งใหม่` (ไม่ทราบปีเกิด) พร้อม initial relationship เป็นลูกของ `สมชาย` ผ่าน member creation UI → POST members 201 + relationship สำเร็จ; markers ถูกบันทึก (`memberIds` + `addedRelationshipIds`)
  - soft navigate กลับผัง: ระหว่าง deal มี `data-tree-deal=true` + `data-tree-edge-arrival=true`, **deck stack แสดง**, การ์ดใหม่อยู่ class `our-tree-node--deal-enter`, transform เริ่มที่ deck `matrix(1,0,0,1,699,478)`, `transitionDelay 0.16s`, `transitionDuration 0.36s`, inner card animation `our-tree-deal-card` (opacity 0), edge ใหม่ `parent-branch:<newId>` มี draw overlay 1 เส้น (dashoffset 1px)
  - event recorder: `animationstart our-tree-deal-card` (1) บนการ์ดใหม่, `animationstart our-tree-edge-draw` (1), `transitionstart transform` ของ node ใหม่ (delay 0.16s/duration 0.36s), stage attr mutations `data-tree-deal/data-tree-edge-arrival` เป็น true
  - จบ: node ใหม่ settle ที่ `matrix(1,0,0,1,48,340)` ตรงตำแหน่ง API (x=48,y=340), card opacity 1, deck/draw path/class หาย, edge ใหม่ปรากฏ, nodes 10 / edges 10, marker ทั้งสองถูกล้าง
  - **Fold expand line growth:** collapse root branch (`ซ่อน N คน`) แล้ว expand: ระหว่าง expand มี draw paths **8 เส้น** (drawIds 8) + การ์ด `fold-enter` 7 ใบ; animationstart `our-tree-edge-draw` ถูกบันทึก (observed 16 events); หลังจบ draw paths 0
  - **Reduced motion — expand:** collapse/expand ใหม่ภายใต้ `prefers-reduced-motion: reduce` → drawPaths 0, foldEntering 0, `data-tree-edge-arrival=false`, ไม่มี edge animation/stage true
  - **Reduced motion — member arrival:** seed member arrival marker แล้ว soft navigate กลับผัง → `data-tree-deal=false`, ไม่มี deck/deal class/pending class, การ์ด opacity 1 อยู่ตำแหน่งสุดท้ายทันที, marker ถูกล้าง, ไม่มี deal/edge animationstart
  - ไม่มี page errors; cleanup สร้าง/ลบ member + relationship fixture ผ่าน SQL แล้ว (members/relationships กลับจำนวนเดิม)
- Regression smokes บน build เดียวกัน: fold desktop (9→2→9, exit transforms 15 ใบ), M1.3 camera smoke (group 15 distinct viewports/shared 15 transforms, restore/storage/fold/controls/root change/reduced) และ M1.4 edge smoke (draw 21 distinct offsets, fade 14 opacity, reduced static) ผ่าน
- **ไม่ได้รัน:** full e2e/integration/axe/device/perf, Firefox/Safari/200% zoom, mobile viewport/axe รอบนี้; การสร้างสมาชิกหลายคน/stagger ข้ามรุ่นผ่าน UI (unit test ครอบคลุม plan), สมาชิกใหม่ที่ไม่มีความสัมพันธ์/อยู่นอกสาขา (ไม่มี card บนผัง), การสร้างสมาชิกเป็นรุ่นลึกที่ต้อง auto-expand ผ่าน browser (unit test `resolveMemberArrivalFolds` ครอบคลุม), ซ้อนทับกับ fold/root/group transition, browser back/forward; smoke ใช้ event recorder + computed style/discrete checks เพราะ rAF sampler ใน headless อาจขาดช่วงระหว่าง render หนัก

## สถานะ backlog

- ปิด §15.1 bullet “เพิ่มสมาชิก → การ์ดแจกจากกองไพ่ + Growing Roots” (M1.5) และ §15.5 “The Growing Roots (ของจริง)”
- §10: ขยายกิ่งลูกหลาน = Implemented (enter morph + line growth); เพิ่มสมาชิก = Implemented (deck deal + branch growth)
- ถัดไปใน M: **M1.6 Shared-element Card-to-Book** (decision gate: View Transitions vs CSS/Motion shared layout + fallback) → **M1.7 Outside-branch temporary view polish + reduced-motion audit** → Memories/Life Book M2/M3 → Boards M4 → M5
