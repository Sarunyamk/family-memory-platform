# ADR-0216 — IT-017 increment 3: Export artifact cleanup/retention backend + internal cleanup hook

วันที่: 2027-01-02
สถานะ: implemented + verified + committed 2027-01-02 (code `ff37038`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0214](0214-it017-user-export-backend-increment-1.md), [ADR-0215](0215-it017-family-export-backend-increment-2.md), [ADR-0007](0007-privacy-consent-retention-export-deletion.md), [api-access-export-contract.md](../api-access-export-contract.md), [api-reference-cleanup-contract.md](../api-reference-cleanup-contract.md), [work-plan.md](../work-plan.md)

## บริบท / ขอบเขต

- ต่อจาก IT-017 increment 1–2 เป็น **increment 3 backend slice**: ปิดช่องว่าง retention ของ export artifact ตาม ADR-0007/CLEAN-09 (7 วัน) — ลบไฟล์จริงใน private R2 เมื่อ job `expired`/`failed` + ให้ lazy expiry/invalidation ลบไฟล์และล้าง reference จริง + เพิ่ม internal cleanup hook สำหรับ scheduler
- **ไม่มี schema/migration/dependency/Worker change**; ใช้ ExportJob fields เดิม (`artifactKey`/`artifactBytes` ถูก clear เมื่อลบไฟล์สำเร็จ)
- **ไม่อยู่ในรอบนี้:** ตั้ง scheduler/cron จริง (Ops/IT-019), UI, tree PDF, deletion ledger hooks, export artifact storage accounting/quota Ops20, DB row retention/purge ของ export_job, production deploy

## การตัดสินใจ / Implementation

1. **Constants/env:**
   - `EXPORT_CLEANUP_DEFAULT_BATCH = 50`, `EXPORT_CLEANUP_MAX_BATCH = 200`; `EXPORT_AUDIT_ACTIONS.cleanup = "export_cleanup"` (proposal เพิ่มจาก draft catalog)
   - `EXPORT_CLEANUP_SECRET` optional secret ใน `server/env.ts` (`blankOptionalSecret`) + `.env.example` placeholder; ถ้าไม่ตั้ง secret → route คืน 503 generic; ถ้าไม่ตรง/ไม่มี Bearer → 401 (ใช้ `internalBearerMatches` constant-time เดิม)
2. **Cleanup service (`src/server/exports/export-cleanup.ts`):**
   - `cleanupExpiredExportArtifacts({ db, storage, requestId, now?, limit? })`: เลือก job `status in (expired, failed)` และ `artifactKey != null` เรียง `expiresAt asc, id asc` จำกัด batch (default 50, clamp 1–200); ต่อ job: `storage.deleteObject({key})` → สำเร็จ `updateMany` where id+artifactKey เดิม+status expired/failed ตั้ง `artifactKey=null`, `artifactBytes=null`, `updatedAt=now` → audit `export_cleanup` (`actorUserId null`, `actorRoleSummary "system"`, `familyId`, target export_job, `changeSummary { kind, format, previousStatus, artifactDeleted: true }` ไม่มี key/URL/ไฟล์); ถ้า delete ล้มเหลว → ไม่แตะ row, นับ `failed`, รอ run ถัดไป; idempotent (row ที่ไม่มี artifactKey แล้วไม่ถูก scan)
   - คืน `{ scanned, cleaned, failed }` (ไม่คืน key/error รายละเอียด)
3. **Lazy expiry/invalidation ลบไฟล์จริง:**
   - `expireOverdueExportsForActor(db, { ..., storage? })`: หลัง mark `expired` ถ้ามี `storage` และ `artifactKey` → best-effort `deleteObject`; สำเร็จ → clear `artifactKey`/`artifactBytes`; audit `export_expire` เพิ่ม `artifactDeleted: true|false` (ถ้าไม่มี storage/ลบไม่สำเร็จ = false → artifactKey คงไว้ให้ cleanup hook)
   - `downloadUserExport` / `downloadFamilyExport` ส่ง `storage` เข้า expire helper (download path ลบไฟล์ทันทีเมื่อพบว่าเลยกำหนด); list/get/detail (ไม่มี storage) ยัง mark expired อย่างเดียวแล้วรอ cleanup hook
   - Invalidation (`source_changed`) ของ user/family: หลัง `deleteObject` สำเร็วจึง clear `artifactKey`/`artifactBytes` เพิ่ม (ถ้าลบพลาด artifactKey คงไว้ให้ cleanup retry) — still status `expired` + `invalidatedAt`/`invalidationReason`
4. **Internal cleanup hook (`src/app/api/internal/exports/cleanup/route.ts`):**
   - `POST` เท่านั้น; `runApiRoute`; ตรวจ secret → `getPrisma()` + `getMediaObjectStorage()` → `cleanupExpiredExportArtifacts` → JSON envelope `{ scanned, cleaned, failed }`; ไม่มี session/cookie/CSRF (Bearer-only) จึงเพิ่ม exemption ใน `mutation-route-csrf-coverage.test.ts` และ `mutation-route-rate-limit-coverage.test.ts` (size 8) พร้อมเหตุผล; access-log coverage ผ่าน `runApiRoute` ตามปกติ; ไม่ log Authorization/secret
5. **Tests:**
   - `export-cleanup.integration.test.ts` (2 tests, dev DB + InMemory storage): cleanup expired/failed deletes objects + clears artifactKey/bytes + audit `export_cleanup` + idempotent rerun + ready job untouched; failed delete → failed count/row intact → retry สำเร็จ; lazy expiry with storage deletes object + audit `artifactDeleted: true`; lazy expiry without storage keeps key + audit `artifactDeleted: false` → cleanup hook ลบต่อได้
   - Coverage tests อัปเดต exemption ใหม่ + unit/env/shared tests เดิมผ่านทั้งหมด

## ไฟล์

- Domain/env: `src/domain/constants/exports.ts`, `src/server/env.ts`, `.env.example`
- Server: `src/server/exports/export-job-helpers.ts`, `src/server/exports/export-cleanup.ts` (+ `export-cleanup.integration.test.ts`), `src/server/exports/me-exports.ts`, `src/server/exports/family-exports.ts`
- Route: `src/app/api/internal/exports/cleanup/route.ts`
- Tests coverage: `src/server/http/mutation-route-csrf-coverage.test.ts`, `src/server/http/mutation-route-rate-limit-coverage.test.ts`
- Docs: ADR-0216, README/STATUS/PROGRESS/work-plan/shared-code-registry/implementation-tasks-draft
- **ไม่มี:** schema/migration/dependency/Worker change; ไม่มี UI/preview route

## หลักฐาน

- Checks: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test` **728 passed / 75 skipped** (+2 skipped integration จาก 728/73), `pnpm build` ผ่าน; coverage tests ผ่านพร้อม exemption ใหม่ (size 8)
- Targeted integration `src/server/exports/export-cleanup.integration.test.ts` **2 passed** (15.77s)
- API smoke `smoke-export-cleanup-api.mjs` **PASS run1** (production build + dev DB + real R2 + server started with `EXPORT_CLEANUP_SECRET`):
  - POST `/api/internal/exports/cleanup` ไม่มี Bearer → 401; Bearer ผิด → 401
  - สร้าง user export ผ่าน API → 202 ready (fileSize>0); SQL ตั้ง job เป็น expired/เลยกำหนด → เรียก cleanup hook ด้วย Bearer ถูก → 200 `{ scanned>=1, cleaned>=1, failed:0 }`; DB artifactKey/artifactBytes เป็น null, status expired, audit `export_cleanup` 1; เรียกซ้ำไม่ audit เพิ่ม (idempotent)
  - สร้าง export ใหม่ → ready; SQL ตั้ง expiresAt อดีต (status ยัง ready) → POST download ได้ 409 `EXPORT_EXPIRED`; DB status expired + artifactKey/artifactBytes null (lazy expiry ลบไฟล์จริง) + audit `export_expire` changeSummary `artifactDeleted: true`
  - cleanup users 0/exportJobs 0/rateLimit 0

## ข้อจำกัด / ต่อไป

- **ยังไม่มี:** scheduler/cron เรียก internal cleanup hook (Ops/IT-019), UI, tree PDF, deletion ledger hooks, export artifact storage accounting/quota (Ops20), DB export_job retention/purge, production deploy
- Lazy expiry บน list/get/detail (ไม่มี storage param) ยังไม่ลบไฟล์ทันที — mark `expired` แล้วรอ internal cleanup hook/ download ครั้งถัดไป; `artifactDeleted` ใน audit `export_expire` เป็น false ในกรณีนั้น
- Cleanup hook เป็น Bearer-only ไม่มี rate limit (exempted จาก generic mutation bucket) — ควรเพิ่ม rate limit/observability เมื่อ wired scheduler; secret optional ถ้าไม่ตั้ง route 503; ไม่ log authorization/secret
- `export_cleanup` เป็น audit action proposal เพิ่มจาก draft catalog; cleanup response มีแค่ counts; ลบไฟล์ R2 แล้ว clear artifactKey/Bytes แต่ row export_job ยังเก็บ metadata/audit ตาม retention ที่ยังไม่ freeze (Ops20)
- ไม่มี browser/UI proof; full e2e/integration/security/perf suites ไม่ได้รัน
