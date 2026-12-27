# Progress Checklist — Our Roots

อัปเดต: 2026-12-27 — Checklist สรุปสำหรับผู้ใช้; รายละเอียดสถานะ/ประวัติ/หลักฐานอยู่ใน [STATUS.md](STATUS.md), [work-plan.md](work-plan.md) และ ADRs/specs รายโมดูล

## สถานะตอนนี้

- **Phase ปัจจุบัน:** Phase 3/5 กำลังปิดงานที่ค้าง; **Phase 4 (Boards/Realtime) ยังไม่เริ่ม** — จะเริ่มหลังปิด Memories + Motion ตามคำสั่งผู้ใช้ 2026-12-26
- **งานล่าสุด (2026-12-27 — committed `a19899f`, ADR-0117):**
  - **Motion backlog M2.7 — Notice enter/leave micro-motion (ADR-0117):** CSS `.our-notice-reveal` + `our-notice-in` (opacity 0→1, translateY -6px→0, 220ms motion-safe; reduced none/static; CSS-only ไม่หน่วง aria-live) เพิ่มใน `VerifiedNotice` + notice เดิม Memories/Members/Tree/Auth/Media picker/explorer (ไม่แตะ field-level/persistent live-region/skeleton); `notice-reveal.test.ts` +2; unit +2 (**295 passed/47 skipped**, 92/14 files), format/lint (0 warnings)/typecheck/build ผ่าน; targeted browser smoke production build + dev DB (`smoke-motion-notice-reveal.mjs`) ผ่าน:
    - desktop alert (like error 503): role=alert notice ปรากฏทันทีพร้อมข้อความ, animationName `our-notice-in`/duration 0.22s, trace fade/slide (opacity 0.30/-4.17px → 0.83/-1.02px → 1/identity), animationend 220ms, ข้อความใน DOM ระหว่าง animation; overflow 0; no page errors
    - desktop status (VerifiedNotice draft save): role=status/aria-live polite, notice-in + checkmark animation, trace fade/slide, animationend 220ms, final opacity 1/identity; overflow 0; cleanup draft; no page errors
    - reduced desktop alert: animationName none/animations 0/opacity 1/transform none/events []/frames static; overflow 0; no page errors
    - mobile 390×844 alert: fade/slide frames + animationend 220ms; notice อยู่ใน viewport; overflow 0; screenshot ตรวจแล้ว; no page errors
    - **ไม่ได้รัน full e2e/integration/axe full-page/device/perf, Firefox/Safari/200% zoom, real-device visual/frame-rate; browser smoke ครอบ 2 representative notices + unit source ครอบ consumer อื่น; ไม่ได้ทดสอบทุก notice ใน browser; field-level/live-region/skeleton ไม่ได้ animate; ไม่มี desktop screenshot; reduced เฉพาะ alert**
- **งานก่อนหน้า (committed+pushed):**
  - **Motion backlog M2.6 — MediaImage load-in settle:** committed `569eaf3` + docs `ef8decd` ([ADR-0116](adr/0116-motion-media-image-load-in-settle.md)) — fallback ใต้ signed image + opacity/scale settle 420ms, no blur, reduced static, layout คงเดิม; unit +2 (293 passed), browser smoke Members/Tree/Memories/reduced/mobile ผ่าน
  - **Motion backlog M2.5 — Verified checkmark rollout:** committed `26e224f` + docs `8f45fae` ([ADR-0115](adr/0115-motion-verified-checkmark-rollout.md)) — shared `VerifiedNotice` จาก `TreeSavedNotice`, ใช้ memory draft save/scene saved-upload/member profile save+image manager, reduced static; unit +2 (291 passed), smoke draft/scene/profile/reduced/mobile ผ่าน
  - **Motion backlog M2.4 — Like heart bloom after confirmed Like/Unlike:** committed `d373d76` + docs `a758374` ([ADR-0114](adr/0114-motion-like-heart-bloom.md)) — `nextMemoryLikeBloom` nonce หลัง 200, shared `MemoryLikeChip` heart beat + 3 sparks เฉพาะ liked, reduced static; unit +2 (289 passed), browser smoke list/detail/reduced/mobile ผ่าน
  - **Motion backlog M2.3 — AtteeMascot `memoryFound` after successful Memory publish:** committed `9d9a964` + docs `d2d9c5c` ([ADR-0113](adr/0113-motion-memory-found-after-publish.md)) — inline success notice หลัง publish 200, `shouldShowMemoryFoundMascot`, photo accessory; unit +2 (287 passed), browser smoke desktop success/failure/reduced + mobile ผ่าน
  - **Motion backlog M2.2 — AtteeMascot goodbye wave on sign-out:** committed `e95a24e` + docs `71a17df` ([ADR-0112](adr/0112-motion-mascot-sign-out-goodbye.md)) — cap 600ms + timeout fallback, request เริ่มทันที, reduced/slow/failure reset, `data-signout-phase`; unit +3 (285 passed), browser smoke desktop fast/slow/failure/reduced + mobile real sign-out ผ่าน
  - **Motion backlog M2.1 — Pointer-aware AtteeMascot gaze:** committed `c417252` + docs `c11fe62` ([ADR-0111](adr/0111-motion-mascot-pointer-gaze.md)) — anchor แนวดวงตา, radial clamp ≤4 SVG units, mouse-only, CSS vars + `data-mascot-gaze="pointer"`, กลับ scripted เมื่อ touch/leave/offscreen/reduced; unit +5 (282 passed), targeted browser smoke desktop idle+longIdle/mobile touch/reduced ผ่าน
  - **Motion backlog M1.7 — Outside-branch temporary view polish + Family Tree canvas reduced-motion audit:** committed `ca9483b` + docs `a3f959c` ([ADR-0110](adr/0110-motion-tree-temporary-view-polish-and-reduced-audit.md)) — paper-sheet polish, enter/exit/board fade, `scroll-mt`, canvas reduced audit/fix; unit +3 (277 passed), targeted browser smoke desktop+mobile+320+reduced ผ่าน (state คงเดิม, axe main 0, overflow 0)
  - **Motion backlog M1.6 — Shared-element Card-to-Book:** committed `d7769ca` + docs `43d8b1a` ([ADR-0109](adr/0109-motion-card-to-book-shared-element.md)) — decision gate เลือก CSS/Motion FLIP + stored source rect + fallback (ไม่ใช้ View Transitions API); tree card rect → profile header FLIP 360ms; fallback/deep-link/back-forward/reduced static; unit +4 (274 passed), targeted browser smokes desktop+mobile ผ่าน (main axe 0/overflow 0)
  - **Motion backlog M1.5 — Growing Roots + card deal + expand line growth:** committed `037b1d4` + docs `4228bb1` ([ADR-0108](adr/0108-motion-tree-growing-roots-card-deal.md)) — member creation UI บันทึก member arrival + edge arrival; `resolveMemberArrivalFolds`; `buildTreeMemberDealPlan` + `useTreeMemberArrivalMotion` + `TreeCardDeck`; fold expand line growth; reduced static; unit +6 (270 passed), targeted browser smoke + regression smokes ผ่าน
  - **Motion backlog M1.4 — Edge draw/fade:** committed `688a8a7` + docs `cad8112` ([ADR-0107](adr/0107-motion-tree-edge-draw-fade.md)) — cross-route relationship arrival marker, draw เฉพาะ edge ใหม่/เปลี่ยน 360ms, fade ghost 280ms, reduced static; unit +5 (264 passed), targeted browser smoke ผ่าน
  - **Motion backlog M1.3 — Camera animation root/group + fitView:** committed `8610d57` + docs `226a395` ([ADR-0106](adr/0106-motion-tree-camera-root-group.md)) — คง React Flow canvas ข้าม group/root + animated viewport/stored viewport/camera fit, shared cards glide, reduced jump; unit +4 (259 passed), targeted browser smokes desktop+mobile ผ่าน
  - **Motion backlog M1.2 — Fold exit/enter morph:** committed `7813de5` + docs `dd35f3e` ([ADR-0105](adr/0105-motion-tree-fold-exit-enter-morph.md)) — ghost glide/anchor + expand stagger, culling fix, reduced static; unit +3 (255 passed), targeted browser smoke desktop+mobile ผ่าน
  - **IT-011 Slice 2C-3a + Memories closure:** committed `f7c72f3` + docs `45277ca` ([ADR-0104](adr/0104-it011-slice2c-3a-memory-upload-duplicate.md)) — duplicate/choice ของ memory draft image uploads + UI prompt/cancel/upload_new + replay guards + state-continuity fix; unit +4 (**252 passed/47 skipped**), targeted `media-duplicate.integration.test.ts` **4/4 passed** (~451s), targeted browser/closure smokes ผ่าน (ยังเปิด full suites/device, video upload/player, persistent real-R2 upload_new smoke)
  - **Motion backlog M1.1 — Family Tree layout interpolation / relayout morph:** committed `d8d2693` + docs `eb2285d` ([ADR-0103](adr/0103-motion-tree-layout-morph.md))
  - **Docs reconciliation:** committed `e73d840` — ปรับ STATUS/PROGRESS/roadmap/work-plan/INDEX/README/implementation-tasks/open-questions และเอกสารอ้างอิงให้มีสถานะตรงกัน
- **สิ่งที่รอผู้ใช้ตรวจ/อนุมัติ:** ไม่มี — Motion M2.7 committed `a19899f` (ADR-0117); งานถัดไป Motion M2.8 Scene player closing card ตาม [work-plan](work-plan.md)

## ลำดับงานถัดไป (ตามคำสั่งผู้ใช้ 2026-12-26)

1. **ปิด Memories + Motion ก่อนไป Boards:**
   - **Memories closure:** targeted closure + IT-011 2C-3a duplicate/audience Memories ทำแล้ว (2026-12-27, ADR-0104) — เหลือ full suites/device/perf/video upload เป็น Phase 6; Motion ที่ค้างด้านล่างยังต้องทำต่อ
   - **Motion ที่ค้าง:** M1.1–M1.7 ครบแล้ว (M1.7 committed `ca9483b`, ADR-0110); M2.1 committed `c417252` (ADR-0111); M2.2 AtteeMascot goodbye wave on sign-out committed `e95a24e` (ADR-0112); M2.3 AtteeMascot `memoryFound` หลัง publish สำเร็จ committed `9d9a964` (ADR-0113); M2.4 Like heart bloom หลัง Like/Unlike 200 committed `d373d76` (ADR-0114); M2.5 Verified checkmark rollout committed `26e224f` (ADR-0115); M2.6 MediaImage load-in settle committed `569eaf3` (ADR-0116); M2.7 Notice enter/leave micro-motion committed `a19899f` (ADR-0117); เริ่ม **M2.8 Scene player closing card** → M2.9–M2.11 → Memories/Life Book M3 (Fan Spread/Pull-out, Page Curl/Cover Closing, Living Stories ambient, Life Comes Alive); M5 token/QA ส่วนที่ทำได้ก่อน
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
  - [ ] performance/device/a11y proofs; Motion M1.1–M1.7 ครบแล้ว — M1.6 committed `d7769ca` ([ADR-0109](adr/0109-motion-card-to-book-shared-element.md)), M1.7 committed `ca9483b` ([ADR-0110](adr/0110-motion-tree-temporary-view-polish-and-reduced-audit.md))
- [ ] **Phase 4 — Memory Boards & Realtime:** ยังไม่เริ่ม — IT-013 Boards, IT-014 Realtime, Motion M4, capacity proof
- [ ] **Phase 5 — Memories (ยังไม่ผ่าน gate):**
  - [x] IT-015 Slices 1–6D implementation + UI + targeted smoke + IT-011 2C-3a duplicate upload + targeted closure smokes (ดู `.scratch/it-015/spec.md`, ADR-0074–0093, ADR-0104)
  - [ ] full e2e/integration/axe/device/perf, video upload/player transition, persistent real-R2 upload_new browser proof
  - [ ] IT-016 security/privacy hardening, IT-017 export, IT-018 privacy request flow, IT-024 audit expansion
  - [ ] Memories/Life Book Motion M2/M3 — M2.1 committed `c417252` ([ADR-0111](adr/0111-motion-mascot-pointer-gaze.md)); M2.2 committed `e95a24e` 2026-12-27 ([ADR-0112](adr/0112-motion-mascot-sign-out-goodbye.md)); M2.3 AtteeMascot `memoryFound` หลัง publish สำเร็จ committed `9d9a964` 2026-12-27 ([ADR-0113](adr/0113-motion-memory-found-after-publish.md)); M2.4 Like heart bloom after confirmed Like/Unlike committed `d373d76` 2026-12-27 ([ADR-0114](adr/0114-motion-like-heart-bloom.md)); M2.5 Verified checkmark rollout committed `26e224f` 2026-12-27 ([ADR-0115](adr/0115-motion-verified-checkmark-rollout.md)); M2.6 committed `569eaf3` 2026-12-27 ([ADR-0116](adr/0116-motion-media-image-load-in-settle.md)); M2.7 committed `a19899f` 2026-12-27 ([ADR-0117](adr/0117-motion-notice-enter-leave.md)); เหลือ M2.8–M2.11 และ M3
- [ ] **Phase 6 — MVP Release Readiness:** ยังไม่เริ่ม — IT-019 Ops jobs/observability, IT-020 QA suites/CI gates, IT-021 staging/prod deploy + migration rollback + monitoring + backup/restore drill; production/proof migration deploy, HEIC/iPhone/Android/device proof, free-tier/capacity, Motion M5
- [ ] **Phase 7 — Should Features:** ยังไม่เริ่ม — IT-022 On This Day เว็บ, IT-023 Time Capsule (+ RF-11 preserved capsule, notifications, cap rules), audit/motion ที่เกี่ยวข้อง; LINE ไม่อยู่ใน scope (ADR-0025/0026)

## Motion backlog §15 (สรุป)

- **Implemented:** ADR-0094 photo float Memories · ADR-0095 Memory Bloom · ADR-0096 Polaroid scene arrival · ADR-0097 player prev/next transition · ADR-0098 member image Polaroid · ADR-0099 tree edge highlight · ADR-0100 mascot long-idle · ADR-0101 tree zoom detail reveal · ADR-0102 gaze panning · ADR-0103 M1.1 layout morph (`d8d2693`) · ADR-0105 M1.2 fold exit/enter morph (committed `7813de5`) · ADR-0106 M1.3 camera root/group + fitView (committed `8610d57`) · ADR-0107 M1.4 edge draw/fade (committed `688a8a7`) · ADR-0108 M1.5 growing roots/card deal/expand line growth (committed `037b1d4`) · ADR-0109 M1.6 shared-element Card-to-Book (committed `d7769ca`) · ADR-0110 M1.7 outside-branch temporary view polish + canvas reduced audit (committed `ca9483b`) · ADR-0111 M2.1 pointer-aware mascot gaze (committed `c417252`) · ADR-0112 M2.2 mascot goodbye wave on sign-out (committed `e95a24e`) · ADR-0113 M2.3 mascot `memoryFound` after publish success (committed `9d9a964`) · ADR-0114 M2.4 like heart bloom after confirmed Like/Unlike (committed `d373d76`) · ADR-0115 M2.5 verified checkmark rollout (committed `26e224f`) · ADR-0116 M2.6 MediaImage load-in settle (committed `569eaf3`) · ADR-0117 M2.7 notice enter/leave micro-motion (committed `a19899f`)
- **ยังไม่ทำ:** M2.8–M2.11, M3, M4 (พร้อม Boards), M5 — รายละเอียดใน [motion-requirements.md](motion-requirements.md) §15.10–§15.11
- **Decision gates:** M1.3 resolved ADR-0106 (คง canvas + animated viewport); M1.6 resolved ADR-0109 (CSS/Motion FLIP + stored source rect + fallback, ไม่ใช้ View Transitions API) — ไม่เหลือ decision gate ของ Motion M1 (M1.1–M1.7 ครบ; M1.7 committed `ca9483b`); birthday trigger รอ Member เก็บวัน/เดือนเกิด (ปัจจุบันเก็บเฉพาะปี พ.ศ.)

## หลักฐาน/ข้อจำกัดที่ยังเปิดจริง

- ยังไม่ได้รัน full e2e/integration/axe ครอบทุกหน้า, device/Firefox/Safari/200% zoom, LCP/CLS/INP/30fps, tree p95 performance บน environment จริง
- Production/proof migrations, R2/HEIC/iPhone/Android proof, backup/restore drill, free-tier capacity/GB cap ยังไม่ผ่าน
- งานที่ทำด้วย targeted smoke ต้องไม่ถูกตีความเป็นผ่าน acceptance เต็ม; หลักฐานรายละเอียดอยู่ใน ADRs/`.scratch` specs/proof-evidence-log

## กติกาการอัปเดต checklist นี้

- ทุกครั้งที่ทำงานเสร็จ ก่อนส่งให้ผู้ใช้ตรวจ: อัปเดต checklist นี้ + STATUS/work-plan/ADR/spec/registry ตามผลกระทบ; **ห้ามติ๊กผ่าน** งานที่ยังไม่มีหลักฐานจริง
- งาน UI/TSX ทำเป็น real-feature increment, รัน local app + checks เบา (`format:check`, `lint`, `typecheck`, `test`, `build` + targeted smoke ที่จำเป็น); ไม่รัน full e2e/integration ทุก increment เว้นจำเป็น/ผู้ใช้สั่ง
- **รออนุมัติผู้ใช้ก่อน `git commit`/`git push` ทุกครั้ง (รวมเอกสาร)** และก่อนเริ่ม increment ถัดไป; commit แยกตาม topic
