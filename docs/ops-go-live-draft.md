# Ops / Go-Live Plan — ร่างสำหรับ Phase 0.3 (ticket 20)

> **v1 frozen 2026-12-23 — [ADR-0046](adr/0046-v1-freeze-and-phase0-gate.md):** เอกสารนี้เป็นส่วนหนึ่งของ v1 frozen specification; ข้อความ “ร่าง/ข้อเสนอ/ยังไม่ freeze” ด้านล่างเป็นสถานะก่อน freeze/ประวัติใน git และให้ยึด ADR-0046 กับค่าที่ระบุไว้ในเอกสารนี้เป็นหลัก.

> **สถานะ 2026-12-26:** stack/scaffold และ MCP เชื่อมแล้ว; implementation บางส่วนเสร็จ (ดู [STATUS](STATUS.md)/[PROGRESS](PROGRESS.md)); ops jobs/schedulers/observability/backup-restore drill/staging-production provisioning ยังไม่ implement — decisions/inputs ที่เปิดติดตาม [open-questions](open-questions.md) OPEN-02 และ [work-plan](work-plan.md) Phase 6. ถ้อยคำ “ยังไม่เชื่อม MCP/ไม่มี ops/restore drill” ด้านล่างเป็นสถานะ ณ วันที่ร่าง.

อัปเดต 2026-12-23 — ร่างข้อเสนอสำหรับ [ticket 20](../.scratch/product-docs/issues/20-ops-go-live.md) ตาม ADR-0007, OQ-12 ปรับปรุงโดย [ADR-0045](adr/0045-backup-policy-media-one-plus-one-db-two-weekly.md) (media 1+1, DB 2 weekly snapshots; RPO ≤7 วัน/RTO เป้า 24 ชม.), research เดิม และ [api-freeze-checklist.md](../.scratch/product-docs/api-freeze-checklist.md). **stack/provider แนวทางยืนยันแล้ว 2026-12-22 (ADR-0035: Vercel Hobby, Cloudflare R2/DO, Neon, Prisma; ผู้ใช้ถือบัญชี/คีย์; MCP ยังไม่เชื่อม) แต่ผู้ดูแลจริง/runbook/capacity/key custody/restore drill ยังเปิด; ตัวเลข capacity/GB ต้องพิสูจน์กับ OQ-11; ไม่มี ops/restore drill รันจริง.**

## 1. Environments และ secrets

| Environment | ข้อเสนอ |
| --- | --- |
| Local/dev | ข้อมูลสังเคราะห์เท่านั้น; DB = Neon branch (5B) แยกจาก production ผ่าน MCP/connection string; storage = Cloudflare R2 dev bucket/credential แยกเมื่อพร้อม; ไม่ใช้ secret จริงร่วมกัน; ไม่ต้องใช้ Docker |
| Staging | แยก DB/bucket/env/secrets จาก production; ใช้ทดสอบ migration/rollback, restore drill, E2E/perf; ห้าม seed ข้อมูลจริง |
| Production | เข้าถึงจำกัด; secrets ใน secret manager/hosting env ไม่ใน repo/log; rotate ได้; audit access; deploy ผ่าน review |

- แยก secret ต่อ environment; `.env` ถูก ignore; ไม่มี secret/URL ที่มี token ใน log; เก็บรายการ env/ค่าที่ต้องตั้งในเอกสาร deploy เมื่อ stack ถูกเลือก (stack เลือกแนวทางแล้ว — ชื่อ env/checklist จะสร้างใน IT-001/IT-002); ผู้ใช้ถือบัญชี/คีย์และ agent เตรียม checklist/โค้ดที่อ่านจาก env; MCP Cloudflare/Neon จะเชื่อมเมื่อผู้ใช้อนุญาต
- ไม่มี paid plan/บริการเสียเงินอัตโนมัติ — ต้องยืนยันกับผู้ใช้/OQ-11 ก่อน; Cloudflare card policy 1A = ผูกบัตรได้ถ้าไม่ถูกเรียกเก็บ + guard/แจ้งเตือน (ห้ามเปิด paid plan/auto-upgrade)

## 2. Backup / Restore (ตาม OQ-12 ที่ยืนยันแล้ว + ข้อเสนอ)

| หัวข้อ | ข้อกำหนด/ข้อเสนอ |
| --- | --- |
| สิ่งที่สำรอง | ฐานข้อมูลหลัก (logical dump/snapshot) + ไฟล์หลัก/media ที่เก็บจริง + manifest/config ที่จำเป็น; derived สร้างใหม่ได้แต่ต้องมีวิธี rebuild; audit/deletion ledger สำคัญต้องสำรอง |
| Cadence/rotation | **ยืนยัน 2026-12-23 ([ADR-0045](adr/0045-backup-policy-media-one-plus-one-db-two-weekly.md)):** media เก็บของจริง 1 + สำเนาสำรอง 1 ชุด; ฐานข้อมูลสำรองรายสัปดาห์ **2 snapshots** (เก็บ 2 ชุดล่าสุด; ลบชุดเก่าสุดเมื่อเกิน 2 หลัง backup ใหม่สำเร็จ); RPO ≤7 วัน; RTO เป้า 24 ชม.; ไม่มี 5 weekly ≥30 วันแล้ว |
| พื้นที่ | ประมาณ 2× สำหรับ media (primary+backup) + DB 2 snapshots + temporary/drill; R2 ฟรี 10 GB-month → media หลักประมาณ ≤4.5 GB (เผื่อ margin); ต้องคำนวณ/ยืนยันจริงกับ OQ-11 |
| Location/encryption/key | ข้อเสนอ: encryption at rest/in transit; key custody/rotation/break-glass runbook (Ops20 ต้องกำหนดผู้ถือ/ขั้นตอน); ADR-0045 ยอมรับว่าสำเนาเดียวอยู่ในบัญชี R2 เดียวกันอาจไม่กันบัญชีหายทั้งบัญชี — ต้องบันทึกข้อจำกัด/ทางเลือกใน Ops20 |
| Integrity/alert | ตรวจผล backup ทุกครั้ง + ทดสอบ restore เป็นระยะ; แจ้งเตือนเมื่อ backup ล้มเหลว/ช้า/พื้นที่ใกล้เต็ม; ไม่ลบ snapshot เก่าก่อน backup ใหม่ผ่าน |
| Deletion ledger | backup/restore ต้องอ่าน deletion ledger/tombstone และไม่คืน Board/Memories/Capsule ที่ยืนยันลบ; sealed Capsule/OQ-08 คงกฎก่อน/หลังถึงกำหนด; shared media/live refs ต้องไม่หาย |
| Restore drill | ทดสอบ restore DB + media + auth/config + smoke tests (login, family context, สิทธิ์, media access, capsule time gate, export/delete ledger); ความถี่/ผู้รับผิดชอบ/หลักฐานต้อง freeze (ข้อเสนอ: ก่อน go-live และอย่างน้อยรายเดือน/ตาม release) |
| Operator | **ยืนยัน 2026-12-22 ([ADR-0043](adr/0043-single-owner-custody-and-operator.md)):** Project Owner (ผู้ใช้) เป็นผู้ถือบัญชี/กุญแจแต่เพียงผู้เดียวใน v1; agent เตรียม runbook/checklist และโค้ดที่อ่านค่าจาก env; ไม่มีผู้ถือกุญแจสำรองคนที่สอง; runbook ต้องทำได้โดยไม่ต้องใช้ break-glass ในแอป; offline infra recovery มี audit/แจ้งเจ้าของ |

## 3. Retention / cleanup / jobs

- Retention ที่ยืนยันแล้ว: soft delete 30 วัน (เฉพาะชนิดที่รองรับ), Board/Memories/Capsule ลบถาวรทันที/no restore, failed upload 24 ชม., export artifact 7 วัน, invite record 30 วัน, audit 1 ปี, unverified account 7 วัน, backup media 1+1 / DB 2 weekly snapshots ([ADR-0045](adr/0045-backup-policy-media-one-plus-one-db-two-weekly.md))
- Internal jobs (ไม่มี public trigger): cleanup orphan/temp/derived, export generation/cleanup, Capsule notification derivation, retention purge, quota/storage reconciliation, backup/verify, alerting
- Job contract: idempotent, checkpoint/lease, retry-safe, ตรวจ state/refs/consent/time/retention ล่าสุด ณ รัน, log redacted, manual run ผ่าน private ops + audit
- แนวทาง scheduler ที่ยืนยัน (ADR-0035): Vercel Schedules (public beta) + `waitUntil`; ต้องยืนยันโควตา/jitter 15 นาที/Hobby limits, ตั้ง endpoint ภายในที่ auth/secret และไม่ public (RF-10), ป้องกัน overlap/duplicate; ทางเลือก/ภาระยืนยันใน Ops20/IT-019
- ยังเปิด/Ops20+OQ-04: cadence/batch/lease/provider, reservation/reconciliation algorithm, deletion-ledger implementation, audit immutable storage/purge, backup storage/rotation capacity

## 4. Observability / Alerting / Incident

> **แนวทางเริ่มต้นเพื่อความเร็ว (ผู้ใช้สั่ง 2026-12-23: ทำออกมาให้เร็วที่สุดตาม requirement):** ใช้ **Asia/Bangkok** เป็นเขตเวลาของ SLA/ops/หน้าจอ; **ช่องแจ้งเตือนภายใน v1 = แสดงในระบบผู้ดูแล (operator/admin) + ตรวจตามรอบ** (0 บาท; ยังไม่เพิ่มบริการอีเมล/LINE แจ้งเตือนนอกระบบเป็น dependency ของ v1); **ยังไม่กำหนดวันเปิดใช้งานจริง** — จะเปิดเมื่อผ่าน Phase 0 gate + implementation/QA/ops gates; ผู้ดูแล/ผู้ถือคีย์ = Project Owner ตาม ADR-0043. ค่าเหล่านี้เป็นค่าเริ่มต้นที่เปลี่ยนได้ภายหลัง แต่ใช้เดินหน้าให้เร็วที่สุด; ส่วนอื่น ๆ ของ Ops20 ยังเปิดตามรายการ §6.

> **Desk check 2026-12-22:** [desk-check-official-2026-12-22.md](desk-check-official-2026-12-22.md) — Vercel Schedules (beta, all plans) ระบุ Hobby รันได้ทุก 15 นาที, jitter 1–15 นาที, static schedule เลือก private function target ที่ไม่มี public URL ได้; legacy Cron Jobs เป็นวันละครั้ง/UTC; Neon Free ไม่มี automated backup schedule (มี manual snapshot 1 รายการ, restore history 6 ชม.); R2 Free 10 GB-month; ต้องยืนยัน/quota/behavior จริงใน PROOF-03/04/07 ก่อน freeze.

- Structured logs: requestId/actorId (ถ้ามี)/route/outcome/latency; **ห้าม body/passphrase/token/media bytes/private content/signed URL full**; public invite/recovery ต้อง redact token/code
- Error tracking/metrics: error rate, 5xx, latency, job failures, quota/storage usage, backup status, rate-limit spikes, auth failures (ไม่ log credential)
- Uptime checks สำคัญ: login/API health, media access, Capsule due job, export job, backup; alert ช่องทาง/เกณฑ์/ผู้รับผิดชอบต้อง freeze
- Incident/rollback: migration ที่ทำลายข้อมูลไม่ได้/ต้อง review; rollback code + DB migration strategy; incident communication/runbook; known issues log; post-incident record
- Privacy/security ops: log retention/access ตาม ADR-0007/Ops20; ไม่มี break-glass feature; legal/emergency นอกระบบตาม ADR-0006

## 5. Go-live checklist (ยังไม่ผ่าน)

- [x] Stack/provider direction เลือกและยืนยันแล้ว 2026-12-22 (ADR-0035: Vercel Hobby, Cloudflare R2/DO, Neon/Prisma, Better Auth, Sharp/FFmpeg, Vercel Schedules; งบ 0 บาท; ผู้ใช้ถือบัญชี/คีย์)
- [ ] Domains/DB/bucket/secrets/env provisioning จริง + Ops20/OQ-11 capacity/free-tier proof (ยังไม่สร้าง resource/ยังไม่เชื่อม MCP)
- [ ] Environments local/staging/prod แยกจริง + CI/CD gates ผ่าน + migration review/rollback
- [ ] Security/a11y/performance/a11y tests และ E2E/realtime/restore drill มีหลักฐาน
- [ ] Backup ทำงานตามรอบ (media 1+1, DB 2 weekly snapshots; RPO≤7/RTO≤24), restore drill/deletion ledger/sealed Capsule/key custody/alert ผ่าน (OQ-12 proof ตาม ADR-0045)
- [ ] Monitoring/alert/runbook/incident plan/เจ้าของงานชัด; privacy/consent review และเอกสารนโยบายพร้อม
- [ ] Free-tier/งบ 0 บาทพิสูจน์ได้; ไม่มี paid upgrade อัตโนมัติ; ความจุ/egress/GB ยืนยัน (OQ-11/12)
- [ ] คู่มือผู้ใช้/ผู้ดูแล, known issues, rollback plan, go-live sign-off

## 6. ยังเปิด/Owner decisions

- Ops20: provider/capacity/key custody (owner เดียวตาม ADR-0043)/restore drill/alert/threshold, runbook จริง, environment setup, go-live owner/วันเปิด (operator model ยืนยันแล้ว)
- OQ-11 storage/GB/free-tier/egress; OQ-12 capacity proof; OQ-04 cleanup/reservation; OQ-07 URL/export mechanism; OQ-08 purge scheduler/backup; OQ-09 blind restore UI/purge
- **ไม่มี ops implementation/restore drill/ผลทดสอบจริงในเอกสารนี้; stack/provider เลือกแนวทางแล้ว (ADR-0035) แต่ยังไม่มี provisioning/capacity proof; ไม่ resolve ticket 20; ไม่มี paid service.**
