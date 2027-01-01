# ADR-0210 — IT-018 increment 3: Family Owner/Editor privacy request intake for Member without User backend

วันที่: 2027-01-01
สถานะ: implemented + verified + committed 2027-01-01 (code `2a20e92`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0037](0037-privacy-consent-request-flow.md), [ADR-0041](0041-privacy-sla-calendar-days.md), [ADR-0208](0208-it018-user-privacy-requests-backend-increment-1.md), [ADR-0209](0209-it018-admin-privacy-requests-backend-increment-2.md), [api-privacy-request-flow.md](../api-privacy-request-flow.md), [work-plan.md](../work-plan.md)

## บริบท / ขอบเขต

- ต่อจาก IT-018 increment 1–2 เป็น **increment 3 backend slice**: Family Owner/Editor (FO/Editor) ส่งคำขอแทน Member ที่ไม่มี User และดู/คัดกรอง/ถอนคำขอของ Member ในครอบครัวตนตาม RF-09:
  - `POST /api/families/{familyId}/privacy-requests` (ระบุ `memberId`; K1 optional)
  - `GET /api/families/{familyId}/privacy-requests/{requestId}`
  - `POST .../{requestId}/triage` (K1 optional)
  - `POST .../{requestId}/withdraw` (K2 required)
- **ไม่มี schema/migration/dependency/Worker change** — ใช้ตาราง `privacy_request` เดิม (requesterKind `member_without_user`, channel `in_app_family` จาก increment 1)
- **ไม่อยู่ในรอบนี้:** family list route (ใช้ admin list filter `familyId`/`requesterKind`), family transitions `await-requester/start/resolve/reject` (SA ทำผ่าน `/api/admin/privacy-requests` ตาม D2b), UI, action mapping/side effects, retention/redaction/purge (Ops20), production/proof migration deploy

## การตัดสินใจ / Implementation

1. **Constants/schemas (`src/domain/constants/privacy.ts`, `src/domain/schemas/privacy.ts`):**
   - `PRIVACY_REQUEST_FAMILY_HELPER_ROLES = ["family_owner","family_editor"]`
   - strict Zod `createFamilyPrivacyRequestInputSchema`: `memberId` (uuid, required), `type`, `targetRefs?`, `summary?`; ไม่รับ `channel`/`requesterKind`/`requesterUserId` จาก client
   - ใช้ `triagePrivacyRequestInputSchema` / `withdrawMyPrivacyRequestInputSchema` เดิมสำหรับ triage/withdraw
   - idempotency actions ใหม่: `families.privacyRequests.create|triage|withdraw`
2. **สิทธิ์/ขอบเขต (`src/server/privacy/privacy-request-family.ts`):**
   - helper ต้องเป็น Active user ที่มี membership ใน family และมี role `family_owner` หรือ `family_editor` (`resolveFamilyPrivacyRole`: owner มาก่อน editor; viewer/อื่น ๆ → 403; ไม่ใช่สมาชิก/ไม่มี family → 404); re-read fresh actor/membership ใน transaction สำหรับ mutation
   - mutation routes ใช้ `requireFreshUserSession` + origin/CSRF guard + mutation bucket เดิม; GET detail ใช้ `requireCurrentUserSession`
   - family visibility clause: request ต้องมี `familyId` ตรง, `requesterKind = member_without_user`, `channel = in_app_family`; คำขอ contact ของ SA สำหรับ member เดียวกันไม่ปรากฏผ่าน family route (404)
   - response เป็น requester-safe projection (`toPrivacyRequestView`) — ไม่มี `assignedRole`/`openKey`/`slaPausedAt`/`slaPauseUsed`
3. **Create (`createFamilyPrivacyRequest`):**
   - member ต้องมีอยู่ใน family นั้นและ `deletedAt = null` (404); ถ้า `ownerUserId != null` (Member ที่ผูก User) → 403 (ต้องใช้ flow ของ User/admin แทน ไม่ให้ FO/Editor ทำแทน)
   - สร้าง `requesterKind = member_without_user`, `requesterUserId = null`, `channel = in_app_family`, `subjectMemberId = member.id`, `familyId`, `submittedByUserId = actor.id`, state `received`, SLA `+168h`, `requestRevision = 1`
   - `openKey = member:<memberId>:<type>:<sorted targetRefs>` ร่วมกับ admin contact ที่ระบุ `subjectMemberId` เดียวกัน → duplicate open เป็น 409 `PRIVACY_REQUEST_OPEN` (ไม่คืน requestId/ข้อมูลคำขอเดิม; ยังคง caveat ว่า FO/Editor อาจรู้ว่ามีคำขอเปิดอยู่สำหรับ member/type/targets เดียวกัน แม้คำขอเดิมเป็น contact channel ที่ตนอ่านไม่ได้ — บันทึกในข้อจำกัด)
   - audit `privacy_request_created`: `actorRoleSummary` = `family_owner`/`family_editor`, แนบ `familyId`, `changeSummary` type/requesterKind/channel/state/requestRevision (ไม่มี summary)
4. **Triage (`triageFamilyPrivacyRequest`):**
   - `received → triage`; set `assignedRole` = role ของ actor (`family_owner`/`family_editor`), `firstResponseAt = now` (ถ้าว่าง); atomic conditional updateMany + revision/state guards; audit `privacy_request_transition` (actorRoleSummary family role, familyId, assignedRole, revisions); response requester-safe
   - หลังจาก triage แล้ว SA ใช้ admin routes (`await-requester/start/resolve/reject`) ต่อได้ (staff view เห็น assignedRole เป็น family role)
5. **Withdraw (`withdrawFamilyPrivacyRequest`):**
   - ทำได้จากทุก open state (`received/triage/awaiting_requester/in_progress`) → `withdrawn`, `openKey = null`; K2 required; revision conflict 409 `REVISION_CONFLICT` ก่อน, closed state 409 `STATE_CONFLICT`
   - FO/Editor คนใดก็ได้ใน family (ไม่จำกัดเฉพาะผู้ส่ง) เพราะเป็นผู้ช่วยดูแล Member ใน scope; audit transition actorRoleSummary family role + familyId
   - reopen คำขอใหม่ประเภท/เป้าหมายเดิมได้หลัง withdrawn เพราะ `openKey` ถูกล้าง
6. **Shared refactor:** ย้าย `normalizeOptionalPrivacyText` ไป export จาก `src/server/privacy/privacy-requests.ts` และให้ admin/family service ใช้ร่วมกัน (ไม่เปลี่ยนพฤติกรรม)
7. **Routes:** `src/app/api/families/[familyId]/privacy-requests/route.ts` (POST K1 optional), `.../[requestId]/route.ts` (GET detail), `.../[requestId]/triage/route.ts` (POST K1 optional), `.../[requestId]/withdraw/route.ts` (POST K2 required); replay authorization ตรวจสิทธิ์ FO/Editor + visibility ปัจจุบันผ่าน `assertFamilyPrivacyRequestAccess`

## ไฟล์

- Domain: `src/domain/constants/privacy.ts`, `src/domain/schemas/privacy.ts` (+test), `src/domain/constants/idempotency.ts`
- Server: `src/server/privacy/privacy-requests.ts` (export `normalizeOptionalPrivacyText`), `src/server/privacy/privacy-request-admin.ts` (ใช้ helper ร่วม), `src/server/privacy/privacy-request-family.ts` (+ `privacy-request-family.test.ts` + `privacy-request-family.integration.test.ts`)
- Routes: `src/app/api/families/[familyId]/privacy-requests/route.ts`, `.../[requestId]/route.ts`, `.../[requestId]/triage/route.ts`, `.../[requestId]/withdraw/route.ts`
- Docs: ADR-0210, README/STATUS/PROGRESS/work-plan/shared-code-registry/implementation-tasks-draft
- **ไม่มี:** schema/migration/dependency/Worker change

## หลักฐาน

- Checks: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test` **706 passed / 70 skipped** (+3 passed schema/unit, +3 skipped integration จาก 703/67), `pnpm build` ผ่าน
- Targeted integration (dev DB `foundation_dev`; direct service):
  - `privacy-request-family.integration.test.ts` **3 passed** (77.57s): create Member-without-User (requester-safe view, SLA 168h, audit created ไม่มี summary, openKey `member:<id>:...`), duplicate ข้าม FO/Editor 409 + duplicate กับ admin contact same member/type/targets 409, admin contact request อ่านผ่าน family route 404, viewer 403/outsider 404/linked member 403/deleted/other-family/nonexistent member 404, unrelated family path 404, admin list เห็น familyId/requesterKind + assignedRole null; triage (viewer 403/outsider 404/stale revision 409/valid rev2 + assignedRole family_editor + audit; ซ้ำ 409; admin await→start→resolve ต่อได้ + resolved visible + family withdraw closed 409); withdraw (viewer 403, stale 409, editor withdraw 200 rev2 openKey null audit, closed 409, reopen then owner triage assignedRole family_owner + editor withdraw substitute rev3)
  - `privacy-request-admin.integration.test.ts` **3 passed** + `privacy-requests.integration.test.ts` **1 passed** (รันในชุดเดียวหลัง refactor helper; รวม 4)
- API smoke `smoke-family-privacy-requests-api.mjs` **PASS run1** (production build + dev DB + temp users/family/members + session/CSRF):
  - viewer create 403, outsider 404; editor create 201 (member_without_user/in_app_family/requesterUserId null/member/family/submittedBy editor/received no assignedRole/openKey/pause fields/SLA 168h/summary trim; DB openKey; audit created 1 family_editor + familyId + ไม่มี summary); replay 201 same id no extra row/audit; duplicate by owner 409; unknown field 422; missing memberId 422; linked member 403; unknown member/family 404; detail 200 requester-safe; viewer detail 403/outsider 404/invalid+missing requestId 404
  - viewer triage 403; stale 409; editor triage 200 triage rev2 + firstResponseAt + response ไม่มี assignedRole (DB assignedRole family_editor); triage ซ้ำ 409; SA admin detail เห็น assignedRole family_editor; admin await-requester → start → resolve ต่อสำเร็จ; family detail resolved rev5 outcome; closed withdraw 409
  - second request: owner triage 200 (DB assignedRole family_owner); withdraw missing key → `IDEMPOTENCY_KEY_REQUIRED`; stale 409; editor withdraw rev2 → 200 withdrawn rev3/openKey null; replay 200 no extra audit (transitions 2); closed withdraw 409; reopen same member/type 201 new id; cleanup users 0/families 0/privacyRequests 0/rateLimit 0 (audit rows append-only remain)

## ข้อจำกัด / ต่อไป

- **ยังไม่มี:** family list route, family-side `await-requester/start/resolve/reject` (SA ทำผ่าน admin routes), UI, action mapping/side effects, retention/redaction/purge (Ops20), production/proof migration deploy + full security/IDOR/race/Ops proofs
- Linked-user Member (`ownerUserId != null`) ผ่าน family route → 403; soft-deleted Member → 404; ข้อจำกัดนี้เป็น assumption (Member ที่ผูก User ต้องจัดการผ่าน User/Admin flow)
- Duplicate open ข้าม intake channel ใช้ openKey ร่วม (`member:<id>:<type>:<targets>`): 409 เป็น generic code ไม่คืน requestId/ข้อมูลคำขอเดิม แต่ FO/Editor อาจทราบว่ามีคำขอเปิดอยู่สำหรับ member/type/targets เดียวกัน (ความเสี่ยงต่ำ; บันทึกเพื่อพิจารณา Ops/visibility refinement)
- FO/Editor คนใดใน family triage/withdraw คำขอ member_without_user ได้ (ไม่จำกัดเฉพาะผู้ส่ง) และ withdraw ได้ทุก open state (ยังไม่มี irreversible-action flag/guard)
- `assignedRole` ตอน FO/Editor triage เป็น `family_owner`/`family_editor`; admin staff view แสดงค่านี้; family projection ไม่แสดง `assignedRole`; admin triage เปลี่ยนเป็น `platform_super_admin` ได้เฉพาะตอน state received (ถ้า FO triage แล้ว SA ต้องดำเนินการต่อด้วย await/start/resolve/reject)
