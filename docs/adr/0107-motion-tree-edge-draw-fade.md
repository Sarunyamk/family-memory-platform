# ADR-0107 — Motion backlog M1.4: Family Tree relationship edge draw/fade

วันที่: 2026-12-27
สถานะ: implemented + local checks + targeted browser smoke — committed 2026-12-27 (code `688a8a7`); ไม่มี migration/dependency ใหม่
เกี่ยวข้อง: [motion-requirements.md](../motion-requirements.md) §10, §15.1, §15.10 M1.4; [ADR-0099](0099-motion-tree-edge-highlight.md), [ADR-0106](0106-motion-tree-camera-root-group.md)

## การตัดสินใจ

- **Arrival intent จาก relationship manager (cross-route ผ่าน sessionStorage):**
  - `src/features/tree/utils/tree-edge-arrival.ts`:
    - `recordTreeEdgeArrival({familyId, relationshipId, action: "added" | "removed", treeRevision})` เรียกจาก `useMemberRelationshipManager` หลัง server สำเร็จเท่านั้น: create/restore = added, delete = removed; merge/accumulate หลาย mutation จนกว่า tree จะ consume; ถ้า added/removed ตัดกันเองจะยกเลิก; เก็บต่อ Family (`our-roots:tree-edge-arrival:${familyId}`)
    - `readTreeEdgeArrival`/`clearTreeEdgeArrival` validate payload แบบ strict และ catch storage errors
    - Snapshot ล่าสุดของ edge (id, tone, segments, relationshipIds) เก็บแยกตาม Family/scope (`our-roots:tree-edge-snapshot:${familyId}:${scopeKey}`) โดย `saveTreeEdgeSnapshot` (TreeCanvas บันทึกหลัง render/เมื่อ edges เปลี่ยน) และ `readTreeEdgeSnapshot` ก่อนเขียนทับ
  - `computeTreeEdgeArrivalMotion({previousEdges, nextEdges, intent})`:
    - จำกัดเฉพาะ edge ที่ `relationshipIds` เกี่ยวกับ added/removed ids — ไม่ replay ทั้งผัง
    - added id → edge ใหม่/เปลี่ยนใน `nextEdges` เป็น `drawEdgeIds`; previous geometry ที่ถูกแทน/หายของ added/removed id เป็น `fadeEdges`
    - removed id → previous edge ที่หายหรือ geometry เปลี่ยนเป็น `fadeEdges`; `nextEdges` ที่ geometry เปลี่ยนจาก removal เป็น `drawEdgeIds`
    - ไม่มี snapshot (เช่นเข้า tree ครั้งแรกหลังแก้ relationship) → ยัง draw edge ที่เพิ่มได้จาก `relationshipIds` แต่ข้าม fade ghost (fallback)
  - `buildTreeFlowModel` เติม `relationshipIds` ให้ทุก edge: partner = relationshipId ของคู่; parent branch = parent-child relationships ของ child นั้น + partner relationship ระหว่างพ่อแม่ในกลุ่ม; trunk/stem = ทุก relationship ในกลุ่ม (รวม partner ของพ่อแม่) เพื่อให้เพิ่ม/ลบแล้วรู้ว่าเส้นไหนเปลี่ยน
- **TreeCanvas / `useTreeEdgeArrival` (`src/features/tree/hooks/use-tree-edge-arrival.ts`):**
  - layout effect ต่อ `{familyId, scopeKey, treeRevision, edges, reduceMotion}`: อ่าน intent + previous snapshot → คำนวณ motion → `clearTreeEdgeArrival` → บันทึก snapshot ใหม่
  - มี intent และ motion enabled (`!reduceMotion && getTreeMotionDuration() > 0`) → เก็บ state `drawEdgeIds`/`fadeEdges` (key ผูกกับ identity ปัจจุบัน) แล้วเคลียร์หลัง `max(draw 360ms, fade 280ms) + buffer 100ms`
  - reduced motion → consume intent + อัปเดต snapshot แต่ไม่ตั้ง motion เลย (เส้นสุดท้ายนิ่งทันที)
  - `applyTreeEdgeArrivalDraw` ติด `data.motion = "draw"` เฉพาะ edge ใน `drawEdgeIds`; `data-tree-edge-arrival` บน `.our-tree-stage` เปิดระหว่าง motion
- **Drawing (`TreeRelationshipEdge`):**
  - ห่อ BaseEdge เดิมใน `<g className="our-tree-edge__base">`; เมื่อ `motion === "draw"` เพิ่ม overlay path ต่อ segment (`data-edge-arrival="draw"`, `pathLength={1}`) วาดด้วย CSS `stroke-dasharray: 1; stroke-dashoffset: 1→0` 360ms; base ถูกซ่อนด้วย opacity ระหว่างวาดแล้วกลับมาแสดงพร้อม subtype dash/arrowhead เดิมเมื่อ motion จบ
  - attributes `data-edge-id` / `data-edge-arrival` ใช้ตรวจใน smoke; highlight/dimmed เดิมไม่เปลี่ยน
- **Fading ghosts (`TreeEdgeGhosts` + `ViewportPortal`):**
  - ghost ของ edge เดิม (geometry จาก snapshot) วาดใน flow coordinates ผ่าน React Flow `ViewportPortal` เป็น SVG overlay `aria-hidden` (`data-tree-edge-ghosts`) แต่ละ segment เป็น `.our-tree-edge-ghost-path` (`data-edge-arrival="fade"`) พร้อมสี/ความหนา/dash ตาม tone; CSS fade opacity 1→0 280ms; หลุดจาก DOM หลัง motion จบ
  - ghost ไม่มี arrowhead และไม่ผูกกับ node ที่อาจย้าย/หายระหว่าง re-layout (ข้อจำกัดด้านล่าง)
- CSS (`globals.css`): animations อยู่ใต้ `prefers-reduced-motion: no-preference` เท่านั้น; base styles ของ overlay/ghost เป็น opacity 0 จึงไม่ปรากฏถ้า motion ปิด/ไม่มี state
- Constants: `TREE_EDGE_DRAW_DURATION_MS = 360`, `TREE_EDGE_FADE_DURATION_MS = 280`, `TREE_EDGE_ARRIVAL_BUFFER_MS = 100` (`tree-display.ts`)
- Unit tests: `tree-edge-arrival.test.ts` (+4) และ `build-tree-flow-model.test.ts` (+1 relationshipIds)

## Evidence

- Unit: `pnpm test` → **264 passed / 47 skipped** (82 passed / 14 skipped files; +5 tests)
- Checks: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm build` ผ่าน
- Targeted browser smoke production build + dev DB — **desktop 1280×1000** (`smoke-motion-tree-edge-arrival.mjs`):
  - เริ่มต้น 9 edges และมี snapshot ใน sessionStorage
  - **สร้างความสัมพันธ์** (`สมบัติ`–`วิภา`, partner `partnered`) ผ่าน relationship manager UI → POST 201, intent เก็บ added relationship id; เปิด tree: 24 frames/20 draw frames, **มีเฉพาะ edge ใหม่ 1 เส้นที่ mark draw**, overlay stroke-dashoffset 20 distinct values `1 → 0`, base edge opacity `0` ระหว่างวาดขณะ edge อื่น opacity `1`, edge count 9→10, `data-tree-edge-arrival` true→false, intent ถูกล้าง, base opacity กลับเป็น `1`, snapshot มี relationship ใหม่
  - **ลบความสัมพันธ์** เดิมผ่าน UI → DELETE 200, intent เก็บ removed relationship id; เปิด tree: 16 frames/13 ghost frames, ghost path ใน `ViewportPortal` (`data-tree-edge-ghosts`) **เฉพาะ edge ที่ลบ 1 เส้น**, opacity 13 distinct values `1 → 0`, ไม่มี draw overlay, edge count 10→9, ghost หลุดหลัง motion, intent ถูกล้าง
  - **Reduced motion:** restore ความสัมพันธ์ผ่าน UI (POST 200, records added), เปิด tree ด้วย `prefers-reduced-motion: reduce`: `data-tree-edge-arrival` ไม่เคย true, draw 0, ghost 0, edge ใหม่ปรากฏนิ่ง (base opacity 1), intent ถูกล้าง
  - ไม่มี page errors; cleanup สร้าง/ลบ relationship fixture ผ่าน SQL แล้ว (relationship list กลับเป็น 17 แถวเดิม)
- Regression smokes บน build เดียวกัน: fold desktop (9→2→9, ghost exit transforms 18 ใบ) และ M1.3 camera smoke (group 15 distinct viewports / shared 16 transforms, family restore, fold restore, controls, root save, reduced jump) ผ่าน
- **ไม่ได้รัน:** full e2e/integration/axe/device/perf, Firefox/Safari/200% zoom, mobile viewport/axe รอบนี้; ยังไม่ทดสอบ edit subtype-change animation, การเพิ่มหลาย edge พร้อมกันผ่าน UI (unit test ครอบคลุมหลาย added/removed), cross-route deleted edge โดยไม่มี snapshot (fallback ไม่มี fade ghost), การ์ดที่หายไปทั้งสาขาขณะ ghost ยัง fade, browser back/forward; ghost ใช้ geometry จาก snapshot เดิม (การ์ดอาจ re-layout ระหว่าง fade)

## สถานะ backlog

- ปิด §15.1 bullet “Edge draw/fade” (M1.4)
- §10: สร้างความสัมพันธ์ = Implemented (draw source→target), ลบความสัมพันธ์ = Implemented (fade ghost)
- ถัดไปใน M1: M1.5 Growing Roots/card deal/expand line growth → M1.6 Card-to-Book (decision gate: View Transitions vs CSS/Motion shared layout) → M1.7 outside-branch polish/reduced-motion audit
