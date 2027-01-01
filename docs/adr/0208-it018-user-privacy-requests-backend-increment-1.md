# ADR-0208 — IT-018 increment 1: User self-service privacy request backend (intake/list/detail/withdraw)

วันที่: 2027-01-01
สถานะ: implemented + verified + committed 2027-01-01 (code `bfac457`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0037](0037-privacy-consent-request-flow.md), [ADR-0041](0041-privacy-sla-calendar-days.md), [api-privacy-request-flow.md](../api-privacy-request-flow.md), [work-plan.md](../work-plan.md)

## บริบท / ขอบเขต

- เริ่ม IT-018 privacy request flow ตาม v1 frozen baseline (ADR-0037/0041, RF-09 routes, D2b defaults) เป็น **increment 1 backend slice** เฉพาะคำขอของผู้ใช้เอง: `POST/GET /api/me/privacy-requests`, `GET /api/me/privacy-requests/{requestId}`, `POST /api/me/privacy-requests/{requestId}/withdraw`
- เป้าหมาย:บันทึกคำขอ + state machine เบื้องต้น (`received → withdrawn`) + SLA 7 วันตามปฏิทิน (168 ชม.) + duplicate open 409 + audit + ownership isolation + K1/K2 idempotency — **ยังไม่ทำ side effect อัตโนมัติ/ไม่ bypass module actions**
- **ไม่อยู่ในรอบนี้:** family/admin intake (`/api/families/{familyId}/privacy-requests`, `/api/admin/privacy-requests`), transitions `triage/await-requester/start/resolve/reject`, UI, action mapping/side effects (export/delete/hide/consent hold), SLA pause/resume, retention/redaction/purge, list pagination, dedicated rate-limit bucket; production/proof migration deploy

## การตัดสินใจ / Implementation

1. **Schema/migration (`prisma/schema.prisma` + `prisma/migrations/20270101020000_it018_privacy_requests/migration.sql`):**
   - Enums `PrivacyRequestType` (`access_export/correction/deletion/hide/consent_withdraw/other`), `PrivacyRequestRequesterKind` (`user/member_without_user/contact`), `PrivacyRequestChannel` (`in_app_user/in_app_family/email/contact`), `PrivacyRequestState` (`received/triage/awaiting_requester/in_progress/resolved/rejected/withdrawn`)
   - Model `PrivacyRequest` ตาม §3 + internal fields: `openKey @unique` (duplicate open), `slaPausedAt`, `slaPauseUsed`, `requestRevision`, relations `requester`/`submittedBy`/`subjectMember`/`family` (optional, onDelete SetNull), indexes (`requesterUserId,createdAt`, `familyId,state`, `subjectMemberId`, `state,slaTargetAt`), check `requestRevision >= 1` and `openKey` consistency with open/closed states
   - Migration apply dev DB `foundation_dev` ผ่าน `prisma db execute --file ...` (production/proof pending); ไม่มี dependency/Worker change
2. **Constants/schemas:** `src/domain/constants/privacy.ts` (states/types/channels/requester kinds, open/closed states, `PRIVACY_REQUEST_SLA_HOURS=168`, summary max 1000, targetRefs max 20, resourceType `^[a-z][a-z0-9_]*$` ≤64, resourceId `^[A-Za-z0-9_-]+$` ≤128, audit actions `privacy_request_created`/`privacy_request_transition`); `src/domain/schemas/privacy.ts` strict create/withdraw schemas; error `PRIVACY_REQUEST_OPEN` (409) + helper; idempotency actions `me.privacyRequests.create` (K1 optional) / `me.privacyRequests.withdraw` (K2 required)
3. **Service (`src/server/privacy/privacy-requests.ts`):**
   - `createOwnPrivacyRequest`: requesterKind `user`, channel `in_app_user`, requester/submittedBy = actor, `state=received`, `slaTargetAt = created + 168h`, `openKey = user:{actorId}:{type}:{sorted targets}`; duplicate open → P2002/409 `PRIVACY_REQUEST_OPEN`; audit `privacy_request_created` (`changeSummary` type/state/requestRevision เท่านั้น)
   - `listOwnPrivacyRequests`: เฉพาะของ actor เรียง `createdAt desc, id desc`; `getOwnPrivacyRequest`: ตรวจ UUID + เฉพาะของ actor → อื่น/unowned/ปลอม = 404 generic; requester-safe view **ไม่คืน** `assignedRole`/`openKey`/SLA pause/internal fields
   - `withdrawOwnPrivacyRequest`: transaction; 404 ถ้าไม่ใช่ของตน; revision ไม่ตรง → 409 `REVISION_CONFLICT`; state ปิดแล้ว → 409 `STATE_CONFLICT`; conditional `updateMany` กัน race; ตั้ง `state=withdrawn`, `openKey=null`, `requestRevision+1`; audit `privacy_request_transition` (`fromState/toState/revisions` เท่านั้น)
   - `assertOwnPrivacyRequestAccess` สำหรับ replay authorization ของทั้ง create/withdraw
4. **Routes:** `src/app/api/me/privacy-requests/route.ts` (GET list/POST create K1 optional), `.../[requestId]/route.ts` (GET own detail), `.../[requestId]/withdraw/route.ts` (POST K2 required, origin/CSRF guard, current session per spec §2 ไม่ต้อง reauth); `cache-control: no-store` ผ่าน `apiJsonResponse`; mutation bucket เดิม 120/min/user ครอบ POST อัตโนมัติ

## ไฟล์

- Schema/migration: `prisma/schema.prisma`, `prisma/migrations/20270101020000_it018_privacy_requests/migration.sql`
- Domain: `src/domain/constants/privacy.ts`, `src/domain/schemas/privacy.ts` (+test), `src/domain/constants/api-errors.ts`, `src/domain/constants/idempotency.ts`
- Server/API: `src/server/privacy/privacy-requests.ts` (+ `privacy-requests.test.ts` + `privacy-requests.integration.test.ts`), `src/server/http/api-errors.ts`, `src/app/api/me/privacy-requests/route.ts`, `src/app/api/me/privacy-requests/[requestId]/route.ts`, `src/app/api/me/privacy-requests/[requestId]/withdraw/route.ts`
- Docs: ADR-0208, README/STATUS/PROGRESS/work-plan/shared-code-registry/implementation-tasks-draft

## หลักฐาน

- Checks: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test` **698 passed / 64 skipped** (+7 passed, +1 skipped integration จาก 691/63), `pnpm build` ผ่าน
- Targeted integration `src/server/privacy/privacy-requests.integration.test.ts` **1 passed** (dev DB `foundation_dev`; direct service): create received + SLA +168h + summary trim + audit created, duplicate open 409 `PRIVACY_REQUEST_OPEN`, distinct target allowed, list/get ownership isolation 404, foreign withdraw 404, stale revision 409 `REVISION_CONFLICT`, withdraw → withdrawn/revision 2/openKey null/audit transition, closed withdraw 409 `STATE_CONFLICT`, reopen same target after withdrawn allowed
- API smoke `smoke-privacy-requests-api.mjs` **PASS run1** (production build + dev DB + temp users A/B + session/CSRF):
  - empty list GET 200; create with K1 201 (state received, channel in_app_user, summary trim, targetRefs, SLA 168h, no `assignedRole`/`openKey`/pause fields exposed); audit created 1; DB row/openKey/targetRefs/summary ตรง
  - replay same K1 → 201 same requestId, row/audit ไม่เพิ่ม; duplicate open type+target → 409 `PRIVACY_REQUEST_OPEN`; unknown field → 422 `VALIDATION_FAILED`; create `other` without key → 201 (K1 optional, targetRefs `[]`); own list 2; cross-user list `[]` + detail 404 + withdraw 404
  - withdraw without Idempotency-Key → `IDEMPOTENCY_KEY_REQUIRED`; stale revision → 409 `REVISION_CONFLICT` (state คง received); valid withdraw key+revision 1 → 200 withdrawn/revision 2/DB openKey null/audit transition 1; replay → 200 state เดิม audit ไม่เพิ่ม; closed withdraw → 409 `STATE_CONFLICT`; reopen same target after withdraw → 201 new requestId
  - cleanup: users 0, privacyRequests 0, rateLimit 0 (audit rows append-only remain)

## ข้อจำกัด / ต่อไป

- **ยังไม่มี:** family/admin intake routes, transitions `triage/await_requester/start/resolve/reject` + SLA pause/resume (fields reserved), UI, action mapping/side effects (ไม่ auto export/delete/hide/consent hold), retention/redaction/purge (Ops20), list pagination, dedicated privacy rate-limit bucket
- Withdraw ในรอบนี้ทำได้จากทุก open state (ยังไม่มี irreversible-action flag/guard); `resolvedAt`/`outcome*`/`assignedRole` ยังไม่ถูกใช้; audit action names เป็น v1 candidate ตาม contract; targetRefs/resource id validation + summary max 1000 เป็น implementation assumption (บันทึกใน ADR นี้; field max สุดท้ายยังต้อง freeze กับ API/QA)
- Migration apply เฉพาะ dev DB; production/proof/proof migration deploy + full security/IDOR/race/Ops proofs ยังไม่ทำ; `prisma schema` ไม่ได้ reformat ทั้งไฟล์ (เพิ่มเฉพาะโมเดลใหม่)

