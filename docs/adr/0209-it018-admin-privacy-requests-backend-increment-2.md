# ADR-0209 — IT-018 increment 2: Super Admin privacy request intake + management backend

วันที่: 2027-01-01
สถานะ: implemented + verified + committed 2027-01-01 (code `3fd587b`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0037](0037-privacy-consent-request-flow.md), [ADR-0041](0041-privacy-sla-calendar-days.md), [ADR-0208](0208-it018-user-privacy-requests-backend-increment-1.md), [api-privacy-request-flow.md](../api-privacy-request-flow.md), [work-plan.md](../work-plan.md)

## บริบท / ขอบเขต

- ต่อจาก IT-018 increment 1 (ADR-0208) เป็น **increment 2 backend slice**: Super Admin intake (email/contact) + list/detail + state transitions ตาม RF-09/v1 candidate: `POST/GET /api/admin/privacy-requests`, `GET /api/admin/privacy-requests/{requestId}`, `POST .../{requestId}/triage|await-requester|start|resolve|reject|withdraw`
- ครอบ state machine ฝั่ง SA ตั้งแต่ `received → triage → awaiting_requester → in_progress → resolved | rejected | withdrawn` พร้อม SLA pause ครั้งเดียว/resume shift, audit, revision/state guards, K1/K2 idempotency, staff projection
- **ไม่มี schema/migration/dependency/Worker change** — ใช้ตาราง `privacy_request` + internal fields (`slaPausedAt`/`slaPauseUsed`/`assignedRole`/`openKey`) จาก increment 1
- **ไม่อยู่ในรอบนี้:** family/FO/Editor intake (`/api/families/{familyId}/privacy-requests`), UI, action mapping/side effects (export/delete/hide/consent hold), retention/redaction/purge (Ops20), admin assignedRole selection, irreversible-action guard, production/proof migration deploy

## การตัดสินใจ / Implementation

1. **Constants/schemas (`src/domain/constants/privacy.ts`, `src/domain/schemas/privacy.ts`):**
   - `PRIVACY_REQUEST_INTAKE_CHANNELS = ["email","contact"]`; limits: reason ≤500, outcomeCode 1–64, outcomeSummary ≤1000, outcomeCode/outcomeSummary ใช้กับ resolve/reject; list default 20/max 100; `PRIVACY_REQUEST_DEFAULT_ASSIGNED_ROLE = "platform_super_admin"`
   - strict Zod: `createAdminPrivacyRequestInputSchema` (`type`, `channel` email/contact, `subjectMemberId?`, `familyId?`, `targetRefs?`, `summary?`), `triage/start` (`expectedRequestRevision`), `awaitRequester` (`+ reason` required), `resolve` (`+ outcomeCode` required, `outcomeSummary?`), `reject` (`expectedRequestRevision`, `outcomeCode?`, `outcomeSummary?`, `reason?`; ต้องมี outcomeCode หรือ outcomeSummary อย่างน้อยหนึ่ง), `listAdminPrivacyRequestsQuerySchema` (state/type/requesterKind/familyId/subjectMemberId/limit/cursor)
   - idempotency actions ใหม่: `admin.privacyRequests.create|triage|awaitRequester|start|resolve|reject|withdraw`
2. **Admin intake (`src/server/privacy/privacy-request-admin.ts` `createAdminPrivacyRequest`):**
   - require fresh active SA ใน transaction (`requireFreshPrivacySuperAdmin`); `requesterKind = "contact"`, `requesterUserId = null`, `submittedByUserId = actor.id`, channel ตาม input, state `received`, SLA `+168h`, `requestRevision = 1`
   - `subjectMemberId` ต้องมีจริง (404) + derive `familyId` จาก member; ถ้า `familyId` ส่งมาด้วยและไม่ตรง → 422 `MEMBER_FAMILY_MISMATCH`; ถ้าไม่มี subject แต่มี `familyId` ต้องมี family จริง (404)
   - duplicate open key: ถ้ามี `subjectMemberId` ใช้ `member:<memberId>:<type>:<sorted targets>` ร่วมกับ family/member intake ในอนาคต → P2002 = 409 `PRIVACY_REQUEST_OPEN`; ถ้าไม่มี subject ใช้ `contact:<requestId>` (ไม่มี subject ที่ยืนยันได้จึงไม่ dedupe ผิดคน)
   - audit `privacy_request_created`: `changeSummary` type/requesterKind/channel/state/requestRevision + `familyId` ถ้ามี; ไม่มี summary
3. **Admin read (`listAdminPrivacyRequests`, `getAdminPrivacyRequest`):**
   - SA only (re-read platform role จาก DB); staff projection `toPrivacyRequestStaffView` = requester view + `assignedRole` แต่ไม่คืน `openKey`/`slaPausedAt`/`slaPauseUsed`
   - list filter state/type/requesterKind/familyId/subjectMemberId + signed time-id cursor (`admin-privacy-requests:<filters>`) sort `createdAt desc, id desc`, limit default 20/max 100; invalid/foreign/unknown id = 404 generic; unknown query = 422
4. **Transitions (`applyAdminPrivacyTransition`: transaction + fresh SA + revision check → state check → conditional `updateMany` where state+revision → `requestRevision+1` → audit):**
   - `triage`: `received → triage`; set `assignedRole = platform_super_admin`, `firstResponseAt = now` (ถ้ายังว่าง)
   - `await-requester`: `triage → awaiting_requester`; ต้องมี reason; กัน `slaPauseUsed`/`slaPausedAt` ซ้ำ → 409 `STATE_CONFLICT`; set `slaPausedAt = now`, `slaPauseUsed = true`; reason เก็บใน audit `reason` (ไม่เก็บ summary/body)
   - `start`: `triage | awaiting_requester → in_progress`; ถ้ามาจาก `awaiting_requester` และมี `slaPausedAt` → เลื่อน `slaTargetAt` ตามระยะเวลาที่หยุด (`Math.max(0, now - slaPausedAt)`) แล้ว clear `slaPausedAt` (`slaPauseUsed` คง true); จาก `triage` ตรงไปได้โดยไม่ pause
   - `resolve`: `in_progress → resolved`; ต้องมี `outcomeCode`; set `resolvedAt=now`, `outcomeCode`, `outcomeSummary` (trim/empty→null), `openKey=null`
   - `reject`: `triage | awaiting_requester | in_progress → rejected`; ต้องมี `outcomeCode` หรือ `outcomeSummary`; set outcome fields + `openKey=null`; `resolvedAt` คง null (assumption: resolvedAt เฉพาะ resolved); optional reason เก็บใน audit `reason`
   - `withdraw` (admin): จากทุก open state → `withdrawn`; `openKey=null`; ทำได้เฉพาะ `requesterKind !== "user"` (คำขอ user ต้องให้เจ้าของ withdraw เองผ่าน `/api/me/...`; SA ทำแทน → 403)
   - audit `privacy_request_transition`: `fromState/toState/requestRevisionBefore/After` + `assignedRole`/`outcomeCode`/`slaPausedAt`/`slaTargetAt` ตาม transition; ไม่มี outcomeSummary/summary/body; แนบ `familyId` ของ request
   - stale revision → 409 `REVISION_CONFLICT` ก่อน state conflict; ผิด state → 409 `STATE_CONFLICT`; closed state แก้ไม่ได้
5. **Routes:** `src/app/api/admin/privacy-requests/route.ts` (GET list/POST create K1 optional, fresh session + SA), `.../[requestId]/route.ts` (GET detail), `.../[requestId]/triage|await-requester|start/route.ts` (POST K1 optional), `.../resolve|reject|withdraw/route.ts` (POST K2 required), ทุก mutation ใช้ `guardMutationOrigin` + `requireFreshUserSession` + `assertSuperAdmin`, `no-store` ผ่าน `apiJsonResponse`; mutation bucket เดิม 120/min/user ครอบอัตโนมัติ

## ไฟล์

- Domain: `src/domain/constants/privacy.ts`, `src/domain/schemas/privacy.ts` (+test), `src/domain/constants/idempotency.ts`
- Server: `src/server/privacy/privacy-requests.ts` (export shared openKey/role helpers), `src/server/privacy/privacy-request-admin.ts` (+ `privacy-request-admin.test.ts` + `privacy-request-admin.integration.test.ts`)
- Routes: `src/app/api/admin/privacy-requests/route.ts`, `.../[requestId]/route.ts`, `.../[requestId]/triage/route.ts`, `.../[requestId]/await-requester/route.ts`, `.../[requestId]/start/route.ts`, `.../[requestId]/resolve/route.ts`, `.../[requestId]/reject/route.ts`, `.../[requestId]/withdraw/route.ts`
- Docs: ADR-0209, README/STATUS/PROGRESS/work-plan/shared-code-registry/implementation-tasks-draft
- **ไม่มี:** schema/migration/dependency/Worker change

## หลักฐาน

- Checks: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test` **703 passed / 67 skipped** (+5 passed, +3 skipped integration จาก 698/64), `pnpm build` ผ่าน
- Targeted integration `src/server/privacy/privacy-request-admin.integration.test.ts` **3 passed** (dev DB `foundation_dev`; direct service; existing `privacy-requests.integration.test.ts` 1 passed ด้วย รวม 4 passed):
  - create contact intake (email, member subject → family derive, summary trim, SLA 168h, audit created ไม่มี summary), duplicate member open 409, distinct type allowed, anonymous contact without subject ไม่ dedupe ผิดคน, missing member 404, family mismatch 422, non-SA 403
  - list filter familyId/type/requesterKind + limit/cursor pagination 2 หน้า + state filter ว่าง + detail/get 404/UUID ผิด
  - lifecycle triage (stale revision 409, assign role/firstResponse, triage ซ้ำ 409) → await-requester (pause SLA + audit reason + familyId) → start (SLA target เลื่อน +2h, clear slaPausedAt) → resolve (resolvedAt/outcome/openKey null/audit outcomeCode ไม่มี outcomeSummary; audit transitions 4) → closed transitions 409 → reopen allowed
  - reject จาก received 409, triage→reject summary-only + reason audit, admin withdraw contact สำเร็จ, admin withdraw user request 403, pause-used guard 409, start จาก triage ตรง + reject จาก in_progress
- API smoke `smoke-admin-privacy-requests-api.mjs` **PASS run1** (production build + dev DB + temp SA/user + family/member + session/CSRF):
  - non-SA list/create 403; create with K1 201 staff view (assignedRole null, ไม่มี openKey/pause fields, SLA 168h, audit created 1 ไม่มี summary); replay 201 same id ไม่เพิ่ม row/audit; duplicate member open 409; unknown field 422; memberId ผิดรูปแบบ 422/missing 404/family mismatch 422; anonymous contact 2 ครั้งได้ 2 row; family-scoped create 201
  - list filter familyId 2 rows; limit/cursor 2 หน้า; state=resolved empty; unknown query 422; detail 200/404; non-SA detail 403
  - triage stale 409/valid 200 + assignedRole; triage ซ้ำ 409; await-requester no reason 422; await-requester 200 pause (DB slaPausedAt/slaPauseUsed/audit reason) + replay ไม่เพิ่ม; start 200 resume (DB shift slaTargetAt/slaPausedAt null); resolve no key → `IDEMPOTENCY_KEY_REQUIRED`; resolve 200 resolved rev5/outcome/openKey null/audit transitions 4 + audit ไม่มี outcomeSummary; replay 200 no extra audit; reject closed 409
  - reject: early 409; triage→reject summary-only 200 rejected rev3/openKey null; admin withdraw contact 200 withdrawn rev2/openKey null (missing key rejected); user request: admin withdraw 403 (state คง received), SA triage ได้, admin withdraw อีกครั้งยัง 403; cleanup users 0/families 0/privacyRequests 0/rateLimit 0 (audit rows append-only remain)

## ข้อจำกัด / ต่อไป

- **ยังไม่มี:** family/FO/Editor intake + family read, UI, action mapping/side effects (ไม่ auto export/delete/hide/consent hold), retention/redaction/purge (Ops20), admin assignedRole เลือกเอง, admin withdraw สำหรับคำขอของ user (ตั้งใจ block 403), irreversible-action guard (withdraw ได้ทุก open state), `resolvedAt` สำหรับ rejected/withdrawn, list ค้นหา/เรียงอื่น, production/proof migration deploy + full security/IDOR/race/Ops proofs
- Contact intake ที่ไม่มี subjectMemberId ไม่มี subject identity จึงไม่ตรวจ duplicate (openKey ต่อ request); contact ที่มี subjectMemberId ใช้ duplicate key ร่วมกับ member requests (`member:<id>:<type>:<targets>`) — family/FO duplicate visibility/409 rule ต้องออกแบบใน increment family intake
- Assumptions: admin intake channel จำกัด email/contact และ requesterKind=contact; `assignedRole` set เป็น `platform_super_admin` ตอน triage; `resolvedAt` set เฉพาะ resolve; `reject` ต้องมี outcomeCode หรือ outcomeSummary; admin mutations ต้องใช้ fresh session (reauth window เดิม) ต่างจาก user withdraw ที่ใช้ current session ตาม contract §2
