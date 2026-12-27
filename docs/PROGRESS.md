# Progress Checklist — Our Roots

อัปเดต: 2026-12-27 — Checklist สรุปสำหรับผู้ใช้; รายละเอียดสถานะ/ประวัติ/หลักฐานอยู่ใน [STATUS.md](STATUS.md), [work-plan.md](work-plan.md) และ ADRs/specs รายโมดูล

## สถานะตอนนี้

- **Phase ปัจจุบัน:** Phase 3/5 กำลังปิดงานที่ค้าง; **Phase 4 (Boards/Realtime) ยังไม่เริ่ม** — จะเริ่มหลังปิด Memories + Motion ตามคำสั่งผู้ใช้ 2026-12-26
- **งานล่าสุด (2026-12-27 — committed `037b1d4` (code), ADR-0108):**
  - **Motion backlog M1.5 — Growing Roots + card deal + expand line growth (ADR-0108):** member creation UI บันทึก member arrival marker + edge arrival intent; `resolveMemberArrivalFolds` ขยาย folded branch ที่ซ่อนสมาชิกใหม่; `buildTreeMemberDealPlan` + `useTreeMemberArrivalMotion` + `TreeCardDeck` แจกการ์ดจาก deck (lead 160ms, stagger 70/28ms, transition 360ms, card fade/rotate); `TreeCanvas` ready gate หลัง initial viewport; fold expand line growth ผ่าน `computeTreeFoldEdgeGrowthEdgeIds` + `useTreeEdgeArrival`; reduced motion static; unit +6 (**270 passed/47 skipped**, 83/14 files), format/lint (0 warnings)/typecheck/build ผ่าน; targeted browser smoke production build + dev DB ผ่าน (create member UI → final markers cleared, deck/deal transform deck→final, edge draw 1, events animationstart/transitionstart ครบ; fold expand 8 draw paths + 7 fold-enter; reduced expand/arrival static; cleanup fixture; regression fold/camera/edge smokes ผ่าน); no page errors; **ไม่ได้รัน full e2e/integration/axe/device/perf, Firefox/Safari/200% zoom, mobile/axe รอบนี้, multiple new members UI, deep-generation auto-expand browser, unconnected new member**
- **งานก่อนหน้า (committed+pushed):**
  - **Motion backlog M1.4 — Edge draw/fade:** committed `688a8a7` + docs `cad8112` ([ADR-0107](adr/0107-motion-tree-edge-draw-fade.md)) — cross-route relationship arrival marker, draw เฉพาะ edge ใหม่/เปลี่ยน 360ms, fade ghost 280ms, reduced static; unit +5 (264 passed), targeted browser smoke ผ่าน
  - **Motion backlog M1.3 — Camera animation root/group + fitView:** committed `8610d57` + docs `226a395` ([ADR-0106](adr/0106-motion-tree-camera-root-group.md)) — คง React Flow canvas ข้าม group/root + animated viewport/stored viewport/camera fit, shared cards glide, reduced jump; unit +4 (259 passed), targeted browser smokes desktop+mobile ผ่าน
  - **Motion backlog M1.2 — Fold exit/enter morph:** committed `7813de5` + docs `dd35f3e` ([ADR-0105](adr/0105-motion-tree-fold-exit-enter-morph.md)) — ghost glide/anchor + expand stagger, culling fix, reduced static; unit +3 (255 passed), targeted browser smoke desktop+mobile ผ่าน
  - **IT-011 Slice 2C-3a + Memories closure:** committed `f7c72f3` + docs `45277ca` ([ADR-0104](adr/0104-it011-slice2c-3a-memory-upload-duplicate.md)) — duplicate/choice ของ memory draft image uploads + UI prompt/cancel/upload_new + replay guards + state-continuity fix; unit +4 (**252 passed/47 skipped**), targeted `media-duplicate.integration.test.ts` **4/4 passed** (~451s), targeted browser/closure smokes ผ่าน (ยังเปิด full suites/device, video upload/player, persistent real-R2 upload_new smoke)
  - **Motion backlog M1.1 — Family Tree layout interpolation / relayout morph:** committed `d8d2693` + docs `eb2285d` ([ADR-0103](adr/0103-motion-tree-layout-morph.md))
  - **Docs reconciliation:** committed `e73d840` — ปรับ STATUS/PROGRESS/roadmap/work-plan/INDEX/README/implementation-tasks/open-questions และเอกสารอ้างอิงให้มีสถานะตรงกัน
- **สิ่งที่รอผู้ใช้ตรวจ/อนุมัติ:** ไม่มีงานค้างรออนุมัติ — ขั้นถัดไปคือ Motion M1.6 Card-to-Book ซึ่งเป็น decision gate (View Transitions vs CSS/Motion shared layout + fallback) ต้องเลือกแนวทางก่อนเริ่ม ตาม [work-plan](work-plan.md)

## ลำดับงานถัดไป (ตามคำสั่งผู้ใช้ 2026-12-26)

1. **ปิด Memories + Motion ก่อนไป Boards:**
   - **Memories closure:** targeted closure + IT-011 2C-3a duplicate/audience Memories ทำแล้ว (2026-12-27, ADR-0104) — เหลือ full suites/device/perf/video upload เป็น Phase 6; Motion ที่ค้างด้านล่างยังต้องทำต่อ
   - **Motion ที่ค้าง:** เริ่ม **M1.6 Card-to-Book (decision gate View Transitions vs CSS/Motion shared layout + fallback)** → M1.7 outside-branch polish/reduced audit; Memories/Life Book M2 (M2.1–M2.11) และ M3 (Fan Spread/Pull-out, Page Curl/Cover Closing, Living Stories ambient, Life Comes Alive); M5 token/QA ส่วนที่ทำได้ก่อน
2. **จึงเริ่ม Boards:** IT-013 Board core/UI + Motion M4 → IT-014 Realtime (DO/WebSocket/edit session/commands/undo/presence/reconnect/revoke) + free-tier capacity proof
3. **งานค้างอื่นที่ติดตามต่อ (ไม่ตกหล่น):** IT-011 Slice 2C consent hold/cleanup, Foundation management UI (account/admin/family/groups/roles/capability/quota/audit), IT-016 security, IT-017 export, IT-018 privacy flow, IT-024 audit, Phase 6 Ops/QA/deploy/restore drill/production-proof migrations/HEIC-device proof, Phase 7 On This Day/Time Capsule — รายละเอียดใน [work-plan](work-plan.md)

## Checklist ภาพรวม Phase

- [x] **Phase 0 — Grill & Documentation:** ผ่าน gate 2026-12-23 — [ADR-0046](adr/0046-v1-freeze-and-phase0-gate.md), EV-001–EV-021
- [x] **Phase 1 — Project Setup:** scaffold/Next.js/TS/Tailwind/Vitest/Playwright/CI/env — local checks + CI ผ่าน; ยังไม่ deploy production
- [ ] **Phase 2 — Foundation (ยังไม่ผ่าน gate):**
  - [x] auth/invite/family/groups/roles/capability/audit/idempotency/media foundation/quota-storage APIs + schema (IT-003–IT-007, IT-010, IT-012)
  - [ ] UI/flow บริหารจัดการ: account/session/change-passphrase/recovery-code redeem, admin/SA accounts & invitations, family switcher/settings, groups/roles/capability overrides, quota/storage requests & approval, audit viewer
  - [ ] IT-016 security/privacy hardening; Ops/runtime/free-tier proofs; production/proof migration deploy
- [ ] **Phase 3 — Family Tree & Life Book (ยังไม่ผ่าน gate):**
  - [x] Member/Profile/relationships/generation/helpers/custodian/sibling/delete-restore, tree read/layout, real tree UI/group/fold/temp view, Life Book base, media library/profile images/real R2 proof, Member Management UI
  - [ ] IT-011 Slice 2C consent hold workflow/UI + reference cleanup/orphan retention/bytes + audience/duplicate ต่อ Board/Capsule (Memories duplicate Slice 2C-3a ทำแล้ว 2026-12-27, ADR-0104)
  - [ ] Member UI polish (upload รูปใหม่ตอนสร้าง, unsaved-changes warning), purge scheduler 30 วัน (Ops/IT-019)
  - [ ] performance/device/a11y proofs; Motion M1.6–M1.7, Tree/Profile shared element
- [ ] **Phase 4 — Memory Boards & Realtime:** ยังไม่เริ่ม — IT-013 Boards, IT-014 Realtime, Motion M4, capacity proof
- [ ] **Phase 5 — Memories (ยังไม่ผ่าน gate):**
  - [x] IT-015 Slices 1–6D implementation + UI + targeted smoke + IT-011 2C-3a duplicate upload + targeted closure smokes (ดู `.scratch/it-015/spec.md`, ADR-0074–0093, ADR-0104)
  - [ ] full e2e/integration/axe/device/perf, video upload/player transition, persistent real-R2 upload_new browser proof
  - [ ] IT-016 security/privacy hardening, IT-017 export, IT-018 privacy request flow, IT-024 audit expansion
  - [ ] Memories/Life Book Motion M2/M3
- [ ] **Phase 6 — MVP Release Readiness:** ยังไม่เริ่ม — IT-019 Ops jobs/observability, IT-020 QA suites/CI gates, IT-021 staging/prod deploy + migration rollback + monitoring + backup/restore drill; production/proof migration deploy, HEIC/iPhone/Android/device proof, free-tier/capacity, Motion M5
- [ ] **Phase 7 — Should Features:** ยังไม่เริ่ม — IT-022 On This Day เว็บ, IT-023 Time Capsule (+ RF-11 preserved capsule, notifications, cap rules), audit/motion ที่เกี่ยวข้อง; LINE ไม่อยู่ใน scope (ADR-0025/0026)

## Motion backlog §15 (สรุป)

- **Implemented:** ADR-0094 photo float Memories · ADR-0095 Memory Bloom · ADR-0096 Polaroid scene arrival · ADR-0097 player prev/next transition · ADR-0098 member image Polaroid · ADR-0099 tree edge highlight · ADR-0100 mascot long-idle · ADR-0101 tree zoom detail reveal · ADR-0102 gaze panning · ADR-0103 M1.1 layout morph (`d8d2693`) · ADR-0105 M1.2 fold exit/enter morph (committed `7813de5`) · ADR-0106 M1.3 camera root/group + fitView (committed `8610d57`) · ADR-0107 M1.4 edge draw/fade (committed `688a8a7`) · ADR-0108 M1.5 growing roots/card deal/expand line growth (committed `037b1d4`)
- **ยังไม่ทำ:** M1.6–M1.7, M2.1–M2.11, M3, M4 (พร้อม Boards), M5 — รายละเอียดใน [motion-requirements.md](motion-requirements.md) §15.10–§15.11
- **Decision gates:** M1.6 Card-to-Book shared layout (View Transitions vs CSS/Motion + fallback; M1.3 resolved ADR-0106); birthday trigger รอ Member เก็บวัน/เดือนเกิด (ปัจจุบันเก็บเฉพาะปี พ.ศ.)

## หลักฐาน/ข้อจำกัดที่ยังเปิดจริง

- ยังไม่ได้รัน full e2e/integration/axe ครอบทุกหน้า, device/Firefox/Safari/200% zoom, LCP/CLS/INP/30fps, tree p95 performance บน environment จริง
- Production/proof migrations, R2/HEIC/iPhone/Android proof, backup/restore drill, free-tier capacity/GB cap ยังไม่ผ่าน
- งานที่ทำด้วย targeted smoke ต้องไม่ถูกตีความเป็นผ่าน acceptance เต็ม; หลักฐานรายละเอียดอยู่ใน ADRs/`.scratch` specs/proof-evidence-log

## กติกาการอัปเดต checklist นี้

- ทุกครั้งที่ทำงานเสร็จ ก่อนส่งให้ผู้ใช้ตรวจ: อัปเดต checklist นี้ + STATUS/work-plan/ADR/spec/registry ตามผลกระทบ; **ห้ามติ๊กผ่าน** งานที่ยังไม่มีหลักฐานจริง
- งาน UI/TSX ทำเป็น real-feature increment, รัน local app + checks เบา (`format:check`, `lint`, `typecheck`, `test`, `build` + targeted smoke ที่จำเป็น); ไม่รัน full e2e/integration ทุก increment เว้นจำเป็น/ผู้ใช้สั่ง
- **รออนุมัติผู้ใช้ก่อน `git commit`/`git push` ทุกครั้ง (รวมเอกสาร)** และก่อนเริ่ม increment ถัดไป; commit แยกตาม topic
