# Test Plan และ Definition of Done — ร่างสำหรับ Phase 0.3 (ticket 21)

> **v1 frozen 2026-12-23 — [ADR-0046](adr/0046-v1-freeze-and-phase0-gate.md):** เอกสารนี้เป็นส่วนหนึ่งของ v1 frozen specification; ข้อความ “ร่าง/ข้อเสนอ/ยังไม่ freeze” ด้านล่างเป็นสถานะก่อน freeze/ประวัติใน git และให้ยึด ADR-0046 กับค่าที่ระบุไว้ในเอกสารนี้เป็นหลัก.

> **สถานะ 2026-12-26:** แผนนี้เป็น v1 frozen test plan; implementation/tests บางส่วนและ targeted smoke ทำแล้วตาม [PROGRESS](PROGRESS.md) แต่ full e2e/integration/axe/security/perf/device/CI gates ยังไม่ผ่าน — ข้อความ “Planned/ยังไม่มีผลรัน” ด้านล่างคือสถานะแผน ณ วันที่ร่าง/ก่อน freeze; งานค้าง/lำดับปัจจุบันดู [work-plan](work-plan.md).

อัปเดต 2026-12-22 — ร่างข้อเสนอสำหรับ [ticket 21](../.scratch/product-docs/issues/21-testing-accessibility-performance.md) และ [api-freeze-checklist.md](../.scratch/product-docs/api-freeze-checklist.md); ทุก scenario ยัง **Planned ไม่มีผลรันจริง**. แนวทาง stack/tooling ยืนยันแล้ว (ADR-0035: Vitest, Playwright, `@axe-core/playwright`, GitHub Actions, Neon branch, Sharp/FFmpeg) แต่ยังไม่มี config/implementation/ผลรัน และรายละเอียด coverage/CI matrix/perf tools ยังต้อง freeze. แผนนี้ใช้คู่กับ [api-trace-matrix.md](api-trace-matrix.md) และ [api-signoff-sheet.md](../.scratch/product-docs/api-signoff-sheet.md).

## 1. ชั้นการทดสอบ (test layers)

| ชั้น | ขอบเขต | ตัวอย่าง/เครื่องมือ (ยังไม่เลือก) |
| --- | --- | --- |
| Unit | graph invariants, date/precision, quota/accounting, revision/state machine, media rules, validators, permission evaluation (allow/deny/inheritance) | Vitest (ยังไม่ติดตั้ง/ยังไม่มี tests) |
| Integration/API | auth/session/revoke, invite/recovery, cross-Family IDOR, role/capability, CRUD/quota/storage, idempotency/replay, conflict/atomic, media pipeline, export download, privacy request, capsule time gate, audit redaction | Vitest + Neon test branch/Prisma (แยก env; ข้อมูลสังเคราะห์); HTTP contract tests; Cloudflare R2/DO dev resource เมื่อพร้อม |
| Contract | route/action fields, error codes, status mapping, projections ตาม `api-action-contract*.md`, `api-field-conventions.md`, `api-enums-fields-draft.md` | Zod schema-based tests + API contract checks หลัง freeze contract |
| Realtime multi-client | 2 clients + Viewer, 10 editors/board, active edit single editor, same-user multi-tab, reconnect/catch-up, revoke/logout mid-edit, offline block, presence no draft, unknown result/commandId | Playwright multi-context + Cloudflare DO dev/staging harness (วิธี freeze; ต้องพิสูจน์ 10 editors + viewers/revoke) |
| E2E/Browser | login → invite → member → tree → Life Book → board → memory → share destination; privacy request; Should flows | Playwright + device/browser matrix (ยังไม่ freeze devices) |
| Security | IDOR/cross-family, spoof actor/target, CSRF/Origin/CORS, session fixation/revocation, reauth, rate-limit, public generic errors, enumeration, URL/export revoke, audit/log redaction, no secret leak | security checklist + automated Vitest/Playwright/manual tests |
| Accessibility | WCAG 2.2 AA: keyboard only, focus visible/restore, modal trap, screen reader names, contrast, zoom 200%, reduced motion, touch target, canvas keyboard alternatives | `@axe-core/playwright` + manual checklist |
| Performance/load | ผัง 300/1,000 คน 10 รุ่น; บอร์ด 200 objects + 10 editors; Memories 20 scenes; media upload/processing/access; export/cleanup jobs | dataset สังเคราะห์ + profiling/load tools (ยังต้องเลือก/ freeze; Vercel/Cloudflare/Neon metrics) |
| Ops/Resilience | cleanup/retention, purge, backup media 1+1/DB weekly 2 snapshots ([ADR-0045](adr/0045-backup-policy-media-one-plus-one-db-two-weekly.md)), restore drill, deletion ledger, sealed Capsule/OQ-08, monitoring/alert, free-tier capacity | Ops20 staging/runbook + QA verification; backup/restore drill (Vercel/Cloudflare/Neon capability ยังต้องพิสูจน์) |

## 2. Test data / environments (ข้อเสนอ)

- **Fixtures:** dataset สังเคราะห์ ≥3–4 รุ่น; หลาย Family เพื่อทดสอบ IDOR; หลาย Group/role/capability; ผู้ใช้ Active/Inactive/pending; Member ไม่มี User; เนื้อหาหลายสถานะ (draft/published/archived/deleted); Media หลายชนิด/ขนาด/สถานะ; Capsule draft/sealed/opened/ลบ/Family ถูกลบ; audit/idempotency records
- **Environments:** local/dev, staging แยกจาก production; ห้ามใช้ข้อมูลจริง/secret จริงใน test; DB/storage แยกตาม environment; local/dev DB = **Neon branch (5B) ผ่าน MCP/connection string — ไม่ใช้ Docker**; CI ใช้ Neon test branch แยก; seed ต้อง deterministic และรีเซ็ตได้
- **Performance datasets:** 300 และ 1,000 members/10 generations; 200 objects/board; 20 scenes/memory; 10 concurrent editors + viewers ตามที่ระบุ (จำนวน viewers เพิ่ม/ข้อมูลจริงยังไม่ทราบ)
- **Browser/device matrix (ข้อเสนอ):** Chrome Android, Safari iOS, Chrome/Firefox/Safari desktop (เท่าที่มีจริง), viewport 360/390/768/1440, touch + keyboard + zoom 200%

## 3. เกณฑ์ผ่านด้าน performance/a11y (ข้อเสนอจาก ticket 21 ปัจจุบัน ยังไม่ freeze)

- หน้าแรก LCP ≤3s p75 บนมือถือ 4G จำลอง; API metadata p95 ≤800ms ไม่รวม upload; interaction ≥30fps โดยประมาณ
- ทุก flow สำคัญผ่าน keyboard/screen reader เบื้องต้น; ไม่มี horizontal overflow ที่ 360/390/768; touch target ตาม WCAG; ข้อความ/alt/label ครบ; สถานะไม่ใช้สีอย่างเดียว
- เกณฑ์จริง/เครื่องวัด/สภาพแวดล้อม/ทางถอยต้อง freeze ก่อน performance test; ผลการวัดจะบันทึกเป็น artifact ต่อ release

## 4. CI/CD gates (ข้อเสนอ)

| Gate | เมื่อไหร่ | ต้องผ่าน |
| --- | --- | --- |
| Fast | ทุก commit/PR | lint, typecheck, unit tests, schema check/validation ของ contract ที่ freeze |
| Integration | PR ที่แตะ API/DB/auth/media | integration tests (mock provider หรือ local service ตาม stack), migration check, build |
| E2E/Realtime/A11y smoke | ก่อน merge release branch/ nightly | flow สำคัญ, multi-client realtime (ถ้ามี environment), axe scan + manual checklist ที่กำหนด |
| Pre-release | ก่อน staging/production | full E2E/security/a11y/perf smoke, backup/restore drill, migration review/rollback, go-live checklist (Ops20) |
| Evidence | ทุก gate | บันทึกผล/artifact/commit/version/วันที่ พร้อม link ticket; ไม่มีผลรัน = ยังไม่ผ่าน |

- CI provider ที่ยืนยันแนวทาง: GitHub Actions (ตรวจ free minutes/สิทธิ์/secret และประสิทธิภาพ runner; ใช้ Neon test branch แยก; ห้าม secret ใน logs/artifacts); รายละเอียด workflow/matrix/credentials freeze ใน IT-001/IT-020

## 5. Trace matrix (ระดับสูง)

| กลุ่ม | acceptance/scenario ที่ต้องรัน (Planned) |
| --- | --- |
| Auth/บัญชี/invite/recovery | authentication/account lifecycle, API-C-01–12, PARAM-01/02, FIELD-03, ROUTE-01–03, JOB-01/04 |
| Family/roles/capability | permissions, ADR-0004–0013, CAP-OV-01–14, API-C-02/04/07, ROUTE-01/02, PARAM-02 |
| Member/Profile/tree/Life Book | TR-01–18, LB-01–20, FIELD-01–06, CAP-RS-07/08, CLEAN-10, API-C-01–12 |
| Boards/Realtime | MB-01–08, MBT-01–29, REALTIME-01–06, API-C-03/04/06/11, PARAM-07 |
| Memories/Media | MM-01–18, ST-01–20, MED-01–50, CLEAN-01–12, URL-EXP-01–10, PARAM-03–06 |
| Quotas/Ops | QT-01–26, CLEAN-01–12, JOB-01–04, PARAM-05/08, OQ-04/11/12 |
| On This Day/Capsule/Privacy/Export | OTD-01–13, CAP-01–34, CAP-RS-01–08, PRIV-01–10, URL-EXP-05–10 |
| Contract/Route/Fields | API-C-01–12, FIELD-01–06, ROUTE-01–06, PARAM-01–08, schema tests |

## 6. Evidence, DoD และ milestone gates

- **Definition of Done ต่อ feature:** spec/ADR + implementation + tests ตาม trace + a11y/security checks + documentation/ops notes + review + หลักฐานผลรัน (commit/CI/artifact) + known issues
- **Milestone P1–P5 mapping:** P1 = Phase 1+2 foundation; P2 = Phase 3; P3 = Phase 4; P4 = Phase 5+6; P5 = Phase 7 Should — ทุก milestone ต้องมี test evidence ตาม acceptance ที่เกี่ยวข้อง
- **หลักฐานขั้นต่ำก่อนปิด ticket/test:** test ID, environment/commit, input/fixture, expected vs actual, artifact/log (redacted), ผู้ตรวจ, วันที่; ไม่นับ prototype test เดิม (15 tests mock) เป็น acceptance ของระบบจริง
- **Security/privacy:** ห้ามใช้ข้อมูลจริงใน test; ไม่มี secret ใน CI logs/artifacts; artifact ที่มีข้อมูลส่วนตัวต้องลบตาม retention
- **Performance/a11y:** ต้องมี manual + automated evidence ตาม matrix; ถ้าไม่ผ่านต้องมี remediation plan/ทางถอยและบันทึก

## 7. ยังเปิด/งานต่อ

- แนวทาง tooling ยืนยันแล้ว (Vitest, Playwright, `@axe-core/playwright`, GitHub Actions, Neon branch) แต่ config/coverage/CI matrix/perf tools/device lab ยังต้อง freeze และยังไม่มีผลรันจริง
- ยังไม่มี implementation จึงยังไม่มี unit/integration/E2E/realtime/a11y/perf/restore evidence; prototype tests เดิมเป็นเพียง mock
- ต้อง freeze เกณฑ์ performance/a11y/timeouts/device matrix/owner ของ environment และ QA/Ops sign-off ใน ticket 21/20
- **ไม่มีผลทดสอบใดผ่านในเอกสารนี้; ไม่ resolve ticket 21; ไม่เริ่ม code/install — stack/tooling เลือกแนวทางตาม ADR-0035 แล้ว แต่ยังไม่มีผลพิสูจน์.**
