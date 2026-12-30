# ADR-0158 — IT-016 increment 7 Upload initiate hourly limit + concurrent upload cap

วันที่: 2026-12-31
สถานะ: implemented + verified + committed 2026-12-31 (code `4a5da29`); docs commit แยก topic
เกี่ยวข้อง: [ADR-0157](0157-it016-structured-server-logging-and-redaction.md), [ADR-0156](0156-it016-mutation-and-media-access-rate-limits.md), [ADR-0155](0155-it016-login-rate-limit-alignment.md), [ADR-0046](0046-v1-freeze-and-phase0-gate.md), [ADR-0039](0039-phase0-route-and-technical-defaults-signoff.md), [api-cross-cutting-contract.md](../api-cross-cutting-contract.md) §2.3, [api-parameter-register.md](../api-parameter-register.md) §7, [work-plan.md](../work-plan.md) IT-016

## บริบท / ขอบเขต

- ต่อจาก IT-016 increment 4–6 (login, mutation/media access, structured logging) — contract §2.3 / api-parameter-register §7 ระบุ upload bucket เป็น **upload initiate 20 ครั้ง/ชั่วโมง/user + concurrent 3** (D5e provisional; ยังไม่ freeze ตัวเลข)
- ก่อนรอบนี้ไม่มี rate limit/concurrency cap สำหรับ upload initiate/retry เลย; ทั้ง 3 context (`board`, `member`, `memory_draft`) เรียก `initiateMediaUpload` ใน `src/server/media/media-uploads.ts` เป็นจุดเดียว จึงใส่ข้อจำกัดที่ service layer เพื่อครอบทุก route + replay ผ่าน idempotency ไม่ถูกนับซ้ำ (execute ไม่ทำงานบน replay)
- รอบนี้เป็น **IT-016 increment 7**:
  - **20 upload initiate/ชั่วโมง/user (rolling 60 นาที):** นับจาก `media_upload` rows ที่สร้างภายใน 60 นาทีล่าสุดของ uploader (rows ถูกเก็บถาวร; ไม่ใช้ `auth_rate_limit` เพราะ Better Auth prune แถวที่เก่ากว่า 15 นาที และไม่ใช้ audit event เพราะ append-only)
  - **Concurrent active uploads ≤ 3/user:** นับ `media_upload` ที่ `expiresAt > now` และ (a) `status = processing` หรือ (b) `status = uploading` และ `updatedAt` ภายใน 300 วินาที (`uploadUrlTtlSeconds` = อายุ presigned URL)
  - ทั้งสองเช็คทำใน transaction ใต้ advisory lock ต่อ user (`media-upload-limits:<userId>`) กัน race ของการ initiate/retry พร้อมกัน; เกิน → 429 `RATE_LIMITED` + `Retry-After` + `retryAfterSeconds`
  - `retryMediaUpload` ตรวจ concurrency ก่อนลบ temp object เดิม และตรวจซ้ำใน transaction ก่อน renew reservation; **ไม่นับ retry เข้าโควตา 20/ชม. ของ initiate** (แถวเดิม, ยังถูกจำกัดด้วย mutation 120/นาที/user + concurrency)
- **ไม่อยู่ในรอบนี้ / ค้างต่อ:**
  - Export create 10/ชม./user + 1 active (ยังไม่มีโมดูล export/IT-017), realtime commands 30/วิ/connection (Worker มี presence 10/วิ; command/other limits), capsule/OD reads 60/min/user (ยังไม่มี Capsule/OD routes), reauth/recovery flows
  - Retry-specific rate bucket (ถ้าต้องการแยกจาก initiate), upload complete/media processing rate, per-family/per-IP upload limits
  - Per-request access logging + log sink/retention/alerting (Ops/IT-019), CSP report-only/external image host allowlist, `style-src` unsafe-inline, production HTTPS verification, full security/e2e/integration suites

## การตัดสินใจ / Implementation

### 1. Policy constants (`src/domain/constants/media.ts`)

- เพิ่มใน `MEDIA_UPLOAD_POLICY` (document ว่าเป็น provisional D5e):
  - `maxAuthorizationsPerHourPerUser: 20`
  - `authorizationWindowSeconds: 60 * 60`
  - `maxConcurrentUploadsPerUser: 3`
  - `concurrencyRetryAfterSeconds: 30`

### 2. Upload limits helper (`src/server/media/media-upload-limits.ts` + test)

- `UPLOAD_LIMIT_LOCK_KEY_PREFIX = "media-upload-limits:"`; `lockUploadLimitsForUser(tx, userId)` → `acquireTransactionAdvisoryLock(tx, prefix + userId)`
- `calculateUploadInitiateRetryAfterSeconds(oldest, now)` = `max(1, ceil((oldest + 3600s - now)/1000))`
- `assertUploadInitiateRateLimit(db, userId, now)`:
  - `db.mediaUpload.findMany({ where: { uploaderId, createdAt: { gt: now - 3600s } }, orderBy: { createdAt: "asc" }, take: 20, select: { createdAt: true } })`
  - ถ้าได้ 20 rows → `throw rateLimitedError(calculateUploadInitiateRetryAfterSeconds(oldest, now))` ( oldest = แถวแรกที่ใกล้หลุด window สุด)
- `assertUploadConcurrencyAvailable(db, userId, now)`:
  - `db.mediaUpload.count({ where: { uploaderId, expiresAt: { gt: now }, OR: [{ status: "processing" }, { status: "uploading", updatedAt: { gt: now - 300s } }] } })`
  - ถ้า `>= 3` → `throw rateLimitedError(30)`
- `assertUploadLimitsAvailable(db, userId, now)` = เรียกสองตัวข้างต้น (initiate)
- Tests 5 เคส: policy constants, retry-after calculation, query shapes/allow below limits, 20 rows → 429 retryAfter 3000, active 3 → 429 retryAfter 30

### 3. Service integration (`src/server/media/media-uploads.ts`)

- `initiateMediaUpload` (หลัง membership/purpose/context authorizer ผ่าน, ใน transaction เดิม): `lockUploadLimitsForUser` → `assertUploadLimitsAvailable` → `mediaUpload.create` → reserve storage → audit
  - ถ้าเกิน limit, transaction rollback (ไม่มี upload row/reservation/audit) และ `ApiError` ถูกส่งผ่าน `runApiRoute` เป็น 429 envelope + `Retry-After`
  - replay ด้วย `Idempotency-Key` เดิมไม่ execute service → ไม่ consume quota ซ้ำ
- `retryMediaUpload`:
  - หลัง context authorizer: `assertUploadConcurrencyAvailable(db, actor.id, now)` ก่อนแตะ temp object เดิม
  - ใน transaction: `lockUploadLimitsForUser` → `assertUploadConcurrencyAvailable` ซ้ำก่อน `renewMediaUploadStorageReservation`/update/audit
  - ไม่เรียก `assertUploadInitiateRateLimit` (retry ไม่ใช่ initiate ใหม่)
- ไม่มี schema/migration/dependency/Worker change; ใช้ `media_upload` rows + `storage_reservation` เดิม; ข้อจำกัด 20/ชม. นับทุก status ของ upload row ที่สร้างในชั่วโมงล่าสุด (completed/cancelled/failed ก็ยังนับจนพ้น 1 ชม.)

## หลักฐาน

- Unit: **525 passed / 50 skipped** (166 passed / 14 skipped files; +5 tests `media-upload-limits.test.ts`) — `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test`, `pnpm build` ผ่าน; ไม่มี dependency/schema/migration/Worker change
- Targeted smoke `smoke-it016-inc7-upload-limits.mjs` (production build `next start` + dev DB `foundation_dev`; owner fixture + temp board `IT016-UP-%`; log `smoke-it016-inc7-run4.log`) — **PASS** (runs 1–3 เป็น fixture/idempotency-key/append-only cleanup bugs ของ script เอง; แก้ script แล้วผ่าน run4):
  - `POST .../boards/{boardId}/media-uploads` 3 ครั้งแรก → 201 + presigned URL + `media_upload` status uploading 3 rows
  - ครั้งที่ 4 → **429** `RATE_LIMITED` + `Retry-After: 30` + `retryAfterSeconds: 30`; ไม่มี upload row ใหม่ (count ยัง 3)
  - `DELETE .../media-uploads/{uploadId}` (cancel) 1 รายการ → 204 + status cancelled; initiate ครั้งที่ 4 ใหม่ → 201 (slot ว่าง)
  - seed `media_upload` 20 rows (cancelled, createdAt กระจายใน 19 นาทีล่าสุด) → initiate → **429** `RATE_LIMITED` + `Retry-After: 2357` (ภายใน 60–3600 วินาที ตามอายุ oldest row) + `retryAfterSeconds` ตรงกัน; ลบ seeded rows → initiate → 201
  - cleanup: ยกเลิก upload ทั้งหมดผ่าน route (release reservation), ลบ temp upload/reservation/idempotency/rate limit; `reservedBytes` ของ family storage pool = 71464 ก่อนและหลังเท่ากัน; `leftoverUploads` 0; `check-it013d-cleanup.mjs` → fixtureBoards 0, familyBoards 0, viewerUsers 0, orphanUploads 0, existingMedia 1, rateLimit 0, orphanBoardObjects 0
  - หมายเหตุ: audit_event ของ upload initiate/cancel ที่เกิดจาก smoke ยังอยู่ใน dev DB ตาม append-only trigger (ไม่ถูกลบ; ไม่ได้นับใน rate limit แล้ว); smoke ไม่ได้ seed audit event แล้ว
- **ยังไม่รัน:** full DB integration suites (`media-foundation`/`media-duplicate`/`media-library`/`it012` ที่สร้าง upload หลายรายการต่อ user อาจต้องปรับ cleanup/seed ถ้ารันจริง — ยังไม่ได้รัน), full e2e/security/perf suites, production HTTPS/Vercel/Neon latency, 10 editors/gallery burst จริง, Firefox/Safari/device/axe; smoke scripts เดิมไม่ได้รันซ้ำ (ไม่มีการ initiate upload เกิน 3/20 ใน run ปกติ)

## ข้อจำกัด / ต่อไป

- **นับตาม `media_upload` createdAt:** completed/cancelled/failed uploads ยังนับในโควตา 20/ชม. จนครบ 1 ชม. (ตรงตาม initiate cap); retry ไม่นับเข้าโควตานี้ — retry loop ยังถูกจำกัดด้วย mutation 120/นาที/user + concurrency 3 + ต้องมี upload สถานะ failed/cancelled/expired; ถ้าต้องการเข้มขึ้นให้เพิ่ม bucket เฉพาะ retry
- **Concurrency active definition:** uploading count เฉพาะที่ `updatedAt` ภายใน 5 นาที (presigned URL TTL) และ `expiresAt > now`; uploading row ที่ค้างเกิน 5 นาที (URL หมดอายุ) ไม่ block การเริ่ม upload ใหม่ (แต่ยังถูก cleanup ที่ 24 ชม. ตามเดิม); processing count ตราบใดที่ `expiresAt > now`
- **Advisory lock ต่อ user:** serialize initiate/retry ต่อ user; เพิ่ม latency เล็กน้อยเมื่อมี request พร้อมกัน; ยังไม่วัด free-tier/Neon; query `media_upload` by uploaderId/createdAt ใช้ index เดิม (`familyId,uploaderId`) ยังไม่เพิ่ม index (ถ้าข้อมูลเยอะอาจต้อง migration)
- **429 concurrency Retry-After = 30 วินาทีคงที่:** เป็น heuristic ไม่ใช่เวลาที่ upload จะเสร็จจริง; hourly Retry-After คำนวณจาก createdAt ของแถวที่เก่าที่สุดใน 20 แถว
- **Queued upload:** ยังไม่มีคิว/รอคิว; ตอบ 429 ทันที
- **ยังไม่ทำ:** export create, realtime commands, capsule/OD reads, reauth/recovery buckets, retry-specific bucket, per-request access logging + log sink ops, CSP report-only/external image host allowlist, `style-src` unsafe-inline, production HTTPS verification, full suites
