# ADR-0133 — Living Tree (M6.1/M6.2 / 1C.2): กิ่งไม้แทนเส้นความสัมพันธ์ + ใบไม้/หัวใจ/อกหัก + growth & decorative motion

วันที่: 2026-12-29 (ปรับตาม prototype ที่ผู้ใช้อนุมัติ รอบ 2 — 2026-12-29)
สถานะ: implemented + committed 2026-12-29 (code `3261ebc`, ADR-0133); ไม่มี dependency ใหม่, ไม่มี DB migration
เกี่ยวข้อง: [ADR-0128](0128-motion-priority-and-living-tree-plan.md), [motion-requirements.md](../motion-requirements.md) §15.10 M6.1/M6.2, [work-plan.md](../work-plan.md) 1C.2, [STATUS.md](../STATUS.md)

## บริบท / คำสั่งผู้ใช้

- ผู้ใช้เลือก **Family Tree A — Heritage Living Tree** แบบสมจริงตาม Reactive Family Tree (MIT): กิ่ง/ใบจำนวนมาก + entry growth animation + กิ่งใหม่เมื่อเพิ่มสมาชิก (2026-12-28)
- หลังรอบแรกแก้เกินขอบเขต ผู้ใช้ยืนยัน (2026-12-29): **คงการ์ดสมาชิกเดิม, พื้นหลัง/โทนสีเดิม, controls/search/fold/group/root/temp view/list/detail เดิม**; เปลี่ยนเฉพาะ design ต้นไม้
- **รอบ 2 (2026-12-29) — ผู้ใช้ตรวจ prototype แล้วอนุมัติพร้อมสั่งปรับ:**
  1. **legend/เส้นความสัมพันธ์พ่อแม่:** ยุบ `พ่อแม่สายเลือด / พ่อแม่บุญธรรม / พ่อแม่เลี้ยง / พ่อแม่อุปถัมภ์` (และ subtype อื่นของพ่อแม่) ออกหมด เหลือแค่ **“พ่อแม่”** เดียว; เส้นเชื่อมเปลี่ยนเป็น **กิ่งไม้ cubic bezier จากกลุ่มพ่อแม่ → ลูก พร้อมใบไม้** (ไม่มีเส้นตรง/ลูกศร/dash แยก subtype)
  2. **คู่สมรส + คู่ครอง:** ตัด “คู่สมรส” ออกเหลือ **“คู่ครอง”** เดียว; เส้นเชื่อมเป็น **กิ่งไม้ + หัวใจ**
  3. **อดีตคู่:** คงชื่อ “อดีตคู่” เหมือนเดิม; เส้นเชื่อมเป็น **กิ่งไม้ + หัวใจที่แยกจากกัน (อกหัก)**
  4. **Animation:** ไม่ใช่แค่ใบไม้ — **ตัวกิ่งก้านต้องค่อย ๆ ลากเส้น (draw)** รวมทั้งเส้นความสัมพันธ์คู่ครอง/อดีตคู่
  5. **ระยะห่าง:** เส้นคู่ครองยาวขึ้นหน่อย และระยะห่างระหว่างสมาชิกกว้างขึ้นหน่อย
- **รอบ 3 — แก้ตาม feedback หลังตรวจ (2026-12-29):**
  1. **เส้นจาง:** เอาการ dim เส้นที่ไม่เกี่ยวกับสมาชิกที่เลือกออก (`opacity 1` ทุกกิ่ง/ใบ/หัวใจ) — เมื่อเลือกสมาชิกจะเน้นเส้นที่เกี่ยวข้องด้วย stroke หนาขึ้น (+1.4) แทนการหรี่เส้นอื่น
  2. **ลูกอยู่ใต้พ่อแม่:** `computeTreeLayout` เปลี่ยนจาก center ทั้งแถวรุ่นเป็น absolute column placement โดยจัดกลุ่มลูกให้กึ่งกลางใต้ anchor ของพ่อแม่ (ชนกันเลื่อนขวาแบบ deterministic) — ลูกของสมปอง+มาลี (อรุณ/เพ็ญ) อยู่ใต้สมปอง+มาลีโดยตรง กิ่งดิ่งลงจากคู่พ่อแม่
  3. **หลายคู่:** unanchored partners ถูกแบ่งซ้าย/ขวารอบสมาชิกหลัก (`leftCount = floor(n/2)`) รวมคู่ครอง/อดีตคู่ทุก subtype — mink กับ 2 partners เป็น `[partner, mink, partner]` สมมาตร

- **ไม่แตะข้อมูล/ฟีเจอร์:** subtype ใน DB/ฟอร์มความสัมพันธ์ยังเหมือนเดิม; detail panel ยังใช้ข้อความ subtype เดิม (`build-tree-relationship-summaries`) — ยุบเฉพาะ legend และผังต้นไม้ (ถ้าต้องการยุบ detail panel ด้วยทำแยกได้)

## Implementation

- **Layout / ระยะห่าง:** `src/domain/constants/tree.ts` — `columnGap` 30 → **56**, `rowGap` 88 → **104**; `src/domain/tree/tree-layout.ts` — absolute column placement: แต่ละรุ่นวางกลุ่มลูกโดย anchor ที่ค่าเฉลี่ยคอลัมน์พ่อแม่ (รักษาลำดับพี่น้อง, ชนกันเลื่อนขวาแบบ deterministic), multi-partner แบ่งซ้าย/ขวารอบสมาชิกหลัก (`leftCount = floor(n/2)`; 1 partner อยู่ขวาเหมือนเดิม), เก็บ absolute columns แล้ว normalize ด้วย `minColumn` เป็น x/columnCount (ไม่ center ทั้งแถวรุ่นอีก); `src/features/tree/utils/tree-camera-viewport.ts` — `TREE_DESKTOP_READABLE_MIN_ZOOM` 0.58 → **0.52** เพื่อให้ต้นไม้กว้างขึ้นยัง fit ทั้งต้นที่ 1280×900; `TREE_STORAGE_PREFIX` เป็น `ourroots:tree:viewport:v3:` เพื่อไม่ใช้ viewport เก่าที่ตำแหน่งเลื่อนจาก layout เดิม
- **Relationship branches (source เดียวของกิ่ง/ใบ/หัวใจ):** `src/features/tree/utils/build-tree-flow-model.ts` (+test) สร้าง React Flow edges เป็นกิ่งไม้จริง:
  - **คู่ครอง:** กิ่ง cubic bezier ระหว่างขอบการ์ดซ้าย-ขวา (โค้งขึ้น/ลงเล็กน้อย) พร้อม `heart { kind: "couple" }` (married/partnered) หรือ `heart { kind: "former" }` (former → หัวใจแตกเป็นสองซีก) และใบไม้ 2 ใบขึ้นไปบริเวณใกล้การ์ด (เว้นกลางให้หัวใจ)
  - **พ่อแม่:** กลุ่มพ่อแม่→ลูกสร้างกิ่ง cubic bezier จากจุดกลางคู่พ่อแม่ (หรือขอบล่างพ่อ/แม่เดี่ยว) → hub → กิ่งลูกแต่ละคน (หรือกิ่งเดียวถ้ามีลูก 1 คน) พร้อมใบไม้; subtype พ่อแม่ทั้งหมดหน้าตาเหมือนกัน
  - คง edge ids เดิม (`relationshipId` ของคู่, `parent-stem:<groupKey>`, `parent-branch:<childId>`) เพื่อให้ edge arrival/fold growth/ghost ของ M1 ทำงานต่อ; เพิ่ม `strokeWidth`, `branchDelayMs`, `branchDurationMs`, `leaves`, `heart`, `arriving`; ไม่มี `markerEnd`/dash/arrow
  - ใบไม้ deterministic (`treeLivingUnit`) + leaf budget ตามจำนวนสมาชิก (rich 1,200 / medium 800 / large 600; spacing 58/96/140) — 320 สมาชิก ≤ 600 ใบ; arrival marker (เพิ่มสมาชิก) ใช้ delay 120ms / duration 620ms; highlight/dim ตามสมาชิกที่เลือกเหมือนเดิม
  - แยก helper: `src/features/tree/utils/tree-living-geometry.ts` (+test) — cubic sampling/path/length, leaf allocation/creation, partner leaf positions; `src/features/tree/utils/tree-living-random.ts` hash เดิม
  - `src/features/tree/utils/build-living-tree-generations.ts` (+test) — คำนวณเฉพาะเส้นแบ่งรุ่นสำหรับ layer ด้านหลัง (ลบ `build-living-tree-model.ts` เดิมที่ซ้ำซ้อน)
- **Rendering/animation:** `src/features/tree/components/tree-relationship-edge.tsx`
  - กิ่งทุกเส้นใช้ `pathLength=1` + CSS `our-living-branch-draw` (`stroke-dashoffset` 1→0) ตาม `branchDelayMs`/`branchDurationMs` → **ตัวกิ่งลากเส้นค่อย ๆ วาด** รวมทั้งคู่ครอง/อดีตคู่; ใบไม้ pop/sway; หัวใจ pop
  - คง edge arrival/fold overlay (`.our-tree-edge--draw`, `.our-tree-edge__draw-path` 360ms) และ `.our-tree-edge.is-highlighted/.is-dimmed`; replay (`growthReplayNonce`) remount inner group ผ่าน `replayKey` → กิ่ง/ใบ/หัวใจเริ่มวาดใหม่ทั้งหมด; arrival marker remount เฉพาะกิ่งที่เกี่ยวข้อง
  - `src/features/tree/components/living-tree-layer.tsx` เหลือเฉพาะเส้นแบ่งรุ่น (`our-living-tree__generation-rules`); `src/features/tree/components/tree-canvas.tsx` ส่ง `arrivingMemberIds` เข้า flow model, inject `replayKey/arrivalKey`; `TreeEdgeGhosts` ใช้ stroke กิ่งไม้
  - `src/app/globals.css` — `.our-living-branch__path` stroke โทนเขียวไม้ opacity เต็ม (ไม่ใช้ gradient ข้าม SVG), `.our-tree-edge.is-dimmed` opacity 1 (ไม่หรี่เส้นอื่น; selected เน้นด้วย stroke หนาขึ้นใน component), disable branch draw ซ้อนขณะ `.our-tree-edge--draw`, broken heart โทน accent, pointer-events none; leaf sway pause ตาม `data-tree-ambient-paused` เดิม; reduced motion static
- **Legend:** `src/features/tree/components/tree-legend.tsx` + `src/features/tree/constants/tree-display.ts` — เหลือ 3 รายการ **พ่อแม่ / คู่ครอง / อดีตคู่** พร้อมไอคอนกิ่งไม้+ใบไม้, กิ่งไม้+หัวใจ, กิ่งไม้+หัวใจแตก; ลบ `TREE_EDGE_DASH`/legend subtype เดิม; `tree-content.ts` อัปเดตคำอธิบาย; `TREE_RELATIONSHIP_LABELS` ยังคงอยู่สำหรับ detail panel
- **สิ่งที่คงเดิม:** การ์ดสมาชิกเดิม (paper portrait + pip + root mark + fold chip), พื้นหลัง/โทนสี, controls/search/fold/group/root/temp view/list/detail panel, ปุ่ม “เล่นการเติบโต”, แตะพื้นว่าง→ใบร่วง, pause นอกจอ/ซ่อน tab, reduced static

## หลักฐาน

- Unit: **349 passed / 47 skipped** (112 passed / 14 skipped files) — เพิ่ม `build-living-tree-generations.test.ts`, `tree-living-geometry.test.ts`; ปรับ `build-tree-flow-model.test.ts` (cubic branch edges, couple/former heart, leaf budget ≤600 สำหรับ 320 สมาชิก, highlight/dim, ไม่มี subtype label/dash/arrow ใน edges; relationship summaries เดิมยังผ่าน); `tree-layout.test.ts` เพิ่ม 2 tests (ลูกอยู่ใต้พ่อแม่ของตัวเองแทน center ทั้งแถว; mink อยู่กลางระหว่าง 2 partners รวม former), sibling order/determinism/performance 300–1,000 ยังผ่าน; `tree-camera-viewport.test.ts` ผ่านหลังปรับ 0.52
- `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm build` ผ่าน
- Targeted browser smoke `smoke-living-tree-v2.mjs` (production build + dev DB; no DB mutation; screenshots `v6-tree-fixes-*`) ผ่าน:
  - **Desktop 1280×900:** layout API `columnGap 56/rowGap 104`; 10 การ์ดเดิม, 10 edges/10 branches (ทุกเส้นอยู่ใน edge, 0 marker/ลูกศร), 43 leaves, 5 hearts (1 `.our-living-heart--former`), legend = `["พ่อแม่","คู่ครอง","อดีตคู่"]` ไม่มีคำที่ถูกยุบ; early `stroke-dashoffset > 0.1` ทั้งกิ่ง(parent)และ partner edge → settled ~0; **mink อยู่กึ่งกลางระหว่าง chaw/chawwwww**; dimmed edge group/path opacity = 1 และ highlighted stroke หนากว่า; replay รีเซ็ตกิ่ง/ใบ/หัวใจทั้งหมดแล้ว settle; select mink → detail panel เดิม + highlighted 3 / dimmed 7 edges; fold expand → 12 cards, branches/leaves เพิ่ม, **อรุณ/เพ็ญอยู่ใต้สมปอง+มาลี** (จุดกึ่งกลางตรงกัน); แตะพื้นว่าง → ใบร่วง 9 ใบแล้ว cleanup; ambient pause นอกจอ; arrival marker mink → 4 arriving edges, `--branch-delay: 120ms`, มีใบ; axe main 0, overflow 0, no page errors
  - **Mobile 390×844 touch:** 4 rendered cards (culling), 7 edges/branches, 37 leaves, 2 hearts (1 former), legend 3 รายการ; select ได้; แตะพื้นว่าง → ใบร่วง 9; axe main 0, overflow 0, no page errors
  - **Reduced motion:** branch/leaf/heart animation = none, dashoffset 0/none, leaf/heart/card opacity 1, แตะพื้นไม่ spawn ใบร่วง, axe main 0, overflow 0, no page errors
- ตรวจ screenshot ด้วยตา: `v6-tree-fixes-desktop.png`, `v6-tree-fixes-expanded.png`, `v6-tree-fixes-mobile.png` (เส้นชัดเต็มโทน, mink อยู่กลาง chaw/chawwwww, อรุณ/เพ็ญอยู่ใต้สมปอง+มาลี, legend 3 รายการ)
- **ยังไม่ได้รัน:** full e2e/integration/DB suites, regression smokes เดิมของ M1 tree (edge arrival/highlight/fold/member arrival/camera/temp view) หลังย้าย visuals เข้า edge, Firefox/Safari/real device/manual screen reader/200% zoom, perf จริง 300–1,000 สมาชิก; commit + push แล้ว (code `3261ebc`)

## ข้อจำกัด / ต่อไป

- กิ่ง/ใบเป็น SVG + CSS animation (ไม่ใช้ WebGL) และตอนนี้ผูกกับ React Flow edge layer; ต้องรัน M1 regression smokes ก่อน release เพราะ edge DOM/class เดิมถูกคงไว้แต่ geometry เปลี่ยนเป็น curve
- ระยะห่างที่กว้างขึ้นทำให้ fit zoom บน desktop ลดลงเป็น ~52% (ปรับ readable threshold ตาม); บนมือถือยังใช้ readable zoom 78% + culling เดิม
- ใบไม้ budget/spacing ช่วยคุม DOM แต่ยังไม่มี perf proof จริงบน 1,000 สมาชิกใน browser
- 1C.2 committed + pushed 2026-12-29 (code `3261ebc`, ADR-0133); ถัดไป **1C.3 M6.3/M6.4 triggers + M6.6 state wiring/polish** (รอผู้ใช้สั่งเริ่ม)
