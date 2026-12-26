# สถานะปัจจุบัน / เริ่มทำงานต่อที่นี่

อัปเดต: 2026-12-27

ไฟล์นี้เป็น snapshot สถานะงานปัจจุบันพร้อมลิงก์ไปรายละเอียด ให้ตรวจ `git status`, `git log` และ [แผนงานรวม / work-plan](work-plan.md) ก่อนลงมือเสมอ; รายละเอียดหลักฐานอยู่ใน [PROGRESS](PROGRESS.md), ADRs และ specs รายโมดูล

## ลำดับความสำคัญของเอกสาร

- **สถานะและลำดับงานปัจจุบัน:** [STATUS](STATUS.md) (ไฟล์นี้) · [PROGRESS](PROGRESS.md) · [work-plan](work-plan.md) · [roadmap](roadmap.md)
- **ข้อกำหนดและสัญญา v1 frozen:** [requirements](requirements.md) · [INDEX](INDEX.md) · specs รายโมดูล · [ADRs](adr/) — เป็นข้อกำหนด/การตัดสินใจ ไม่ใช่สถานะความคืบหน้า; ถ้ามีข้อความ “ร่าง/Planned/กำลังปิดคำถาม” ในเอกสารเก่า ให้ยึดสถานะปัจจุบันที่ไฟล์ชุดนี้
- **ประวัติ/Phase 0:** [proof-evidence-log](proof-evidence-log.md), `.scratch/product-docs/**` — เก็บเป็นหลักฐาน/ประวัติ ไม่ใช่สถานะงานค้างปัจจุบัน

## ตอนนี้อยู่ตรงไหน

- **Phase 0 — Grill & Documentation:** ✅ ผ่าน gate 2026-12-23 ([ADR-0046](adr/0046-v1-freeze-and-phase0-gate.md)); product decisions/contract v1 frozen; tickets 01–23 ใน `.scratch/product-docs/issues/` resolved ทั้งหมด
- **Phase 1 — Project Setup:** ✅ scaffold/Next.js/TypeScript/Tailwind/Vitest/Playwright/CI/env พร้อมใน local + GitHub Actions; **ยังไม่ deploy production**
- **Phase 2 — Foundation:** 🔄 โครงสร้างหลักทำแล้ว (auth/invite, family/groups/roles/capability, audit/idempotency, media foundation, quota/storage accounting) แต่ยังไม่ปิด phase:
  - ยังขาด UI/flow บริหารจัดการ (account/session/เปลี่ยนรหัส/recovery-code redeem, admin/SA จัดการบัญชี-คำเชิญ, family switcher/settings, groups/roles/capability override, quota/storage request & approval, audit viewer)
  - ยังขาด IT-016 security/privacy hardening, Ops/IT-019, runtime/free-tier proofs และ production migration deploy
- **Phase 3 — Family Tree & Life Book:** 🔄 core ทำแล้ว (Member/Profile/relations/tree/Life Book/media library/real R2 images/member management UI/tree UI+group+temp view) แต่ยังไม่ปิด phase:
  - **IT-011 Slice 2C:** Memories duplicate uploads (2C-3a) ทำแล้ว 2026-12-27 (ADR-0104); ยังเหลือ consent-hold workflow/UI, reference cleanup/orphan retention/bytes, duplicate/audience ต่อ Board/Capsule
  - Member UI ส่วนที่เหลือ (อัปโหลดรูปใหม่ตอนสร้าง, unsaved-changes warning) และ purge scheduler 30 วัน (Ops/IT-019)
  - performance/device/a11y proofs; Motion M1.3–M1.7 (Family Tree) และ Card-to-Book/shared element
- **Phase 4 — Memory Boards & Realtime:** ⏳ ยังไม่เริ่ม (IT-013 Boards, IT-014 Realtime, Motion M4) — **จะเริ่มหลังปิด Memories + Motion ตามคำสั่งผู้ใช้ 2026-12-26**
- **Phase 5 — Memories:** 🔄 backend + UI Slices 1–6D + IT-011 2C-3a duplicate uploads + targeted closure smokes ทำแล้ว แต่ยังไม่ปิด:
  - ยังเปิด: full e2e/integration/axe/device/perf, video upload/player transition, persistent real-R2 `upload_new` browser proof
  - IT-016 security/privacy; IT-017 export; IT-018 privacy request; IT-024 audit expansion
  - Memories/Life Book motion M2/M3
- **Phase 6 — MVP Release Readiness:** ⏳ ยังไม่เริ่ม (IT-019 Ops jobs, IT-020 QA suites, IT-021 staging/prod deploy + backup/restore drill; production/proof migration deploy; HEIC/iPhone/Android/device proofs; Motion M5)
- **Phase 7 — Should Features:** ⏳ ยังไม่เริ่ม (IT-022 On This Day เว็บ, IT-023 Time Capsule; audit/motion ที่เกี่ยวข้อง); LINE ไม่อยู่ใน scope (ADR-0025/0026)

## งานล่าสุด

- **Motion backlog M1.2 — Fold exit/enter morph (2026-12-27 — committed `7813de5` (code), ADR-0105):**
  - ตอนพับ: การ์ดลูกหลานที่ถูกซ่อนกลายเป็น ghost ชั่วคราว เคลื่อนกลับ anchor ของกิ่ง + inner card scale/fade 280ms ก่อน unmount; badge `ซ่อน N คน` / fitView อัปเดตทันที
  - ตอนขยาย: การ์ดที่เปิดใหม่ mount ที่ anchor/nearest visible parent แล้ว glide ไปตำแหน่ง layout พร้อม stagger ตามรุ่น (`70ms`/รุ่น + `28ms`/ลำดับพี่น้อง); reduced motion ซ่อน/แสดงทันที
  - `buildCollapseFoldMotion`/`buildExpandFoldMotion` + `useTreeFoldMotion` + CSS fold-exit/enter; ปิด `onlyRenderVisibleElements` ชั่วคราวระหว่าง fold motion กัน React Flow cull การ์ดที่ย้ายออกนอก viewport ก่อน fitView (แก้บั๊กการ์ด delay สูงกระโดด)
  - unit +3 (**255 passed / 47 skipped**, 80 passed / 14 skipped files), `format:check`/`lint` (0 warnings)/`typecheck`/`build` ผ่าน; targeted browser smoke production build + dev DB ผ่าน (desktop: 9→2→9, ghost 7 ใบ 17 transforms, entering 7 ใบ 16–17 transforms + delays 0–168ms, reduced static; mobile 390: 5→2→9 rendered, overflow 0, axe 0 ทั้ง 3 สถานะ); no page errors
  - **ยังไม่ได้รัน:** full e2e/integration/axe/device/perf, Firefox/Safari/200% zoom; browser smoke ครอบคลุม root branch (nested branch + focus expansion anchor มี unit test)
- **IT-011 Slice 2C-3a + Memories closure:** committed `f7c72f3` (code) + `45277ca` (docs, ADR-0104), pushed `main` — duplicate detection/choice สำหรับ memory draft image uploads (Family library + same-memory; exact SHA-256; UI duplicate prompt/cancel/upload_new), generalized replay guards, state-continuity fix กัน `router.refresh()` remount ทำ upload state หาย; unit +4 (252 passed), targeted integration 4/4, targeted browser/closure smokes ผ่าน; ยังเปิด full suites/device, video upload/player, persistent real-R2 `upload_new` browser proof
- **Docs reconciliation:** committed `e73d840`, pushed `main` — เอกสารชุดสถานะ/แผน/INDEX/README/implementation inventory/specs ตรงกันแล้ว
- **Motion backlog M1.1 — Family Tree layout interpolation / relayout morph:** committed `d8d2693` (code) + `eb2285d` (docs, ADR-0103); pushed `main`

## ลำดับถัดไป (ตามคำสั่งผู้ใช้ 2026-12-26)

1. **ปิด Motion ก่อนไป Boards:** เริ่ม **M1.3 camera animation root/group + fitView** (decision gate View Transitions vs canvas/FLIP) → M1.4 edge draw/fade → M1.5 Growing Roots/card deal/expand line → M1.6 Card-to-Book (decision gate) → M1.7 outside-branch polish/reduced audit; Memories/Life Book M2 (M2.1–M2.11) และ M3 (Fan Spread/Pull-out, Page Curl/Cover Closing, Living Stories ambient, Life Comes Alive); M5 token/QA ส่วนที่ทำได้ก่อน — รายละเอียดใน [work-plan](work-plan.md)
2. **จึงเริ่ม Boards:** IT-013 Board core/UI + Motion M4 → IT-014 Realtime + capacity proof
3. **งานค้างอื่นที่ติดตามต่อ (ไม่ตกหล่น):** IT-011 Slice 2C consent hold/cleanup, Foundation management UI (account/admin/family/groups/roles/capability/quota/audit), IT-016 security, IT-017 export, IT-018 privacy flow, IT-024 audit, Phase 6 Ops/QA/deploy/restore drill/production-proof migrations/HEIC-device proof, Phase 7 On This Day/Time Capsule — รายละเอียดใน [work-plan](work-plan.md)

## ต้องตัดสินใจ/รอปัจจัยภายนอก

- **IT-011 Slice 2C:** consent-hold flow/approver, cleanup/orphan retention/cadence/owner, audience rules
- **Ops20/D1–D4:** GB/system storage cap, cleanup scheduler, alert/observability, key custody, backup/restore drill, staging/production env
- **Motion decision gates:** M1.3 (View Transitions vs canvas/FLIP), M1.6 (Card-to-Book shared layout)
- **Device/proof inputs:** เครื่อง iPhone/Android, ไฟล์ HEIC จริง, production/proof migration deploy (ต้องมี env/สิทธิ์/อนุมัติ)
- รายละเอียดคำถามที่ยังเปิด: [open-questions.md](open-questions.md)

## กติกาที่ใช้ทำงานต่อ

- ทำเป็น increment เล็ก, แยกไฟล์ตาม [coding-conventions](coding-conventions.md), ห้าม `/preview/**` ใหม่, Server Components First, `'use client'` เฉพาะ leaf ที่จำเป็น
- ตรวจเบา ๆ ตามกฎ 2026-12-25 (`format:check`, `lint`, `typecheck`, `test`, `build` + targeted smoke); ไม่รัน full e2e/integration/axe ทุก increment เว้นจำเป็น/ผู้ใช้สั่ง; ห้ามอ้างว่าผ่านสิ่งที่ไม่ได้รัน
- **หยุดให้ผู้ใช้ตรวจ/อนุมัติก่อน `git commit`/`git push` ทุกครั้ง (รวมเอกสาร)** และก่อนเริ่ม increment ถัดไป; commit แยกตาม topic
- อัปเดต `PROGRESS`/`STATUS`/`work-plan`/registry/ADR ที่เกี่ยวข้องทุกครั้ง; ห้ามติ๊กผ่านถ้าไม่มีหลักฐาน; รายละเอียดหลักฐานอยู่ใน ADRs/specs/proof log
