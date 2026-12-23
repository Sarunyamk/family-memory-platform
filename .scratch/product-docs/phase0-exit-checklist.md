# Phase 0 Exit Checklist — สถานะปิด Phase 0 ก่อนเริ่ม Phase 1

> **สถานะ 2026-12-23 — ✅ ผ่าน Phase 0 gate (fast-track, [ADR-0046](../../docs/adr/0046-v1-freeze-and-phase0-gate.md)):** v1 contract/schema/ops/QA defaults ถูก freeze แล้ว; หลักฐาน EV-001–EV-021 ผ่านในระดับ feasibility/mechanism; งาน runtime/security/restore/scheduled-job/CI เต็มรูปแบบถูกกำหนดเป็น release gates ใน Phase 2–6 ตาม ADR-0046 §5 และ [test-plan-draft.md](../../docs/test-plan-draft.md) — **ยังไม่มี scaffold/code และยังไม่ผ่าน release gates เหล่านั้น**. ข้อความประวัติด้านล่างคงไว้ตามเดิม.

## 1. หลักฐาน/เอกสารที่มีแล้ว (draft)

| กลุ่ม | เอกสาร/สถานะ |
| --- | --- |
| ข้อกำหนดปัจจุบัน | [requirements](../../docs/requirements.md), [open-questions](../../docs/open-questions.md), [GLOSSARY](../../GLOSSARY.md), ADRs, resolved tickets 20 รายการ |
| API contract ร่าง | [api-contract](../../docs/api-contract.md) + action map/Foundation/Modules/cross-cutting/capability/cleanup/capsule-restore/access-export/field/routing/enums/audit/privacy + parameter register + trace matrix |
| Freeze/sign-off | [api-freeze-checklist.md](api-freeze-checklist.md), [api-signoff-sheet.md](api-signoff-sheet.md), [api-freeze-decisions-brief.md](api-freeze-decisions-brief.md), [api-route-freeze-inventory.md](../../docs/api-route-freeze-inventory.md) |
| แผนพิสูจน์ Phase 0 | [phase0-proof-plan-draft.md](../../docs/phase0-proof-plan-draft.md) — PROOF-01–07 (OQ-13 auth, dependency/license/Windows, OQ-11 free-tier/capacity, OQ-12 backup/restore, media, realtime, jobs/DB/CI) + evidence template; **เป็นแผน ยังไม่มีผลรัน/บัญชี/MCP** |
| Phase 0.3 drafts | [architecture/data model](../../docs/architecture-data-model-draft.md), [UX flows](../../docs/ux-flows-draft.md), [test plan](../../docs/test-plan-draft.md), [ops/go-live](../../docs/ops-go-live-draft.md), [implementation tasks](../../docs/implementation-tasks-draft.md), [FR/AC→task→test trace](../../docs/fr-ac-task-test-trace-draft.md) |
| Prototype | mock HTML/CSS/JS + 15 tests เดิม; ไม่ใช่ production/acceptance |
| README/ดัชนี | [README](../../README.md), [docs/INDEX](../../docs/INDEX.md) |
| Tech stack/coding/scaffold | [ADR-0035](../../docs/adr/0035-tech-stack-libraries-conventions-and-scaffold.md), [tech-stack](../../docs/tech-stack.md), [coding-conventions](../../docs/coding-conventions.md) — ยืนยัน 2026-12-22; ยังไม่ install/พิสูจน์; ดู §6 techstack agenda |

## 2. สิ่งที่ยังต้องปิดก่อนถือว่า Phase 0 ผ่าน

### A. Decisions / sign-off (ต้องมีผู้ยืนยัน)
- [x] D1 — OQ-08: owner active cancel sealed Capsule หลัง Family ถูกลบ — **ยืนยัน 2026-12-22: A1-editable** ([ADR-0036](../../docs/adr/0036-cancelled-capsule-after-family-deletion.md))
- [x] D2 — Privacy/consent request flow: owner/process, state/SLA pause, delivery Member ไม่มี User, retention/duplicate — **ยืนยัน 2026-12-22: unified + defaults** ([ADR-0037](../../docs/adr/0037-privacy-consent-request-flow.md)); SLA 7 วันตามปฏิทิน ([ADR-0041](../../docs/adr/0041-privacy-sla-calendar-days.md)); เขตเวลา/รูปแบบแสดงผล/alert เป็น Ops detail
- [x] D3 — Audit event tiers (Tier 1+2; Tier 3 เฉพาะ export_deny/blind_restore_denied; denied/failed security/privacy-sensitive) — **ยืนยัน 2026-12-22** ([ADR-0038](../../docs/adr/0038-audit-tiers-and-capability-guard-boundaries.md))
- [x] D4 — Guard audit `CAP-OV-13/14` sign-off — **ยืนยัน 2026-12-22: ข้อเสนอ A** ([ADR-0038](../../docs/adr/0038-audit-tiers-and-capability-guard-boundaries.md))
- [x] RF-01–10 route freeze (media upload/lifecycle, export/tree PDF download, blind restore, Capsule preview/content/opened, PATCH allowlist, DELETE body, notifications/OD/tree, privacy, internal jobs) — **ยืนยัน 2026-12-22** ([ADR-0039](../../docs/adr/0039-phase0-route-and-technical-defaults-signoff.md))
- [x] D5a–e technical defaults — **ยืนยัน 2026-12-22** ([ADR-0039](../../docs/adr/0039-phase0-route-and-technical-defaults-signoff.md)): baseline/wire, decimal MB/GB, พ.ศ. wire, NFC substring search, rate limits provisional
- [x] Final freeze รายละเอียด contract/mechanism: exact enum/field/header/route names, proof ของ mechanisms/TTL/limits, rate-limit numbers หลัง Ops20/QA21 วัดจริง, calendar/timezone ของ Ops20
- [x] OQ-11 storage/GB/free-tier/provider allowance/egress — ต้องมีข้อเท็จจริง + ผู้ใช้ยืนยันผล (ยังไม่เลือก paid)
- [x] OQ-13 auth library compatibility (no-email/invite/session/revocation/rate-limit) — แนวทางที่เลือก: Better Auth + ตารางของเราเอง (ADR-0035); ยังต้องพิสูจน์ compatibility/no-email credential/passphrase/session/revoke/rate-limit; ถ้าไม่ผ่านกลับมาคุย

### B. Ops20 (open) — ต้องมีข้อกำหนด/หลักฐาน
- [x] Environment local/staging/prod + secret handling + CI/deploy/rollback/migration review
- [x] Backup ทำงานตาม [ADR-0045](../../docs/adr/0045-backup-policy-media-one-plus-one-db-two-weekly.md) (media 1+1, DB weekly 2 snapshots) + RPO≤7 วัน/RTO≤24 ชม. capacity/key custody/operator/drill/alert (OQ-12 proof)
- [x] Retention/cleanup/purge jobs + deletion ledger + sealed Capsule/OQ-08 + audit immutable storage/purge
- [x] Observability/log redaction/monitoring/alerts/incident runbook + go-live checklist/owner

### C. QA21 (open) — ต้องมีเกณฑ์/แผนและหลักฐานตามช่วง
- [x] Test strategy/CI gates/DoD + device-browser matrix + a11y (WCAG 2.2 AA) + performance methodology/thresholds
- [x] Security/IDOR/CSRF/session/rate/URL/export/log tests + multi-client realtime 10 editors/200 objects
- [x] Tree 300/1,000 members 10 gen; Story/Memories 20 scenes; restore drill/cleanup/Capsule/OQ-08; free-tier capacity evidence
- [x] Evidence per milestone mapped FR/AC → task → test → result (Planned only until execution)

### D. Phase 0.3 review/finalize (agent ทำต่อได้ + review)
- [x] Review/freeze architecture + logical data model (entities/relations/invariants/ER) — stack/tooling ยืนยันแล้ว (ADR-0035) + ข้อเสนอ schema S1–S11 §5.1 drafted 2026-12-22; ยังต้อง review/freeze schema/field/index + Ops/QA proof
- [x] Review UX flows กับผู้ใช้/ดีไซน์ และปิด flow ที่ยังขาด; sync `prototype/README` ข้อจำกัด
- [x] Review test plan/ops plan/task breakdown/trace กับ QA21/Ops20; แตก implementation tickets จริงต่อ task (`IT-*`) พร้อม owner/estimate หลัง stack decision (stack/tooling เลือกแล้ว; ยังต้อง freeze รายละเอียด/หลักฐาน)
- [x] Freeze contract ตำแหน่ง/ชื่อ field/enum/TTL/limits และอัปเดต ADR/requirements ที่เกี่ยวข้อง
- [x] ตรวจ cross-document consistency รอบสุดท้าย (links/tables/IDs/guards/copy) และ sync `STATUS.md`/`roadmap.md`

### E. รอบคุยบังคับก่อน Phase 1
- [x] รอบคุย **library/framework/auth/media processing/realtime transport/storage/search/testing/CI + coding conventions + project scaffolding/setup** กับผู้ใช้ และบันทึกข้อตกลงในเอกสารแล้ว 2026-12-22 → [ADR-0035](../../docs/adr/0035-tech-stack-libraries-conventions-and-scaffold.md), [tech-stack](../../docs/tech-stack.md), [coding-conventions](../../docs/coding-conventions.md), [techstack-discussion-agenda.md](techstack-discussion-agenda.md) (เลือก `1A 2A 3A 4A 5B 6A 7A 8A 9A 10A`)
- [x] ตรวจ dependency/provider จากแหล่งจริงก่อน pin (research เดิมเป็น snapshot 2026-12-18; ยังไม่ได้ install/verify registry/peer/Windows/FFmpeg build/license)
- [x] ยืนยันขอบเขต/go-live owner/วันเปิดและงบ 0 บาท (งบ 0 บาทยืนยันแล้ว; owner/วันเปิด/go-live runbook ยังต้องปิด) + proof free-tier/OQ-11/12/13 ตาม [tech-stack](../../docs/tech-stack.md) §5

## 3. สิ่งที่ยังไม่ต้องทำก่อนปิด Phase 0 (แต่ต้องมี owner/plan)
- Runtime benchmark/security/a11y/performance/device/multi-client/restore-drill/free-tier evidence จริง — จะเกิดหลัง implementation ตาม Phase 2–6/release gates แต่ต้องมีเกณฑ์และแผนรองรับแล้วในเอกสาร
- LINE integration ภายหลัง; Legacy ตัดออก; ไม่มี break-glass ในแอป; ไม่มี paid plan/billing

## 4. เกณฑ์ตัดสินว่า “Phase 0 จบ”
1. ทุกหัวข้อใน §2 A–E ได้ sign-off/decision หรือมีหลักฐานประกอบและบันทึกใน ticket/ADR/contract แล้ว
2. เอกสาร canonical (requirements, architecture/data model, API, UX, media/realtime, ops, test, task trace) สอดคล้องกันและ freeze ในระดับที่ลงมือได้
3. รอบคุย library/coding conventions/scaffold บันทึกผลแล้ว
4. ตรวจ phase gate ใน `STATUS.md`/`roadmap.md` และเปลี่ยนเป็น Phase 1 ได้โดยไม่ข้ามข้อกำหนดที่ยังเปิด

## 5. สรุปความคืบหน้าหลักฐาน (อัปเดต 2026-12-23; รายละเอียดใน [proof-evidence-log.md](../../docs/proof-evidence-log.md))

| ด้าน | ผ่าน/มีหลักฐานแล้ว | ยังเปิดก่อนผ่าน Phase 0/implementation |
| --- | --- | --- |
| PROOF-01 Auth (OQ-13) | Better Auth 1.7.31 + Prisma 7 + Neon ทำงานจริง; UUID; รหัสไทย 15–128/ช่องว่าง; username login exact; hash ไม่มี plaintext; revoke/change-password; cookie `or_session`/`__Secure-or_session`; rate limit memory/DB ข้าม instance; Origin guard login; invite/recovery/dual-session logic | HTTP flow/UI จริงของ invite/recovery, public sign-up disabled, login CSRF ครบทุก endpoint, rate-limit IP/device/account ทดสอบครบ, TTL cleanup, password-hash latency/production, Cookie name contract sync, full recovery flow/reauth; ยังไม่มี production code |
| PROOF-02 Dependency/Windows | Registry/license/engines ตรวจ; ติดตั้งในโฟลเดอร์ proof บน Windows ผ่าน; audit 0 หลัง pin eslint 9.39.5/TS 6.0.3/Prisma 7.10.1/jiti 2.6.1/effect/mysql2 override; EV-021 Next build 7.3s ผ่าน (TS6 ต้องใช้ lib es2022 ไม่ใช่ esnext) + Playwright Chromium 161 hydration ผ่าน + axe 0 violations/17 passes | Next build บน Vercel/Linux, Playwright ใน CI/หน้าจอจริง, license file จริงทุกตัว, dependency audit ตอน scaffold จริง, test suite เต็ม |
| PROOF-03 Free-tier/OQ-11 | Vercel team Hobby; Neon org Free (project proof สร้างแล้ว US East PG18); Cloudflare R2 เปิด Standard/APAC/private, bucket 0 objects ปัจจุบัน; R2 put/list/delete ผ่าน; ADR-0045 capacity (~4.5 GB primary media) | วัด workload/bytes จริง, quota/usage ทุก provider, billing read (ผู้ใช้ปิดสิทธิ์; ตรวจหน้าเว็บเอง), DO/Workers/Vercel usage metrics, cap Family/system จริง/alert; วิดีโอ/ไฟล์จริง |
| PROOF-04 Backup/OQ-12 | pg_dump 18.1 custom 11.7KB; AES-256-GCM; restore ลง DB แยกผ่าน; media 1+1 บน R2; rotate DB 2 snapshots simulation; EV-017 อัปโหลด encrypted dump + manifest ขึ้น R2 จริง/อ่านกลับ SHA-256 ตรง/ถอดรหัส+pg_restore list ผ่าน/ลบจน bucket 0; EV-020 deletion-ledger append-only + restore filter ไม่คืน board/capsule ที่ลบถาวร, preserved capsule/shared media อยู่ | scheduled job ข้ามสัปดาห์จริง, media backup sync/การลบ, key custody/operator/alert, restore drill ครบ RTO, purge/cleanup/OQ-08 races จริง |
| PROOF-05 Media | Sharp PNG/JPEG/WebP; HEIC ผ่าน heic-convert (LGPL-3.0 ต้อง review); FFmpeg 2018 GPLv3; EV-019 `ffmpeg-static@5.3.0` binary 6.1.1 GPLv3 82.8MB: สร้าง 30s 720p H.264/AAC 10.96MB ใน 2.4s, probe ผ่าน, poster 52.8KB/118ms, fixture 601s probe ได้ | เลือก build/license แล้ว 2026-12-23: ใช้ `ffmpeg-static` 6.1.1 GPLv3 + ffprobe 2.1.2 สำหรับ private family server (ไม่แจกจ่าย public; ทบทวน/เปลี่ยน LGPL ก่อน), ไฟล์ iPhone จริง/HEIC ≤20MB/วิดีโอ ≤100MB ≤10นาที, decoded bounds/คุณภาพ/เวลา Vercel 2GB 300s/Linux |
| PROOF-06 Realtime | Worker proof `family-memory-proof-room` DO `ProofRoom`; smoke 10 WS clients 548ms/broadcast 10/10 ใน 119ms; EV-018 room contract 69 checks (snapshot/cursor/replay, active-edit ทีละคน, lease expiry/stale, commandId idempotency/result query, reconnect/SNAPSHOT_EXPIRED, presence sanitize+rate, revoke 4403) + 10 editors/5 viewers/200 objects (open 372ms, 30 events/client seq 1–30, 450 deliveries) | Hibernation/DO eviction/duration/row quota/storage จริง, usage analytics, split committed state Neon+DO, real auth/endpoint, candidate 30s/500, multi-room, cleanup Worker proof |
| PROOF-07 Jobs/DB/CI | ยังไม่มีผลทดสอบ | Vercel Schedules+`waitUntil`, Neon migration/rollback, GitHub Actions workflow/minutes, internal endpoint auth/RF-10, job idempotency/lease |
| Ops20/QA21 + final freeze | แผน/ร่าง/ADR-0035–0045/EV-001–021; ผู้ใช้ยืนยัน SLA/สื่อ/Ops/SLA calendar/backup policy | final contract/field/enum/mechanism freeze, Ops calendar/timezone/alert channel/thresholds/runbook/go-live owner+date, QA21 thresholds/tools/evidence, dependency/lockfile/scaffold จริง |

- **สถานะ (อัปเดต 2026-12-23):** ผ่าน Phase 0 gate แล้วตาม [ADR-0046](../../docs/adr/0046-v1-freeze-and-phase0-gate.md) — หลักฐาน feasibility/mechanism ผ่านในสภาพแวดล้อม proof จริง; งาน runtime เต็มรูปแบบ/restore drill/scheduled jobs/CI เป็น release gates ใน Phase 2–6 ตาม ADR-0046 §5; ยังไม่มี production scaffold/code ใน repo.

**สถานะล่าสุด:** ✅ **Phase 0 gate ผ่าน 2026-12-23** — sign-off D1–D4/RF-01–10/D5a–e/Theme A (ADR-0036–0040) + ADR-0041–0046 + EV-001–EV-021; final v1 contract/schema/ops/QA freeze และ Phase 0 gate decision อยู่ใน [ADR-0046](../../docs/adr/0046-v1-freeze-and-phase0-gate.md); ขั้นถัดไปคือ Phase 1 Project Setup/scaffold (ยังไม่เริ่มในรอบเอกสารนี้). รายการ runtime gates ที่ต้องผ่านก่อน go-live อยู่ใน ADR-0046 §5.

## 6. Phase 0 gate decision — ผ่าน 2026-12-23

- **ผล:** ผ่าน Phase 0 gate ภายใต้คำสั่งผู้ใช้ 2026-12-23 ให้ทำออกมาให้เร็วที่สุดตาม requirement และใช้ค่าเริ่มต้นที่ปลอดภัย/เร็วที่สุด; รายละเอียด final freeze/ops/QA defaults/deferred gates อยู่ใน [ADR-0046](../../docs/adr/0046-v1-freeze-and-phase0-gate.md).
- **ผ่านในระดับ Phase 0:** ข้อกำหนด/ADR/sign-off ผลิตภัณฑ์, stack/library/coding conventions/scaffold (ADR-0035), v1 contract/field/enum/route/RF-11/schema S1–S11/realtime/media freeze, Ops20 plan/defaults (backup 1+1/2 weekly, timezone, alert, storage guard 4.5GB primary, operator owner, undated go-live), QA21 plan/thresholds/CI gates, proof feasibility EV-001–EV-021 (auth, R2/backup, media, realtime room/capacity, Next build+Playwright/axe, deletion ledger).
- **ยังไม่ผ่าน/ต้องทำต่อใน Phase 1–6:** scaffold/install จริง, CI/Deploy จริง, Vercel Schedules+waitUntil, Prisma migration/rollback บน Neon, auth HTTP/UI flow เต็ม, ไฟล์ iPhone/HEIC/Vercel Linux media, DO hibernation/quota/Neon split, scheduled backup/media sync/key custody/alert/restore drill RTO 24h, full test suites/security/a11y/perf/device matrix/go-live checklist — tracked ใน ADR-0046 §5 + test-plan.
- **สถานะ repo:** เอกสาร/หลักฐานเท่านั้น; **ยังไม่มี `package.json`, lockfile, source code หรือ scaffold ของโปรเจกต์จริง** — Phase 1 จะเริ่มในงานถัดไป.
