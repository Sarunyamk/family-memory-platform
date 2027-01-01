# ADR-0206 — IT-016 increment 14: Upload retry-specific rate-limit bucket

วันที่: 2027-01-01
สถานะ: implemented + verified + committed 2027-01-01 (code `6c4442a`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0158](0158-it016-upload-initiate-and-concurrency-limits.md), [ADR-0156](0156-it016-mutation-and-media-access-rate-limits.md), [work-plan.md](../work-plan.md)

## บริบท / ขอบเขต

- ต่อจาก ADR-0158 (upload initiate 20/ชม./user + concurrent 3) — retry ของ upload (`POST /api/families/{familyId}/media-uploads/{uploadId}/retry`) ไม่ถูกนับในโควตา initiate เพราะใช้ upload row เดิม และมีเพียง concurrency 3 + mutation bucket 120/min/user เท่านั้น ทำให้ retry loop ไม่มี bucket เฉพาะ
- รอบนี้เพิ่ม **retry-specific bucket** ตามรายการค้าง IT-016 แบบแคบ: **20 retries/ชั่วโมง/user** (provisional v1 candidate; ยังต้องพิสูจน์กับ environment จริงตาม OPEN-06)
- **ไม่อยู่ในรอบนี้:** export create/realtime commands/capsule/OD reads/reauth buckets, page access log/log sink, CSP Report-Only, production HTTPS/full suites; ไม่มี schema/migration/dependency/Worker change; ไม่เปลี่ยน concurrency/idempotency/authorization เดิม

## การตัดสินใจ / Implementation

1. **`src/domain/constants/auth.ts`:** `AUTH_RATE_LIMITS.mediaUploadRetryByUser = { windowSeconds: 60 * 60, max: 20 }` (comment ว่าเป็น provisional retry-specific bucket)
2. **`src/server/rate-limit/upload-retry-rate-limit.ts` (ใหม่):**
   - `MEDIA_UPLOAD_RETRY_USER_RATE_LIMIT_KEY_PREFIX = "upload-retry-user:"`
   - `buildMediaUploadRetryUserRateLimitKey(userId)` → prefix + userId
   - `guardMediaUploadRetryUserRateLimit(db, userId, now?)` ใช้ `consumeFixedWindowRateLimit` (shared `auth_rate_limit` table) → เกิน cap → 429 `RATE_LIMITED` + `retryAfterSeconds`/`Retry-After`
3. **`src/app/api/families/[familyId]/media-uploads/[uploadId]/retry/route.ts`:** เรียก guard หลังตรวจ UUID + `requireFreshUserSession` และก่อน `executeIdempotentMutation`/`retryMediaUpload` → request ที่ถูกปฏิเสธไม่แตะ upload row/temp object; replay/authorization ยังเป็น K1 ตามเดิม
4. **Tests:** `upload-retry-rate-limit.test.ts` (3 tests: constants/key, allowed ≤20, 429 retryAfterSeconds ตาม window) + `mutation-route-rate-limit-coverage.test.ts` เพิ่ม wiring test ว่า retry route เรียก `guardMediaUploadRetryUserRateLimit(db, actor.id)`

## หลักฐาน

- `pnpm format:check` ผ่าน, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test` **690 passed / 63 skipped** (+4 จาก 686), `pnpm build` ผ่าน
- API smoke `smoke-upload-retry-rate-limit.mjs` **PASS run1** (production build + dev DB `foundation_dev`; temp user + login API):
  - seed `auth_rate_limit` key `upload-retry-user:<userId>` count 20 → POST retry (UUID ปลอม) → **429** code `RATE_LIMITED`, `retryAfterSeconds`/`Retry-After` 3597 ภายใน 3600, bucket row count 21, `media_upload` ไม่ถูกสร้าง/แก้
  - ลบ bucket row → POST retry อีกครั้ง → **404** (guard ผ่านแล้วไป authorization ต่อ), bucket row count 1 (allowed path ถูกนับ)
  - cleanup: `it_url_%` users 0, `auth_rate_limit` 0
- ข้อจำกัด: ค่า 20/ชม./user เป็น provisional ยังไม่ freeze (OPEN-06) และยังไม่ได้ทดสอบ retry loop จริง 20 ครั้งกับ R2 (smoke seed bucket เพื่อตรวจ wiring; logic window ตรวจใน unit test); retry ยังมี concurrency 3 + K1 idempotency + mutation 120/min/user ตามเดิม; ยังไม่ทำ bucket อื่น/rate limits production proof/full suites
