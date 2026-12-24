# ADR-0051 — Tree read API, shared layout snapshot, and 300/1,000-member performance fixtures (IT-009 3A)

วันที่: 2026-12-24
สถานะ: committed 2026-12-24 (implementation slice IT-009 3A — 3 topic commits `eea8862`…`d6dd46d`; GitHub Actions run `51547874034` success; ไม่เปลี่ยนข้อตัดสินใจผลิตภัณฑ์ v1 ใน [ADR-0046](0046-v1-freeze-and-phase0-gate.md); งาน UI slice 0 ต่อยอดอยู่ใน [ADR-0052](0052-ui-slice0-design-tokens-and-primitives.md))
เกี่ยวข้อง: [ADR-0014](0014-shared-tree-layout-and-personal-view.md), [ADR-0035](0035-tech-stack-libraries-conventions-and-scaffold.md), [ADR-0050](0050-it008-members-tree-life-book-assumptions.md), [api-action-contract.md](../api-action-contract.md) §5, [tree-layout.md](../tree-layout.md), [coding-conventions.md](../coding-conventions.md) §6.1

> **อัปเดต 2026-12-24 ([ADR-0059](0059-real-family-tree-ui-react-flow-and-root-setter.md)):** `TREE_LAYOUT_METRICS` ปรับเป็น portrait card `cardWidth=156, cardHeight=204, columnGap=30, rowGap=88, padding=48` เพื่อให้ตรง prototype/Theme Direction (visual units; API field names/algorithm semantics ไม่เปลี่ยน); ตัวเลข performance/JSON bytes เดิมในเอกสารนี้เป็นของ metrics 220×120 ก่อนปรับ — ต้องวัดใหม่ใน QA21 ห้ามถือว่า performance ผ่านจากตัวเลขเดิม

## บริบท

IT-009 ระยะ 3A ต้องเพิ่ม backend สำหรับอ่านผังตามบริบท Family/Group พร้อมตำแหน่งผังร่วมที่ deterministic, ตรวจสิทธิ์/ขอบเขตข้อมูลตามผัง และมีชุดข้อมูล/การวัด 300 และ 1,000 คน 10 รุ่นก่อนเริ่ม UI slice 0. เอกสารนี้บันทึก field/query/แนวทาง/algorithm/performance ที่เลือกและข้อจำกัดที่ยังเปิด.

## สิ่งที่ implement

1. **Route:** `GET /api/families/{familyId}/tree`
   - Query allowlist แบบ strict: `rootContext` = `family` (default) หรือ `group`; `groupContext` = UUID ของกลุ่ม ต้องส่งเมื่อ `rootContext=group` และห้ามส่งเมื่อเป็น family; query อื่น (เช่น `cursor`, `zoom`) → 422 `VALIDATION_FAILED` (unknown field → `UNKNOWN_FIELD`).
   - สิทธิ์: ใช้ `requireFamilyReadAccess` แบบเดียวกับ Member read (active Family member ทุก role รวม Viewer หรือ platform SA ที่ยัง active); outsider/cross-Family → 404 generic; ไม่มี session → 401. Group branch เป็นผังที่ derive จากกราฟ Family ไม่ใช่รายชื่อสมาชิกกลุ่ม จึงไม่บังคับ group membership และไม่เพิ่มสิทธิ์เนื้อหากลุ่ม.
   - Group ต้องมีอยู่จริงใน Family นั้น; ไม่พบ/ข้าม Family → 404 generic.
   - `rootContext=group` ใช้ `TreeRoot` scopeKey `group:<groupId>`; family ใช้ scopeKey `family` ของ Family นั้น.
   - **ยังไม่มี pagination/cursor** ใน 3A: คืน snapshot ของ branch ทั้งหมดในครั้งเดียว พร้อม `treeRevision` และ `summary` (ไม่ตัดข้อมูลเงียบ); `cursor`/`limit` เป็นข้อเปิดสำหรับ UI/QA หลังวัดขนาดจริง.
2. **Response (success envelope เดิม):**
   - `familyId`, `treeRevision`, `context: { rootContext, groupContext, groupName, rootState: "configured"|"unset", rootMemberIds }`, `summary: { activeMemberCount, visibleMemberCount, hiddenMemberCount, relationshipCount, generationCount, layout }`, `members[]`, `relationships[]`.
   - `members[]` เป็น Tree card projection: `memberId, nickname, alias, birthYear, birthYearUnknown, deathYear, lifeStatus, portrait/cardImage (mediaId/placeholder/reason), displayImage, effectiveGeneration, computedGeneration, hasOverride, generationConflict, profileRevision, position {x,y}` — ไม่มี email/User owner/custodian/createdBy/bio/signed URL.
   - `relationships[]`: active edges ที่ทั้งสองปลายอยู่ใน branch (`relationshipId, kind, fromMemberId, toMemberId, subtype, roleLabel, startedYear, endedYear`).
   - `layout`: `width, height, cardWidth, cardHeight, columnGap, rowGap, padding, rowCount, columnCount`; ค่าคงที่ card/ช่องว่างอยู่ใน `TREE_LAYOUT_METRICS` (`cardWidth=220`, `cardHeight=120`, `columnGap=32`, `rowGap=96`, `padding=48`) เป็น shared canvas units ไม่ใช่ pixel บนอุปกรณ์.
   - `Cache-Control: no-store`; การอ่านปกติไม่เขียน audit/ไม่เปลี่ยน state.
   - **Root ยังไม่ตั้ง:** คืน 200 โดย `rootState="unset"`, `rootMemberIds=[]`, `members=[]`, `relationships=[]`, `layout.width=height=0`, `hiddenMemberCount=activeMemberCount` (ไม่เดา root/ไม่ fallback เป็นคนแรก); ถ้า root row อ้าง Member ที่ไม่อยู่ใน active graph จะกรองเหลือ active roots และถือ unset ถ้าไม่เหลือ.
3. **Branch semantics (ตาม ADR-0014):**
   - เริ่มจาก `rootMemberIds` (1–2 คน) + ลูกหลานทุกคนผ่าน active `parent_child` edges ทุก subtype + partner ของทุกคนที่อยู่ในเส้นทาง (partner ของ root/ลูกหลาน) ตาม active partner edges (รวม married/partnered/former).
   - ไม่ไล่ต่อไปยังพ่อแม่/พี่น้องของ partner และไม่ดึงลูกคนอื่นของ partner ที่ไม่ใช่ลูกหลานของ root; ผู้ที่อยู่นอก branch ยังเข้าถึงได้ผ่าน Member list/search และถูกนับใน `hiddenMemberCount` (ไม่ตัดข้อมูลเงียบ; UI ต้องใช้ count/list เป็น fallback).
   - คนที่เชื่อมหลายเส้นทางได้การ์ดเดียว (dedupe ด้วย memberId) และเก็บ edge จริงทั้งหมดที่ทั้งสองปลายอยู่ใน branch; soft-deleted Member/Relationship ถูกตัดผ่าน active graph เดิม.
4. **Layout algorithm (pure domain, deterministic):**
   - `computeTreeLayout` ใน `src/domain/tree/tree-layout.ts` ไม่ใช้ DB/เวลา/random/locale; input เดิม + root order เดิมให้ตำแหน่งเดิม (ทดสอบ shuffle input แล้ว).
   - แถว (row) เรียงตาม `effectiveGeneration` ที่มีอยู่แล้วจากกราฟ (unique sorted ascending; override มีผลต่อแถว; ไม่คำนวณ generation ซ้ำใน layout); `rowCount` = จำนวนชั้นที่มองเห็น, `y` เพิ่มตามแถว.
   - ภายในแถว: sibling groups ถูกสร้างตาม exact parent set (`parentSetKey` เดิม) และเรียงพี่→น้องตาม effective sibling order (stored order + missing/new children ต่อท้ายด้วย createdAt/id) ซ้าย→ขวา; กลุ่มลูกเรียงตาม anchor เฉลี่ยของ column พ่อแม่; partner ที่ไม่มีพ่อแม่ใน branch แทรกติดหลัง partner ในแถวเดียวกัน; root เรียงตามลำดับใน `rootMemberIds`.
   - ไม่มี manual drag/ไม่มีพิกัดเก็บถาวร; zoom/pan/fold เป็น state ฝั่ง client ต่อผู้ใช้/อุปกรณ์ใน 3B (ไม่อยู่ใน API นี้).
   - **ไม่ใช้ ELK/React Flow ฝั่ง server ใน 3A:** เลือก deterministic pure TypeScript เพื่อลด dependency/license risk (license `elkjs` ยังรอ review ตาม tech-stack) และคุม CPU ให้เสถียร; React Flow/ELK ยังเป็นแนวทาง client renderer/edge routing ใน UI slices หลังตรวจ license/performance.
5. **Schema correction (จากงานนี้):**
   - พบว่า `TreeRoot.scopeKey` เดิม unique แบบ global ทำให้ Family หลายครอบครัวใช้ `scopeKey="family"` พร้อมกันไม่ได้ (เสี่ยง cross-Family root ทับกัน). แก้เป็น composite unique `(familyId, scopeKey)` ผ่าน migration `20261224030000_it009_tree_root_scope_unique` (drop `tree_root_scopeKey_key`, create `tree_root_familyId_scopeKey_key`) + แก้ `setFamilyTreeRoot`/`setGroupTreeRoot` ให้ใช้ `familyId_scopeKey`; apply บน `foundation_dev` แล้ว. ไม่เปลี่ยน semantics การตั้ง root/สิทธิ์.
6. **Concurrency/snapshot:** อ่านใน `RepeatableRead` transaction เดียว (members, relationships, generation states, sibling orders, root, media states, `treeRevision` จาก snapshot เดียวกัน); ถ้าข้อมูลเปลี่ยนระหว่างที่ client ถือ snapshot ให้ client ตรวจ `treeRevision` ใหม่เมื่อ refetch (ยังไม่มี ETag ตาม v1).
7. **Performance dataset/test:**
   - `buildSyntheticTreeDataset` สร้างกราฟสังเคราะห์ deterministic 10 รุ่น: roots คู่, partner edges, parent-child 2 พ่อแม่ต่อคน, sibling groups ตาม parent set, subtype ครบ; ใช้สร้าง input layout และ seed DB performance test (`RUN_TREE_PERF_TESTS=1`, นอก CI ปกติ).
   - Unit test ตรวจ 300/1,000 คน: visible ครบ, 10 รุ่น, ตำแหน่งไม่ซ้ำ, sibling order ถูก, deterministic.
   - Performance integration test (`it009-performance.integration.test.ts`) seed 300/1,000 คนบน `foundation_dev`, วัด `readFamilyTree` 12 รอบ + cold start, JSON bytes, domain compute, บันทึกที่ `.scratch/it-009/perf-results.json`.

## ผลวัด performance (local/dev เท่านั้น)

Environment: Windows dev machine → Neon `foundation_dev` (US East), 12 iterations/size; `domainComputeMs` = สร้าง layout input + `computeTreeLayout` ในหน่วยความจำ; cold = request แรกหลัง seed.

| Members | Gen | Edges | Layout row×width×height | Domain compute | Cold | p50 | p95/max | JSON bytes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 300 | 10 | 744 | 10 × 15,184 × 2,160 | 18.27 ms | 4,034 ms | 3,032 ms | 6,286 ms | 317,087 |
| 1,000 | 10 | 2,496 | 10 × 50,464 × 2,160 | 15.95 ms | 3,787 ms | 3,567 ms | 6,956 ms | 1,060,406 |

- CPU ฝั่ง layout/generation ต่ำ (ประมาณ 16–18 ms ที่ 1,000 คน) และผลไม่ล้มเหลว/ไม่ตัดข้อมูล.
- Latency ที่วัดได้สะท้อน RTT ของเครื่อง dev ไปยัง Neon US East ประมาณ 250–320 ms ต่อ query และ route ทำหลาย query ใน transaction (~9 query สำหรับ family context) จึงทำให้ p95 สูงกว่าเป้า NFR-01 metadata p95 ≤800 ms มาก; **ยังไม่ถือว่าผ่านเป้า performance/runtime** และไม่ใช่หลักฐาน Vercel/มือถือ/4G. ต้องวัดใน region เดียวกับ deploy จริงและ/หรือลด round trips (single snapshot query/caching) ใน QA21/Ops20 ก่อนสรุป; ไม่ลดเป้า/ไม่ hardcode cap และไม่ใช้ผล local แทน runtime proof.

## ผลตรวจ local (2026-12-24)

- Unit: `pnpm test` → 93 passed / 36 skipped (เพิ่ม 7 unit tests: tree layout 4 + tree query schema 3).
- Targeted integration: `pnpm exec vitest run src/server/tree/it009.integration.test.ts` บน `foundation_dev` → 2/2 passed (78.00s); ครอบคลุม family/group branch, sibling order, partner adjacency/exclusion, unset root, cross-family group, strict query, authz, projection/no-secret, two-family root scope.
- Performance integration: `RUN_TREE_PERF_TESTS=1 ... it009-performance.integration.test.ts` → 1/1 passed (~109s); metrics ตามตารางด้านบน.
- Full integration: `pnpm test:integration` บน `foundation_dev` → 35 passed / 1 skipped (36; skipped = gated performance suite), 881.19s; IT-009 integration 2/2 รวมอยู่ในชุดนี้; IT-008/IT-012/IT-010 และ foundation เดิมยังผ่านทั้งหมด.
- Checks ที่รัน: `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm format:check`, `pnpm build`, `pnpm test:e2e` (1/1), `pnpm exec prisma format`, `git diff --check` ผ่าน; migration `20261224030000_it009_tree_root_scope_unique` apply บน `foundation_dev` ผ่าน.

## ข้อจำกัด/สิ่งที่ยังต้องทำต่อ

- **UI ยังไม่เริ่ม:** 3A ไม่มีหน้า/component; UI slice 0 (app shell/tokens/primitives + preview) และ tree/list/profile screens ต้องทำเป็น slice ย่อยตามกฎ incremental UI (§6.1) หลัง review 3A.
- **Performance ยังไม่ผ่านเป้า runtime:** p95 ที่วัดจาก dev remote สูงกว่า 800ms; ต้องวัดบน environment/region จริงและพิจารณา query consolidation/caching/renderer/virtualization ใน UI/QA/Ops.
- **Pagination/cursor:** ยังไม่มี; snapshot 1,000 คน ~1.06 MB; หาก payload/perf ต้องแบ่งหน้า ต้องออกแบบ cursor/partial layout โดยไม่ตัดข้อมูลเงียบ/ไม่ทำให้ client เห็นกราฟไม่ครบ.
- **Layout algorithm/aesthetics:** ยังไม่ผ่านการตรวจ visual/UX; anchor เฉลี่ยพ่อแม่อาจทำให้เส้นยาวในครอบครัวหลายคู่/หลายสาย; ยังไม่มีการ route/edge bundling/ELK; ต้องทดสอบ TR-01–18, mobile 360px, performance render/interaction ใน UI/QA.
- **Branch semantics assumptions:** partner ของ root/descendant ถูกดึงมารวมแม้ไม่ใช่คู่ปัจจุบัน (รวม former) ตาม edge จริง; ลูกของ partner ที่ไม่ใช่ลูกหลานไม่ถูกดึง; root ที่มีพ่อแม่อยู่เหนือไม่ดึงบรรพบุรุษ; ต้องยืนยันกับ UI/QA.
- **Group scope:** อ่าน group branch ได้โดยไม่ต้องเป็นสมาชิกกลุ่ม (ตาม ADR-0014 ว่าเป็นมุมมองผัง Family) — ต้องยืนยันกับ privacy/QA; group name ถูกคืนใน context.
- **Auth/rate limit/audit:** ใช้ `requireFamilyReadAccess` เดิม (รวม SA); ยังไม่มี rate limit ของ route นี้; read ปกติไม่ audit ตาม contract; ยังไม่ทดสอบ multi-instance race/Neon isolation จริง.
- **Schema correction:** migration ใหม่ต้อง apply บน staging/production ตอน deploy; ตรวจ duplicate/legacy rows ก่อน migrate (unique ใหม่ไม่ชนกับข้อมูลเดิมเพราะเดิมบังคับ unique global อยู่แล้ว).
