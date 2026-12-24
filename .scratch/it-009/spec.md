# IT-009 — Tree read/layout API + performance dataset (3A backend slice)

Type: implementation task
Status: review (3A backend + tests + local perf fixture complete in working tree; awaiting user review/approval before commit/push)
Phase: Phase 3 / P2
Owner: OpenCode
Updated: 2026-12-24
Dependencies: IT-008 (Member/Relationship/SiblingOrder/GenerationState/TreeRoot), IT-007 (error envelope/no-store), IT-004/005/006 (auth/Family roles)

## Scope ของ 3A

- `GET /api/families/{familyId}/tree?rootContext=family|group&groupContext=<uuid>` — snapshot ผังตามบริบท Family/Group พร้อม layout ตำแหน่งร่วม deterministic; ยังไม่เริ่ม UI.
- Branch View ตาม ADR-0014: root + descendant parent-child ทุก subtype + partner ของคนในเส้นทาง; ไม่ไล่พ่อแม่/พี่น้อง/ลูกอื่นของ partner; นับ `hiddenMemberCount` ของคนนอก branch.
- Projection การ์ด Member ที่ปลอดภัย (ไม่คืน email/User/owner/custodian/createdBy/bio/ signed URL) + placeholder รูปเดิม; edges ที่ทั้งสองปลายอยู่ใน branch; `treeRevision`; `Cache-Control: no-store`.
- Query strict allowlist (`rootContext`, `groupContext`) — unknown query/รูปผิด → 422; group ข้าม Family/ไม่พบ → 404; outsider → 404; ไม่มี session → 401.
- Root unset → 200 `rootState: "unset"`, members/edges ว่าง, `hiddenMemberCount=activeMemberCount` (ไม่เดา root).
- Deterministic pure-TS layout (`TREE_LAYOUT_METRICS`, generation rows, effective sibling order left-to-right, partner adjacency, stable under input reorder) — ยังไม่ใช้ ELK/React Flow บน server (license review ยังเปิด; เก็บไว้เป็น client direction).
- Dataset 300/1,000 คน 10 รุ่น + gated performance integration test + artifact `.scratch/it-009/perf-results.json`.
- Schema fix `20261224030000_it009_tree_root_scope_unique`: `TreeRoot` unique เป็น `(familyId, scopeKey)` แทน global `scopeKey` เพื่อให้หลาย Family ตั้ง family root ได้; update `setFamilyTreeRoot`/`setGroupTreeRoot`; apply `foundation_dev` แล้ว.

## Decisions / assumptions

ดู [ADR-0051](../../docs/adr/0051-it009-tree-read-layout-and-perf-assumptions.md): query/response fields, branch traversal, layout algorithm/metrics, auth (same `requireFamilyReadAccess` incl. platform SA), no cursor/pagination in 3A, RepeatableRead snapshot, performance findings (dev RTT bottleneck), limits.

## Acceptance evidence (local, 2026-12-24)

- Unit: `pnpm test` → 93 passed / 36 skipped (+7 unit tests: layout 4, tree query schema 3).
- Targeted IT-009 integration: `pnpm exec vitest run src/server/tree/it009.integration.test.ts` (with dev DB env) → 2/2 passed (78.00s).
- Performance integration (gated): `RUN_TREE_PERF_TESTS=1 ... it009-performance.integration.test.ts` → 1/1 passed (~109s); metrics:
  - 300 members / 10 gen / 744 edges: domain compute 18.27 ms, cold 4,034 ms, p50 3,032 ms, p95 6,286 ms, JSON 317,087 bytes.
  - 1,000 members / 10 gen / 2,496 edges: domain compute 15.95 ms, cold 3,787 ms, p50 3,567 ms, p95 6,956 ms, JSON 1,060,406 bytes.
- Migration `20261224030000_it009_tree_root_scope_unique` apply `foundation_dev` ผ่าน (`prisma migrate deploy`).
- Checks: `pnpm exec prisma format`, `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm format:check`, `pnpm build`, `pnpm test:e2e` (1/1), `git diff --check` ผ่าน; relative links ในเอกสารที่แก้ 328 links / 0 broken.
- Full integration: `pnpm test:integration` บน `foundation_dev` → 35 passed / 1 skipped (36; skipped = gated performance suite), 881.19s; ครอบคลุม IT-009 integration 2/2 + IT-008/IT-012/IT-010/IT-007/IT-006/IT-005/auth/schema/recovery.

## Open items / limitations

- Performance เป้า NFR-01 p95 ≤800 ms **ยังไม่ผ่านใน local/dev นี้** (Neon US East RTT 250–320 ms/query × ~9 query); ต้องวัด region deploy จริง/ลด round trips/QA21/Ops20 — ไม่ใช่ runtime proof.
- ยังไม่มี UI/TSX (UI slice 0 + list/profile/tree screens ต้องแยก slice ตามกฎ incremental UI); layout ยังไม่ผ่าน visual/UX/TR-01–18.
- ยังไม่มี cursor/pagination; 1,000-member snapshot ~1.06 MB.
- ยังไม่มี rate limit ของ route / realtime invalidation / multi-instance race proof.
- Group branch อ่านได้โดยไม่ต้องเป็นสมาชิกกลุ่ม (ตาม ADR-0014) และ groupName ปรากฏใน context — ยืนยันกับ privacy/QA.
- Migration ใหม่ต้อง apply staging/production ตอน deploy.
