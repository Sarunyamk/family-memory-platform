# ADR-0046 — v1 final freeze, fast-track defaults และการผ่าน Phase 0 gate

วันที่: 2026-12-23
สถานะ: accepted (fast-track ตามคำสั่งผู้ใช้ 2026-12-23 “ทำออกมาให้ไวที่สุดตาม requirement”)
เกี่ยวข้อง: [ADR-0035](0035-tech-stack-libraries-conventions-and-scaffold.md), [ADR-0036–0045](0036-cancelled-capsule-after-family-deletion.md), [phase0-exit-checklist](../../.scratch/product-docs/phase0-exit-checklist.md), [api-freeze-checklist](../../.scratch/product-docs/api-freeze-checklist.md), [proof-evidence-log](../proof-evidence-log.md)

## บริบท

- ข้อกำหนดผลิตภัณฑ์และ sign-off หลักครบแล้ว: D1 A1-editable, D2 unified privacy + defaults, D3 Tier 1+2 + Tier 3 deny เฉพาะ, D4-A, RF-01–10, D5a–e, Theme A — [ADR-0036–0040](0036-cancelled-capsule-after-family-deletion.md), [api-signoff-sheet](../../.scratch/product-docs/api-signoff-sheet.md).
- stack/library/coding conventions/scaffold ตกลงแล้ว — [ADR-0035](0035-tech-stack-libraries-conventions-and-scaffold.md); SLA/สื่อ/ops/backup เพิ่มเติม — [ADR-0041–0045](0045-backup-policy-media-one-plus-one-db-two-weekly.md).
- หลักฐาน Phase 0: EV-001–EV-021 ใน [proof-evidence-log](../proof-evidence-log.md) — Windows install/audit/license; Better Auth + Prisma 7 + Neon, invite/recovery/dual-session/shared rate-limit/Origin guard; R2 smoke + media 1+1 + encrypted dump/manifest upload + deletion-ledger filter; Sharp/HEIC/FFmpeg 6.1.1; DO/WebSocket room contract 69 checks + 10 editors/5 viewers/200 objects; Next 16.5.3 build + Playwright/Chromium + axe.
- ผู้ใช้ยืนยัน 2026-12-23 ให้ทำออกมาให้เร็วที่สุดตาม requirement และมอบให้ agent ใช้ค่าเริ่มต้นที่ปลอดภัย/เร็วที่สุดแทนการถามตัวเลือกเชิงลึก; ADR นี้จึง freeze ส่วนที่เหลือและตัดสิน Phase 0 gate โดยไม่ลด safeguard/ไม่ใช้ paid service.

## 1. Final freeze — contract, schema และ mechanism

ถือเอกสารต่อไปนี้เป็น **v1 frozen specification** ณ วันที่ 2026-12-23 (ชื่อไฟล์คงคำว่า draft ไว้เพื่อไม่ให้ลิงก์เดิมเสีย; ข้อความ “ร่าง/ข้อเสนอ/ยังไม่ freeze” ภายในเป็นประวัติก่อน ADR นี้):

| ด้าน | เอกสารที่ freeze | สาระสำคัญ |
| --- | --- | --- |
| Wire/field/enum/route/error | [api-enums-fields-draft.md](../api-enums-fields-draft.md), [api-field-conventions.md](../api-field-conventions.md), [api-routing-conventions.md](../api-routing-conventions.md), [api-cross-cutting-contract.md](../api-cross-cutting-contract.md), [api-action-contract.md](../api-action-contract.md), [api-action-contract-modules.md](../api-action-contract-modules.md), [api-action-map.md](../api-action-map.md), [api-route-freeze-inventory.md](../api-route-freeze-inventory.md), [api-parameter-register.md](../api-parameter-register.md) §7 | UUIDv4 IDs; timestamptz(3); Instant RFC3339 UTC; ปี พ.ศ. บน wire (D5c); enum lowercase snake_case; error `UPPER_SNAKE`; `Idempotency-Key` header เท่านั้น; K1 24 ชม./K2 7 วัน/lease 60 วินาที; paging default 20/max 100; JSON 64 KiB/1 MiB/header 16 KiB; media URL default 60 วินาที/no-store (ไม่เกิน 5 นาที); export download `POST` + auth/audit ทุกครั้ง; ไม่ใช้ ETag/If-Match; unknown route 404 generic, wrong method 405 `METHOD_NOT_ALLOWED`; version `/api` → `/api/v2`; NFC substring search + deterministic tie-breaker |
| Auth/session/security | [authentication.md](../authentication.md), ADR-0009/0044, cross-cutting §2 | Better Auth 1.7.31 + Prisma 7.10.1 + Neon; email placeholder ภายใน `@local.invalid` (ADR-0044) ไม่ส่ง/ไม่แสดง; ปิด public sign-up/email flows; invite/activation/recovery tables ของเราเอง (token/code/recovery codes เก็บ hash); session จำเครื่อง 30 วัน + idle 14 วัน / ไม่จำ 12 ชม. + idle 1 ชม.; revoke/change-password ตัด session ทันที; reauth window 10 นาที; cookie `or_session` บน HTTP dev และ `__Secure-or_session` บน HTTPS prod (HttpOnly/Secure/SameSite=Lax); CSRF `X-CSRF-Token` + ตรวจ Origin ทุก mutation รวม login/invite/recovery; auth rate-limit storage = shared DB (`auth_rate_limit`) |
| Capability/audit/privacy | [api-capability-contract.md](../api-capability-contract.md), [api-audit-events-draft.md](../api-audit-events-draft.md), [api-privacy-request-flow.md](../api-privacy-request-flow.md) | capability override 7 รายการตาม D4-A; audit Tier 1+2 + Tier 3 เฉพาะ `export_deny`/`blind_restore_denied`; privacy request unified flow + SLA 7 วันตามปฏิทิน (ADR-0037/0041); ไม่มี break-glass |
| Data model | [architecture-data-model-draft.md](../architecture-data-model-draft.md) §5.1 S1–S11 | logical tables/fields/invariants S1–S11 frozen; physical Prisma schema/index names ขัดเกลาได้ใน Phase 2 โดยไม่เปลี่ยน invariant/wire contract และต้องมี migration review |
| Realtime | [board-realtime-contract-draft.md](../board-realtime-contract-draft.md) | Cloudflare Durable Objects + WebSocket; committed state อยู่ใน Neon, DO เก็บ event buffer bounded; event envelope `{boardId, sequence, boardRevision, eventType, emittedAt, payload}`; cursor epoch+sequence; buffer 500 events หรือ 10 นาที; active edit 1 คน/object, lease 30 วินาที/renew 10 วินาที, stale/revoked ปฏิเสธ; commandId UUID + result K1 24 ชม.; presence 10 updates/วินาที/connection ไม่เก็บ draft/unsaved; auth recheck อย่างน้อย 30 วินาที; cursor เก่า → 409 `SNAPSHOT_EXPIRED` |
| Media/storage/export | [api-access-export-contract.md](../api-access-export-contract.md), [api-reference-cleanup-contract.md](../api-reference-cleanup-contract.md), [api-capsule-restore-mechanism.md](../api-capsule-restore-mechanism.md), [tech-stack.md](../tech-stack.md) | R2 private bucket; upload ตรงเข้า R2 ด้วย short-lived presigned authorization (≤15 นาที) แล้ว complete ตรวจไฟล์จริง; media/preview/thumbnail URL เป็น presigned GET default 60 วินาที/ไม่เกิน 300 วินาที + `Cache-Control: private, no-store`; export download เป็น server-mediated `POST` ตรวจสิทธิ์/audit/stream ทุกครั้ง ไม่มี static bearer 7 วัน; artifact 7 วัน/1 active export ต่อ User (รวม tree PDF); deletion ledger append-only + restore filter (EV-020); FFmpeg v1 = `ffmpeg-static@5.3.0` (6.1.1, GPLv3) + `@ffprobe-installer/ffprobe@2.1.2` สำหรับ private family server (ไม่แจกจ่าย binary/แอปสาธารณะ; ทบทวนก่อน public); HEIC ผ่าน `heic-convert@2.1.0` |
| RF-11 preserved Capsule | [api-capsule-restore-mechanism.md](../api-capsule-restore-mechanism.md) §2.1, [api-route-freeze-inventory.md](../api-route-freeze-inventory.md) | **Freeze RF-11:** actor-scoped `/api/me/capsules` (list), `GET/PATCH/DELETE /api/me/capsules/{capsuleId}`, `POST .../cancel`, `GET .../preview`, `GET .../content`, `POST .../opened` + `/api/me/capsule-notifications` เดิม; ใช้กับ preserved capsule (`familyDeletedAt != null`) เท่านั้น; ไม่มี route upload/เพิ่มสื่อใหม่ v1 (ADR-0042); owner edit ได้เฉพาะข้อความ/เลือก-ลบ-เรียง `mediaIds` เดิมที่ยังมีสิทธิ์; ไม่ re-seal/เพิ่มผู้รับ/ฟื้น Family; quota: นับ Capsule เดิมจน owner ลบ (ไม่กระทบโควตาของ Family อื่น), bytes คงเป็น preserved-storage จนลบ/purge; SA platform เห็น metadata/audit ตาม ADR-0028 ไม่มี body/preview/URL |

## 2. Freeze ค่าเชิงปฏิบัติการ (Ops20/QA21 defaults)

### 2.1 Storage และ free-tier guard (OQ-11)

- ใช้ R2 Free 10 GB-month, Vercel Hobby, Neon Free, Cloudflare DO/Workers Free ตาม ADR-0035; ห้ามเปิด paid plan/auto-upgrade.
- **System guard:** primary media รวมทั้งระบบ ≤ **4,500,000,000 bytes** (decimal ตาม D5b) เพื่อให้ primary + backup 1 ชุด ≈ 9 GB เหลือ margin ≥1 GB สำหรับ DB dump/export/temp/drill; ถึง guard → ปฏิเสธ upload ใหม่ด้วย 409 `STORAGE_FULL` (ไม่คืน count) แต่ยังดู/แก้ metadata/ลบของเดิมได้; reconciliation/cleanup คืน bytes หลังลบจริง.
- **Family storage cap:** ค่าเริ่มต้น = system guard; SA platform ตั้ง/ลดต่อ Family ได้ไม่เกิน system guard ผ่าน `PATCH .../storage-cap`; FO ดู/ขอเพิ่มไม่แก้เอง; ไม่มี auto paid upgrade.
- **Alert ภายในระบบผู้ดูแล:** primary media ≥80% (3.6 GB) = warning, ≥95% (4.275 GB) = critical; R2 total ≥80%/≥90% = warning/critical; ถึง 100% = block upload; ตรวจ dashboard ผู้ให้บริการเป็นรอบ (ไม่เพิ่มบริการแจ้งเตือนนอกระบบใน v1).

### 2.2 Backup / restore (OQ-12, ADR-0045)

- media 1+1 (primary + สำเนาสำรอง 1 ชุด), DB weekly **2 snapshots ล่าสุด**, RPO ≤7 วัน, RTO เป้า 24 ชม.; encryption AES-256-GCM; key custody = Project Owner คนเดียว (ADR-0043).
- รอบ backup รายสัปดาห์: วันอาทิตย์ 02:00 `Asia/Bangkok` (cron UTC `0 19 * * 6`) ผ่าน Vercel Schedules + internal job ที่ไม่ public (RF-10); backup ใหม่สำเร็จ + ตรวจ integrity ก่อนลบ snapshot เก่าเมื่อเกิน 2; media backup sync ตามรอบเดียวกัน; ล้มเหลว/ช้า → แจ้งเตือนในระบบผู้ดูแลทันทีและคง snapshot เก่าไว้.
- Restore drill: ก่อน go-live และอย่างน้อยเดือนละครั้งระหว่าง pilot/หลัง migration สำคัญ; ต้องตรวจ DB + media + auth/session + สิทธิ์ + Capsule time gate + deletion ledger filter ตาม EV-017/020 และ RTO ≤24 ชม.; runbook/หลักฐานอยู่ใน Ops20 docs (deferred runtime gate ตาม §5).

### 2.3 QA21 thresholds/CI (freeze)

- Performance: หน้าแรก LCP ≤3s p75 บนมือถือ 4G จำลอง; API metadata p95 ≤800ms (ไม่รวม upload); interaction ≥30fps โดยประมาณ; ผัง 300/1,000 คน 10 รุ่น; Board 200 objects + 10 editors + viewers; Memories 20 scenes.
- A11y: WCAG 2.2 AA, axe อัตโนมัติ + manual checklist, keyboard/focus/screen reader/zoom 200%/reduced motion, touch ≥48px, ข้อความ ≥16px, ไม่มี horizontal overflow ที่ 360/390/768, ไม่ใช้สีอย่างเดียว.
- Browser/device matrix: Chrome Android, Safari iOS, desktop Chrome/Firefox/Safari เท่าที่มีจริง; viewport 360/390/768/1440; touch + keyboard.
- CI gates: Fast (lint/typecheck/unit/schema/contract), Integration (API/DB/auth/media/migration/build), E2E/Realtime/A11y smoke ก่อน merge/nightly, Pre-release (full E2E/security/a11y/perf/backup-restore/migration rollback/go-live checklist), Evidence (ผลรัน + commit/env/artifact/วันที่; ไม่มี secret/ข้อมูลจริง).
- Rate limits: ใช้ตัวเลขใน [api-parameter-register.md](../api-parameter-register.md) §7 เป็น v1 เริ่มต้น (login 5 ผิด/15 นาที/บัญชี + per-IP 30/15 นาที; invite/recovery per-IP 30/15 นาที + 5 wrong/token; reauth 5/15 นาที; mutation 120/min/user; media URL 300/min/user burst 30/10s; upload initiate 20/ชม./user concurrent 3; export 10/ชม./user; realtime commands 30/วินาที/connection burst 60; capsule/OD reads 60/min/user) — ปรับได้หลังวัดจริงโดยไม่ลด safeguard.

### 2.4 Ops defaults

- เขตเวลา SLA/ops/หน้าจอ = `Asia/Bangkok`; privacy SLA 7 วันตามปฏิทิน (ADR-0041).
- แจ้งเตือน v1 = ในระบบผู้ดูแล (admin/ops) + ตรวจตามรอบ; ยังไม่เพิ่ม email/LINE แจ้งเตือนนอกระบบ; หากจะเพิ่ม LINE/email ในอนาคตต้องมี ADR แยก.
- วันเปิดใช้งานจริงยังไม่กำหนด; Project Owner = ผู้ใช้ (ถือบัญชี/กุญแจคนเดียว); เปิดเมื่อผ่าน Phase 0 + Phase 2–6/release gates ที่เกี่ยวข้อง.

## 3. สถานะ OQ หลัง freeze

- **OQ-13 (auth):** ปิดในระดับ Phase 0 — Better Auth 1.7.31 + Prisma 7.10.1 + Neon + ตารางของเราเอง ผ่าน EV-008/014–015; ข้อจำกัดที่พิสูจน์แล้ว: email placeholder `@local.invalid` (ADR-0044), public signup ต้องปิดที่ middleware, shared DB rate-limit, custom Origin guard, dual-session policy tables. HTTP invite/activation/recovery UI flow เต็มรูปแบบเป็น integration test ใน Phase 2/QA ไม่ใช่ blocker ของ scaffold.
- **OQ-11:** ปิดด้วย operational guard §2.1 + หลักฐาน EV-007/010–013/017; billing/usage ตรวจจาก dashboard ผู้ใช้ (MCP ไม่มี billing scope); ถ้าใช้จริงใกล้ guard ให้ cleanup/แจ้งเตือน/ทบทวนก่อนถึง 10 GB.
- **OQ-12:** ปิดด้วย ADR-0045 + EV-010/013/017/020; scheduled job/drill จริงเป็น Phase 2/6 release gate.
- **OQ-02/04/07/08/09:** กลไก/logical contract/route/field frozen ในตาราง §1; runtime/race/audit tests เป็น Phase 2–6/QA gate.

## 4. Phase 0 gate decision

**ผ่าน Phase 0 gate วันที่ 2026-12-23** ภายใต้เงื่อนไขต่อไปนี้:

1. เอกสาร canonical/spec/ADR/checklist sync และ freeze ตาม §1–§3; ความขัดแย้ง/คำถามที่เปลี่ยน schema/สิทธิ์/ขอบเขตไม่มีเหลือ.
2. รอบคุย library/coding conventions/scaffold บันทึกแล้ว (ADR-0035) และผู้ใช้ยืนยันให้เดินหน้าแบบ fast-track.
3. หลักฐานความเป็นไปได้/free-tier/mechanism สำคัญมีแล้ว (EV-001–EV-021) เท่าที่จำเป็นต่อการเริ่ม scaffold; งานที่ต้องรันกับระบบจริงหลังมี implementation ถูกกำหนด owner/เกณฑ์/ช่วงไว้ใน §5 และ [test-plan-draft.md](../test-plan-draft.md) — **ไม่ถือว่าผ่าน release gates เหล่านั้น**.
4. **Phase 1 (Project Setup/scaffold) เริ่มได้ในงานถัดไป**; ADR นี้ไม่สร้างโค้ด/ไม่ได้ commit scaffold เอง.

## 5. Runtime gates ที่ยังต้องผ่านก่อน go-live (ไม่ reopen Phase 0 เว้นแต่ mechanism ใช้ไม่ได้)

| ด้าน | ต้องมีหลักฐานที่ Phase ใด |
| --- | --- |
| Auth HTTP/UI | invite activation + recovery + public signup disabled + cookie `__Secure-or_session` + CSRF/rate limit ครบ (Phase 2 integration/QA) |
| Dependency/build | repo lockfile + audit + Next build บน Vercel/Linux + license notices (Phase 1/2, CI) |
| Media | ไฟล์ iPhone จริง/HEIC ≤20MB/วิดีโอ ≤100MB ≤10นาที, decoded bounds, Vercel 2GB/300s (Phase 2/6 QA) |
| Realtime | DO Hibernation/eviction/quota/usage metrics + Neon/Prisma committed split + real auth/presence tests (Phase 4/6) |
| Backup/restore | scheduled weekly job จริง, media backup sync/ลบ, key custody, alert, restore drill RTO≤24h + deletion ledger/OQ-08 races (Phase 2/6 release gate) |
| Jobs/CI | Vercel Schedules + `waitUntil` จริง, migration/rollback บน Neon, GitHub Actions minutes/gates (Phase 1/2/6) |
| QA/Ops | full test suites/security/a11y/perf/device matrix, staging, monitoring/runbook, go-live checklist (Phase 2–6) |
