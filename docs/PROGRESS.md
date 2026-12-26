# Progress Checklist — Our Roots

อัปเดต: 2026-12-26 — Checklist สรุปสำหรับผู้ใช้; รายละเอียดสถานะ/ประวัติ/หลักฐานอยู่ใน [STATUS.md](STATUS.md), [work-plan.md](work-plan.md) และ ADRs/specs รายโมดูล

## สถานะตอนนี้

- **Phase ปัจจุบัน:** Phase 3/5 กำลังปิดงานที่ค้าง; **Phase 4 (Boards/Realtime) ยังไม่เริ่ม** — จะเริ่มหลังปิด Memories + Motion ตามคำสั่งผู้ใช้ 2026-12-26
- **งานล่าสุด (2026-12-26):**
  - **Motion backlog M1.1 — Family Tree layout interpolation / relayout morph:** `tree-layout-morph.ts` (+2 tests) + `useTreeLayoutMorph` + CSS node transform transition 280ms + `TreeCanvas` data flag; unit **248 passed/46 skipped**, format/lint/typecheck/build ผ่าน; targeted browser smoke production build + dev DB ผ่าน (shared สมปอง 48,340→48,48, 16 frames/15 transforms; reduced motion 1 transform/1e-05s; no page errors; ไม่ได้รัน e2e/integration/axe) — committed `d8d2693` + docs `eb2285d`, pushed `main`; [ADR-0103](adr/0103-motion-tree-layout-morph.md)
  - **Docs reconciliation (2026-12-26):** ปรับ STATUS/PROGRESS/roadmap/work-plan/INDEX/README/implementation-tasks/open-questions และเอกสารอ้างอิงให้มีสถานะตรงกัน; แยกเอกสารข้อกำหนด/ประวัติออกจากสถานะงานปัจจุบันชัดเจน
- **สิ่งที่รอผู้ใช้ตรวจ/อนุมัติ:** เอกสารชุด Docs reconciliation รอตรวจ/อนุมัติก่อน commit (แยก topic commit `docs: reconcile project status, roadmap and plan`); หลังอนุมัติจะเริ่ม Memories closure + Motion ตามลำดับใน [work-plan](work-plan.md)

## ลำดับงานถัดไป (ตามคำสั่งผู้ใช้ 2026-12-26)

1. **Docs reconciliation commit** (เอกสารชุดนี้)
2. **ปิด Memories + Motion ก่อนไป Boards:**
   - **Memories closure:** เก็บ targeted checks/smoke ที่ยังขาด (upload ฉาก/R2, picker/reorder/delete/mobile, multi-scene/video, self-untag edge, targeted axe/e2e/integration ตามความจำเป็น), แก้ bug ที่พบ, duplicate/audience สำหรับ Memories upload (IT-011 2C-3a), อัปเดต spec/ADR ปิดช่องว่างและระบุข้อจำกัดที่ยังเหลือจริง
   - **Motion ที่ค้าง:** M1.2 fold exit/enter → M1.3 camera root/group (decision gate) → M1.4 edge draw/fade → M1.5 Growing Roots/card deal/expand line → M1.6 Card-to-Book (decision gate) → M1.7 outside-branch polish/reduced audit; Memories/Life Book M2 (M2.1–M2.11) และ M3 (Fan Spread/Pull-out, Page Curl/Cover Closing, Living Stories ambient, Life Comes Alive); M5 token/QA ส่วนที่ทำได้ก่อน
3. **จึงเริ่ม Boards:** IT-013 Board core/UI + Motion M4 → IT-014 Realtime (DO/WebSocket/edit session/commands/undo/presence/reconnect/revoke) + free-tier capacity proof
4. **งานค้างอื่นที่ติดตามต่อ (ไม่ตกหล่น):** IT-011 Slice 2C consent hold/cleanup, Foundation management UI (account/admin/family/groups/roles/capability/quota/audit), IT-016 security, IT-017 export, IT-018 privacy flow, IT-024 audit, Phase 6 Ops/QA/deploy/restore drill/production-proof migrations/HEIC-device proof, Phase 7 On This Day/Time Capsule — รายละเอียดใน [work-plan](work-plan.md)

## Checklist ภาพรวม Phase

- [x] **Phase 0 — Grill & Documentation:** ผ่าน gate 2026-12-23 — [ADR-0046](adr/0046-v1-freeze-and-phase0-gate.md), EV-001–EV-021
- [x] **Phase 1 — Project Setup:** scaffold/Next.js/TS/Tailwind/Vitest/Playwright/CI/env — local checks + CI ผ่าน; ยังไม่ deploy production
- [ ] **Phase 2 — Foundation (ยังไม่ผ่าน gate):**
  - [x] auth/invite/family/groups/roles/capability/audit/idempotency/media foundation/quota-storage APIs + schema (IT-003–IT-007, IT-010, IT-012)
  - [ ] UI/flow บริหารจัดการ: account/session/change-passphrase/recovery-code redeem, admin/SA accounts & invitations, family switcher/settings, groups/roles/capability overrides, quota/storage requests & approval, audit viewer
  - [ ] IT-016 security/privacy hardening; Ops/runtime/free-tier proofs; production/proof migration deploy
- [ ] **Phase 3 — Family Tree & Life Book (ยังไม่ผ่าน gate):**
  - [x] Member/Profile/relationships/generation/helpers/custodian/sibling/delete-restore, tree read/layout, real tree UI/group/fold/temp view, Life Book base, media library/profile images/real R2 proof, Member Management UI
  - [ ] IT-011 Slice 2C consent hold workflow/UI + reference cleanup/orphan retention/bytes + audience/duplicate ต่อ Memories/Board/Capsule
  - [ ] Member UI polish (upload รูปใหม่ตอนสร้าง, unsaved-changes warning), purge scheduler 30 วัน (Ops/IT-019)
  - [ ] performance/device/a11y proofs; Motion M1.2–M1.7, Tree/Profile shared element
- [ ] **Phase 4 — Memory Boards & Realtime:** ยังไม่เริ่ม — IT-013 Boards, IT-014 Realtime, Motion M4, capacity proof
- [ ] **Phase 5 — Memories (ยังไม่ผ่าน gate):**
  - [x] IT-015 Slices 1–6D implementation + UI + targeted smoke หลายส่วน (ดู `.scratch/it-015/spec.md`, ADR-0074–0093)
  - [ ] verification closure (full e2e/integration/axe/device/perf + missing browser smokes), duplicate/audience Memories upload
  - [ ] IT-016 security/privacy hardening, IT-017 export, IT-018 privacy request flow, IT-024 audit expansion
  - [ ] Memories/Life Book Motion M2/M3
- [ ] **Phase 6 — MVP Release Readiness:** ยังไม่เริ่ม — IT-019 Ops jobs/observability, IT-020 QA suites/CI gates, IT-021 staging/prod deploy + migration rollback + monitoring + backup/restore drill; production/proof migration deploy, HEIC/iPhone/Android/device proof, free-tier/capacity, Motion M5
- [ ] **Phase 7 — Should Features:** ยังไม่เริ่ม — IT-022 On This Day เว็บ, IT-023 Time Capsule (+ RF-11 preserved capsule, notifications, cap rules), audit/motion ที่เกี่ยวข้อง; LINE ไม่อยู่ใน scope (ADR-0025/0026)

## Motion backlog §15 (สรุป)

- **Implemented/committed:** ADR-0094 photo float Memories · ADR-0095 Memory Bloom · ADR-0096 Polaroid scene arrival · ADR-0097 player prev/next transition · ADR-0098 member image Polaroid · ADR-0099 tree edge highlight · ADR-0100 mascot long-idle · ADR-0101 tree zoom detail reveal · ADR-0102 gaze panning · ADR-0103 M1.1 layout morph (`d8d2693`)
- **ยังไม่ทำ:** M1.2–M1.7, M2.1–M2.11, M3, M4 (พร้อม Boards), M5 — รายละเอียดใน [motion-requirements.md](motion-requirements.md) §15.10–§15.11
- **Decision gates:** M1.3 View Transitions vs canvas/FLIP; M1.6 Card-to-Book shared layout; birthday trigger รอ Member เก็บวัน/เดือนเกิด (ปัจจุบันเก็บเฉพาะปี พ.ศ.)

## หลักฐาน/ข้อจำกัดที่ยังเปิดจริง

- ยังไม่ได้รัน full e2e/integration/axe ครอบทุกหน้า, device/Firefox/Safari/200% zoom, LCP/CLS/INP/30fps, tree p95 performance บน environment จริง
- Production/proof migrations, R2/HEIC/iPhone/Android proof, backup/restore drill, free-tier capacity/GB cap ยังไม่ผ่าน
- งานที่ทำด้วย targeted smoke ต้องไม่ถูกตีความเป็นผ่าน acceptance เต็ม; หลักฐานรายละเอียดอยู่ใน ADRs/`.scratch` specs/proof-evidence-log

## กติกาการอัปเดต checklist นี้

- ทุกครั้งที่ทำงานเสร็จ ก่อนส่งให้ผู้ใช้ตรวจ: อัปเดต checklist นี้ + STATUS/work-plan/ADR/spec/registry ตามผลกระทบ; **ห้ามติ๊กผ่าน** งานที่ยังไม่มีหลักฐานจริง
- งาน UI/TSX ทำเป็น real-feature increment, รัน local app + checks เบา (`format:check`, `lint`, `typecheck`, `test`, `build` + targeted smoke ที่จำเป็น); ไม่รัน full e2e/integration ทุก increment เว้นจำเป็น/ผู้ใช้สั่ง
- **รออนุมัติผู้ใช้ก่อน `git commit`/`git push` ทุกครั้ง (รวมเอกสาร)** และก่อนเริ่ม increment ถัดไป; commit แยกตาม topic
