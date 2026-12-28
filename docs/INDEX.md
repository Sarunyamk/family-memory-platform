# ดัชนีเอกสาร Our Roots (Documentation Index)

อัปเดต: 2026-12-28 — ดัชนีนี้แยก **สถานะงานปัจจุบัน**, **ข้อกำหนด/สัญญา v1 frozen** และ **เอกสารประวัติ/r่าง** เพื่อไม่ให้สถานะขัดกัน; เอกสารเก่าที่ยังใช้ชื่อ `*-draft.md` คงชื่อไว้ไม่ให้ลิงก์เดิมเสีย

## อ่านก่อนเริ่มงาน

1. [STATUS](STATUS.md) — สถานะปัจจุบัน/next action (แหล่งอ้างอิงหลัก)
2. [PROGRESS](PROGRESS.md) — checklist ความคืบหน้าสำหรับผู้ใช้
3. [work-plan](work-plan.md) — แผนงานที่เหลือทั้งหมด/ลำดับที่ผู้ใช้อนุมัติ (docs reconciliation → ปิด Memories + Motion/Visual M6 บนหน้าจอเดิม → Boards IT-013/014 + M4 → Phase 7 + M6.5/Phase 6)
4. [roadmap](roadmap.md) — ขอบเขต/เกณฑ์ผ่านแต่ละ Phase
5. [requirements](requirements.md) · [open-questions](open-questions.md) — ข้อกำหนดปัจจุบัน/decision ที่ยังเปิด
6. [agents/workflow.md](agents/workflow.md) · [../AGENTS.md](../AGENTS.md) — กฎการทำงาน/ส่งต่อ/อนุมัติก่อน commit

> **หลักอ่านเอกสาร:** เฉพาะ [STATUS](STATUS.md), [PROGRESS](PROGRESS.md), [work-plan](work-plan.md), [roadmap](roadmap.md), [open-questions](open-questions.md) และ ADRs/specs ที่อัปเดตล่าสุดเป็นสถานะปัจจุบัน; เอกสารข้อกำหนด/สัญญาเป็นข้อกำหนดการตัดสินใจ ไม่ใช่สถานะความคืบหน้า; ถ้าเอกสารเก่าเขียน “ร่าง/กำลังปิดคำถาม/Planned/ยังไม่เริ่ม code” ให้ถือเป็นสถานะ ณ วันที่จัดทำ/ก่อน freeze

## 1. สถานะและแผนปัจจุบัน

| เอกสาร | หน้าที่ |
| --- | --- |
| [STATUS](STATUS.md) | Snapshot ปัจจุบัน: Phase/สถานะ, งานล่าสุด, ลำดับถัดไป, decisions ที่รอ |
| [PROGRESS](PROGRESS.md) | Checklist ภาพรวม Phase + Motion ที่ทำแล้ว/ค้าง + หลักฐานที่ยังเปิด |
| [แผนงานรวม / Work Plan](work-plan.md) | แผนงานที่เหลือทั้งหมด: docs reconciliation (เสร็จ 2026-12-28) → Memories + Motion/Visual M6 บนหน้าจอเดิม (birth data ADR-0130 → M6.8 Life Book → M6.1/M6.2 Living Tree → M6.3/M6.4/M6.6) → Boards IT-013/014 + M4 → Phase 2/5/6/7 ที่เหลือ + Phase 7 Motion (M6.5) + decisions |
| [roadmap](roadmap.md) | Phase 0–7, เกณฑ์ผ่าน, ความสัมพันธ์กับ milestone P0–P5 |
| [open-questions](open-questions.md) | Decisions/inputs ที่ยังเปิดจริง (OPEN-01–02, 05–06) + OPEN-03 (M1.3/M1.6 resolved ADR-0106/0109; M6 visual/Life Book options รอผู้ใช้ยืนยัน) + OPEN-04 resolved ADR-0130 + ประวัติ OQ เดิมที่ resolved แล้ว |
| [implementation-tasks-draft](implementation-tasks-draft.md) | ทะเบียน IT-001–IT-025 สถานะปัจจุบัน (ชื่อไฟล์เดิม; ปรับปรุง 2026-12-28) |
| [README หลัก](../README.md) | ภาพรวมโปรเจกต์ วิธีติดตั้ง/รัน/ทดสอบ และลิงก์เอกสาร |

## 2. ข้อกำหนดและสเปกโมดูล (v1 frozen 2026-12-23 ตาม ADR-0046)

| เอกสาร | หน้าที่ |
| --- | --- |
| [requirements](requirements.md) | ข้อกำหนดปัจจุบันรวม SRS baseline + ADRs + ตาราง supersession (ส่วนสถานะ implementation/proof เก่าเป็นประวัติ) |
| [authentication](authentication.md) · [account-lifecycle](account-lifecycle.md) · [permissions](permissions.md) | Login/invite/passphrase/session/recovery, วงจรบัญชี/Family/กลุ่ม, roles/capability/ownership/visibility |
| [tree-layout](tree-layout.md) | ผังต้นไม้: layout ร่วม, root/fold/search/list/fallback + แผน TR-01–18 |
| [media](media.md) · [quotas](quotas.md) · [storage-planning](storage-planning.md) | Media pipeline/formats/access/reuse, quotas/requests/storage accounting, กรอบพื้นที่/GB ที่ยังต้องพิสูจน์ |
| [life-book](life-book.md) · [member-tags](member-tags.md) · [stories](stories.md) | Life Book/แท็ก/self-untag/consent และ Memories (5 หมวด/3 ธีม/2 รูปแบบ/Like/lifecycle) + MM/ST/LB trace |
| [boards](boards.md) · [board-acceptance](board-acceptance.md) · [board-collaboration](board-collaboration.md) · [board-realtime-contract-draft](board-realtime-contract-draft.md) | Board objects 5 ชนิด, สิทธิ์/reaction/lifecycle, แผน MBT-01–29, collaboration semantics, realtime logical contract REALTIME-01–06 |
| [on-this-day](on-this-day.md) · [time-capsule](time-capsule.md) | Should features: On This Day เว็บ (OTD-01–13) และ Time Capsule (CAP-01–34, preserved capsule/RF-11) |
| [motion-requirements](motion-requirements.md) · [mascot-design-and-motion](mascot-design-and-motion.md) · [ui-theme-direction-draft](ui-theme-direction-draft.md) | Motion backlog §15 + design system อาตี๋/อารมณ์/3D/reduced-motion; Theme A Modern Heritage 2.0 + board themes |
| [legacy](legacy.md) | ประวัติโมดูล Family Legacy ที่ตัดออกทั้งหมดตาม ADR-0025 (ไม่ใช่งานค้าง) |

## 3. API / Architecture / Tech / QA / Ops (v1 frozen; ใช้เทียบกับ implementation assumptions ใน ADRs)

| เอกสาร | หน้าที่ |
| --- | --- |
| [api-contract](api-contract.md) · [api-action-map](api-action-map.md) · [api-action-contract](api-action-contract.md) · [api-action-contract-modules](api-action-contract-modules.md) | หลักการกลาง + route/action map + รายละเอียด action Foundation/Modules (Boards/Realtime, Memories, Media, OD, Capsule, Privacy/Ops) |
| [api-cross-cutting-contract](api-cross-cutting-contract.md) · [api-capability-contract](api-capability-contract.md) · [api-privacy-request-flow](api-privacy-request-flow.md) | Idempotency K0–K3, security/session/rate-limit, capability override, unified privacy/consent request flow |
| [api-access-export-contract](api-access-export-contract.md) · [api-reference-cleanup-contract](api-reference-cleanup-contract.md) · [api-capsule-restore-mechanism](api-capsule-restore-mechanism.md) | Media URL/export download, reference lifecycle/cleanup/accounting, sealed Capsule/blind restore mechanism |
| [api-field-conventions](api-field-conventions.md) · [api-routing-conventions](api-routing-conventions.md) · [api-parameter-register](api-parameter-register.md) · [api-enums-fields-draft](api-enums-fields-draft.md) · [api-audit-events-draft](api-audit-events-draft.md) · [api-route-freeze-inventory](api-route-freeze-inventory.md) · [api-trace-matrix](api-trace-matrix.md) | Field/ID/revision, routing/versioning, parameter register, enum/field register, audit catalog, RF-01–10 route inventory, trace matrix |
| [architecture-data-model-draft](architecture-data-model-draft.md) | Logical architecture/entities/invariants (v1 logical model); physical Prisma schema ปัจจุบันอยู่ใน `prisma/schema.prisma` + ADRs 0048–0050/0074–0078 |
| [tech-stack](tech-stack.md) · [coding-conventions](coding-conventions.md) · [shared-code-registry](shared-code-registry.md) | Stack ที่เลือก/ใช้งานแล้ว, กฎโครงสร้างไฟล์/TSX/Server Components First, ทะเบียน shared code |
| [test-plan-draft](test-plan-draft.md) · [ops-go-live-draft](ops-go-live-draft.md) | แผน QA layers/device/a11y/perf/CI gates และ ops/env/backup/restore/observability/go-live checklist |
| [proof-evidence-log](proof-evidence-log.md) · [proof-setup-checklist](proof-setup-checklist.md) · [phase0-proof-plan-draft](phase0-proof-plan-draft.md) · [desk-check-official-2026-12-22](desk-check-official-2026-12-22.md) | หลักฐาน/แผน proof ตั้งแต่ Phase 0 ( chronological; ข้อความ backup policy เก่าใน EV-011 ถูกแทนโดย ADR-0045/EV-012) |

## 4. ADRs และเอกสารอ้างอิงอื่น

- [ADRs (docs/adr/)](adr/) — ADR-0001 ถึง ADR-0130; product decisions, stack/conventions, implementation assumptions และ motion increments (ล่าสุด ADR-0130 birth month required/day optional + birthday trigger; ADR-0129 Life Book open-book M6.7 committed; ADR-0128 M6 Living Tree & Delight plan/direction + reference research ภาคผนวก — M6.1–M6.6/M6.8 planned)
- [GLOSSARY.md](../GLOSSARY.md) — คำศัพท์โดเมนกลาง
- [Our_Roots_SRS.md](../Our_Roots_SRS.md) — SRS baseline เดิม มีข้อความที่ถูกแทนที่; ไม่ใช่ข้อกำหนดปัจจุบันโดยลำพัง
- [prototype/README.md](../prototype/README.md) · [prototype/tests/README.md](../prototype/tests/README.md) — prototype HTML mock + 15 tests เดิม; เป็น reference/UX ไม่ใช่ production หรือ acceptance evidence

## 5. Implementation tracking / tickets (`.scratch/`)

| เอกสาร | สถานะ/หน้าที่ |
| --- | --- |
| [.scratch/it-008/spec.md](../.scratch/it-008/spec.md) · [.scratch/it-009/spec.md](../.scratch/it-009/spec.md) · [.scratch/it-011/spec.md](../.scratch/it-011/spec.md) · [.scratch/it-015/spec.md](../.scratch/it-015/spec.md) · [.scratch/member-management-ui/spec.md](../.scratch/member-management-ui/spec.md) | Implementation specs/evidence ต่อ task — สรุปสถานะปัจจุบัน/งานค้างอยู่ต้นไฟล์; รายละเอียดประวัติ/หลักฐานอยู่ในไฟล์ |
| [.scratch/product-docs/map.md](../.scratch/product-docs/map.md) · [HANDOFF.md](../.scratch/product-docs/HANDOFF.md) | **เอกสารประวัติ Phase 0** — ไม่ใช่สถานะปัจจุบัน; ดู STATUS/work-plan แทน |
| [.scratch/product-docs/issues/](../.scratch/product-docs/issues/) (01–23) | Tickets product decision 01–23 resolved ทั้งหมดเมื่อ 2026-12-23 ตาม ADR-0046 — เก็บเป็นประวัติการตัดสินใจ |
| [.scratch/product-docs/](../.scratch/product-docs/) | research/review/brief/sign-off/checklists ของ Phase 0 — เอกสารประวัติ/อ้างอิง ไม่ใช่สถานะงานปัจจุบัน |

## 6. เอกสาร historical/archived ที่ยังคงชื่อเดิม

- [fr-ac-task-test-trace-draft](fr-ac-task-test-trace-draft.md), [ux-flows-draft](ux-flows-draft.md), [phase0-proof-plan-draft](phase0-proof-plan-draft.md), [desk-check-official-2026-12-22](desk-check-official-2026-12-22.md) — ร่าง/บันทึก Phase 0.3 ใช้เป็น reference; acceptance ปัจจุบันดู requirements/ADRs/spec รายโมดูล
- เอกสารใน `docs/design/` — ภาพแนวทางดีไซน์ (HTML) ไม่ใช่ข้อกำหนด runtime
