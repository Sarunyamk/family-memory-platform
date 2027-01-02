# ADR-0223 — IT-017 increment 7: Family export list API with cursor pagination

วันที่: 2027-01-02
สถานะ: implemented + verified + committed 2027-01-02 (code `02877a7`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0215](0215-it017-family-export-backend-increment-2.md), [ADR-0214](0214-it017-user-export-backend-increment-1.md), [ADR-0218](0218-it017-family-export-ui.md), [api-access-export-contract.md](../api-access-export-contract.md), [work-plan.md](../work-plan.md) IT-017

## บริบท / ขอบเขต

- ADR-0215 ระบุ family export list route (`GET /api/families/{familyId}/exports`) ว่ายังไม่ทำ; ADR-0218 family export UI ใช้ server loader query Prisma เองจำกัด 20 รายการล่าสุดของ actor และไม่มี load more
- รอบนี้เป็น **IT-017 increment 7** (backend API): เพิ่ม `GET /api/families/{familyId}/exports` พร้อม cursor pagination รูปแบบเดียวกับ `GET /api/me/exports` (ADR-0214) — actor เห็นเฉพาะ export job ของตัวเอง (`actorUserId=actor.id`) ใน family นั้น kind `family` เรียง `createdAt desc, id desc`; หลังผ่าน access check จะ lazy-expire job ของ actor ที่เลยกำหนดก่อนอ่าน (เหมือน list/get ของ user export)
- **ไม่มี schema/migration/dependency/Worker/UI change**; ไม่แก้ create/active slot/download/cleanup semantics; UI load more ยังไม่ทำในรอบนี้
- **ไม่อยู่ในรอบนี้:** family export UI load more/refetch, tree PDF, cancel/delete export job, deletion ledger hooks, storage accounting Ops20, production migration

## การตัดสินใจ / Implementation

1. **Shared query schema (`src/domain/schemas/exports.ts`):** เพิ่ม `listExportsQuerySchema` (cursor ≤512 optional, limit coerce int 1..`EXPORT_LIST_MAX_LIMIT` optional, strict) — alias `listMyExportsQuerySchema`/`listFamilyExportsQuerySchema` และ type `ListExportsQuery`/`ListMyExportsQuery`/`ListFamilyExportsQuery` (ไม่ breaking user route เดิม)
2. **Service (`src/server/exports/family-exports.ts`):** `listFamilyExports({ db, actor, familyId, query, requestId, now? })`:
   - เรียก `requireFamilyExportAccess(db, actor, familyId)` ก่อน (SA หรือ FO + capability `export.family`; non-member 404, member ไม่มีสิทธิ์ 403; invalid UUID 404)
   - เรียก `expireOverdueExportsForActor(db, { actorUserId: actor.id, requestId, now })` (ไม่มี storage param → mark expired + audit `export_expire` `artifactDeleted:false`, artifactKey คงไว้ให้ Worker cron/cleanup hook ลบ; helper เดิม expire ทุก active job ของ actor ตามดีไซน์เดิม)
   - cursor scope `family-exports:<actorId>:<familyId>` ผ่าน `encodeTimeIdCursor`/`decodeTimeIdCursor` (HMAC); cursor ผิด/ใช้ข้าม actor หรือข้าม family → 400 `INVALID_CURSOR`
   - query `where: { actorUserId, familyId: access.familyId, kind: "family", ...cursor }`; `take: limit + 1` → `hasMore` / `nextCursor`; คืน `{ exports: ExportJobView[], pageInfo: { nextCursor, hasMore } }` (`toExportJobView` เดิม)
3. **Route (`src/app/api/families/[familyId]/exports/route.ts`):** เพิ่ม `GET` (มี `POST` เดิม): `runApiRoute` → `requireCurrentUserSession` (current session พอ; GET safe ไม่กิน mutation bucket, ไม่ต้อง fresh/CSRF) → parse `listFamilyExportsQuerySchema` strict → `listFamilyExports` → `apiJsonResponse`; error envelope/status เดิม
4. **Tests:** `src/server/exports/family-export-list.integration.test.ts` (2 tests, dev DB, `describe.runIf(runDbTests)`):
   - seed 4 owner/family jobs (expired/failed/finished + ready overdue) + other actor job + other family job + user-kind job; limit=2 page1/page2 เรียง newest first, lazy expire overdue → expired + artifactKey ยังอยู่ + audit `export_expire` 1; actor/kind/family isolation
   - editor 403, outsider 404, cross-family/cross-actor cursor 400, other actor list เห็นเฉพาะของตน, SA non-member list view ตนเอง (empty)

## ไฟล์

- Schema: `src/domain/schemas/exports.ts`
- Server/route: `src/server/exports/family-exports.ts`, `src/app/api/families/[familyId]/exports/route.ts`
- Test: `src/server/exports/family-export-list.integration.test.ts`
- Docs: ADR-0223, README/STATUS/PROGRESS/work-plan/shared-code-registry/implementation-tasks-draft
- **ไม่มี:** schema/migration/dependency/Worker/UI change

## หลักฐาน

- Checks: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test` **759 passed / 77 skipped** (+2 skipped integration จากไฟล์ใหม่), `pnpm build` ผ่าน
- Targeted integration `family-export-list.integration.test.ts` (dev DB `foundation_dev`, wrapper) **2 passed** (26.72s)
- API smoke `smoke-family-export-list-api.mjs` **PASS run1** (production build + dev DB + temp owner/editor/outsider/family):
  - unauth 401, outsider 404, editor 403
  - owner `GET ?limit=2` → 200 `{ok:true,data:{exports,pageInfo}}`; page1 ids `[a3(expired), a2(failed)]`, hasMore true, nextCursor string; page2 ด้วย cursor → `[a1(expired), overdue(ready→expired)]`, hasMore false, nextCursor null
  - other actor (editor) job และ user-kind job ไม่ปรากฏ; overdue row status `expired`, `artifactKey` ยังอยู่ (list ไม่มี storage), audit `export_expire` 1
  - validation: `limit=0` 422, `limit=101` 422, unknown query param 422, invalid cursor 400
  - cleanup: jobs 0, users 0, families 0, auth_rate_limit 0

## ข้อจำกัด / ต่อไป

- **UI ยังไม่เปลี่ยน:** หน้า `/families/[familyId]/exports` ยังใช้ server loader query 20 รายการล่าสุดของ actor (ไม่มี load more / ยังไม่เรียก API นี้); increment ถัดไปสามารถทำ UI load more/refetch ผ่าน API นี้ได้
- `listFamilyExports` คืนเฉพาะ job ของ actor เอง (ไม่ใช่ทุก FO ใน family) — ตรงกับ ADR-0218 UI และ user export list; SA non-member เข้าได้และเห็นเฉพาะ job ของตัวเอง (empty ถ้าไม่เคยสร้าง)
- Lazy expiry ใน list ไม่มี storage param จึงไม่ลบ R2 artifact ทันที (mark expired + audit artifactDeleted:false) — Worker cron/cleanup hook (ADR-0222) ลบไฟล์จริงภายหลัง; helper เดิม expire ทุก active job ของ actor (ข้าม kind/family) ตาม behavior เดิมของ `expireOverdueExportsForActor`
- GET list ไม่มี rate limit เฉพาะ (เป็น read-only; generic GET ไม่กิน mutation bucket) — ถ้าต้องมี read bucket เพิ่มภายหลัง; cursor HMAC ใช้ `BETTER_AUTH_SECRET` และ scope ผูก actor+family
- ยังไม่ทำ tree PDF UI/route, UI load more, cancel/delete export job, deletion ledger hooks, storage accounting Ops20, DB export_job retention/purge, production migration/deploy
