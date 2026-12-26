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
  - **IT-011 Slice 2C:** consent-hold workflow/UI, reference cleanup/orphan retention/bytes, duplicate/audience ต่อ Memories/Board/Capsule
  - Member UI ส่วนที่เหลือ (อัปโหลดรูปใหม่ตอนสร้าง, unsaved-changes warning) และ purge scheduler 30 วัน (Ops/IT-019)
  - performance/device/a11y proofs; Motion M1.2–M1.7 (Family Tree) และ Card-to-Book/shared element
- **Phase 4 — Memory Boards & Realtime:** ⏳ ยังไม่เริ่ม (IT-013 Boards, IT-014 Realtime, Motion M4) — **จะเริ่มหลังปิด Memories + Motion ตามคำสั่งผู้ใช้ 2026-12-26**
- **Phase 5 — Memories:** 🔄 backend + UI Slices 1–6D ทำแล้วและ targeted smoke ผ่านหลายส่วน แต่ยังไม่ปิด:
  - verification closure (full e2e/integration/axe/device/perf และ browser smoke ที่ยังขาด)
  - duplicate/audience ของ Memories upload; IT-016 security/privacy; IT-017 export; IT-018 privacy request; IT-024 audit expansion
  - Memories/Life Book motion M2/M3
- **Phase 6 — MVP Release Readiness:** ⏳ ยังไม่เริ่ม (IT-019 Ops jobs, IT-020 QA suites, IT-021 staging/prod deploy + backup/restore drill; production/proof migration deploy; HEIC/iPhone/Android/device proofs; Motion M5)
- **Phase 7 — Should Features:** ⏳ ยังไม่เริ่ม (IT-022 On This Day เว็บ, IT-023 Time Capsule; audit/motion ที่เกี่ยวข้อง); LINE ไม่อยู่ใน scope (ADR-0025/0026)

## งานล่าสุด

- **Motion backlog M1.1 — Family Tree layout interpolation / relayout morph:** implemented + unit + targeted browser smoke; committed `d8d2693` (code) + `eb2285d` (docs, ADR-0103); pushed `main`
- **Docs reconciliation (2026-12-26):** ปรับ STATUS/PROGRESS/roadmap/work-plan/INDEX/README/implementation-tasks/open-questions และทำเครื่องหมายเอกสารประวัติ/ข้อกำหนดให้ชัดเจนเพื่อไม่ให้มีสถานะขัดกัน

## ลำดับถัดไป (ตามคำสั่งผู้ใช้ 2026-12-26)

1. **Docs reconciliation** — ทำให้เอกสารทั้งหมดตรงกับสถานะจริงและไม่มี conflict (งานล่าสุด)
2. **ปิด Memories + Motion ก่อน:** Memories closure (verification/smoke ที่ขาด + duplicate/audience ของ Memories + แก้ bug ที่พบ) และ Motion backlog ที่ยังค้าง (M1.2–M1.7, Memories/Life Book M2/M3, M5 ส่วนที่ทำได้) — รายละเอียดและขอบเขตใน [work-plan](work-plan.md)
3. **จึงเริ่ม Boards:** IT-013 Board core + UI → IT-014 Realtime + Motion M4 + free-tier capacity proof
4. งานที่เหลือทั้งหมด (Foundation management UI, IT-011 2C, IT-016/017/018/024, Phase 6 Ops/QA/deploy/proof, Phase 7) ถูกติดตามใน [work-plan](work-plan.md) และ [roadmap](roadmap.md) — **ไม่ตกหล่น**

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
