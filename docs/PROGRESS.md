# Progress Checklist — Our Roots

อัปเดต: 2026-12-24 — Checklist กลางสำหรับดูความคืบหน้าและงานถัดไป; รายละเอียดสถานะ/ประวัติอยู่ใน [STATUS.md](STATUS.md), งาน implement ใน [implementation-tasks-draft.md](implementation-tasks-draft.md)

## สถานะตอนนี้ (ณ 2026-12-24)

- **Phase ปัจจุบัน:** Phase 2 — Foundation (กำลังทำ)
- **งานที่ทำล่าสุด:** IT-007 Audit log core + idempotency K1/K2 + error envelope/auth envelope + redaction (services+routes+unit/integration tests) — ทดสอบผ่านใน working tree **รอผู้ใช้ตรวจ/อนุมัติก่อน commit**; IT-006 commit/push แยก 7 topic แล้ว (`711810c`…`87c4696`) และ GitHub Actions run `51310219019` ผ่าน
- **งานถัดไป:** IT-010 — Media foundation (upload context, readiness/limits/formats, variants, access URL — Sharp + FFmpeg/ffprobe + R2)
- **สิ่งที่รอผู้ใช้ตรวจ/อนุมัติก่อน commit:** IT-007 + เอกสารประกอบ (ดูหัวข้อ “รอตรวจ/รออนุมัติ” ด้านล่าง) — ยังไม่ commit

## Checklist ภาพรวม Phase

- [x] **Phase 0 — Grill & Documentation:** ผ่าน gate 2026-12-23 — [ADR-0046](adr/0046-v1-freeze-and-phase0-gate.md), EV-001–EV-021 ใน [proof-evidence-log.md](proof-evidence-log.md)
- [x] **Phase 1 — Project Setup:** scaffold/Next.js/TypeScript/Tailwind/Vitest/Playwright/CI/env — commit `792ec65`; GitHub Actions CI ผ่านจริงหลังแก้ allowBuilds (run `51298394094`); ยังไม่ deploy Vercel
- [ ] **Phase 2 — Foundation:** กำลังทำ (IT-003/IT-004/IT-005/IT-006 + CI fix commit แล้ว; IT-007 เสร็จใน working tree รอตรวจ/commit; IT-010 ถัดไป; ดู checklist ด้านล่าง)
- [ ] **Phase 3 — Family Tree & Life Book:** ยังไม่เริ่ม (IT-008, IT-009, IT-011, IT-012 ส่วนที่เหลือ)
- [ ] **Phase 4 — Memory Boards & Realtime:** ยังไม่เริ่ม (IT-013, IT-014)
- [ ] **Phase 5 — Memories:** ยังไม่เริ่ม (IT-015, IT-016, IT-017, IT-018 บางส่วน)
- [ ] **Phase 6 — MVP Release Readiness:** ยังไม่เริ่ม (IT-019, IT-020, IT-021, IT-024; runtime gates ตาม ADR-0046 §5)
- [ ] **Phase 7 — Should Features:** ยังไม่เริ่ม (IT-022 On This Day เว็บ, IT-023 Time Capsule; LINE ยังไม่ทำ)

## Checklist Phase 2 — Foundation (ละเอียด)

- [x] **IT-001 / Phase 1:** Project scaffold + toolchain + lint/typecheck/test/build/CI + `.env.example` — commit `792ec65`
- [x] **IT-002 (config/env ส่วนหลัก):** `.env.example` placeholder, `src/server/env.ts` Zod validation (lazy, ไม่ echo secret), `prisma.config.ts` อ่าน `.env.local`→`.env`, migration/seed workflow — commit `2d8564d` + `98212ee`; ยังไม่มี staging/production env provisioning
- [x] **IT-003:** Core schema/migrations/seed — Better Auth tables + RecoveryCode/Invitation/SessionPolicy + Family/Group/Membership/GroupMembership/CapabilityOverride/CreationGrant + AuditEvent/IdempotencyRecord/DeletionLedger; check constraints + append-only triggers; migrate/seed + integration invariants 3/3 บน dev DB แยก `foundation_dev` — commit `2d8564d`
- [x] **Design direction (2026-12-23):** ผู้ใช้ยืนยัน **อาตี๋ v2** (chibi หัวโต แว่นทองกลม โทนอุ่น ลูกครึ่งจีน–ไทยแบบนุ่ม ๆ ไม่มีไทยจ๋า/ไม่ลอกลิขสิทธิ์) + ธีมบอร์ด v2 **layered paper-cut** 3 แบบมีลวดลาย/ภาพประกอบ (`good_memories`, `good_days`, `travel`) + motion/scroll storytelling + activity animation (อาตี๋ถือบอร์ดมาวาง) + optional SFX ค่าเริ่มต้นปิด — [ADR-0047](adr/0047-mascot-and-motion-design.md), [mascot-design-and-motion.md](mascot-design-and-motion.md), [ภาพตัวการ์ตูน](design/attee-mascot-concept.html), [ภาพธีมบอร์ด v2](design/board-themes-concept.html)
- [x] **IT-004:** Auth/session — Better Auth 1.7.31 + Prisma/Neon adapter, `/api/auth/[...all]`, public signup disabled (404), Origin/Referer guard ทุก unsafe method, shared DB rate-limit (`auth_rate_limit`), dual session policy (`auth_session_policy`; 30d/14d remembered, 12h/1h non-remembered + idle/absolute enforcement), recovery codes hash-only/single-use/revoke batch; unit tests 11 passed, integration schema/auth/recovery 10/10 passed (dev DB `foundation_dev`) — commit `47d3c8f`
- [x] **IT-005:** Invite flow — routes `/api/auth/invitations/{inspect,redeem}`, `/api/admin/users`, `/api/admin/users/{userId}/invitations`, `/api/admin/invitations/{id}/{revoke,reissue}`, `/api/families/{familyId}/invitations`, `.../{id}/{revoke,reissue}`; SA pending User + invite, Owner exact username, generic errors, hash-only token + HMAC activation code, 5 attempts auto-revoke, 24h expiry, decline, atomic single-use consume+Account+Membership+AuditEvent, reauth freshness (session.createdAt), per-IP public bucket, `{ok,data,error,requestId}` envelope; unit tests 24 passed incl. passphrase/schemas/secrets; integration invitations 7/7 passed (17/17 full integration incl. auth/recovery/schema on `foundation_dev`); build/e2e/audit ผ่าน — commit `708e593`; ยังไม่มี UI และ Member linkage รอ IT-008
- [x] **IT-006:** Family/Group/roles/capability override/creation grants/owner & last-SA/Family invariant — capability catalog 7 รายการ + effective evaluation/inheritance/deny precedence; Family creation ฟรีครั้งแรก/ครั้งต่อไปใช้ grant single-use atomic + settings/context; membership roles + owner add/remove + last-owner/last-Family invariant/self-removal guard + override cleanup on membership removal; groups CRUD + memberships + single group_owner transfer/leave guard; capability override PUT/DELETE/GET catalog/scope/authority/FO target guard/cursor + audit/revisions; creation grants issue/list/revoke/use + usedByFamilyId audit; admin status/platform-role + session revoke + last active SA guard (fresh actor re-check + advisory lock) + reactivation Family invariant; unit 35 passed; it006 integration 5/5 passed; full integration 22/22 passed (515.54s บน `foundation_dev`); `format:check`/build/e2e/audit ผ่าน — commits `711810c`, `0e3d505`, `383df79`, `c9897c6`, `00955ef`, `e99c03f`, `87c4696`; ยังไม่มี UI, Member model, realtime disconnect, list memberships/groups/own grants ยังไม่มี cursor paging
- [x] **IT-007 (เสร็จใน working tree — รอตรวจ/commit):** Audit log core + idempotency record/cleanup + error envelope/requestId/redaction — signed scope-bound cursor (`time-id-cursor` HMAC) ใช้ทั้ง overrides/audit; `redactAuditChangeSummary` recursive redaction ทั้ง write/read ของ audit `changeSummary`; `readAuditEvents` + `GET /api/families/{familyId}/audit` (FO/SA) + `GET /api/admin/audit` (SA) filter action/from/to/familyId + cursor + no-store; idempotency engine `Idempotency-Key` K1/K2 (header pattern ≥22 chars, actor/action/target/payload hash, replay result, reuse 409, in-progress/lease 409 + Retry-After, expired takeover, validation releases key, cleanup function) ผูกครบทุก K2 mutation ของ IT-005/IT-006 + K1 optional (family settings/group create/update) + secret invite replay redacts token/code; Better Auth error responses normalized เป็น `{ok:false,error:{code,message,...},requestId}` (401→INVALID_CREDENTIALS, 429 Retry-After ฯลฯ); unit 40 passed + it007 integration 3/3 passed (140.36s) + full integration 25/25 passed (542.01s บน `foundation_dev`); `format:check`/build/e2e/audit ผ่าน; **ข้อจำกัด:** auth success payloads ยังเป็น Better Auth native (เฉพาะ error เป็น envelope), idempotency record ไม่มี `requestId` ใน schema (ใช้ requestId ของ request ปัจจุบัน), unknown 5xx หลังค้าง lease ต้อง retry ผ่าน domain guards, cleanup เป็น internal function hook ยังไม่มี scheduler/Ops20 job, audit read ยังไม่มี UI/filter เพิ่มเติม
- [ ] **IT-010 (ถัดไป):** Media foundation — upload context, readiness/limits/formats, variants, access URL (Sharp + FFmpeg/ffprobe + R2)
- [ ] **IT-012:** Quotas/storage accounting/reservation/requests/approve-reject/direct adjust/storage cap
- งาน Phase 2 อื่น ๆ ที่เกี่ยวข้อง: ดู [implementation-tasks-draft.md](implementation-tasks-draft.md) IT-004–IT-012

## รอตรวจ/รออนุมัติ (ต้องรอผู้ใช้ก่อน commit/push)

- [ ] IT-007 audit/idempotency/envelope/redaction (2026-12-24): `src/domain/constants/{api-errors,idempotency}.ts`, `src/domain/schemas/audit-query.ts`, `src/server/http/{api-errors,time-id-cursor}.ts`, `src/server/auth/{auth-error-envelope,origin-guard,handler,invitation-idempotency-result}.ts`, `src/server/audit/{redact-audit-summary,read-audit-events,write-audit-event}.ts` + tests, `src/server/idempotency/{canonical-json,idempotency-hash,idempotency-key,execute-idempotent-mutation}.ts` + tests, routes `src/app/api/{families,admin,me}/**` + auth error envelope, updated integration helpers/tests, docs (`README.md`, `docs/STATUS.md`, `docs/PROGRESS.md`, `docs/shared-code-registry.md`) — รอตรวจ/อนุมัติก่อน commit
- [ ] Vercel deploy / Cloudflare R2 / production-staging DB provisioning (Phase 2/6 runtime gates)

## กติกาการอัปเดต checklist นี้

- ทุกครั้งที่ทำงานเสร็จ **ก่อนส่งให้ผู้ใช้ตรวจ** ต้องอัปเดต:
  1. ติ๊กงานที่เสร็จในไฟล์นี้ + ใส่หลักฐาน (commit/file/test/ผลรัน); งานที่ยังไม่มีหลักฐานคง `[ ]`
  2. อัปเดตหัวข้อ “สถานะตอนนี้” (งานล่าสุด/งานถัดไป/สิ่งที่รอตรวจ)
  3. อัปเดตเอกสารที่เกี่ยวข้อง (STATUS, ADR/spec/README/ticket/registry ถ้ามีผลกระทบ)
  4. ระบุสิ่งที่ยังไม่ได้ทดสอบ/ข้อจำกัดอย่างตรงไปตรงมา
- **ห้ามติ๊กผ่าน** งานที่ยังไม่ได้รัน/ยังไม่มีหลักฐาน; runtime gates ตาม ADR-0046 §5 ต้องคงสถานะเปิดจนกว่าจะผ่านจริง
- Checklist นี้เป็นสรุปภาพรวม; รายละเอียดเชิงเทคนิคอยู่ใน [STATUS.md](STATUS.md), [proof-evidence-log.md](proof-evidence-log.md) และ ADRs
