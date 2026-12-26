# FR/AC → Task → Test → Milestone Traceability — ร่างสำหรับ Phase 0.3

> **สถานะเอกสาร (2026-12-26):** v1 frozen specification ตาม [ADR-0046](adr/0046-v1-freeze-and-phase0-gate.md) — เอกสารนี้เป็นข้อกำหนด/แนวทาง ไม่ใช่สถานะงานปัจจุบัน; ถ้อยคำเช่น “ร่าง/กำลังปิดคำถาม/Planned/ยังไม่ freeze” ในเนื้อหาเป็นสถานะ ณ วันที่จัดทำ/ก่อน freeze. สถานะ implement และงานที่เหลือดู [STATUS](STATUS.md) · [PROGRESS](PROGRESS.md) · [work-plan](work-plan.md)

อัปเดต 2026-12-22 — ร่างสำหรับ [ticket 21](../.scratch/product-docs/issues/21-testing-accessibility-performance.md)/Phase 0.3 ต่อยอดจาก [implementation-tasks-draft.md](implementation-tasks-draft.md) และ [api-trace-matrix.md](api-trace-matrix.md). **ทุกแถวเป็น Planned ยังไม่มี implementation หรือผลทดสอบจริง**; stack/tooling เลือกแนวทางแล้ว (ADR-0035) แต่ยังไม่ freeze owner/วันส่งมอบ/รายละเอียด test matrix.

## 1. Traceability matrix (FR/AC → IT task → test IDs → milestone)

| กลุ่ม FR/AC | spec/ADR หลัก | implementation tasks | test/acceptance IDs (Planned) | milestone |
| --- | --- | --- | --- | --- |
| Account/session/login/recovery/reauth | [authentication](authentication.md), [account-lifecycle](account-lifecycle.md), ADR-0009/0010/0012 | IT-003, IT-004, IT-016 | API-C-01/03/05/06; PARAM-01/02; FIELD-03; ROUTE-01–03; authentication test scenarios | P1 |
| Invitation (new User/existing User)/activation/reject/revoke/reissue | authentication, account-lifecycle, ADR-0004/0006/0009 | IT-003, IT-005 | API-C-01/03/05; PARAM-02; ROUTE-01–03; invite scenarios (5 wrong/expiry/single-use/2 devices) | P1 |
| Family/Group/roles/capability override/creation grant/owner/Owner-last guards | [permissions](permissions.md), ADR-0004–0006/0011/0013, [api-capability-contract](api-capability-contract.md) | IT-003, IT-006, IT-016 | CAP-OV-01–14; API-C-01/02/04/05/07; PARAM-02/03; ROUTE-01/02 | P1 |
| Audit/idempotency/error envelope/log redaction | ADR-0006/0007, [api-cross-cutting-contract](api-cross-cutting-contract.md), [api-audit-events-draft](api-audit-events-draft.md) | IT-007, IT-016, IT-024 | API-C-05/06/10; FIELD-01–06; JOB-01–04; CAP-OV-10; URL-EXP-09 | P1 (core), P4–P5 (audit expansion) |
| Member Profile/helper/custodian/soft delete/restore | ADR-0007/0008/0015/0016, [permissions](permissions.md) | IT-008, IT-018 | TR-01–18 (profile/custody rows); API-C-01/02/04/09/10; FIELD-01–06; CAP-RS-07/08; CLEAN-10 | P2 |
| Relationship graph/sibling/generation/tree root/layout/PDF | [tree-layout](tree-layout.md), ADR-0002/0003/0014, FT/TR | IT-008, IT-009, IT-017 | TR-01–18; API-C-01/02/04/07; CAP-OV-01/02/03/13/14; CLEAN-10; FIELD-04 | P2 |
| Life Book (derive/profile+Memories/tags/order/archive) | [life-book](life-book.md), ADR-0034 | IT-008, IT-015 | LB-01–20; API-C-03/10; FIELD-04; URL-EXP-03; CLEAN-03 | P2/P4 |
| Media upload/processing/limits/formats/HEIC/video/access URL | [media](media.md), ADR-0032/0033, [api-access-export-contract](api-access-export-contract.md) | IT-010, IT-011, IT-012, IT-016 | MED-01–50; CLEAN-01–03/06–08/12; PARAM-04/06; URL-EXP-01–04; ROUTE-06; RF-01/02 | P1–P2 |
| Media library/reuse/duplicate/source metadata/hide/consent hold/cleanup | media, ADR-0033, [api-reference-cleanup-contract](api-reference-cleanup-contract.md) | IT-011, IT-012, IT-019 | MED-09–26; CLEAN-01–08/12; URL-EXP-01–04/08; ROUTE-06 | P2 |
| Quotas/storage/requests/approve/direct adjust/storage cap | [quotas](quotas.md), ADR-0030/0031, [api-parameter-register](api-parameter-register.md) | IT-003, IT-006, IT-012, IT-019 | QT-01–26; CLEAN-05/06; PARAM-03/05/08; API-C-05/07/08/12 | P1–P2 |
| Board create/metadata/theme/sheet/objects/archive/delete | [boards](boards.md), ADR-0017/0018/0019/0020/0031 | IT-013, IT-016 | MB-01–08; MBT-01–24; API-C-02/03/04/05/07/11/12; CLEAN-01/02/05/09; ROUTE-06 | P3 |
| Board realtime active edit/commands/Undo-Redo/reconnect/presence | [board-collaboration](board-collaboration.md), [board-realtime-contract-draft](board-realtime-contract-draft.md), ADR-0019/0020 | IT-014, IT-020 | REALTIME-01–06; MBT-25–29; PARAM-07; API-C-03/04/06/11 | P3 |
| Memories draft/scenes/audience/theme/category/format/publish/archive/delete | [stories](stories.md), ADR-0021/0022/0024/0031/0034 | IT-015, IT-016 | MM-01–18; ST-01–20; API-C-02/03/04/05/07/08/09/12; CLEAN-01/02/05/12 | P4 |
| Memories Like/self-untag/tag consent/Life Book link | stories, [member-tags](member-tags.md), ADR-0024/0034 | IT-015 | MM-09/10/13; LB-11–19; CLEAN-03 | P4 |
| On This Day เว็บ (round/day-month/timezone/dismiss/empty) | [on-this-day](on-this-day.md), ADR-0026 | IT-022 | OTD-01–13; FIELD-04; ROUTE-04/06; URL-EXP-03 | P5 |
| Time Capsule draft/seal/recipient/openAt/cancel/delete/open/ack/notify | [time-capsule](time-capsule.md), ADR-0027/0028/0029/0031 | IT-023, IT-017, IT-019 | CAP-01–34; CAP-RS-01–06; URL-EXP-04/08; FIELD-04; PARAM-05/06; ROUTE-06 | P4–P5 |
| Privacy/consent request flow | ADR-0007, [api-privacy-request-flow](api-privacy-request-flow.md) | IT-016, IT-018, IT-024 | PRIV-01–10; API-C-01/03/10; ROUTE-06; FIELD-06 | P4–P5 |
| Export User/Family/tree PDF/download/cleanup | ADR-0007/0014/0032, [api-access-export-contract](api-access-export-contract.md) | IT-017, IT-019 | URL-EXP-05–10; CLEAN-09/11; PARAM-06; RF-03; ROUTE-06 | P1–P2 (PDF), P4 (ZIP/export) |
| Blind restore/OQ-08 preserved Capsule/backup deletion ledger | ADR-0007/0029/0031, [api-capsule-restore-mechanism](api-capsule-restore-mechanism.md) | IT-008, IT-019, IT-021, IT-023 | CAP-RS-01–08; CLEAN-04/10/11; CAP-33/34; PARAM-05/08 | P2/P4–P5 |
| Ops/monitoring/backup/restore drill/go-live | ADR-0007, [ops-go-live-draft](ops-go-live-draft.md) | IT-019, IT-021 | JOB-01–04; CLEAN-09–12; PARAM-05/08; Ops20 checklist | P4 release gate |
| E2E/a11y/perf/security/device matrix/CI gates | ticket 21, [test-plan-draft](test-plan-draft.md) | IT-016, IT-020, IT-021 | API-C; FIELD; ROUTE; reestablish matrix per [test-plan-draft](test-plan-draft.md) §5; MBT-29; TR perf; PARAM-07 | P4–all gates |
| Contract/docs sync/ADRs/release notes | AGENTS/workflow | IT-025 | docs link audit + contract/ADR review per change | ทุก milestone |

## 2. Definition of Ready / Done ต่อ task

- **Ready:** FR/AC + spec/ADR link; contract/schema/route/UX frozen หรือมี assumption ที่ได้รับอนุมัติ; test IDs + environment/fixture; dependency tasks เสร็จ; risk/rollback note
- **Done:** implementation + tests ตาม trace ผ่าน; security/a11y/perf checks; docs/STATUS/tests อัปเดต; evidence (commit/CI/artifact/log redacted); known issues; reviewer
- **Milestone gate:** ทุก acceptance ของ milestone มีหลักฐาน + open blockers ได้รับ sign-off + Ops/QA checklist ตาม scope

## 3. ยังเปิด/ข้อจำกัด

- ยังไม่มี implementation tasks แยกไฟล์ต่อ ticket จริง, ไม่ estimate เวลา/คน/ราคา; stack/tooling เลือกแนวทางแล้ว (ADR-0035) แต่ยังไม่ freeze owner/วันส่งมอบ/CI matrix/เครื่องมือวัดประสิทธิภาพ
- Draft IT IDs/แถวในเอกสารนี้เป็นการ propose mapping; ต้อง review กับ owner/QA/Ops หลัง freeze contract/sign-off (D1–D4/RF-01–10/technical/OQ-11–13)
- **ไม่มีผลทดสอบใดผ่าน; ไม่ resolve ticket 19/20/21; ไม่เริ่ม code.**
