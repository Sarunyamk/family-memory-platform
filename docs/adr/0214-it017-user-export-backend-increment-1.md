# ADR-0214 — IT-017 increment 1: ExportJob schema + User self-service export backend (create/list/detail/download)

วันที่: 2027-01-02
สถานะ: implemented + verified + committed 2027-01-02 (code `8deea4f`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0007](0007-privacy-consent-retention-export-deletion.md), [ADR-0032](0032-web-image-primary-and-video-admission.md), [ADR-0039](0039-phase0-route-and-technical-defaults-signoff.md), [ADR-0046](0046-v1-freeze-and-phase0-gate.md), [api-access-export-contract.md](../api-access-export-contract.md), [api-parameter-register.md](../api-parameter-register.md), [work-plan.md](../work-plan.md)

## บริบท / ขอบเขต

- เริ่ม IT-017 ตาม v1 frozen contract (ADR-0007/0039/0046, RF-03, `api-access-export-contract.md`, S10) เป็น **increment 1 backend slice**: ExportJob schema/migration + User self-service export (`POST/GET /api/me/exports`, `GET /api/me/exports/{exportId}`, `POST /api/me/exports/{exportId}/download`) พร้อมสร้าง ZIP artifact จริงจากข้อมูลบัญชี/เนื้อหาของผู้ขอ + ไฟล์ web-primary ที่เก็บใน R2
- **ไม่มี dependency/Worker change**; ใช้ `MediaObjectStorage`/R2 adapter เดิม, `sendJsonEnvelope`/audit/idempotency/storage helpers เดิม
- **ไม่อยู่ในรอบนี้:** Family export (`/api/families/{familyId}/exports`), tree PDF (`/api/families/{familyId}/tree/exports`), UI, async worker/queue + scheduled cleanup job, deletion ledger hooks, export artifact storage accounting/quota policy (Ops20/OQ-11), production/proof migration deploy

## การตัดสินใจ / Implementation

1. **Schema/migration (`prisma/schema.prisma` + `prisma/migrations/20270102000000_it017_export_jobs/migration.sql`):**
   - Enums `ExportKind` (`user`/`family`/`tree_pdf`), `ExportFormat` (`zip`/`pdf`), `ExportStatus` (`pending`/`processing`/`ready`/`failed`/`expired`) ตาม S10
   - Model `ExportJob`: `id`, `actorUserId` (FK User Restrict), `familyId?` (FK Family SetNull), `kind`, `format`, `options Json?`, `status`, `artifactKey @unique`, `artifactBytes BigInt?`, `artifactSha256 VarChar(64)?`, `sourceDigest VarChar(64)?` (internal digest สำหรับ revalidate/invalidate), `expiresAt`, `invalidatedAt?`, `invalidationReason?`, `errorCode?`, `createdAt`, `updatedAt`; indexes `(actorUserId,createdAt)`, `(status,expiresAt)`
   - Partial unique index `export_job_active_actor_key` บน `actorUserId` `WHERE status IN ('pending','processing','ready')` — หนึ่ง active export ต่อ User รวมทุก kind (S10) + check `artifactBytes IS NULL OR artifactBytes >= 0`
   - Relations `User.exportJobs`, `Family.exportJobs`; apply dev DB `foundation_dev` ผ่าน `prisma db execute --file ...` (production/proof pending)
2. **Constants/schemas/errors/idempotency:**
   - `src/domain/constants/exports.ts`: kinds/formats/statuses, `EXPORT_ACTIVE_STATUSES`, `EXPORT_ARTIFACT_RETENTION_DAYS=7`/`TTL_MS`, `EXPORT_LIST_DEFAULT_LIMIT=20`/max 100, `EXPORT_MAX_ARTIFACT_BYTES=50 MiB` + `EXPORT_MAX_MEDIA_FILES=200` (provisional free-tier guard), `EXPORT_AUDIT_ACTIONS` (`export_create`/`export_download`/`export_deny`/`export_expire`/`export_invalidate`/`export_failed`), failure codes `export_too_large`/`export_failed`
   - `src/domain/schemas/exports.ts`: strict empty create schema `{}` (unknown fields → 422), list query cursor/limit
   - API errors ใหม่: `EXPORT_ALREADY_ACTIVE`, `EXPORT_NOT_READY`, `EXPORT_EXPIRED`, `EXPORT_INVALIDATED` (409) + helpers; idempotency action `me.exports.create`
3. **User export snapshot (`src/server/exports/me-export-snapshot.ts`):**
   - โหลดใน transaction เดียว: account ของ actor (`id/username/displayUsername/name/email/status/platformRole/accountRevision/timestamps` — **ไม่รวม** password/account/session/recovery/token), owned Member profiles (`ownerUserId=actor`, `deletedAt null`), Memories ที่ `creatorUserId=actor` พร้อม scenes/tags, Boards ที่ `creatorUserId=actor` พร้อม objects ที่ `creatorUserId=actor` (ไม่รวม object ของผู้อื่น/reactions), Media ที่ `uploaderId=actor, status=ready, visibility=visible, consentHold=false` (metadata + `primaryStorageKey` internal)
   - `computeUserExportDigest` = SHA-256 ของ JSON snapshot แบบ deterministic; เก็บใน `sourceDigest` เพื่อตรวจ invalidation ตอน download
4. **ZIP + manifest (`export-zip.ts`, `me-export-manifest.ts`, `export-storage-keys.ts`):**
   - `buildStoredZip`: ZIP method stored (no compression) เขียนเองด้วย CRC32/UTF-8 flag/path validation (กัน absolute/`..`/backslash/duplicate) — ไม่เพิ่ม dependency; `manifest.json` + `media/<mediaId>.<ext>` (ext จาก mimeType)
   - `buildUserExportManifest`: manifest v1 (`scope: "user_self"`, included scopes, account, ownedMembers, memories, boards, media entries + filePath, notes) — **ไม่มี** `storageKey`/secret/internal fields
   - artifact key: `exports/user/<actorUserId>/<exportId>/export.zip` (private R2)
5. **Service (`src/server/exports/me-exports.ts`):**
   - `createUserExportJob`: transaction + advisory lock ต่อ actor → lazy expire งานเดิมที่หมดอายุ → ตรวจ active (pending/processing/ready) → 409 `EXPORT_ALREADY_ACTIVE` → สร้าง job `pending` + audit `export_create` → สร้าง artifact (bounded synchronous generation ใน request; ยังไม่มี queue/worker): โหลด snapshot, อ่านไฟล์ media จาก storage (ข้ามไฟล์ missing/เกิน limit), สร้าง ZIP, อัปโหลด R2, update job `ready` + `artifactKey/Bytes/Sha256/sourceDigest`; ถ้าล้มเหลว → `failed` + `errorCode` (`export_failed`/`export_too_large`) + audit `export_failed` (ไม่ throw หลัง job ถูกสร้าง; route คืน 202 พร้อมสถานะ job)
   - `listUserExports` / `getUserExport`: lazy expire overdue active jobs (`expiresAt <= now` → `expired` + audit `export_expire` system) ก่อนอ่าน; list cursor signed scope `me-exports`, limit default 20/max 100, order `createdAt desc, id desc`; projection `ExportJobView` (exportId/kind/format/status/familyId/timestamps/expiresAt/fileSize/invalidatedAt/invalidationReason/errorCode — ไม่มี artifactKey/sourceDigest/options)
   - `downloadUserExport`: lazy expire → owner check 404 generic → invalidated/expired/not-ready → 409 ตามรหัส + audit `export_deny`; recompute snapshot digest — ถ้าเปลี่ยน → atomic invalidate (`status=expired`, `invalidatedAt`, `invalidationReason="source_changed"`) + audit `export_invalidate` + ลบ artifact best-effort + 409 `EXPORT_INVALIDATED`; ตรวจ artifactKey/bytes/sha256 integrity; audit `export_download` success; คืน bytes ให้ route stream (`application/zip`, `Content-Disposition: attachment`, `Cache-Control: private, no-store`, `Content-Length`, `nosniff`) — **ไม่มี static/bearer URL**
   - Audit ทุก create/download/deny/invalidate/expire/failed; `changeSummary` มีแค่ kind/format/status/reason/fileSize ไม่มี URL/ไฟล์/เนื้อหา
6. **Routes:** `src/app/api/me/exports/route.ts` (GET list current session; POST create fresh session + origin/CSRF + K2 required + optional empty JSON body), `.../[exportId]/route.ts` (GET detail), `.../[exportId]/download/route.ts` (POST current session + origin/CSRF; stream binary; mutation bucket เดิม 120/min/user ครอบอัตโนมัติ; download ไม่ต้องมี Idempotency-Key)

## ไฟล์

- Schema/migration: `prisma/schema.prisma`, `prisma/migrations/20270102000000_it017_export_jobs/migration.sql`
- Domain: `src/domain/constants/exports.ts`, `src/domain/schemas/exports.ts`, `src/domain/constants/api-errors.ts`, `src/domain/constants/idempotency.ts`, `src/server/http/api-errors.ts`
- Server: `src/server/exports/export-storage-keys.ts`, `export-zip.ts` (+test), `me-export-snapshot.ts`, `me-export-manifest.ts` (+test), `me-exports.ts` (+ `me-exports.integration.test.ts`)
- Routes: `src/app/api/me/exports/route.ts`, `src/app/api/me/exports/[exportId]/route.ts`, `src/app/api/me/exports/[exportId]/download/route.ts`
- Docs: ADR-0214, README/STATUS/PROGRESS/work-plan/shared-code-registry/implementation-tasks-draft
- **ไม่มี:** dependency/Worker change; ไม่มี UI/preview route

## หลักฐาน

- Checks: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test` **728 passed / 72 skipped** (+4 passed unit: zip 2 + manifest 2; +2 skipped integration จาก 724/70), `pnpm build` ผ่าน
- Targeted integration `src/server/exports/me-exports.integration.test.ts` **2 passed** (dev DB `foundation_dev` + `InMemoryMediaObjectStorage`):
  - create → ready, artifactKey/sha256/sourceDigest/bytes ตรง, audit create 1; active duplicate 409 `EXPORT_ALREADY_ACTIVE`
  - download → ZIP อ่านได้ (manifest + `media/<id>.jpg`), manifest มีเฉพาะ account/user ตัวเอง, owned member/memory/board + own board object, media ของ actor; ไม่มี memory/board/media/object ของ user B, hidden/consent-hold media, storageKey, password/recoveryCode/sessionId; audit download 1
  - foreign get/download 404, invalid UUID 404; list + pagination cursor limit 1; lazy expiry → `expired` + audit `export_expire`; download expired → 409 `EXPORT_EXPIRED` + audit `export_deny` reason expired
  - source change (memory title เปลี่ยน) → download 409 `EXPORT_INVALIDATED` + job เป็น `expired`/`invalidatedAt`/`source_changed` + artifact ถูกลบ + audit `export_invalidate`; สร้างใหม่/download ใหม่ได้ manifest เป็นข้อมูลล่าสุด
  - storage failure → job `failed`/`export_failed` + audit `export_failed`; download → 409 `EXPORT_NOT_READY`; retry สร้างใหม่ได้ `ready`
- API smoke `smoke-me-exports-api.mjs` **PASS run1** (production build + dev DB + real R2 + temp users A/B):
  - anonymous 401; unknown field 422; create ไม่มี Idempotency-Key → `IDEMPOTENCY_KEY_REQUIRED`; create valid → 202 ready (kind user/format zip/fileSize>0/expiresAt +7 วัน); DB artifactKey/sha256/sourceDigest + audit create 1; replay key เดิม → 202 same exportId job count 1; active conflict 409 `EXPORT_ALREADY_ACTIVE`
  - list/detail/unknown query 422/invalid+missing id 404; user B get/download ของ A → 404
  - download A → 200 `application/zip` + `Content-Disposition attachment` + `cache-control private, no-store`; bytes เป็น ZIP จริง (PK signature), manifest account A, audit download 1
  - update user name → download 409 `EXPORT_INVALIDATED` + DB status expired/invalidatedAt/source_changed + audit invalidate 1; create ใหม่ 202 ready + download 200 manifest ชื่อใหม่
  - ตั้ง `expiresAt` อดีต → GET detail เป็น expired (lazy) + download 409 `EXPORT_EXPIRED` + audit expire ≥1; cleanup users 0/exportJobs 0/rateLimit 0

## ข้อจำกัด / ต่อไป

- **ยังไม่มี:** Family export (`/api/families/{familyId}/exports` FO/SA + reauth + scope ตามสิทธิ์), tree PDF (`/api/families/{familyId}/tree/exports` + PDF multi-page preview/layout), UI, async worker/queue (increment นี้สร้าง artifact แบบ synchronous bounded ใน request โดยยังคืน 202), scheduled cleanup ลบ artifact หมดอายุ/DB retention (ทำ lazy expire อย่างเดียว ยังไม่ลบไฟล์ R2 ของ expired; ต้องทำ Ops job/IT-019), deletion ledger hooks, export artifact storage accounting/quota policy (Ops20/OQ-11), production/proof migration deploy + full security/race/Ops proofs
- Snapshot scope ของ User export increment นี้: account + owned Member profiles + created Memories (scenes/tags) + created Boards (เฉพาะ objects ที่ actor สร้าง) + uploaded ready/visible/no-consent-hold media web-primary; ยังไม่รวมโมดูลที่ยังไม่มีในระบบ (Capsule) หรือ derived variants/thumbnail; ไฟล์ media ที่หาย/เกิน limit จะถูกข้าม (ไม่ทำให้ทั้ง export ล้มเหลว) — manifest ระบุตามจริง
- Invalidation เป็น whole-artifact digest: ถ้าข้อมูลต้นทางเปลี่ยนระหว่างสร้างกับ download จะ invalidate ทั้งไฟล์ (ไม่ rebuild เฉพาะส่วน) และต้องสร้างใหม่; digest คำนวณจาก DB snapshot (ไม่รวม storage object bytes)
- Reauth: create ใช้ fresh session (ภายใน 10 นาที) ตาม reauth window ของ export actions; download ใช้ current active session + ตรวจสิทธิ์/expiry/invalidation ทุกครั้ง (ไม่ต้อง fresh)
- Limits provisional: `EXPORT_MAX_ARTIFACT_BYTES = 50 MiB`, `EXPORT_MAX_MEDIA_FILES = 200` (ยังไม่ freeze กับ Ops20/QA21) — เกิน limit → job `failed` `export_too_large`; audit action `export_failed` เป็น proposal เพิ่มจาก draft catalog
- Smoke ใช้ R2 จริงและ lazy expiry ไม่ลบ object ของ job ที่หมดอายุ; object เล็กใน dev bucket อาจคงอยู่จนกว่า cleanup job จะมา (prod ยังไม่ deploy)
