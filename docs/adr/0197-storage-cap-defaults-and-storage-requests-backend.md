# ADR-0197 — Storage cap defaults and storage request backend (OQ-11/OQ-12 increment 1)

วันที่: 2027-01-01
สถานะ: implemented + verified + committed 2027-01-01 (code `6478cc0`; docs commit แยก topic)
เกี่ยวข้อง: [spec draft](../../.scratch/storage-cap/spec.md), [ADR-0030](0030-default-creation-quotas-and-admin-overrides.md), [ADR-0045](0045-backup-policy-media-one-plus-one-db-two-weekly.md), [ADR-0049](0049-quotas-and-storage-accounting-assumptions.md), [quotas.md](../quotas.md), [open-questions.md](../open-questions.md) OPEN-02/OQ-11/OQ-12

## บริบท / ขอบเขต

- **increment 1 (backend/schema/API)** ของ storage cap/request ตาม spec `.scratch/storage-cap/spec.md` (D2.1–D4.3 confirmed defaults: Family default 500 MB, system cap production candidate 4 GB via env, existing accounting semantics, FO-only requests, SA decisions, direct adjust closes `received`, audit actions ใหม่, ไม่นับ backup/export ใน Family pool v1)
- **ไม่มี UI ในรอบนี้:** increment 2 `/admin/storage` (SA) และ increment 3 FO storage request UI บน `/families/[familyId]/quotas` + decimal display ยังไม่เริ่ม
- ไม่มี dependency/Worker change; migration ใหม่ 1 ไฟล์; คงสิทธิ์/ข้อจำกัดเดิม (SA-only cap adjust, FO ไม่ปรับ GB, ไม่มี paid upgrade/auto-approve)

## การตัดสินใจ / Implementation

### 1. Schema + migration `20270101000000_it004_storage_requests_and_caps`

- `StoragePool.ceilingBytes`: เปลี่ยนเป็น `BigInt @default(500000000)` (non-null); migration backfill `ceilingBytes = 500000000 WHERE ceilingBytes IS NULL` + `SET DEFAULT` + `SET NOT NULL` + ปรับ check constraint `storage_pool_bytes_nonnegative` เป็น `ceilingBytes >= 0` (ไม่มีโหมด Family ไม่จำกัด)
- ใหม่ model `StorageRequest` → table `storage_request`: `id`, `familyId` (FK Family Cascade), `requesterUserId` (FK User Cascade, relation `StorageRequestRequester`), `requestedBytes BigInt`, `reason?`, `status QuotaRequestStatus default pending`, `grantedBytes BigInt?`, `decidedByUserId?` (FK User SetNull, relation `StorageRequestDecider`), `decidedAt?`, `decisionReason?`, `closedAt?`, `openKey? @unique`, `revision default 1`, `createdAt`, `updatedAt`; indexes `[familyId, status]`, `[familyId, createdAt]`; domain checks: bytes nonnegative, `openKey` non-null เฉพาะ pending, `closedAt` non-null เฉพาะ non-pending, `grantedBytes` non-null เฉพาะ approved/received
- เพิ่ม relations ใน `User` (`storageRequests`, `storageRequestDecisions`) และ `Family` (`storageRequests`)
- Apply dev DB `foundation_dev` ผ่าน `prisma db execute --file ...` (dev DB ยังมี migration drift เก่า `20261230000000_it014_board_commands_and_outbox`; รายการใน `_prisma_migrations` ไม่ได้ถูกบันทึกโดย db execute — production/proof migration deploy ยังค้าง OPEN-05)

### 2. Domain / schemas / constants

- `DEFAULT_FAMILY_STORAGE_CAP_BYTES = 500_000_000` ใน `src/domain/constants/quotas.ts`
- Audit actions เพิ่มใน `QUOTA_AUDIT_ACTIONS`: `storageRequest: "storage_request"`, `storageRequestCancel: "storage_request_cancel"`, `storageDecision: "storage_decision"` (คง `storageCapChange: "storage_cap_change"`)
- Idempotency actions ใหม่: `families.storageRequests.create`, `.cancel`, `.approve`, `.reject`
- `src/domain/schemas/quota.ts` เพิ่ม strict schemas: `createStorageRequestInputSchema` (`requestedBytes` int 0..MAX_SAFE_INTEGER, `reason?` trim ≤500), `cancelStorageRequestInputSchema` (`expectedRequestRevision?` positive), `approveStorageRequestInputSchema` (`grantedBytes` int 0..MAX_SAFE_INTEGER, `expectedRequestRevision` positive), `rejectStorageRequestInputSchema` (`expectedRequestRevision`, `reason?`), `listStorageRequestsQuerySchema` (`status?`, `cursor?`, `limit?` 1..100) + inferred types
- `computeStorageRemainingBytes` รับ `ceilingBytes: bigint` (non-null) คืน `bigint`; `.env.example` ระบุ production candidate `SYSTEM_STORAGE_CAP_BYTES=4000000000` (comment; dev/test เว้นว่าง)

### 3. Storage accounting (`src/server/quotas/storage-accounting.ts`)

- `StoragePoolView.ceilingBytes`/`remainingBytes` เป็น `number` (non-null)
- `getEffectiveStorageCeilingBytes(pool)` = `pool?.ceilingBytes ?? BigInt(DEFAULT_FAMILY_STORAGE_CAP_BYTES)`; `toStoragePoolView(null)` คืน default 500 MB remaining 500 MB; `ensureStoragePool` create ด้วย default; `assertStorageCapacityWithinLimits`/`renewMediaUploadStorageReservation` ใช้ effective ceiling (ไม่ข้ามเป็นไม่จำกัด)
- `updateStoragePoolCeiling` รับ `expectedRevision?` (ถ้าส่งต้องตรง ไม่งั้น `REVISION_CONFLICT`) และคืน `previousCeilingBytes: bigint` (effective เดิม); ตรวจ system cap env เดิม (`STORAGE_CAP_EXCEEDED`) และลดต่ำกว่า usage ได้; export `lockStorageScope`, `ensureStoragePool`, `getEffectiveStorageCeilingBytes` ให้ service อื่นใช้ลำดับ lock เดียวกัน (`storage:system` → `storage:family:{id}`)
- ใหม่ `src/server/quotas/storage-access.ts`: `requireFreshPlatformSuperAdmin(db, actor)` re-read platform role/status ภายใน transaction

### 4. Storage request service (`src/server/quotas/storage-requests.ts`)

- Types: `StorageRequestView` (`requestId`, `familyId`, `requesterUserId`, `requestedBytes`, `reason`, `status`, `grantedBytes`, `decidedByUserId`, `decidedAt`, `decisionReason`, `closedAt`, `revision`, `createdAt`, `updatedAt`), `StorageRequestListData` (`requests`, `pageInfo`), `ApproveStorageRequestResult` (`request`, `storage`)
- `createStorageRequest`: active Family membership + ต้องเป็น role `family_owner` (FO เท่านั้น; non-FO 403, outsider 404), `requestedBytes > current effective ceiling` (ไม่ผ่าน → 422 field `requestedBytes` `MUST_EXCEED_CURRENT_CEILING`), pending เดียวต่อ Family (`openKey = familyId`; ซ้ำ → 409 `QUOTA_REQUEST_PENDING` + P2002 catch), audit `storage_request` (`requestedBytes`, `currentCeilingBytes`, status, revision) — ไม่มี secret
- `cancelStorageRequest`: FO ปัจจุบัน + ต้องเป็น requester เดิม (ไม่ใช่ → 404), `expectedRequestRevision?` ตรวจ → 409 `REVISION_CONFLICT`, เฉพาะ `pending` (ไม่งั้น 409 `STATE_CONFLICT` "ยกเลิกได้เฉพาะคำขอที่รอพิจารณา"), ตั้ง `cancelled` + `openKey null` + `closedAt` + bump revision, audit `storage_request_cancel`
- `approveStorageRequest`: `requireFreshPlatformSuperAdmin` (SA เท่านั้น), pending + `expectedRequestRevision` ตรวจ, `grantedBytes > current effective ceiling` (ไม่งั้น 422 field `grantedBytes` `MUST_EXCEED_CURRENT_CEILING`), `updateStoragePoolCeiling` ตรวจ system cap (`409 STORAGE_CAP_EXCEEDED`) และตั้ง ceiling ใหม่ (แทนที่ + bump pool revision), ปิด request `approved` + `grantedBytes` + decider/time + `closedAt` + `openKey null`, audit `storage_decision` (requested/granted/ceiling เดิม-ใหม่/pool revision before-after/request revision before-after), คืน `{ request, storage }`; replay/state conflict ทำงานตาม pattern count quota
- `rejectStorageRequest`: `requireFreshPlatformSuperAdmin`, pending + revision ตรวจ, ตั้ง `rejected` + `grantedBytes null` + `decisionReason` + `closedAt`, audit `storage_decision` (reason + summaries); ไม่เปลี่ยน ceiling
- `listStorageRequests`: FO ของ Family หรือ platform SA เท่านั้น (member ทั่วไป 403, outsider 404); filter `status?`, signed cursor `storage-requests:{familyId}:{status|*}` + limit default 20 max 100, order `createdAt desc, id desc`, คืน pageInfo `hasMore/nextCursor`
- Replay authorization helpers: `assertStorageRequestCreateReplayAccess` (FO ปัจจุบัน + requester ตรง), `assertStorageRequestReplayAccess` (`mode: requester` = FO ปัจจุบัน + requester ตรง; `mode: manager` = fresh platform SA + request มีอยู่)

### 5. Storage administration + admin overview (`src/server/quotas/storage-administration.ts`)

- `setFamilyStorageCap` (`PATCH /api/families/{familyId}/storage-cap` เดิม): ใช้ `requireFreshPlatformSuperAdmin` ร่วม; หลัง update ceiling ตรวจ pending storage request (`openKey = familyId`) — ถ้า pending และ `requestedBytes <= storageCapBytes` ปิดเป็น `received` + `grantedBytes = storageCapBytes` + decider/time/`closedAt`/`openKey null`/bump revision ใน transaction เดียวกัน; audit `storage_cap_change` เพิ่ม `closedRequestId`, `closedRequestStatus` และ `previousCeilingBytes` เป็น effective number (ไม่ null)
- `getAdminStorageOverview` (`GET /api/admin/storage` เดิม): เปลี่ยนจาก list pools → ทุก `Family` (order createdAt asc, id asc) พร้อม pool (Family ไม่มี pool row แสดง default ceiling 500 MB/used 0); เพิ่ม `storageRequests` (ล่าสุด 100 รายการ across families) พร้อม `familyName`, `requesterUsername`, `decidedByUsername` (metadata เท่านั้น ไม่มีไฟล์/เนื้อหา)
- `AdminStorageRequestView` = `StorageRequestView & { familyName, requesterUsername, decidedByUsername }`

### 6. Routes ใหม่

- `src/app/api/families/[familyId]/storage-requests/route.ts`: `GET` (requireCurrentUserSession, list query), `POST` (guardMutationOrigin, requireFreshUserSession, readJsonBody + strict schema, K2 `families.storageRequests.create`, 201)
- `src/app/api/families/[familyId]/storage-requests/[requestId]/cancel/route.ts`: POST, K2, replay mode requester, 200
- `src/app/api/families/[familyId]/storage-requests/[requestId]/approve/route.ts`: POST, K2, replay mode manager, 200
- `src/app/api/families/[familyId]/storage-requests/[requestId]/reject/route.ts`: POST, K2, replay mode manager, 200
- Mutation route coverage test ผ่านอัตโนมัติ (ทุก route ใช้ `requireFreshUserSession`; exemptions ไม่เปลี่ยน = 7)

## หลักฐาน

- Checks: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test` **653 passed / 63 skipped** (+1 unit schema test ใน `quota.test.ts`; +1 skipped integration file ใหม่), `pnpm build` ผ่าน (build output มี 4 routes ใหม่)
- Integration ใหม่ `storage-requests.integration.test.ts` (dev DB ผ่าน `with-dev-db-realtime.mjs`): **1 passed** (236.03s) — default cap 500 MB/no pool row, admin overview ทุก Family + defaults, FO create/replay/duplicate pending/422/member 403/outsider 404, list permissions/filter, cancel permissions/stale/success/replay/state conflict, approve permissions/stale/422/system cap exceeded/approved replaces ceiling + pool revision + audit + replay + state conflict, reject/stale/audit reason, direct adjust below requested keeps pending + stale conflict + at requested closes `received` + audit closed fields + owner cap 403, list pagination cursor/status filter, admin requests metadata, reuse หลัง cancel ได้
- API smoke `smoke-storage-requests-api.mjs` (production build + dev DB, log `smoke-storage-requests-api-run2.log`) — **PASS run2**:
  - run1 เป็น script bug อ่าน response body ซ้ำ (`Body has already been read`) — แก้ script; ไม่มี app defect
  - guards: unauth 401, no CSRF 403, bad Origin 403, missing Idempotency-Key 400; default cap quotas 500M, admin all families, owner admin 403
  - create 422 validations/member 403/outsider 404/201/replay id เดิม/duplicate pending 409/audit 1 row; list owner 200/member 403/outsider 404/SA 200/filter 422
  - cancel member 403/stale 409/200/replay/again 409; approve owner 403/stale 409/tooLow 422/200 + storage ceiling 900M rev2 + audit fields/replay/again 409; reject stale 409/200 reason audit
  - direct adjust: below 950M keeps pending (audit closed null), stale 409, at 1.1B closes request `received` granted 1.1B (audit closedRequestId/status received), owner cap 403
  - pagination limit 2 + cursor page 2 ได้ 4 รายการ unique; admin overview all families + request metadata (familyName/requesterUsername/decidedByUsername); reuse หลัง cancel; server log ไม่มี session/CSRF cookie/passphrase; cleanup leftoverUsers/Families/Requests/Pools/rateLimit 0/0/0/0/0
- Regression `it012.integration.test.ts` (dev DB): quota/storage views test **ผ่าน** (อัปเดต expected default cap 500M/500M); storage upload test **fail ที่ complete upload 404** เพราะ test เดิมใช้ random `contextId` เป็น board โดยไม่มี Board row — Board media-context authorization (existing) ปฏิเสธ; เป็น pre-existing test drift ไม่เกี่ยวกับ storage cap/requests (ไม่ได้แก้ test เดิมส่วนนั้น)
- Cleanup checker 0 ทุกตัว (`existingMedia: 1`); audit rows append-only remain

## ข้อจำกัด / ต่อไป

- **UI increments ยังไม่ทำ:** increment 2 `/admin/storage` (system overview + ทุก family pool + edit cap + storage requests approve/reject + links `/account`/`/admin/accounts`) และ increment 3 FO storage request UI + decimal MB/GB display บน `/families/[familyId]/quotas` (spec D4.1/D4.2)
- Migration apply dev DB ด้วย `prisma db execute` เนื่องจาก dev DB migration drift เดิม; production/proof migration deploy ยังค้าง (OPEN-05) — ต้อง deploy ตามลำดับ dev → proof → production ก่อนใช้งานจริง
- ตัวเลข system cap production candidate 4 GB (`SYSTEM_STORAGE_CAP_BYTES=4000000000`) ต้องตั้งใน production จริงและพิสูจน์ capacity กับ R2 free allowance/backup 1+1/DB/temp (Ops20/Phase 6); dev/test เว้นว่าง; system cap exceeded ทดสอบใน integration โดยแก้ env ตรง (API smoke ที่ยิง server ที่รันอยู่ไม่ได้เปลี่ยน env)
- Existing integration test `it012` storage upload flow fail จาก Board context authorization drift ที่มีอยู่ก่อน; ไม่ได้แก้ในรอบนี้ — ควรแยกงานซ่อม integration test เก่าถ้าต้องการ full integration suite ผ่าน
- ยังไม่มี rate limit เพิ่มเติมเฉพาะ storage request routes (ใช้ shared mutation per-user bucket ผ่าน session เดิมเหมือน quota routes); ไม่มี HTTP 429 UI; ไม่มี reauth UI; ไม่มี backup/export artifact accounting (`IT-017`), cleanup scheduler (`IT-011/Ops`); ไม่ได้รัน full e2e/security/Firefox/Safari/device
- Storage request list admin overview จำกัด 100 รายการล่าสุด; ยังไม่มี pagination ของ admin requests (UI increment 2 อาจใช้ family-scoped list หรือเพิ่ม pagination ตามความจำเป็น)
