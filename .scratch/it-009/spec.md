# IT-009 — Family Tree read/layout + Tree/List/Profile UI

Type: implementation task
Phase: Phase 3 / P2
Status: **API/layout + real UI + preview retirement committed; performance/device proofs ยังเปิด; Motion M1.1–M1.7 ครบแล้ว (M1.7 committed `ca9483b`, ADR-0110)**
Updated: 2026-12-27
Dependencies: ADR-0014–0016, ADR-0051–0059, ADR-0060–0061, ADR-0099/0101/0103/0105/0106/0107/0108/0109/0110

> สถานะงาน/ลำดับปัจจุบันดู [docs/STATUS.md](../../docs/STATUS.md) · [docs/PROGRESS.md](../../docs/PROGRESS.md) · [docs/work-plan.md](../../docs/work-plan.md); ไฟล์นี้สรุป implementation/หลักฐานของ IT-009.

## 3A — Tree read/layout API + performance dataset (committed `eea8862`…`d6dd46d`, ADR-0051)

- `GET /api/families/{familyId}/tree` (`rootContext=family|group` + `groupContext` strict query): active Family/SA read; branch = root+descendants+partners (ไม่ขยายฝั่ง partner), hidden count, root unset → 200 empty; deterministic shared layout `TREE_LAYOUT_METRICS` (pure TS ไม่ใช้ ELK server), positions per generation/sibling order/partner adjacency; safe card projection/no signed URL; `Cache-Control: no-store`; RepeatableRead snapshot.
- Schema fix migration `20261224030000_it009_tree_root_scope_unique` (`TreeRoot` unique `(familyId, scopeKey)`) applied dev DB.
- Synthetic dataset 300/1,000 members 10 generations + gated perf integration + `.scratch/it-009/perf-results.json`: domain compute ~18.27/15.95 ms; local/dev p95 6.29/6.96 s **ยังไม่ผ่านเป้า NFR-01 800 ms** เพราะ Neon RTT ~250–320 ms/query × ~9 query; dataset JSON 317 KB/1.06 MB.
- Evidence: unit 93 passed/36 skipped (+7), IT-009 integration 2/2, full integration 35 passed/1 skipped; build/e2e/format ผ่าน.

## 3B — UI (real pages + preview retired)

- Design tokens/primitives/app shell (ADR-0052–0056): Modern Heritage tokens/`globals.css`, local Noto Sans/Serif Thai, Button/Card/TextField/Badge/FilterChip/Skeleton/EmptyState, responsive AppShell (mobile header+bottom nav / desktop rail 256px); preview slices 0–3 ถูกเลิกใช้/ลบทั้งหมดแล้ว (ไม่มี `/preview/**`).
- Real auth (`/login`,`/invite`,`/recovery`, session-aware `/`, sign-out; ADR-0056) + passphrase English ASCII 8–128 (ADR-0058).
- Real app shell + members list/profile/relatives/Life Book (ADR-0057): `/`, `/account`, `/families/[familyId]/members` (server initial + client API search/filter/load-more), `/members/[memberId]`.
- Real Family Tree UI (ADR-0059, commits `662f89f`, `c8668f9`, `417b5fd`): `/families/[familyId]/tree` React Flow renderer using server positions, portrait cards 156×204 paper-cut style, paper stage/controls/zoom %/legend, search visible branch + focus, list view grouped by generation + filters, hidden note, root unset root setter (`PUT /tree/root`, K1 + expectedTreeRevision), group context `?group=<groupId>` + `TreeBranchSwitcher` + group root setter, folding per parent-set with badge `ซ่อน N คน` + persisted fold storage per scope, viewport persistence per scope, outside-branch search + temporary member view + restore exact viewport/fold/selection, revision-conflict UX + refresh.
- Member Management UI (ADR-0066–0073): create/edit profile + Buddhist year picker, mandatory initial relationships, profile relationship manager, child-of-couple option, create-page profile image picker, generation override, member soft delete + blind restore list, profile helpers/custodian management, sibling/child order.
- Motion related to tree: shared tokens (`MOTION_LEVELS`/`MOTION_MOODS`/durations/springs), `AtteeMascot` 14 states + accessories, button/FilterChip squash, page/scroll reveal, NavActiveIndicator, login door, profile book shell, tree ambient leaves, card entrance/hover tilt/selected spring, view switch morph, search focus pulse, save checkmark, edge highlight (ADR-0099), zoom detail reveal (ADR-0101), mascot long-idle 20s (ADR-0100), gaze panning (ADR-0102), layout morph M1.1 (ADR-0103, `d8d2693` + docs `eb2285d`), fold exit/enter morph M1.2 (ADR-0105, committed `7813de5`), camera animation root/group + fitView M1.3 (ADR-0106, คง canvas + animated viewport, committed `8610d57`), edge draw/fade M1.4 (ADR-0107, cross-route arrival marker + draw/fade ghost, committed `688a8a7`), growing roots + card deal + expand line growth M1.5 (ADR-0108, deck deal/branch draw/fold edge growth, committed `037b1d4`), shared-element Card-to-Book M1.6 (ADR-0109, committed `d7769ca` — tree card rect → profile header FLIP 360ms, fallback/reduced static, ไม่ใช้ View Transitions API), outside-branch temporary view polish + canvas reduced-motion audit M1.7 (ADR-0110, committed `ca9483b` — paper-sheet polish, enter/exit/board fade, `scroll-mt`, reduced audit/fix, smoke desktop+mobile+320+reduced).

## งานที่ยังค้าง

- **Performance/device/a11y proofs:** tree 300/1,000 on production-like environment (p95 target 800 ms ยังไม่ผ่าน local/dev), LCP/CLS/INP/30fps, Firefox/Safari/200% zoom, full e2e/integration/axe
- **Motion M1:** M1.1–M1.7 ครบแล้ว (M1.7 outside-branch temporary view polish + canvas reduced-motion audit committed `ca9483b`, ADR-0110); ที่เหลือ M2/M3/M5 ตาม [motion-requirements](../../docs/motion-requirements.md) §15
- **Future interactive relations:** update/subtype-change animation และ motion polish ของ relationship manager (M1.4 create/delete ทำแล้ว); grouping/motion polish
- **อื่น ๆ:** M2/M3/M5 ตาม [motion-requirements](../../docs/motion-requirements.md); IT-011 Slice 2C; Phase 6/7

## ข้อจำกัด

- Tree layout positions algorithmic; no manual drag ของการ์ด; sibling order/relationship edits ผ่าน manager pages (ไม่ใช่ drag)
- `elkjs` ยังไม่ถูกใช้จริง/รอ license review; layout pure TS
- Targeted smokes ครอบคลุมเฉพาะ flow/viewport ที่ทดสอบ; automated axe ไม่แทน manual a11y
- Data/credential fixtures ใน dev DB ไม่ใช่ production data; production/proof migration deploy ยังไม่ทำ
