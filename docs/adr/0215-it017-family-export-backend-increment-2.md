# ADR-0215 — IT-017 increment 2: Family export backend (FO/SA create/detail/download)

วันที่: 2027-01-02
สถานะ: implemented + verified + committed 2027-01-02 (code `a57d2cd`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0214](0214-it017-user-export-backend-increment-1.md), [ADR-0007](0007-privacy-consent-retention-export-deletion.md), [ADR-0032](0032-web-image-primary-and-video-admission.md), [ADR-0039](0039-phase0-route-and-technical-defaults-signoff.md), [api-access-export-contract.md](../api-access-export-contract.md), [api-capability-contract.md](../api-capability-contract.md), [work-plan.md](../work-plan.md)

## บริบท / ขอบเขต

- ต่อจาก IT-017 increment 1 (ADR-0214) เป็น **increment 2 backend slice**: Family export ตาม RF-03 — `POST /api/families/{familyId}/exports`, `GET /api/families/{familyId}/exports/{exportId}`, `POST /api/families/{familyId}/exports/{exportId}/download`
- ใช้ ExportJob schema/model เดิมจาก increment 1 (`kind=family`, `format=zip`, `familyId`, partial unique active actor เดิม = หนึ่ง active slot ต่อ User รวมทุก kind) — **ไม่มี schema/migration/dependency/Worker change**
- **ไม่อยู่ในรอบนี้:** Family export list route, tree PDF (`/tree/exports`), UI, async worker/queue, scheduled cleanup ลบ artifact/DB retention, deletion ledger hooks, export artifact storage accounting Ops20, production/proof deploy

## การตัดสินใจ / Implementation

1. **Shared export helpers (`src/server/exports/export-job-helpers.ts`):** แยก `bytesToSafeNumberOrNull`, `exportActorRoleSummary`, `expireOverdueExportsForActor`, `createQueuedExportJob` (advisory lock `exports:actor:<id>` → lazy expire → active slot check → 409 `EXPORT_ALREADY_ACTIVE` → create `pending` job + audit `export_create`) ใช้ร่วม User/Family export; refactor `me-exports.ts` ให้เรียก helper (พฤติกรรมเดิม; integration เดิมยังผ่าน)
2. **สิทธิ์ Family export (`requireFamilyExportAccess`):**
   - active platform Super Admin → ผ่าน (ไม่ต้องเป็นสมาชิก; `requireFamilyMemberOrSuperAdmin` re-read actor/family)
   - Family Owner ที่มี effective capability `export.family` (คำนวณจาก preset + override ปัจจุบัน ผ่าน `actorHasCapability`) → ผ่าน
   - non-member/ไม่มี family → 404 generic; สมาชิกแต่ไม่ใช่ owner หรือถูก explicit deny `export.family` → 403
   - create route ใช้ **fresh session** (reauth ≤10 นาที ตาม contract) + origin/CSRF + K2 required + strict empty body `{}`; detail/download ใช้ current active session + origin/CSRF และ **ตรวจสิทธิ์Familyซ้ำทุก download** (role/capability ถูกถอน → ปฏิเสธทันที; ถ้าเป็น job ของตนจะเขียน audit `export_deny` reason `access_revoked`)
3. **Snapshot ตามสิทธิ์ปัจจุบัน (`family-export-snapshot.ts`):**
   - `family` (id/name/timezone/timestamps), `exportedBy` (userId/username), `members` (เฉพาะ `deletedAt null`), `relationships` (เฉพาะ `deletedAt null`), `boards` ทั้งครอบครัวพร้อม objects + `payload`, `memories`, `media`
   - Memories กรองตามสิทธิ์ผู้ขอ ณ เวลาสร้าง (ไม่ให้สิทธิ์เกิน role; FO ไม่ bypass group audience):
     - draft/manage (`memory.audienceType` + `audienceGroupId`): creator หรือ FO ที่อยู่ใน draft audience (family หรือ group membership)
     - live published edition (`publishedEdition` snapshot): `audienceType=family` หรือผู้ขอเป็นสมาชิก group นั้น และสถานะ `published` หรือ `archived` จาก `published`
     - เก็บ `draft` และ `published` แยกกันใน manifest (เฉพาะส่วนที่เห็น); memory ที่ไม่เข้าเงื่อนไขถูกตัดออกทั้งหมด
     - Super Admin ที่ไม่เป็นสมาชิก: เห็นเฉพาะ published/archived-from-published ที่ audience เป็น `family`; ไม่เห็น draft ของผู้อื่นหรือ group-only content
   - Media: เฉพาะที่ถูกอ้างอิงโดย members ที่รวม (portrait/card), memories ที่รวม (draft/published scenes/cover) หรือ boards objects ที่รวม; ต้องเป็น `familyId` เดียวกัน, `status=ready`, `visibility=visible`, `consentHold=false`; ไฟล์ที่หาย/เกิน limit ถูกข้าม; media ของ memory/group ที่ไม่ถูก include หรือ hidden/consent-hold ไม่ถูกดึง
   - `computeFamilyExportDigest` SHA-256 ของ snapshot; ไม่มี secret/auth fields/storageKey ใน manifest
4. **Manifest/ZIP (`family-export-manifest.ts`, `family-exports.ts`):**
   - manifest v1 scope `family_current_rights`, `included: [family, members, relationships, visibleMemories, boards, mediaFiles]`, media entries + `filePath`, notes; ไม่มี `storageKey`
   - artifact key ใหม่ `exports/family/<familyId>/<exportId>/export.zip` (`createFamilyExportArtifactKey`); ZIP builder เดิม (stored/CRC32); filename download `our-roots-family-export-<exportId>.zip`
   - synchronous bounded generation (limit เดิม 50 MiB / 200 media files); สำเร็จ → `ready` + `artifactKey/Bytes/Sha256/sourceDigest`; ล้มเหลว → `failed` (`export_failed`/`export_too_large`) + audit `export_failed` (familyId แนบ)
   - Detail: เป็นเจ้าของ job (`actorUserId=actor`) + familyId + kind family + ยังมีสิทธิ์ export ใน Family ปัจจุบัน; job ของ FO/SA คนอื่นในครอบครัวเดียวกัน → 404 generic
   - Download: ตรวจสิทธิ์ซ้ำ → lazy expire → invalidated/expired/not-ready → recompute snapshot digest; ถ้าเปลี่ยน → atomic invalidate (`status=expired`, `invalidatedAt`, `invalidationReason=source_changed`) + audit `export_invalidate` + ลบ artifact best-effort + 409 `EXPORT_INVALIDATED`; integrity sha/bytes; audit `export_download` success; stream ZIP (`application/zip`, attachment, `private, no-store`, `Content-Length`, `nosniff`) ทุกครั้ง — ไม่มี static URL
   - Audit create/download/deny/invalidate/expire/failed แนบ `familyId` ของ job; `export_deny` reasons: `invalidated`, `expired`, `failed`, `not_ready`, `artifact_missing`, `artifact_unavailable`, `artifact_integrity`, `access_revoked`
5. **Routes:** `src/app/api/families/[familyId]/exports/route.ts` (POST create), `.../[exportId]/route.ts` (GET detail), `.../[exportId]/download/route.ts` (POST binary); idempotency action ใหม่ `families.exports.create`; schema `createFamilyExportInputSchema` (empty strict object)

## ไฟล์

- Shared/refactor: `src/server/exports/export-job-helpers.ts` (ใหม่), `src/server/exports/me-exports.ts`, `src/server/exports/export-storage-keys.ts` (+ `createFamilyExportArtifactKey`), `src/domain/constants/idempotency.ts`, `src/domain/schemas/exports.ts`
- Family export: `src/server/exports/family-export-snapshot.ts`, `src/server/exports/family-export-manifest.ts`, `src/server/exports/family-exports.ts` (+ `family-exports.integration.test.ts`)
- Routes: `src/app/api/families/[familyId]/exports/route.ts`, `.../[exportId]/route.ts`, `.../[exportId]/download/route.ts`
- Docs: ADR-0215, README/STATUS/PROGRESS/work-plan/shared-code-registry/implementation-tasks-draft
- **ไม่มี:** schema/migration/dependency/Worker change; ไม่มี UI/preview route

## หลักฐาน

- Checks: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test` **728 passed / 73 skipped** (+1 skipped integration จาก 728/72), `pnpm build` ผ่าน
- Targeted integration:
  - `family-exports.integration.test.ts` **1 passed** (dev DB + in-memory storage; 90.30s): editor/viewer create 403, outsider/missing family 404; owner create ready + artifactKey/audit; active conflict 409 ทั้ง family ใหม่และ user export (shared slot); download ZIP manifest: members ไม่รวม deleted, relationships active, memories = published family edition + owner draft family (ไม่รวม group-only published/draft; PFamily manifest ไม่มี draft text ที่ไม่ควรรั่ว), boards+payload, media = FAMILY referenced ready/visible/non-consent (fam/board/portrait/card) ไม่รวม hidden/consent/group-only; storageKey/password/sessionId ไม่ปรากฏใน manifest; editor detail/download 403, outsider 404, SA อ่าน job ของ owner ไม่ได้ (404), SA สร้าง/ดาวน์โหลดของตัวเองได้ (เห็นเฉพาะ published family, ไม่มี draft/group); source change → 409 `EXPORT_INVALIDATED` + expired/invalidatedAt/source_changed + ลบ artifact + audit + create ใหม่ manifest อัปเดต; role owner ถูกเปลี่ยนเป็น editor → download 403 + audit `export_deny` reason `access_revoked`; คืน role + expiry → detail expired + download 409 `EXPORT_EXPIRED` + audit expire
  - `me-exports.integration.test.ts` **2 passed** หลัง refactor helper (56.92s)
- API smoke `smoke-family-exports-api.mjs` **PASS รอบสุดท้าย** (production build + dev DB + real R2 + temp owner/editor/outsider/family/member):
  - editor create 403, outsider 404; missing Idempotency-Key → `IDEMPOTENCY_KEY_REQUIRED`; owner create → 202 ready kind family/format zip/familyId/expiry 7 วัน/fileSize>0; DB artifactKey `exports/family/<familyId>/<exportId>/export.zip` + sha256/sourceDigest + audit create 1; replay key เดิม → same id job count 1
  - family active conflict 409 + owner `/api/me/exports` 409 (shared slot); detail owner 200, missing UUID 404, editor 403, outsider 404
  - download owner 200 `application/zip` + `Content-Disposition our-roots-family-export-<id>.zip` + `private, no-store`; ZIP manifest family name/member nickname/exportedBy; audit download 1; editor download 403, outsider 404
  - update member nickname → download 409 `EXPORT_INVALIDATED` + DB expired/invalidated/source_changed + audit invalidate 1; create ใหม่ 202 + download manifest nickname ใหม่
  - เปลี่ยน owner membership เป็น family_editor → download 403 + audit `export_deny` reason `access_revoked` 1; คืน role; ตั้ง expiresAt อดีต → detail expired + download 409 `EXPORT_EXPIRED`; cleanup users 0/families 0/exportJobs 0/rateLimit 0
  - หมายเหตุ: smoke run แรกได้ 400 เพราะ test key `fexp-ed-...-0001` ยาว 21 ตัว (<22 ตาม `IDEMPOTENCY_POLICY.keyRegex`) — แก้ key ใน smoke script เท่านั้น (ไม่ใช่บั๊กแอป) แล้ว PASS

## ข้อจำกัด / ต่อไป

- **ยังไม่มี:** Family export list route (`GET /api/families/{familyId}/exports`), tree PDF (`/api/families/{familyId}/tree/exports`), UI, async worker/queue, scheduled cleanup ลบ artifact expired, deletion ledger hooks, export artifact storage accounting/quota Ops20, production/proof deploy
- Access: FO ต้องเป็น `family_owner` และมี effective capability `export.family` (explicit deny override ถอดสิทธิ์ได้); SA ไม่ต้องเป็นสมาชิกแต่ scope จำกัดเฉพาะ family-audience published/archived (ไม่เห็น draft ผู้อื่น/group-only); capability deny path ใช้ `actorHasCapability` แต่ integration/smoke ทดสอบผ่านการเปลี่ยน role (ยังไม่มี smoke แยก explicit capability deny)
- Snapshot boards รวม objects ทั้งหมดของ board ใน Family (family-visible) รวม `payload`; media เฉพาะที่อ้างอิงและ visible/ready/no consent-hold; derived variants/thumbnails ไม่รวม; ไฟล์ media ที่หาย/เกิน limit ถูกข้าม (manifest ตามจริง); ยังไม่มี Capsule (ฟีเจอร์ยังไม่มีในระบบ)
- Invalidation เป็น whole-artifact digest (เปลี่ยนอะไรใน Family scope ที่ผู้ขอเห็น → invalidate ทั้งไฟล์); digest จาก DB snapshot ไม่รวม storage bytes; detail/download job ของผู้ใช้คนอื่นใน Family เดียวกัน = 404; การถูกปฏิเสธก่อนถึง job lookup (เช่น editor เรียก create/detail) ไม่มี audit `export_deny` (มีเฉพาะกรณี job ของตนถูกถอนสิทธิ์/สถานะ/expiry/invalidated)
- Synchronous bounded generation (คืน 202), limits 50 MiB/200 files provisional; lazy expiry ไม่ลบ object ของ job ที่หมดอายุ (cleanup job Ops/IT-019)
- Smoke ใช้ R2 จริง; artifact ของ job ที่ expired/invalidated: invalidated ถูกลบ, expired ยังคงอยู่ใน dev bucket จน cleanup job มา (prod ยังไม่ deploy)
