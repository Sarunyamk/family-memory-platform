# ADR-0099 — Motion backlog §15: Family Tree edge highlight for the selected member

วันที่: 2026-12-26
สถานะ: committed 2026-12-26 (`a755e58`) — implemented + local checks + targeted browser smoke; ไม่มี migration/dependency ใหม่
เกี่ยวข้อง: [motion-requirements.md](../motion-requirements.md) §10, §15.1; [ADR-0059](0059-real-family-tree-ui-react-flow-and-root-setter.md)

## การตัดสินใจ

- เมื่อมีการเลือกสมาชิก (`selectedMemberId`) ใน Family Tree ให้ highlight **เส้นความสัมพันธ์ที่เกี่ยวกับสมาชิกคนนั้นโดยตรง** และ dim เส้นอื่นเล็กน้อย:
  - `buildTreeFlowModel` เพิ่ม `highlighted` / `dimmed` ใน `TreeRelationshipEdgeData`:
    - partner edge: highlighted เมื่อ selected เป็น `fromMemberId`/`toMemberId` ของ relationship
    - parent branch (single-child และ shared-bus branch): highlighted เมื่อ selected เป็น child หรืออยู่ใน `group.parentIds` (ครอบคลุม parent ที่ไม่ใช่ anchor)
    - shared stem (`parent-stem`): highlighted เมื่อ selected อยู่ใน `group.parentIds`
    - ถ้าไม่มี `selectedMemberId` จะไม่ใส่ flag (ทุกเส้นปกติ)
  - `TreeRelationshipEdge` ห่อ BaseEdge ด้วย `<g className="our-tree-edge is-highlighted|is-dimmed" data-edge-highlight=...>`:
    - highlighted: `strokeWidth = base + 0.8`
    - dimmed: CSS `opacity: 0.28`
    - transition opacity 0.2s เฉพาะ `prefers-reduced-motion: no-preference`; reduced motion คงสี/ความกว้าง/มิติทันที (Tailwind global reduced-motion ทำให้ duration ~0)
  - ไม่เปลี่ยน geometry/ตำแหน่ง/ARIA text; ไม่เพิ่ม dependency
- เพิ่ม unit test ใน `build-tree-flow-model.test.ts` ตรวจ highlighted/dimmed ของ partner, parent branch, sibling และกรณีไม่มี selection

## Evidence

- `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test` (**242 passed / 46 skipped**, 76 passed / 14 skipped files), `pnpm build` ผ่าน
- targeted browser smoke production build + dev DB ผ่าน (family fixture 11 members / 16 relationships, rendered 9 edges):
  - initial selected (default root): 6 highlighted / 3 dimmed, normal 0
  - click member `สมปอง` (`a2d62538-943b-45cc-9dcc-5bc4c811205e`): `.our-tree-card.is-selected` ปรากฏ, 2 highlighted / 7 dimmed; highlighted stroke width 3px vs dimmed 2.2px; dimmed opacity `0.28`; opacity transition `0.2s`
  - `prefers-reduced-motion: reduce` (reload): highlight/dim ยังถูกต้อง, dimmed opacity `0.28`, transition duration `1e-05s` (ไม่มี motion transition)
  - ไม่มี page errors; ไม่มี mutation ต่อ DB (clear rateLimit เท่านั้น)
- **ไม่ได้รัน e2e/integration/axe รอบนี้ตามกฎ lightweight**; smoke เลือกสมาชิกทดสอบ 1 คน (logic ครบใน unit test); ยังไม่มี device performance proof

## สถานะ backlog

- ปิด §10 “เลือกบุคคล → Highlight เส้นที่เกี่ยวข้อง” และ §15.1 bullet “เลือกบุคคล → highlight เส้นความสัมพันธ์โดยตรง”
- ยังไม่ทำ §15.1: node layout interpolation/relayout morph, fold exit/enter morph, camera animation, edge draw/fade, zoom detail reveal, shared-element Card-to-Book, Growing Roots creation, outside-branch polish
