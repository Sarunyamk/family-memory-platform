# ADR-0106 — Motion backlog M1.3: Family Tree camera animation root/group + fitView

วันที่: 2026-12-27
สถานะ: implemented + local checks + targeted browser smoke — committed 2026-12-27 (code `8610d57`); ไม่มี migration/dependency ใหม่
เกี่ยวข้อง: [motion-requirements.md](../motion-requirements.md) §10, §15.1, §15.10 M1.3; [ADR-0103](0103-motion-tree-layout-morph.md), [ADR-0105](0105-motion-tree-fold-exit-enter-morph.md)

## Decision note (gate ก่อนเริ่ม)

- **เลือก: คง React Flow canvas เดียว + animated viewport (ไม่ใช้ View Transitions API กับ M1.3)**
  - เหตุผล: React Flow ถือ DOM ของ node/camera อยู่แล้ว; การคง canvas ข้าม `?group=`/revision ทำให้การ์ดที่อยู่ทั้งสองสาขาใช้ CSS transform transition เดิม (M1.1/M1.2) เคลื่อนต่อเนื่องได้ทันที และใช้ `setViewport`/camera fit ของ React Flow เป็น camera flight ได้โดยตรง ไม่เพิ่ม dependency และทำงานได้ทุก browser ที่ React Flow รองรับ
  - View Transitions API เป็น snapshot ทั้งหน้า ไม่ได้ควบคุม continuous pan/zoom ของ React Flow, ชนกับ transform ของ node/edge และยังต้องมี fallback อยู่ดี — เก็บไว้พิจารณาแยกที่ **M1.6 Card-to-Book** (cross-route shared element) ต่างหาก
- **ข้อมูลยังเป็น server-authoritative:** ใช้ `router.push(?group=)` ของ `TreeBranchSwitcher` และ `router.refresh()` ของ root setter เดิม ไม่เพิ่ม client API/endpoint; ทดสอบแล้วว่า same-route query navigation คง `.our-tree-stage`/React Flow DOM เดิมไว้ (ไม่ผ่าน skeleton/`loading.tsx` แทน canvas)

## การตัดสินใจ / การเปลี่ยนแปลง

- `src/app/families/[familyId]/tree/page.tsx`: เอา `key={`${activeGroupId ?? "family"}-${tree.treeRevision}`}` ออกจาก `FamilyTreeExperience` → `ReactFlowProvider`/`TreeWorkspace`/`TreeCanvas` คง mount ข้าม group switch และ root save/revision update
- `TreeWorkspace` (`src/features/tree/components/tree-workspace.tsx`) + `useTreeIdentityReset` (`src/features/tree/hooks/use-tree-identity-reset.ts`):
  - identity = `${scopeKey}:${tree.treeRevision}`; เมื่อเปลี่ยน scope/root revision จะ reset state ระหว่าง render (ก่อน commit): viewMode `tree`, query/filters ว่าง, selected = root ใหม่/สมาชิกแรก, ปิด temporary member/focus/fold motion, `foldFitNonce` = 0, โหลด folded keys ของ scope ใหม่จาก storage (หรือ default ของ tree ใหม่) — กันการ์ดชุดเก่าค้าง/กระพริบ
  - `TreeRootSettings`/`TreeRootUnset` ใช้ `key={scopeKey}` เพื่อ reset ฟอร์ม/local state เมื่อสลับ group (root save ภายใน scope เดิมยังคง saved notice/ฟอร์มเดิม)
  - effect โหลด folded keys ของ scope ยังคงทำงานบน initial mount/เมื่อ tree prop เปลี่ยน
- `TreeCanvas` (`src/features/tree/components/tree-canvas.tsx`):
  - เพิ่ม `canvasRef` ที่ `.our-tree-canvas`, `data-tree-camera-motion` บน `.our-tree-stage`, เรียก `useTreeCameraMotion({ tree, canvasRef, reduceMotion })`
  - ปิด `onlyRenderVisibleElements` ชั่วคราวทั้งระหว่าง fold motion (M1.2) และ camera motion: React Flow ไม่ cull node ที่อยู่นอก viewport เดิมก่อน/ระหว่าง camera pan-zoom ทำให้การ์ดร่วมถูก glide ต่อเนื่อง (ไม่ unmount แล้ว mount ที่ตำแหน่งปลายทาง)
  - `minZoom`/`maxZoom` ใช้ `TREE_CAMERA_MIN_ZOOM (0.18)` / `TREE_CAMERA_MAX_ZOOM (2.2)` จาก util กลาง
- `useTreeCameraMotion` (`src/features/tree/hooks/use-tree-camera-motion.ts`):
  - ตรวจ identity `(scopeKey, treeRevision)`; render-phase ตั้ง request/mode (`scope` เมื่อ group เปลี่ยน, `revision` เมื่อ treeRevision เปลี่ยน) และ `activeRequestNonce` (ไม่ตั้งเมื่อ reduced motion) เพื่อปิด culling ตั้งแต่ commit แรกของ tree ใหม่
  - ใช้ layout effect (`useIsomorphicLayoutEffect`) เรียก `instance.setViewport(target, { duration })`; duration = `getTreeMotionDuration()` (280ms, reduced motion = 0) — **reduced motion**: duration 0 jump โดยไม่ interpolate (frame sample เห็น target ภายใน ~45–58ms/1 frame หลัง URL เปลี่ยน) และไม่มี `data-tree-camera-motion=true`
  - target:
    - group/scope เปลี่ยน → `readStoredTreeViewport(familyId, targetScopeKey)` ถ้ามี; ถ้าไม่มี → `resolveTreeFitViewport` (fit/root-centered)
    - root revision เปลี่ยน (scope เดิม) → `resolveTreeFitViewport` (fit/readable root view ของ tree ใหม่)
  - บันทึก viewport เป้าหมายลง storage ของ scope นั้นหลัง `setViewport` สำเร็จ (`.then`) — กลับจาก group/root ได้ viewport ตาม storage
  - `activeRequestNonce` เคลียร์หลัง `duration + 120ms`; fallback `fitView` ถ้าวัด canvas ไม่ได้; culling กลับมาทำงานหลัง motion จบ
  - `useTreeFoldMotion`: ถ้า `foldMotion === null` (เช่นตอน scope reset) ล้าง ghost/enter state เก่าทันที ไม่ให้ class/ตำแหน่งค้างข้าม scope
- `resolveTreeFitViewport`/`getTreeReadableMinZoom` (`src/features/tree/utils/tree-camera-viewport.ts`):
  - คำนวณ bounds จาก **visible members** + cardWidth/cardHeight (ไม่ใช้ layout เต็มที่รวมสมาชิกที่ถูกพับ) → `getViewportForBounds(bounds, canvasW, canvasH, 0.18, 1, getTreeFitPadding())`
  - ถ้า fitted zoom < readable threshold (narrow ≤767px = `0.78`, desktop = `0.58`) และมี root center → ใช้ root-centered viewport ที่ zoom threshold (กันการ์ดเล็กเกินอ่านบนมือถือ)
  - `applyInitialTreeViewport` ใช้ `getTreeReadableMinZoom` ร่วมกัน (พฤติกรรม initial load เดิม: restore stored หรือ fit/root-centered แบบ instant — ไม่ทำ entrance camera flight)
- Unit test `src/features/tree/utils/tree-camera-viewport.test.ts` (+4): fit readable, narrow clamp center root, desktop threshold, null canvas/empty tree

## Evidence

- Unit: `pnpm test` → **259 passed / 47 skipped** (81 passed / 14 skipped files; +4 tests ใหม่)
- Checks: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm build` ผ่าน
- Targeted browser smoke production build + dev DB — **desktop 1280×1000** (`smoke-motion-tree-camera.mjs`):
  - initial: family 9 visible cards, shared `a2d62538…` at `(48,340)`, viewport `matrix(0.672956, …, -8.30189, 110.805)`
  - family→group: stage เดิม/ไม่ unmount (ทุก frame `sameStage` + nodeCount > 0), camera active 21 frames, **15 distinct viewports**, shared card **16 distinct transforms** `(48,340)`→`(48,48)`, จบ viewport `matrix(1,0,0,1,260,13.75)` และบันทึก group storage
  - กลับ family (seed stored family viewport `{x:60,y:90,zoom:0.7}`): **14 distinct viewports**, shared card 14 transforms, จบ `matrix(0.7,0,0,0.7,60,90)` ตรง stored, 9 cards
  - seed stored group viewport `{x:150,y:40,zoom:0.82}` แล้วสลับ family→group: **15 distinct viewports**, จบ `matrix(0.82,0,0,0.82,150,40)` ตรง stored; group 4 cards (ไม่รับ fold ของ family)
  - fold restore: พับ family root (`ซ่อน 7 คน`, เหลือ 2 การ์ด) → group → family: **15 distinct viewports**, จบ viewport ที่บันทึกตอนพับ `matrix(1,0,0,1,260,160)`, folded keys กลับมา (2 การ์ด + badge `ซ่อน 7 คน`; มี 1 transient frame ของ DOM เก่าก่อน React Flow sync ซึ่งไม่เกิน 1 frame)
  - ปุ่ม controls: fit button 18 distinct viewport frames จบ `matrix(0.672956,…)`; go-to-root 17 frames จบ `matrix(0.78,0,0,0.78,308.18,193)` (centered root pair, zoom 0.78)
  - root save (`tree root` PUT 200, revision +1): stage เดิม, การ์ด root เปลี่ยนเป็น `a2d62538…`, camera active 18 frames/**14 distinct viewports**, shared card 14 transforms, saved notice แสดงหลัง server ยืนยัน, viewport ใหม่ `(1, 260, 159.75)` ถูกบันทึก; restore fixture root ผ่าน API + reload กลับ root เดิมเรียบร้อย
  - reduced motion: `data-tree-camera-motion` ไม่เคย true, **2 distinct viewports** (ค่าเดิม→target ภายใน 58ms), final = stored group `{0.82,150,40}`, node `transition-duration: 1e-05s`, shared transforms ไม่ interpolate; no page errors
- Targeted browser smoke production build + dev DB — **mobile 390×844 touch** (`smoke-motion-tree-camera-mobile.mjs`):
  - initial rendered 5 (culling), overflow 0, axe 0 (WCAG 2 A/AA + 2.1 A/AA)
  - family→group: 74 frames/23 camera frames, **15 distinct viewports**, shared card **18 distinct transforms**, rendered 4, overflow 0, axe 0
  - reduced motion group→family: **2 distinct viewports**, 2 shared transforms, rendered 5, overflow 0, axe 0; no page errors
- Regression smokes บน build เดียวกัน: fold desktop (`9→2→9`, ghost 17 transforms/ใบ, delays 0–0.168s, reduced `1e-05s`) และ fold mobile (overflow 0, axe 0) ผ่าน
- **ไม่ได้รัน:** full e2e/integration/axe/device/perf, Firefox/Safari/200% zoom; ไม่ได้ทดสอบ rapid switch ซ้ำระหว่าง camera animation, browser back/forward history โดยตรง, การสลับ group ขณะอยู่ list view, หรือ nested fold + camera change; initial page load ยัง restore แบบ instant (ไม่ทำ entrance flight)

## สถานะ backlog

- ปิด §15.1 bullet “Camera animation” (M1.3) และ decision note ของ M1.3 (คง canvas/animated viewport; ไม่ใช้ View Transitions API)
- §10: เปลี่ยน Group = Implemented (shared cards glide + camera + storage restore); เปลี่ยน Root = Implemented (camera flight fit/readable root + shared cards glide)
- ถัดไปใน M1: M1.4 Edge draw/fade → M1.5 Growing Roots/card deal/expand line growth → M1.6 Card-to-Book (decision gate ที่เหลือ: View Transitions vs CSS/Motion shared layout) → M1.7 outside-branch polish/reduced-motion audit
