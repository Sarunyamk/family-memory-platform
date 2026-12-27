# Implementation Task Inventory — Our Roots

> **สถานะเอกสาร (2026-12-27):** ไฟล์นี้เดิมชื่อ `implementation-tasks-draft.md` (ร่าง Phase 0.3) — คงชื่อไฟล์ไว้ไม่ให้ลิงก์เดิมเสีย แต่ปรับปรุงเป็น **ทะเบียนงาน implement ปัจจุบัน** แล้ว; รายละเอียดสถานะ/งานค้างล่าสุดอยู่ใน [STATUS](STATUS.md), [PROGRESS](PROGRESS.md), [work-plan](work-plan.md) และ specs ใต้ `.scratch/`

## สถานะสรุป

- **เสร็จ/ใช้งานได้ (มีหลักฐาน commits/tests):** IT-001, IT-002, IT-003, IT-004 (ส่วนหลัก), IT-005 (API/flow), IT-006 (API), IT-007 (API), IT-008, IT-009, IT-010, IT-012 (backend), IT-015 (implementation + UI Slices 1–6D + Slice 2C-3a + targeted closure; ยังไม่ปิด Phase 5 gate), Motion ที่ committed (ADR-0094–0103, 0105–0117) + M2.7 Notice enter/leave micro-motion (ADR-0117, 2026-12-27, committed `a19899f`) + M2.8 Scene player closing card (ADR-0118, 2026-12-27, committed `5a8a2a1`) + M2.9 Memory detail scroll reveal (ADR-0119, 2026-12-27, committed `a9b6fd3`) + M2.10 Seasonal & time-based mascot variants (ADR-0120, 2026-12-27, committed `5327535`) + M2.11 Mascot peek on Memory empty states (ADR-0121, 2026-12-27, committed `1bf0088`) + M3.1 Memory scene fan spread & pull-out photo (ADR-0122, 2026-12-27, committed `53efa35`) + M3.2 Life Book reader page curl & cover closing (ADR-0123, 2026-12-27, committed `fbd6b67`) + M3.3 Living Stories reader ambient & scroll (ADR-0124, 2026-12-27, committed `634bf69`)
- **บางส่วน/ยังไม่ปิด:** IT-011 (Slice 1–2B + 2C-3a Memories duplicate done; 2C consent hold/cleanup/Board/Capsule pending), IT-015 (full suites/device/perf + Motion M2/M3), IT-025 (docs sync ทำต่อเนื่อง)
- **ยังไม่เริ่ม:** IT-013, IT-014, IT-016, IT-017, IT-018, IT-019, IT-020, IT-021, IT-022, IT-023, IT-024 (audit events บางส่วนมีในโมดูลที่ทำแล้ว แต่ expansion/retention/sign-off ยังไม่เริ่ม)
- **งาน UI/ops รายการอื่นที่ไม่อยู่ใน IT-001–IT-025:** ระบุใน [work-plan](work-plan.md) เช่น Foundation management UI, Motion M2–M5, Phase 6/7

## ทะเบียนงาน IT-001–IT-025

| ID | Phase / milestone | งาน | สถานะปัจจุบัน (2026-12-27) | หลักฐาน/อ้างอิง |
| --- | --- | --- | --- | --- |
| IT-001 | Phase 1 / P1 | Project scaffold + toolchain + lint/typecheck/test/build/CI | ✅ เสร็จ (local + CI) | commit `792ec65`; CI ผ่าน |
| IT-002 | Phase 1 / P1 | Local/dev env/config template + secret handling + migration/seed workflow | ✅ เสร็จส่วนหลัก; production/proof env ยังไม่ตั้ง | `.env.example`, `src/server/env.ts`, `prisma.config.ts`; Phase 6 ต่อ |
| IT-003 | Phase 2 / P1 | Core schema/migrations/seed (Better Auth, Invitation, Family/Group/Membership, CapabilityOverride, CreationGrant, Audit, Idempotency, DeletionLedger) | ✅ เสร็จ | migration `20261223000000_init_core`; integration invariants |
| IT-004 | Phase 2 / P1 | Auth/session local invite/passphrase/recovery codes/reauth/lockout/revocation | ✅ ส่วนหลักเสร็จ (login/session/dual policy/rate limit/recovery core); recovery redeem endpoint/UI + account session UI ยังไม่ทำ | commit `47d3c8f`; ADR-0009/0044/0058; ENV/ADR-0058 |
| IT-005 | Phase 2 / P1 | Invite flow: SA create/invite, Owner invite existing username, inspect/redeem/reject/revoke/reissue | ✅ API/flow เสร็จ; admin/owner management UI ยังไม่ทำ | commit `708e593`; routes `/api/auth/invitations/*`, `/api/admin/users/*`, `/api/families/*/invitations/*` |
| IT-006 | Phase 2 / P1 | Family/Group/roles/capability override/creation grants/owner/last-owner/last-SA/Family invariant | ✅ API/schema เสร็จ; management UI ยังไม่ทำ | commits `711810c`…`87c4696`; ADR-0004–0013 |
| IT-007 | Phase 2 / P1 | Audit log core + idempotency + error envelope/requestId/redaction | ✅ core/API เสร็จ; audit viewer UI + expansion/retention job ยังไม่ทำ | commits `31992bb`…`0e015c3`; ต่อ IT-024/IT-016 |
| IT-008 | Phase 3 / P2 | Member/Profile/helper/custodian/relationships/sibling/generation/tree root/Life Book read | ✅ committed + Member Management UI ต่อเนื่อง; purge 30 วันรอ scheduler | commits `297d61f`…`f3e75b5` + ADR-0066–0073 |
| IT-009 | Phase 3 / P2 | Tree read/layout API + dataset 300/1,000 (10 gen) + frontend tree/list/profile | ✅ API/UI/real tree/group/fold/temp view + motion M1.1–M1.7 (M1.7 `ca9483b`); performance/device proof ยังเปิด | commits `eea8862`…`d6dd46d`; ADR-0051; UI commits `662f89f`/`c8668f9`/`417b5fd`; Motion ADR-0059/0060/0061/0099/0101/0103/0105/0106/0107/0108/0109/0110 |
| IT-010 | Phase 2–3 / P1–P2 | Media foundation: pipeline/readiness/formats/variants/access URL/R2 | ✅ foundation + real R2 upload/CORS proof; device HEIC/iPhone/Android proof ยังเปิด | commits `c801135`…`d6c9ff9`; ADR-0048/0065; evidence log |
| IT-011 | Phase 3 / P2 | Media library/reuse/duplicate-choice/source metadata/hide-unhide/consent hold/reference cleanup | 🔄 **Partial** — Slice 1, 2A, 2B + **2C-3a Memories duplicate (ADR-0104)** + real R2/CORS proof done; **2C consent-hold workflow/UI, reference cleanup/orphan bytes, duplicate/audience Board/Capsule pending** | ADR-0062/0063/0064/0065/0104; `.scratch/it-011/spec.md` |
| IT-012 | Phase 2–3 / P1–P2 | Quotas/storage accounting/reservation/requests/approve-reject/direct adjust/storage cap | ✅ backend/schema เสร็จ; quota/storage UI + cleanup/reconcile/scheduler pending | commits `2102bae`…`3f031f4`; ADR-0049; ต่อ IT-011 2C-2/IT-019 |
| IT-013 | Phase 4 / P3 | Board core: create/metadata/theme/sheet/archive/delete + object CRUD/types/transform/lock/layer/reaction | ⏳ ยังไม่เริ่ม (รอหลัง Memories + Motion) | [boards](boards.md), [api-action-contract-modules](api-action-contract-modules.md) กลุ่ม D |
| IT-014 | Phase 4 / P3 | Realtime (Cloudflare DO + WebSocket): edit session, commands/undo-redo, snapshot/catch-up/reconnect, presence, revoke, capacity proof | ⏳ ยังไม่เริ่ม | [board-realtime-contract-draft](board-realtime-contract-draft.md), MBT-25–29/REALTIME-01–06; proof EV-016/018 เป็น baseline |
| IT-015 | Phase 5 / P4 | Memories: draft/scenes/order/audience/category/theme/format, publish/unpublish/archive/delete, Like, self-untag/consent, UI | 🔄 **Implementation/UI Slices 1–6D + 2C-3a duplicate + targeted closure smokes ผ่าน; ยังไม่ปิด Phase 5** — full e2e/integration/axe/device/perf, video upload/player, persistent real-R2 upload_new, Motion M2/M3 | ADR-0074–0093, ADR-0104; `.scratch/it-015/spec.md`; ติดตามใน [work-plan](work-plan.md) |
| IT-016 | Phase 5–6 / P4 | Security/privacy hardening: CSRF/cookies/CORS/rate limits/redirects/headers, log/audit redaction | ⏳ ยังไม่เริ่ม | [api-cross-cutting-contract](api-cross-cutting-contract.md) §2/§4; [work-plan](work-plan.md) |
| IT-017 | Phase 5–6 / P4 | Export (User/Family/tree PDF) + download auth/audit + retention/cleanup + deletion ledger hooks | ⏳ ยังไม่เริ่ม | URL-EXP-05–10/RF-03/CLEAN-09/11; [work-plan](work-plan.md) |
| IT-018 | Phase 5–6 / P4 | Privacy request flow (intake/state machine/mapping/SLA/audit/UI) | ⏳ ยังไม่เริ่ม | [api-privacy-request-flow](api-privacy-request-flow.md), ADR-0037/0041 |
| IT-019 | Phase 6 / P4 | Ops jobs/observability: cleanup/retention purge/notification derivation/quota alerts/backup/restore drill | ⏳ ยังไม่เริ่ม (รอ Ops20/D1–D4 decisions) | [ops-go-live-draft](ops-go-live-draft.md), JOB-01–04/CLEAN-09–12 |
| IT-020 | Phase 6 / P4 | E2E/realtime/a11y/performance/security test suites + CI gates + release smoke | ⏳ ยังไม่เริ่ม (targeted tests บางส่วนมีในโมดูล) | [test-plan-draft](test-plan-draft.md), QA21 |
| IT-021 | Phase 6 / P4 | Staging/prod deploy, migration/rollback, monitoring/alerts, backup schedule + restore drill | ⏳ ยังไม่เริ่ม | Ops20 go-live checklist; production/proof migrations ยังไม่ deploy |
| IT-022 | Phase 7 / P5 | On This Day เว็บ (round/day-month/timezone/dismiss/empty/error/cache) | ⏳ ยังไม่เริ่ม | [on-this-day](on-this-day.md), OTD-01–13 |
| IT-023 | Phase 7 / P5 | Time Capsule: draft/seal/recipient/openAt/cancel/delete, preview/content/opened, notifications, Family-deleted entitlement | ⏳ ยังไม่เริ่ม | [time-capsule](time-capsule.md), CAP-01–34, RF-11 mechanism draft |
| IT-024 | Phase 6–7 / P4–P5 | Audit event expansion ตาม D3 + immutable/retention/purge + sign-off evidence | ⏳ ยังไม่เริ่ม (audit events บางส่วนมีในโค้ดที่ทำแล้ว) | [api-audit-events-draft](api-audit-events-draft.md), ADR-0038 |
| IT-025 | ทุก phase | Docs sync: schema/API/UX/test/ops updates, ADRs, release notes | 🔄 ทำต่อเนื่อง; รอบล่าสุด Motion M3.3 + M3.2 closure docs (ADR-0123/0124) | [work-plan](work-plan.md) |

## งานนอกทะเบียน IT ที่ยังต้องปิด (ติดตามใน work-plan)

- **Foundation management UI:** account/session/change-passphrase/recovery-code redeem, admin/SA accounts & invitations, family switcher/settings, groups/roles/capability overrides, quota/storage request & approval, audit viewer
- **Motion backlog §15:** M3.4, M4 (พร้อม IT-013/014), M5 — รายละเอียด [motion-requirements](motion-requirements.md) §15.10–§15.11; M1–M2 ครบแล้ว; M3.1 committed `53efa35`; M3.2 committed `fbd6b67`; M3.3 committed `634bf69` (ADR-0124; M2.11 committed `1bf0088`; M2.10 committed `5327535`; M2.9 committed `a9b6fd3`; M2.8 committed `5a8a2a1`)
- **Phase 6 proofs:** production/proof migration deploy, HEIC/iPhone/Android/device proof, free-tier/GB capacity, backup/restore drill, full security/a11y/perf/device evidence
