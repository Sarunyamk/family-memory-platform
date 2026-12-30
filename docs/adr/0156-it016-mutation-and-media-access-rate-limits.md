# ADR-0156 — IT-016 increment 5 Authenticated mutation rate limit + media access URL buckets

วันที่: 2026-12-31
สถานะ: implemented + verified + committed 2026-12-31 (code `82e7902`); docs commit แยก topic
เกี่ยวข้อง: [ADR-0155](0155-it016-login-rate-limit-alignment.md), [ADR-0154](0154-it016-csrf-double-submit-and-cookie-policy.md), [ADR-0153](0153-it016-csp-nonce-and-strict-dynamic.md), [ADR-0046](0046-v1-freeze-and-phase0-gate.md), [ADR-0039](0039-phase0-route-and-technical-defaults-signoff.md), [api-cross-cutting-contract.md](../api-cross-cutting-contract.md) §2.3, [api-parameter-register.md](../api-parameter-register.md) §7, [work-plan.md](../work-plan.md) IT-016

## บริบท / ขอบเขต

- ต่อจาก IT-016 increment 4 (login rate-limit alignment, ADR-0155) — contract §2.3 / api-parameter-register §7 ระบุ bucket ที่ยังไม่ทำ:
  - authenticated mutation ทั่วไป **120 req/min/user** (429 + `Retry-After`)
  - read-like media access URL **300 req/min/user + burst 30/10s** (media access ใช้ POST เพื่อส่ง variant จึงต้องแยกจาก mutation bucket ไม่ให้ gallery/Life Book โหลดรูปหลายรูปแล้วชน 120/min)
- รอบนี้เป็น **IT-016 increment 5** เพิ่ม rate limit ส่วนกลางสำหรับ authenticated mutation ทุก route และ bucket เฉพาะ media access URL บน shared `auth_rate_limit` เดิม โดยไม่เพิ่ม dependency/schema/migration/Worker:
  - **Mutation bucket:** เพิ่มใน `requireCurrentUserSession` (ทุก protected mutation route ถูกบังคับใช้ `requireCurrentUserSession`/`requireFreshUserSession` อยู่แล้ว — ตรวจด้วย automated coverage test) → `guardMutationUserRateLimit` ข้าม safe methods (`GET`/`HEAD`/`OPTIONS`) และ consume key `mutation-user:<userId>` 120/60วิ; เกิน → 429 `RATE_LIMITED` + `Retry-After`
  - **Media access bucket:** route `/api/families/[familyId]/media/[mediaId]/access` ใช้ `requireCurrentUserSession(..., { skipMutationRateLimit: true })` แล้วเรียก `guardMediaAccessUserRateLimit` แยกต่างหาก — bucket 2 ชั้น `media-access-user:<userId>` 300/60วิ + `media-access-burst-user:<userId>` 30/10วิ (deny ที่ primary จะไม่แตะ burst)
- **ไม่อยู่ในรอบนี้ / ค้างต่อ:**
  - Upload initiate 20/ชม./user + concurrent 3, export 10/ชม./user, realtime commands 30/วิ/connection, capsule/OD reads 60/min/user, reauth 5/15นาที, recovery flow
  - CSP report-only/external image host allowlist, `style-src` unsafe-inline, structured logging/central redaction, production HTTPS verification, full security/e2e/integration suites

## การตัดสินใจ / Implementation

### 1. Constants (`src/domain/constants/auth.ts`)

- เพิ่มใน `AUTH_RATE_LIMITS` (bucket ทั้งหมดใช้ `auth_rate_limit` ร่วมกัน):
  - `mutationByUser: { windowSeconds: 60, max: 120 }`
  - `mediaAccessByUser: { windowSeconds: 60, max: 300 }`
  - `mediaAccessBurstByUser: { windowSeconds: 10, max: 30 }`

### 2. Mutation bucket (`src/server/rate-limit/mutation-rate-limit.ts` + test)

- `MUTATION_USER_RATE_LIMIT_KEY_PREFIX = "mutation-user:"`; `buildMutationUserRateLimitKey(userId)` = prefix + userId
- `guardMutationUserRateLimit(request, db, userId, now?)`:
  - `isSafeAuthMethod(request.method)` → return (ไม่แตะ DB)
  - `consumeFixedWindowRateLimit` เดิม key `mutation-user:<userId>`, window 60s, max 120
  - `!allowed` → throw `rateLimitedError(result.retryAfterSeconds)` (runApiRoute → 429 envelope + `Retry-After` header + `retryAfterSeconds`)

### 3. Session integration (`src/server/auth/current-session.ts`)

- `RequireSessionOptions = { skipMutationRateLimit?: boolean }`
- `requireCurrentUserSession(request, db = getPrisma(), options = {})`: หลัง `getCurrentUserSession` ผ่าน + Active user, ถ้า `options.skipMutationRateLimit !== true` → `await guardMutationUserRateLimit(request, db, current.user.id)`
- `requireFreshUserSession` เรียก `requireCurrentUserSession(request, db)` (ไม่ส่ง skip) → mutation ที่ต้อง reauth ถูกนับใน bucket เดียวกัน
- ผลลัพธ์: protected mutation route ทุกไฟล์ (82 ไฟล์) ได้ bucket อัตโนมัติโดยไม่ต้องแก้ทีละ route; safe GET routes ไม่ถูกนับ

### 4. Media access bucket (`src/server/rate-limit/media-access-rate-limit.ts` + test)

- `MEDIA_ACCESS_USER_RATE_LIMIT_KEY_PREFIX = "media-access-user:"`, `MEDIA_ACCESS_BURST_USER_RATE_LIMIT_KEY_PREFIX = "media-access-burst-user:"`
- `guardMediaAccessUserRateLimit(db, userId, now?)`: consume primary 300/60s ก่อน; ถ้า deny → throw 429 (Retry-After ≤60); ถ้าผ่าน → consume burst 30/10s; deny → throw 429 (Retry-After ≤10)
- route `src/app/api/families/[familyId]/media/[mediaId]/access/route.ts` เรียก `requireCurrentUserSession(request, db, { skipMutationRateLimit: true })` แล้ว `await guardMediaAccessUserRateLimit(db, actor.id)` ก่อน parse/issue signed URL — CSRF/Origin guard เดิมยังอยู่
- เหตุผลที่แยก: media access เป็น read-like POST; ถ้ารวมกับ mutation bucket อาจชน 120/min เมื่อหน้า gallery/Life Book/Board โหลดรูปหลายรูป; contract กำหนด bucket เฉพาะ 300/min + burst 30/10s

### 5. Coverage tests

- `src/server/rate-limit/mutation-rate-limit.test.ts` 4 เคส: constants/key, safe methods skip, allowed at limit, 429 + retryAfterSeconds
- `src/server/rate-limit/media-access-rate-limit.test.ts` 4 เคส: constants/prefixes, allow below both, primary deny short-circuits burst, burst deny retryAfterSeconds
- `src/server/http/mutation-route-rate-limit-coverage.test.ts`: สแกน mutation `route.ts` ทุกไฟล์ → ต้องมี `requireCurrentUserSession`/`requireFreshUserSession` (exempt 4: internal outbox flush Bearer, auth catch-all Better Auth rate limits, invite inspect/redeem public `guardInvitePublicRateLimit`); route ที่ใช้ `skipMutationRateLimit` ต้องมีเพียง media access route และเรียก `guardMediaAccessUserRateLimit`; ตรวจ `current-session.ts` เรียก `guardMutationUserRateLimit(request, db, current.user.id)`

## หลักฐาน

- Unit: **512 passed / 50 skipped** (162 passed / 14 skipped files; +11 tests จาก increment 4: mutation-rate-limit 4, media-access-rate-limit 4, coverage +3 tests) — `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test`, `pnpm build` ผ่าน; ไม่มี dependency/schema/migration/Worker change
- Targeted smoke `smoke-it016-inc5-mutation-rate-limit.mjs` (production build `next start` + dev DB `foundation_dev`; owner fixture; log `smoke-it016-inc5-run2.log`) — **PASS**:
  - seed `mutation-user:<ownerId>` count 120 → `POST /api/families/{id}/boards` (valid session + Origin + CSRF + Idempotency-Key) → **429** `RATE_LIMITED` envelope + `requestId` + `Retry-After: 58` + `retryAfterSeconds: 58`; ไม่มี board ถูกสร้าง
  - `GET /api/me` ด้วย session เดียวกัน → 200 (safe method ไม่ติด bucket)
  - read-like media access `POST /api/families/{id}/media/{mediaId}/access` `{variant:"thumbnail"}` ขณะ mutation bucket เต็ม → **200** + `data.url` เป็น http(s); mutation bucket ไม่ถูก consume; เกิด row `media-access-user:<id>` count 1 + `media-access-burst-user:<id>` count 1
  - seed `media-access-user:<id>` count 300 → access → **429** `RATE_LIMITED` + `Retry-After: 58`; reset แล้ว seed burst count 30 → access → **429** + `Retry-After: 8`
  - reset ทั้งหมด → `POST boards` 201 + `PUT sheet-layout` 200 → `mutation-user:<ownerId>` row count 2 (นับ 2 mutations)
  - cleanup DB: fixtureBoards 0, familyBoards 0, viewerUsers 0, orphanUploads 0, existingMedia 1, rateLimit 0, orphanBoardObjects 0, outboxOrphans 0, recentBoardIdem 0
- **ยังไม่รัน:** full DB integration suites (route integration tests เดิมมี mutation เพิ่มทำให้เกิด `mutation-user:` rows ใน dev DB ถ้ารัน — ยังไม่ได้อัปเดต teardown ทุกไฟล์; smoke cleanup ตรวจ 0), full e2e/security/perf suites, production HTTPS/Vercel + Neon latency impact จาก DB upsert ต่อ mutation, 10 editors/gallery burst จริง, Firefox/Safari/device/axe; smoke scripts เดิมไม่ได้รันซ้ำ (mutation ต่อ run ต่ำกว่า 120/min)

## ข้อจำกัด / ต่อไป

- **หนึ่ง DB upsert ต่อ authenticated mutation:** `auth_rate_limit` ถูก consume ทุกครั้งหลัง session ผ่านก่อน business validation → เพิ่ม latency/Neon write เล็กน้อยต่อ request; ยังไม่วัด latency/capacity; row ถูก prune แบบ opportunistic โดย Better Auth (15 นาที) ไม่ได้ลบทันทีตอน window 60 วิ หมด
- **Fixed window 60 วิจาก last allowed request:** denied request ไม่เลื่อน anchor แต่ `count` ยังเพิ่ม (row อาจ > 120) และถูกบล็อกจนหมด window; ไม่ใช่ token bucket/distributed rate limiter; concurrent mutation พร้อมกันนับครบเพราะ atomic upsert
- **ทุก protected mutation route ผ่าน `requireCurrentUserSession`:** coverage test ล็อกไม่ให้มี route ใหม่หลุด; `internal` Bearer, public invite และ Better Auth endpoints ใช้กลไกของตัวเอง (ไม่รวม mutation user bucket); ถ้า route เรียก `requireCurrentUserSession` มากกว่าหนึ่งครั้งในคำขอเดียวจะถูกนับหลายครั้ง (ปัจจุบันไม่มี)
- **Media access:** bucket แยก 2 ชั้นตาม contract (300/min + 30/10s) key ต่อ user; ยังไม่ทดสอบกับ gallery/Life Book โหลดจริงจำนวนมาก/10 editors; ค่า burst 30/10s และ media URL TTL ยังเป็น v1 candidate ตาม D5e
- **ยังไม่ทำ:** upload initiate/complete concurrency, export create, realtime commands, capsule/OD reads, reauth, recovery flows; CSP report-only/external image host allowlist; `style-src` unsafe-inline; structured logging/central redaction; production HTTPS verification; full suites
