# Implementation Task Breakdown — ร่างสำหรับ Phase 0.3

อัปเดต 2026-12-22 — ร่างลำดับงาน implementation; stack/tooling ยืนยันแนวทางแล้ว (ADR-0035: Next.js/TS strict, pnpm, Prisma/Neon, Cloudflare R2/DO, Better Auth, Sharp/FFmpeg, Vitest/Playwright/axe, GitHub Actions) แต่ยังเป็น proposal ให้แตกเป็น tickets จริงหลัง freeze contract/architecture/sign-off และยังไม่มี task ใดเริ่ม. ทุก task ยัง **Planned**; acceptance IDs อ้าง [api-trace-matrix.md](api-trace-matrix.md) และ specs ที่เกี่ยวข้อง.

## 1. หลักการแบ่งงาน

- หนึ่ง task = vertical slice ที่ส่งมอบได้พร้อม tests/acceptance; ระบุ FR/AC/spec → task → test IDs → milestone (P1–P5)
- ทำ Foundation/Tree/Board/Memories ก่อน Should (On This Day/Time Capsule); LINE แยกภายหลัง; Legacy ไม่อยู่ในแผน
- ห้าม proceed task ที่ต้องใช้ decision ที่ยังไม่ freeze (D1–D4, RF-01–10, technical values, OQ-11/12/13) โดยไม่บันทึก assumption/decision ก่อน

## 2. Task list ร่าง (เรียงตาม Phase 1–7)

| ID | Phase/Milestone | งาน | ผลลัพธ์/acceptance ที่ผูก |
| --- | --- | --- | --- |
| IT-001 | Phase 1 / P1 | Project scaffold + toolchain + lint/typecheck/test/build/CI พื้นฐานตาม ADR-0035/coding-conventions (Next.js App Router/TS strict/pnpm/ESLint+Prettier/Tailwind+shadcn Base UI/Vitest+Playwright+axe/GitHub Actions) | clean checkout รัน local/CI ได้; README setup อัปเดต; ยังไม่มี task นี้เริ่ม |
| IT-002 | Phase 1 / P1 | Local/dev env/config template (Neon branch/env validation) + secret handling + migration/seed workflow | `.env.example`/ไม่ commit secret; local dev รันได้; MCP/resource provisioning เมื่อผู้ใช้อนุญาต |
| IT-003 | Phase 2 / P1 | Core schema/migrations/seed: User/Session/Invitation/Family/Group/Membership/CapabilityOverride/CreationGrant | ER/schema review; unique/constraint/invariant tests |
| IT-004 | Phase 2 / P1 | Auth/session local invite/passphrase/recovery codes/reauth/lockout/revocation | API-C-01/03/05/06, PARAM-01/02, FIELD-03, ROUTE-01–03, authentication tests |
| IT-005 | Phase 2 / P1 | Invite flow: SA create User/invite, Owner invite existing username, inspect/redeem/reject/revoke/reissue | PRIV?/API-C-01/03, auth/account tests; generic errors; single-use/attempts |
| IT-006 | Phase 2 / P1 | Family/Group/roles/capability override/creation grant/owner & last-owner/last-SA/Family invariant | CAP-OV-01–14, API-C-02/04/07, PARAM-02/03; audit events |
| IT-007 | Phase 2 / P1 | Audit log core + idempotency record/cleanup + error envelope/requestId/redaction | API-C-05/06/10, FIELD-01–06, JOB-01–04; retention job hook |
| IT-008 | Phase 3 / P2 | Member/Profile/helper/custodian + soft delete/restore + tree relations/sibling/generation/root + Life Book read | TR-01–18, LB-01–20, CAP-RS-07/08, FIELD, CLEAN-10, API-C-* |
| IT-009 | Phase 3 / P2 | Tree read/layout API + performance dataset 300/1,000 members (10 gen) + frontend tree/list/profile | TR acceptance + performance targets (PARAM-07) |
| IT-010 | Phase 2–3 / P1–P2 | Media foundation: upload context, processing pipeline/readiness/limits/formats, variants, access URL — Sharp + FFmpeg/ffprobe + Cloudflare R2 (ADR-0035) | MED-01–50, URL-EXP-01–04, PARAM-04/06, CLEAN-01–03/07/08; พิสูจน์ HEIC/free-tier/license |
| IT-011 | Phase 3 / P2 | Media library/reuse/duplicate-choice/source metadata/hide-unhide/consent hold/reference cleanup | MED, CLEAN-01–08/12, ROUTE-06, RF-01/02 |
| IT-012 | Phase 2–3 / P1–P2 | Quotas/storage accounting/reservation/requests/approve-reject/direct adjust/storage cap | QT-01–26, CLEAN-05/06, API-C-07/08/12, PARAM-03/05/08 |
| IT-013 | Phase 4 / P3 | Board core: create/metadata/theme/sheet/archive/delete + object CRUD/types/transform/lock/layer/reaction | MBT-01–24, MB-01–08, CLEAN, API-C-* |
| IT-014 | Phase 4 / P3 | Realtime (Cloudflare Durable Objects + WebSocket): active edit session, commands/ordering/undo-redo, snapshot/catch-up/reconnect, presence, revoke — พิสูจน์ free-tier/capacity | REALTIME-01–06, MBT-25–29, PARAM-07 |
| IT-015 | Phase 5 / P4 | Memories: draft/scenes/order/audience/category-theme-format, publish/unpublish/archive/delete, Like, self-untag/tag consent | MM-01–18, ST-01–20, LB-11–19, CLEAN, API-C-* |
| IT-016 | Phase 5–6 / P4 | Security/privacy hardening: CSRF/cookies/CORS/rate limits/redirects/header flags, log/audit redaction | API-C-01–03, cross-cutting §2/§4, URL-EXP-09 |
| IT-017 | Phase 5–6 / P4 | Export (User/Family/tree PDF) + download auth/audit + retention/cleanup + deletion ledger hooks | URL-EXP-05–10, RF-03, CLEAN-09/11, PARAM-06 |
| IT-018 | Phase 5–6 / P4 | Privacy request flow (intake/state machine/mapping to existing actions/projection/SLA hooks/audit) | PRIV-01–10, D2 frozen flow, ROUTE-06 |
| IT-019 | Phase 6 / P4 | Ops jobs/observability: cleanup/retention purge/notification derivation/quota alerts/backup/restore drill **after Ops20/D1–D4 decisions** | JOB-01–04, CLEAN-09–12, PARAM-05/08, Ops20 checklist |
| IT-020 | Phase 6 / P4 | E2E/realtime/a11y/performance/security test suites + CI gates + release smoke | QA test plan §4/§5, device matrix, PARAM-07 |
| IT-021 | Phase 6 / P4 | Staging/prod deploy, migration/rollback, monitoring/alerts, backup schedule + restore drill evidence | Ops20 go-live checklist |
| IT-022 | Phase 7 / P5 | On This Day เว็บ (round/day-month/timezone/dismiss/empty/error/cache) | OTD-01–13, ROUTE-06/CFG |
| IT-023 | Phase 7 / P5 | Time Capsule: draft/seal/recipient/openAt/cancel/delete, preview/content/opened, notifications, Family-deleted entitlement | CAP-01–34, CAP-RS-01–06, URL-EXP-04/08, PRIV? |
| IT-024 | Phase 6–7 / P4–P5 | Audit event expansion ตาม D3 + immutable/retention/purge + sign-off evidence | API-C-10, CAP-OV-10, URL-EXP-09, CLEAN-10/11 |
| IT-025 | ทุก phase | Docs sync: schema/API/UX/test/ops updates, ADRs for frozen conventions, release notes | ทุก PR อัปเดต docs/STATUS/tests |

## 3. Trace/FR → task → test (pattern ที่ต้องกรอกต่อ task)

- แต่ละ task ต้องมี: FR/AC/spec link; scenario IDs (จาก trace matrix); dependencies; risk/assumptions; definition of done; owner; estimated size (หลังประเมิน)
- ตัวอย่าง mapping: IT-014 → REALTIME-01–06 + MBT-25–29 + `board-realtime-contract-draft.md` + `api-action-contract-modules.md` D
- ตัวอย่าง mapping: IT-010/011 → MED-01–50 + URL-EXP-01–04 + CLEAN + RF-01/02 + `api-parameter-register.md` media rows
- รายละเอียด mapping FR/AC → task → test → milestone อยู่ที่ [fr-ac-task-test-trace-draft.md](fr-ac-task-test-trace-draft.md)
- **ยังไม่ estimate เวลา/คน/ราคา**; stack/tooling เลือกแนวทางแล้ว (ADR-0035) แต่ยังไม่มี task ใดเริ่ม และยังต้องปิด Phase 0 exit/sign-off/proof ก่อน IT-001

## 4. ยังเปิดก่อนเริ่ม task

- D1–D4 product/sign-off, RF-01–10 route freeze, tech values/mechanism (D5), Ops/QA proofs (D6), OQ-11/12/13 facts, privacy/audit details
- Architecture/data model (`architecture-data-model-draft.md`) ต้องถูก review/freeze และ UX flows ต้องผ่าน review; stack/conventions/scaffold บันทึกแนวทางแล้ว ([ADR-0035](adr/0035-tech-stack-libraries-conventions-and-scaffold.md), [coding-conventions](coding-conventions.md)) แต่ install/scaffold ต้องรอ Phase 0 gate + sign-off/proof
- **ไม่มี task ใดเริ่มแล้ว; stack/tooling เลือกแนวทางตาม ADR-0035; ไม่ resolve ticket; ไม่เริ่ม code/install.**
