# ADR-0220 — IT-016 increment 17: Export create rate-limit bucket

วันที่: 2027-01-02
สถานะ: implemented + verified + committed 2027-01-02 (code `e0af0fe`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0156](0156-it016-mutation-and-media-access-rate-limits.md), [ADR-0158](0158-it016-upload-initiate-and-concurrency-limits.md), [ADR-0206](0206-it016-upload-retry-rate-limit.md), [ADR-0214](0214-it017-user-export-backend-increment-1.md), [ADR-0215](0215-it017-family-export-backend-increment-2.md), [work-plan.md](../work-plan.md) IT-016

## บริบท / ขอบเขต

- ADR-0156 (IT-016 increment 5) ระบุ bucket ที่ยังไม่ทำไว้รวม **export create 10/ชม./user + 1 active**; IT-017 ทำ export module (user/family create/download/cleanup) แล้ว แต่ create ยังถูกจำกัดเพียง generic mutation bucket 120/นาที/user + fresh session + K2 idempotency + 1 active slot เท่านั้น
- export create เป็นงานหนัก (snapshot + สร้าง ZIP + เก็บ artifact R2) — รอบนี้เพิ่ม **export-create bucket 10 ครั้ง/ชั่วโมง/user** (provisional v1 candidate ตาม D5e/ADR-0156; ยังไม่ freeze ตาม OPEN-06) โดยใช้ shared `auth_rate_limit` เดิม
- **ไม่อยู่ในรอบนี้:** bucket realtime commands/capsule-OD reads/reauth/recovery, style `unsafe-inline`, log sink/retention/alerting (Ops/IT-019), production HTTPS/full suites; **ไม่มี schema/migration/dependency/Worker/API contract/UI change**; ไม่เปลี่ยน one-active-job slot, K2 idempotency, authorization หรือ audit เดิม

## การตัดสินใจ / Implementation

1. **`src/domain/constants/auth.ts`:** `AUTH_RATE_LIMITS.exportCreateByUser = { windowSeconds: 60 * 60, max: 10 }` (comment provisional; ใช้ร่วม user + family export create)
2. **`src/server/rate-limit/export-create-rate-limit.ts` (ใหม่):**
   - `EXPORT_CREATE_USER_RATE_LIMIT_KEY_PREFIX = "export-create-user:"`
   - `buildExportCreateUserRateLimitKey(userId)` → prefix + userId
   - `guardExportCreateUserRateLimit(db, userId, now?)` ใช้ `consumeFixedWindowRateLimit` (shared `auth_rate_limit`) → เกิน cap → 429 `RATE_LIMITED` + `retryAfterSeconds`/`Retry-After`
3. **Routes:** เรียก guard หลัง origin/CSRF + `requireFreshUserSession` (mutation bucket ทำงานก่อน) และก่อน `readOptionalJsonBody`/`parseRequestInput`/`executeIdempotentMutation` ทั้งสอง route:
   - `src/app/api/me/exports/route.ts` POST
   - `src/app/api/families/[familyId]/exports/route.ts` POST (หลัง `await context.params` เพื่ออ่าน `familyId`; guard ใช้ `actor.id`) — ทั้งสองใช้ key เดียวกันต่อ user (shared bucket ข้าม kind)
   - request ที่ guard ปฏิเสธ 429 ก่อนแตะ body/idempotency/export job; request ที่ผ่าน guard (แม้ต่อมาจะ validation error หรือ replay) ถูกนับใน bucket
4. **Tests:** `export-create-rate-limit.test.ts` 3 tests (constants/key, allowed ที่ขอบ cap 10, exceeded → 429 `RATE_LIMITED` + retryAfterSeconds 3000) + `mutation-route-rate-limit-coverage.test.ts` เพิ่ม wiring test ว่า me + family export create routes เรียก `guardExportCreateUserRateLimit(db, actor.id)`

## หลักฐาน

- Checks: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test` **755 passed / 75 skipped** (+4 จาก 751), `pnpm build` ผ่าน
- API smoke `smoke-export-create-rate-limit.mjs` (production build `next start` + dev DB `foundation_dev`; temp user clone credential hash + login API) — **PASS run2**:
  - seed `auth_rate_limit` key `export-create-user:<userId>` count 10 `lastRequest=now` → `POST /api/me/exports` (`{}` + Origin/CSRF/Idempotency-Key) → **429** code `RATE_LIMITED`, `retryAfterSeconds`/`Retry-After` 3597 (ภายใน 1–3600), bucket count 11, `export_job` ของ user = 0
  - `POST /api/families/<uuid>/exports` ขณะ bucket เดิม → **429** `RATE_LIMITED`, bucket count 12 (shared bucket ต่อ user), `export_job` = 0
  - ลบ bucket row → `POST /api/me/exports` ด้วย body `{bad:true}` → **422** `VALIDATION_FAILED` (ไม่ใช่ 429; guard ผ่านแล้ว) + bucket count 1, `export_job` = 0
  - ลบ bucket row → `POST /api/families/<uuid>/exports` body เดิม → **422** `VALIDATION_FAILED` + bucket count 1
  - cleanup: users 0, exportJobs 0, auth_rate_limit 0
  - หมายเหตุ run1: smoke คาด invalid body เป็น HTTP 400 แต่ envelope validation จริงเป็น 422 — แก้เฉพาะ smoke script, ไม่ใช่บั๊กแอป
- **ยังไม่รัน:** full DB integration suites, full e2e/security/perf suites, production HTTPS/Neon latency, retry loop จริง 10 ครั้งกับ R2, Firefox/Safari/device/axe

## ข้อจำกัด / ต่อไป

- ค่า 10/ชม./user เป็น provisional ตาม ADR-0156/D5e/OPEN-06 ยังไม่ freeze — ต้องพิสูจน์กับ environment จริง/ผู้ใช้จริง
- Fixed window slides จาก last allowed request; rejected requests ยังเพิ่ม count แต่ไม่เลื่อน anchor (เหมือน bucket อื่น); row ถูก prune โดย opportunistic ของ Better Auth; เป็น DB upsert ต่อ request (เพิ่ม latency เล็กน้อย)
- Guard อยู่ก่อน body validation/idempotency — request ที่ invalid body หรือ replay ที่ถูกปฏิเสธ/ผ่าน guard จะกิน quota เช่นเดียวกับ upload retry bucket; one-active-job slot ยังตรวจใน service (ไม่นับใน bucket นี้)
- Bucket เป็นต่อ user ไม่แยก family/kind (ตั้งใจให้ user export + family export ใช้โควตารวมกันตามข้อความ export 10/ชม./user); ยังไม่มี `RateLimit-*` headers นอกจาก `Retry-After`
- **ยังไม่ทำ:** bucket realtime commands/capsule-OD/reauth/recovery, style unsafe-inline, log sink/retention/alerting (Ops/IT-019), production HTTPS, full suites; งาน IT-017 tree PDF/Ops scheduler, IT-018 action mapping/Ops ยังค้าง
