# Phase 0 Exit Checklist — สถานะปิด Phase 0 ก่อนเริ่ม Phase 1

อัปเดต 2026-12-22 — เอกสารติดตามรวมสำหรับ Phase 0.2/0.3; อ้างอิง [STATUS](../../docs/STATUS.md), [roadmap](../../docs/roadmap.md), [api-freeze-checklist.md](api-freeze-checklist.md), [api-signoff-sheet.md](api-signoff-sheet.md) และ Phase 0.3 drafts. **ยังไม่ผ่าน Phase 0 gate; ไม่เริ่ม code/library/provider.**

## 1. หลักฐาน/เอกสารที่มีแล้ว (draft)

| กลุ่ม | เอกสาร/สถานะ |
| --- | --- |
| ข้อกำหนดปัจจุบัน | [requirements](../../docs/requirements.md), [open-questions](../../docs/open-questions.md), [GLOSSARY](../../GLOSSARY.md), ADRs, resolved tickets 20 รายการ |
| API contract ร่าง | [api-contract](../../docs/api-contract.md) + action map/Foundation/Modules/cross-cutting/capability/cleanup/capsule-restore/access-export/field/routing/enums/audit/privacy + parameter register + trace matrix |
| Freeze/sign-off | [api-freeze-checklist.md](api-freeze-checklist.md), [api-signoff-sheet.md](api-signoff-sheet.md), [api-freeze-decisions-brief.md](api-freeze-decisions-brief.md), [api-route-freeze-inventory.md](../../docs/api-route-freeze-inventory.md) |
| Phase 0.3 drafts | [architecture/data model](../../docs/architecture-data-model-draft.md), [UX flows](../../docs/ux-flows-draft.md), [test plan](../../docs/test-plan-draft.md), [ops/go-live](../../docs/ops-go-live-draft.md), [implementation tasks](../../docs/implementation-tasks-draft.md), [FR/AC→task→test trace](../../docs/fr-ac-task-test-trace-draft.md) |
| Prototype | mock HTML/CSS/JS + 15 tests เดิม; ไม่ใช่ production/acceptance |
| README/ดัชนี | [README](../../README.md), [docs/INDEX](../../docs/INDEX.md) |

## 2. สิ่งที่ยังต้องปิดก่อนถือว่า Phase 0 ผ่าน

### A. Decisions / sign-off (ต้องมีผู้ยืนยัน)
- [ ] D1 — OQ-08: owner active cancel sealed Capsule หลัง Family ถูกลบ (A1/A2/A3 + แก้เนื้อหา/retention)
- [ ] D2 — Privacy/consent request flow: owner/process, state/SLA pause/calendar, delivery Member ไม่มี User, retention/duplicate
- [ ] D3 — Audit event tiers (Tier 1/2/3 + denied/failed policy)
- [ ] D4 — Guard audit `CAP-OV-13/14` sign-off
- [ ] RF-01–10 route freeze (media upload/lifecycle, export/tree PDF download, blind restore, Capsule preview/content/opened, PATCH exceptions, DELETE body/header, notifications/OD/tree, privacy, internal jobs)
- [ ] D5 technical sign-off: enum/field/header/route names, TTL/limits/rate numbers/search/collation/units/year epoch/serialization, CSRF/CSP/cookie/session, URL/export mechanism, idempotency single-source, unknown route/versioning, realtime transport/lease/replay
- [ ] OQ-11 storage/GB/free-tier/provider allowance/egress — ต้องมีข้อเท็จจริง + ผู้ใช้ยืนยันผล (ยังไม่เลือก paid)
- [ ] OQ-13 auth library compatibility (no-email/invite/session/revocation/rate-limit) — หลังรอบ library

### B. Ops20 (open) — ต้องมีข้อกำหนด/หลักฐาน
- [ ] Environment local/staging/prod + secret handling + CI/deploy/rollback/migration review
- [ ] Backup 5 weekly snapshots ≥30 วัน + RPO≤7 วัน/RTO≤24 ชม. capacity/key custody/operator/drill/alert (OQ-12 proof)
- [ ] Retention/cleanup/purge jobs + deletion ledger + sealed Capsule/OQ-08 + audit immutable storage/purge
- [ ] Observability/log redaction/monitoring/alerts/incident runbook + go-live checklist/owner

### C. QA21 (open) — ต้องมีเกณฑ์/แผนและหลักฐานตามช่วง
- [ ] Test strategy/CI gates/DoD + device-browser matrix + a11y (WCAG 2.2 AA) + performance methodology/thresholds
- [ ] Security/IDOR/CSRF/session/rate/URL/export/log tests + multi-client realtime 10 editors/200 objects
- [ ] Tree 300/1,000 members 10 gen; Story/Memories 20 scenes; restore drill/cleanup/Capsule/OQ-08; free-tier capacity evidence
- [ ] Evidence per milestone mapped FR/AC → task → test → result (Planned only until execution)

### D. Phase 0.3 review/finalize (agent ทำต่อได้ + review)
- [ ] Review/freeze architecture + logical data model (entities/relations/invariants/ER) หลัง stack/library decision
- [ ] Review UX flows กับผู้ใช้/ดีไซน์ และปิด flow ที่ยังขาด; sync `prototype/README` ข้อจำกัด
- [ ] Review test plan/ops plan/task breakdown/trace กับ QA21/Ops20; แตก implementation tickets จริงต่อ task (`IT-*`) พร้อม owner/estimate หลัง stack decision
- [ ] Freeze contract ตำแหน่ง/ชื่อ field/enum/TTL/limits และอัปเดต ADR/requirements ที่เกี่ยวข้อง
- [ ] ตรวจ cross-document consistency รอบสุดท้าย (links/tables/IDs/guards/copy) และ sync `STATUS.md`/`roadmap.md`

### E. รอบคุยบังคับก่อน Phase 1
- [ ] รอบคุย **library/framework/auth/media processing/realtime transport/storage/search/testing/CI + coding conventions + project scaffolding/setup** กับผู้ใช้ และบันทึกข้อตกลงในเอกสาร — เตรียม agenda/คำถามไว้ที่ [techstack-discussion-agenda.md](techstack-discussion-agenda.md) (ยังไม่เลือก/ยังไม่เริ่มคุย)
- [ ] ตรวจ dependency/provider จากแหล่งจริงก่อน pin (research เดิมไม่ใช่ผล install/build/test)
- [ ] ยืนยันขอบเขต/go-live owner/วันเปิดและงบ 0 บาท (ไม่มี paid service อัตโนมัติ)

## 3. สิ่งที่ยังไม่ต้องทำก่อนปิด Phase 0 (แต่ต้องมี owner/plan)
- Runtime benchmark/security/a11y/performance/device/multi-client/restore-drill/free-tier evidence จริง — จะเกิดหลัง implementation ตาม Phase 2–6/release gates แต่ต้องมีเกณฑ์และแผนรองรับแล้วในเอกสาร
- LINE integration ภายหลัง; Legacy ตัดออก; ไม่มี break-glass ในแอป; ไม่มี paid plan/billing

## 4. เกณฑ์ตัดสินว่า “Phase 0 จบ”
1. ทุกหัวข้อใน §2 A–E ได้ sign-off/decision หรือมีหลักฐานประกอบและบันทึกใน ticket/ADR/contract แล้ว
2. เอกสาร canonical (requirements, architecture/data model, API, UX, media/realtime, ops, test, task trace) สอดคล้องกันและ freeze ในระดับที่ลงมือได้
3. รอบคุย library/coding conventions/scaffold บันทึกผลแล้ว
4. ตรวจ phase gate ใน `STATUS.md`/`roadmap.md` และเปลี่ยนเป็น Phase 1 ได้โดยไม่ข้ามข้อกำหนดที่ยังเปิด

**สถานะล่าสุด:** ยังไม่ผ่าน — เหลือ decisions/sign-off (A), Ops20/QA21 proof-plan (B/C), review/finalize เอกสาร 0.3 (D), และรอบคุย library/scaffold (E). Draft/เอกสารส่วนใหญ่มีแล้ว แต่ **ไม่ถือว่าผ่านจนกว่าจะยืนยันและ freeze**.
