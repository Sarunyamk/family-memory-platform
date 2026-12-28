# ADR-0101 — Motion backlog §15.1: Family Tree zoom detail reveal

วันที่: 2026-12-26
สถานะ: committed 2026-12-26 (`fc454b1`) — implemented + local checks + targeted browser smoke; ไม่มี migration/dependency ใหม่
เกี่ยวข้อง: [motion-requirements.md](../motion-requirements.md) §10, §15.1; [ADR-0099](0099-motion-tree-edge-highlight.md)

## การตัดสินใจ

- รายละเอียดรองบนการ์ด Family Tree (`lifeYearsLabel` + memorial mark) ปรากฏ/ลดตามระดับ zoom อย่างต่อเนื่อง:
  - `getTreeDetailReveal(zoom)` / `getTreeDetailShiftPx(zoom)` (`src/features/tree/utils/get-tree-detail-reveal.ts` + test):
    - zoom ≤ 0.55 → reveal 0, shift 4px; zoom ≥ 0.85 → reveal 1, shift 0px; ระหว่างนั้น interpolate เชิงเส้น
  - `TreeCanvas` อัปเดต CSS variables บน `.our-tree-stage` (`--tree-detail-reveal`, `--tree-detail-shift`) ผ่าน ref โดยไม่ re-render React state: เรียกหลัง initial viewport (`applyInitialTreeViewport().then`), `onMove`, และ `onMoveEnd`
  - `TreeMemberNode` ครอบส่วน life years ด้วย `.our-tree-card__details`; nickname ยังแสดงเสมอ (ไม่ซ่อนข้อมูลระบุตัวตน)
  - CSS: `opacity: var(--tree-detail-reveal, 1)` + `translateY(var(--tree-detail-shift, 0px))`; transition 0.12s เฉพาะ `prefers-reduced-motion: no-preference`; `reduce` → `opacity: 1; transform: none` (รายละเอียดอ่านได้เสมอ)
- อัปเดต `docs/motion-requirements.md` §10 และ §15.1 (Zoom In/Out detail reveal)

## Evidence

- `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test` (**245 passed / 46 skipped**, 77 passed / 14 skipped files; +2 tests), `pnpm build` ผ่าน
- targeted browser smoke production build + dev DB (desktop 1280) ผ่าน:
  - initial fit: zoom 67% → `--tree-detail-reveal=0.41`, detail opacity `0.41`, `translateY(2.36px)`, transition `0.12s`
  - ซูมออก: 56% → opacity `0.036`, `translateY(3.86px)`; 47% → reveal `0`, opacity `0`, transform `translateY(4px)`
  - ซูมเข้า: 97% → reveal `1`, opacity `1`, transform identity
  - `prefers-reduced-motion: reduce` (reload + ซูมออกถึง 39%): reveal var `0` แต่ detail opacity `1`, transform `none`, transition duration `1e-05s`
  - ไม่มี page errors; ไม่มี DB mutation (clear rateLimit เท่านั้น)
- **ไม่ได้รัน e2e/integration/axe รอบนี้ตามกฎ lightweight**; smoke เฉพาะ desktop; ยังไม่ทดสอบมือถือ/device performance proof

## สถานะ backlog

- ปิด §10 / §15.1 “Zoom In/Out — รายละเอียดการ์ดค่อย ๆ ปรากฏ/ลด”
- ยังไม่ทำ §15.1: node layout interpolation/relayout morph, fold exit/enter morph, camera animation, edge draw/fade, shared-element Card-to-Book, Growing Roots creation, outside-branch polish
