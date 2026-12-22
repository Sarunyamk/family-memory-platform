# API contract freeze checklist — ticket 19 (ยังไม่ resolve / ไม่ใช่ Phase 0 exit)

อัปเดต 2026-12-22 — [19](issues/19-api-contract.md) claimed, owner OpenCode. เอกสารนี้สรุป **สิ่งที่ร่างไว้แล้ว / ช่องว่างก่อน freeze / เจ้าของการปิด** ของ contract ร่างทั้งหมด เพื่อให้ตรวจรับก่อน resolve ticket 19 โดยไม่ซ้ำรายละเอียดจาก contract แต่ละฉบับ. ทุกแถว “ยังไม่ freeze” ไม่ใช่ product decision ใหม่; ส่วนที่ต้องตัดสินพฤติกรรมผลิตภัณฑ์จะถูกถามผู้ใช้เมื่อถึงจุดนั้นเท่านั้น.

## 1. Ticket 19 deliverables → หลักฐานร่าง → ช่องว่างก่อน freeze

| Deliverable | ร่างที่มีแล้ว | ช่องว่างก่อน freeze | เจ้าของ/เกต |
| --- | --- | --- | --- |
| Route/action coverage ทุกโมดูล | [api-action-map.md](../../docs/api-action-map.md), [api-action-contract.md](../../docs/api-action-contract.md), [api-action-contract-modules.md](../../docs/api-action-contract-modules.md), [api-routing-conventions.md](../../docs/api-routing-conventions.md) ROUTE-01–05 | ชื่อ route/method Request-Response field สุดท้าย; privacy request flow/route/owner ยังเปิด (Ops20/API19); บาง action ยังระบุ “ชื่อร่าง”; bulk/field-selection ไม่มีในรุ่นแรก (ยืนยันตาม routing draft); unknown route/wrong method policy + versioning strategy; query allowlist/header names | API freeze + Ops20 (privacy flow) |
| Enum/field naming (wire freeze) | [api-enums-fields-draft.md](../../docs/api-enums-fields-draft.md) | exact wire string ของทุก enum/field (roles/capability/status/category/theme/format/EventDate/Media/Capsule/export ฯลฯ); หลีกเลี่ยงชื่อชน (`eventDate`, `theme`, `sealedRevision`, `idempotencyKey`); register เป็นข้อเสนอ ไม่ใช่ final schema | API freeze + owner/UX/QA review |
| Envelope/error/status/validation | Foundation §1.1, [api-cross-cutting-contract.md](../../docs/api-cross-cutting-contract.md) §4, [api-field-conventions.md](../../docs/api-field-conventions.md) §4–5 | ชื่อ error enum/HTTP mapping 400 vs 422/ข้อความ fieldErrors; enum/field names; unknown fields/partial update freeze | API freeze + QA21 |
| Versioning/revision/concurrency/atomic | Foundation §1.3, Modules §1, [api-field-conventions.md](../../docs/api-field-conventions.md) §3, realtime logical surface ใน [board-realtime-contract-draft.md](../../docs/board-realtime-contract-draft.md) (REALTIME-01–06) | ชื่อ revision field/latest projection; `Capsule.revision` vs internal sealed snapshot naming; atomic boundary ต่อ action ยืนยัน; realtime transport/token/lease/timeout/replay buffer/backpressure/provider | API freeze + ticket 14/library + QA21 |
| Idempotency/retry/unknown result | Cross-cutting §1, §5, §6; Modules ต่อ action | `Idempotency-Key` header/ชื่อ field สุดท้าย; single source header vs body `idempotencyKey`; K1/K2 TTL/cleanup/lease; unknown-result query endpoint/route | API freeze + Ops20/QA21 |
| Validation/field/date/units | [api-field-conventions.md](../../docs/api-field-conventions.md), [api-parameter-register.md](../../docs/api-parameter-register.md) | string max length; text normalization/collation/Thai search; EventDate serialization/ปี พ.ศ.-C.E.; MB/MiB/GB display/ปัดเศษ; หน่วยเวลา/พิกัด/ขนาดบอร์ด | API freeze + UX/architecture + Ops20/OQ-11 |
| Auth/session/CSRF/CORS/rate limits | Cross-cutting §2, Foundation §1.1/§2, [authentication.md](../../docs/authentication.md), parameter register §2 | CSRF mechanism/header/CSP/cookie name; per-IP/device numeric rate limits + bucket ต่อ endpoint; rate-limit storage; session storage/expiry implementation; OQ-13 auth library interop | รอบ library/security + Ops20/QA21 |
| Capability override / explicit deny (OQ-02) | [api-capability-contract.md](../../docs/api-capability-contract.md) CAP-OV-01–14 | enum/catalog names สุดท้าย; role preset mapping review; guard interaction CAP-OV-13/14 (ownership/blind restore); override projection ที่ FO เห็น; DELETE absent behavior; audit schema/immutability; UI | API freeze + owner review + QA21 |
| Media URL / export download (OQ-07) | [api-access-export-contract.md](../../docs/api-access-export-contract.md) URL-EXP-01–10 | signed URL vs proxy/hybrid; default TTL ≤5 นาที/clock skew/cache/CDN; export artifact invalidation/watermark; storage token/range; Ops capacity/egress | Ops20 + QA21 (technical choice ไม่ใช่คำถาม behavior; ผลกระทบยืนยันแล้ว) |
| Reference lifecycle/cleanup/storage accounting (OQ-04) | [api-reference-cleanup-contract.md](../../docs/api-reference-cleanup-contract.md) CLEAN-01–12 | cleanup cadence/lease/batch/provider; reservation/reconciliation; deletion-ledger design; derived/export/backup bytes policy; restore drill | Ops20 + QA21 + OQ-11 |
| Sealed Capsule หลังลบ Family (OQ-08) | [api-capsule-restore-mechanism.md](../../docs/api-capsule-restore-mechanism.md) CAP-RS-01–06, [time-capsule.md](../../docs/time-capsule.md) CAP-33/34 | schema/table/deletion ledger; owner cancel หลังลบ Family กลับเป็น draft ที่ใด/ใครเห็น (ข้อเสนอต้อง freeze/อาจถามผู้ใช้); notification derivation; purge scheduler/no-recipient detection; backup proof | API freeze (+ user หากต้องเลือก behavior) + Ops20/QA21 |
| Blind restore private (OQ-09) | [api-capsule-restore-mechanism.md](../../docs/api-capsule-restore-mechanism.md) CAP-RS-07–08 | resource types ที่รองรับ + metadata field ปลอดภัย; retention anchor; UI trash/restore; purge/restore race; audit | Ops20/QA21 + API freeze |
| Webhook/cron/internal jobs | Cross-cutting §6, JOB-01–04 | ไม่มี public webhook/cron v1; internal job identity/runner/checkpoint/alert; future LINE/integration ต้องมี ADR แยก | Ops20 |
| Backup rotation (OQ-12) | [requirements.md](../../docs/requirements.md), ADR-0007, parameter register §4 | capacity/free-tier proof; operator/runbook/key custody; restore drill รายเดือน/ตามรอบ; alert; ลบชุดเก่าหลัง backup สำเร็จ+อายุครบ 30 วันจริง | Ops20 + OQ-11 + QA21 |
| Storage/GB/free tier (OQ-11) | [storage-planning.md](../../docs/storage-planning.md), parameter register §5 | GB/bytes ceiling ต่อ Family/ระบบ, provider free allowance, egress, actual limits — **ยังไม่เลือก paid/provider** | Research/ผู้ใช้ยืนยันผลก่อนเลือกบริการ |
| Ops/QA trace/acceptance | [api-trace-matrix.md](../../docs/api-trace-matrix.md) (API-C-01–12, module rows, §2.1 action-group→scenario IDs, §4 scenario index: FIELD/PARAM/JOB/ROUTE/URL-EXP/CLEAN/CAP-RS/CAP-OV/REALTIME), [api-audit-events-draft.md](../../docs/api-audit-events-draft.md) (audit event catalog ร่าง), [tickets 20/21](issues/20-ops-go-live.md) | เพิ่ม per-action implementation test IDs/งาน หลัง freeze; runtime/security/device/multi-client/restore/backup/free-tier proof ทั้งหมดยัง Planned | Phase 0 gate → implementation/QA |

## 2. สิ่งที่ยังต้องถามผู้ใช้ (เฉพาะพฤติกรรมผลิตภัณฑ์; ตอนนี้ยังไม่มีคำถาม blocking รอบเอกสาร)

- ยังไม่มีคำถามผลิตภัณฑ์ใหม่ที่ต้องตอบทันทีในรอบ freeze เอกสาร: ข้อกำหนดที่ผู้ใช้ยืนยัน 2026-12-22 ถูกบันทึกใน requirements/ADR/contract แล้ว.
- เมื่อทำ mechanism OQ-08 ต่อ: ต้องยืนยันว่า sealed Capsule ที่ Family ถูกลบแล้วเจ้าของ active กด cancel ควรกลับเป็น draft ที่ไหน/มองเห็นอย่างไร (ข้อเสนอใน mechanism คือคงเป็น cancelled/draft record ของเจ้าของโดยไม่ฟื้น Family) — ยังไม่ถามล่วงหน้าเพราะยังไม่ถึงจุด freeze พฤติกรรมนั้น.
- Privacy request flow/owner/state และ SLA อาจต้องถาม/Ops20 เมื่อเริ่มออกแบบ flow จริง; เป้าหมายตอบ 7 วันทำการยืนยันแล้ว.
- OQ-11 storage/GB/free-tier และ OQ-13 auth library เป็นเรื่องรอข้อเท็จจริง/รอบ library ตามข้อตกลงผู้ใช้ ไม่ใช่คำถามให้ agent เดา.

## 3. เงื่อนไขปิด ticket 19 / Phase 0 (ยังไม่ผ่าน)

- [ ] ทุกแถวใน §1 ที่เป็น technical freeze ถูกตัดสิน/บันทึกเป็น contract version ที่ freeze แล้ว (ไม่ใช่ร่าง)
- [ ] ผู้ใช้ยืนยันผลิตภัณฑ์ที่ยังเปิด (ถ้ามีเมื่อถึง mechanism) และไม่มีการตัดสิน library/coding conventions แทนในรอบเอกสาร
- [ ] Trace per-action → implementation task/test → milestone ครบ (ยังไม่มี)
- [ ] Runtime/security/device/multi-client/performance/accessibility/restore drill/free-tier evidence ตาม QA21/Ops20 (ยังไม่มี)
- [ ] รอบคุย library และ coding conventions/scaffolding กับผู้ใช้ก่อนเริ่ม code (ยังไม่เริ่ม)
- [ ] ตรวจ phase gate และบันทึก readiness ใน STATUS/roadmap ตาม workflow

## 4. เอกสารอ้างอิง

[api-contract.md](../../docs/api-contract.md), [api-action-map.md](../../docs/api-action-map.md), [api-action-contract.md](../../docs/api-action-contract.md), [api-action-contract-modules.md](../../docs/api-action-contract-modules.md), [api-cross-cutting-contract.md](../../docs/api-cross-cutting-contract.md), [api-capability-contract.md](../../docs/api-capability-contract.md), [api-trace-matrix.md](../../docs/api-trace-matrix.md), [api-reference-cleanup-contract.md](../../docs/api-reference-cleanup-contract.md), [api-capsule-restore-mechanism.md](../../docs/api-capsule-restore-mechanism.md), [api-access-export-contract.md](../../docs/api-access-export-contract.md), [api-parameter-register.md](../../docs/api-parameter-register.md), [api-field-conventions.md](../../docs/api-field-conventions.md), [open-questions.md](../../docs/open-questions.md), tickets 19/20/21.

**สถานะเอกสารนี้:** เป็น checklist สำหรับ freeze/ส่งต่อ ไม่ใช่การ resolve ticket 19, ไม่ใช่ Phase 0 exit และไม่มี runtime/security/QA/Ops evidence.
