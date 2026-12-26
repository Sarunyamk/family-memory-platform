# สถานะปัจจุบัน / เริ่มทำงานต่อที่นี่

อัปเดต: 2026-12-26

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
  - performance/device/a11y proofs; Motion M1.2–M1.7 (Family Tree) และ Card-to-Book/shared element
- **Phase 4 — Memory Boards & Realtime:** ⏳ ยังไม่เริ่ม (IT-013 Boards, IT-014 Realtime, Motion M4) — **จะเริ่มหลังปิด Memories + Motion ตามคำสั่งผู้ใช้ 2026-12-26**
- **Phase 5 — Memories:** 🔄 backend + UI Slices 1–6D + IT-011 2C-3a duplicate uploads + targeted closure smokes ทำแล้ว แต่ยังไม่ปิด:
  - ยังเปิด: full e2e/integration/axe/device/perf, video upload/player transition, persistent real-R2 `upload_new` browser proof
  - IT-016 security/privacy; IT-017 export; IT-018 privacy request; IT-024 audit expansion
  - Memories/Life Book motion M2/M3
- **Phase 6 — MVP Release Readiness:** ⏳ ยังไม่เริ่ม (IT-019 Ops jobs, IT-020 QA suites, IT-021 staging/prod deploy + backup/restore drill; production/proof migration deploy; HEIC/iPhone/Android/device proofs; Motion M5)
- **Phase 7 — Should Features:** ⏳ ยังไม่เริ่ม (IT-022 On This Day เว็บ, IT-023 Time Capsule; audit/motion ที่เกี่ยวข้อง); LINE ไม่อยู่ใน scope (ADR-0025/0026)

## งานล่าสุด

- **IT-011 Slice 2C-3a + Memories closure (2026-12-27 — รอตรวจ/อนุมัติ commit, ADR-0104):**
  - duplicate detection/choice สำหรับ memory draft image uploads (`memory_cover`/`memory_scene_image`) จาก Family library + same-memory draft; generalized replay guards; UI duplicate prompt/cancel/upload_new ใน `MemorySceneManager`; state-continuity fix กัน `router.refresh()` remount ทำ upload state หาย
  - unit +4 (**252 passed/47 skipped**), targeted `media-duplicate.integration.test.ts` **4/4 passed** (~451s), targeted browser smokes production build + dev DB ผ่าน (real R2 use_existing/cancel, mocked upload_new UI, mobile overflow 0; list/detail desktop+mobile axe 0/overflow 0; picker add/reorder/delete + player forward/backward + mobile axe 0; conflict refresh/axe; self-untag/consent/blocked retag; scene text; player reduced motion; edge API 401/404); format/lint/typecheck/build ผ่าน (0 warnings); no page errors
  - **ยังไม่ได้รัน:** full e2e/integration/axe/device/perf, video upload/player transition, persistent real-R2 upload_new browser smoke
- **Docs reconciliation:** committed `e73d840`, pushed `main` — เอกสารชุดสถานะ/แผน/INDEX/README/implementation inventory/specs ตรงกันแล้ว
- **Motion backlog M1.1 — Family Tree layout interpolation / relayout morph:** committed `d8d2693` (code) + `eb2285d` (docs, ADR-0103); pushed `main`

## ลำดับถัดไป (ตามคำสั่งผู้ใช้ 2026-12-26)

1. **รออนุมัติ commit** งาน Memories closure + IT-011 Slice 2C-3a (feat + docs/ADR-0104 แยก topic)
2. **ปิด Motion ก่อนไป Boards:** M1.2 fold exit/enter → M1.3 camera root/group (decision gate) → M1.4 edge draw/fade → M1.5 Growing Roots/card deal/expand line → M1.6 Card-to-Book (decision gate) → M1.7 outside-branch polish/reduced audit; Memories/Life Book M2 (M2.1–M2.11) และ M3 (Fan Spread/Pull-out, Page Curl/Cover Closing, Living Stories ambient, Life Comes Alive); M5 token/QA ส่วนที่ทำได้ก่อน — รายละเอียดใน [work-plan](work-plan.md)
3. **จึงเริ่ม Boards:** IT-013 Board core/UI + Motion M4 → IT-014 Realtime + capacity proof
4. **งานค้างอื่นที่ติดตามต่อ (ไม่ตกหล่น):** IT-011 Slice 2C consent hold/cleanup, Foundation management UI (account/admin/family/groups/roles/capability/quota/audit), IT-016 security, IT-017 export, IT-018 privacy flow, IT-024 audit, Phase 6 Ops/QA/deploy/restore drill/production-proof migrations/HEIC-device proof, Phase 7 On This Day/Time Capsule — รายละเอียดใน [work-plan](work-plan.md)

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
