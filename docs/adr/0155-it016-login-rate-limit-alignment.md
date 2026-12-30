# ADR-0155 — IT-016 increment 4 Login rate-limit alignment (per-account lockout + per-IP cap)

วันที่: 2026-12-31
สถานะ: implemented + verified + committed 2026-12-31 (code `09b8b4e`); docs commit แยก topic
เกี่ยวข้อง: [ADR-0154](0154-it016-csrf-double-submit-and-cookie-policy.md), [ADR-0153](0153-it016-csp-nonce-and-strict-dynamic.md), [ADR-0152](0152-it016-security-headers-and-csp.md), [ADR-0046](0046-v1-freeze-and-phase0-gate.md), [ADR-0039](0039-phase0-route-and-technical-defaults-signoff.md), [api-cross-cutting-contract.md](../api-cross-cutting-contract.md) §2.3, [api-parameter-register.md](../api-parameter-register.md) §7, [work-plan.md](../work-plan.md) IT-016

## บริบท / ขอบเขต

- ต่อจาก IT-016 increment 1–3 (headers/CSP, CSP nonce, CSRF + cookie flags) — frozen contract §2.3/ADR-0046 กำหนด login bucket เป็น **5 ครั้งผิด/15 นาที/account + per-IP/device 30 ครั้ง/15 นาที** และ 429 + `Retry-After`
- ก่อนรอบนี้ Better Auth ตั้ง custom rule `/sign-in/username` เป็น 5/15 นาทีต่อ **IP+path** (นับทุก attempt รวมสำเร็จ) ไม่มี per-account lockout — ผู้ใช้ที่พิมพ์ผิด 5 ครั้งจาก IP เดียวกันถูกบล็อกแม้รหัสถูก และผู้โจมตีกระจาย IP ไม่ถูกจำกัดต่อบัญชี
- รอบนี้เป็น **IT-016 increment 4** ปรับ login rate limit ให้ตรง contract โดยใช้ shared `auth_rate_limit` เดิม ไม่เพิ่ม dependency/schema/migration/Worker/business logic:
  - **Per-account lockout:** 5 ครั้งผิด/15 นาทีต่อชื่อผู้ใช้ (ไม่ผูก IP) → ครั้งถัดไปได้ 429 `RATE_LIMITED` + `Retry-After` + `retryAfterSeconds`; สำเร็จแล้วล้าง failure counter; key เป็น `login-account:<HMAC-SHA256(username, BETTER_AUTH_SECRET) base64url>` (ไม่เก็บ username ดิบใน DB)
  - **Per-IP cap:** Better Auth custom rule `/sign-in/username` เปลี่ยนเป็น `AUTH_RATE_LIMITS.loginByIp` = 30 ครั้ง/15 นาที (shared DB storage เดิม) — override Better Auth default special rule 3 ครั้ง/10 วินาที; global 100/min ยังอยู่
  - **Read-only window peek:** เพิ่ม `peekFixedWindowRateLimit` (อ่าน `auth_rate_limit` โดยไม่ increment; expired row ถือว่าไม่มี) สำหรับเช็ค lockout ก่อนตรวจ credential; การบันทึก failure ใช้ `consumeFixedWindowRateLimit` atomic เดิม
- **ไม่อยู่ในรอบนี้ / ค้างต่อ:**
  - Rate-limit bucket อื่น: mutation ทั่วไป 120/min/user, media access URL 300/min/user (burst 30/10s), upload initiate 20/ชม./user + concurrent 3, export 10/ชม./user, realtime commands 30/วิ/connection, capsule/OD reads 60/min/user, reauth flow
  - Structured logging/central redaction pipeline; CSP report-only/external host allowlist; `style-src` unsafe-inline; production HTTPS verification; full security/e2e/integration suites

## การตัดสินใจ / Implementation

### 1. Shared fixed-window helper (`src/server/rate-limit/consume-fixed-window.ts` + test)

- คง `consumeFixedWindowRateLimit` เดิม (atomic upsert, denied ไม่เลื่อน anchor)
- เพิ่ม `FixedWindowRateLimitStatus` + `peekFixedWindowRateLimit(db, input)`:
  - `db.rateLimit.findUnique({ where: { key }, select: { count, lastRequest } })`; ไม่มี row → `{limited:false,count:0,retryAfterSeconds:0}`
  - `lastRequest + windowMs <= now` → ถือว่า expired → `{limited:false,count:0,retryAfterSeconds:0}`
  - `limited = count >= max`; ถ้า limited → `retryAfterSeconds = max(1, ceil((lastRequest+windowMs-now)/1000))`
- Tests 3 เคส: absent/expired, below threshold, at max + Retry-After

### 2. Account lockout (`src/server/auth/login-rate-limit.ts` + test)

- `LOGIN_ACCOUNT_RATE_LIMIT_KEY_PREFIX = "login-account:"`
- `buildLoginAccountRateLimitKey(username, secret)`: `createHmac("sha256", secret).update(username,"utf8").digest("base64url")` → 43 chars; deterministic, opaque (test ยืนยันไม่ contains username และ secret ต่างกันได้ key ต่างกัน)
- `checkLoginAccountRateLimit(db, {username, secret, now?})` → peek กับ `AUTH_RATE_LIMITS.loginByAccount` (5 ครั้ง/15 นาที)
- `recordLoginAccountFailure(...)` → `consumeFixedWindowRateLimit` เดิม; คืน `{limited: count >= max, count, retryAfterSeconds}`
- `clearLoginAccountFailures(...)` → `db.rateLimit.deleteMany({ where: { key } })`
- Tests 4 เคส: ค่าคงที่ 5/15นาที + 30/15นาที, key HMAC opaque/deterministic, check + clear ใช้ key เดียวกัน, record+failure ที่ threshold → limited

### 3. Handler integration (`src/server/auth/handler.ts`)

- `readSignInUsername(request)` อ่าน `username` จาก `request.clone().json()` เฉพาะ `POST /api/auth/sign-in/username` (ถ้า parse ไม่ได้/non-string → null; ไม่แตะ body stream เดิม)
- หลัง Origin/CSRF ผ่าน: ถ้ามี username → `checkLoginAccountRateLimit`; ถ้า limited → `apiErrorResponse(rateLimitedError(retryAfterSeconds), requestId)` = 429 envelope `RATE_LIMITED` + `Retry-After` header + `retryAfterSeconds` (ก่อน passphrase policy/Better Auth)
- นับ failure (record): (ก) `rejectNonPolicyPassphrase` ตอบ 401 invalid credentials, (ข) Better Auth response status 401; **ไม่นับ** 429/400/5xx/request ที่ origin/CSRF ไม่ผ่าน
- สำเร็จ: Better Auth response `ok` → `clearLoginAccountFailures` (ล้าง counter ของบัญชีนั้น)
- malformed body/non-string username → ไม่สร้าง account row (ให้ Better Auth validation ตอบ error ตามเดิม)
- `getPrisma()` ใช้เป็น db เดียวกับ auth/session policy; ไม่มี schema/route change

### 4. Constants/config (`src/domain/constants/auth.ts`, `src/server/auth/config.ts`)

- `AUTH_RATE_LIMITS` เปลี่ยน `loginUsername` (5/15นาที) → `loginByIp: { windowSeconds: 15*60, max: 30 }` + `loginByAccount: { windowSeconds: 15*60, max: 5 }`; คง `global` 100/60วิ, `changePassword` 5/15นาที (increment 3), `invitePublicByIp` 30/15นาที
- Better Auth `rateLimit.customRules["/sign-in/username"]` ใช้ `loginByIp`; per-account ทำใน handler ด้วย shared `auth_rate_limit` (Better Auth key ยังเป็น IP+path)
- Cleanup: Better Auth database rate-limit wrapper prune rows ที่ `lastRequest < now - longestWindow` (15 นาที) เมื่อ window reset; `login-account:` rows จึงถูก prune แบบ opportunistic ด้วย ไม่ต้องมี job/schema ใหม่; `checkLoginAccountRateLimit` มอง expired row เป็น absent

## หลักฐาน

- Unit: **501 passed / 50 skipped** (159 passed / 14 skipped files; +7 passed tests: `consume-fixed-window.test.ts` 3, `login-rate-limit.test.ts` 4; +3 skipped integration tests ใน `auth.integration.test.ts` ที่รันเมื่อ `RUN_DB_TESTS=1`) — `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test`, `pnpm build` ผ่าน; ไม่มี dependency/schema/migration/Worker change
- DB integration tests (`src/server/auth/auth.integration.test.ts`) ปรับ/เพิ่มแล้วแต่ไม่ได้รันในรอบนี้: account lockout 5 ผิดข้าม IP → 429+`Retry-After` + key `login-account:<hmac>` + count 5; สำเร็จล้าง row; per-IP shared storage ผ่าน `createAuth` 2 instances (seed row count = `loginByIp.max` → 429); malformed username ไม่สร้าง row
- Targeted smoke `smoke-it016-inc4-login-rate-limit.mjs` (production build `next start` + dev DB `foundation_dev`; log `smoke-it016-inc4-run1.log`) — **PASS**:
  - ล็อกอินผิด 5 ครั้งสำหรับ username เดิม (ไม่ใช่ fixture) จาก IP ต่างกัน (`203.0.113.10`–`.14`) → 401 `INVALID_CREDENTIALS` ทั้ง 5; DB มี `auth_rate_limit` 1 row key `login-account:<43 base64url>` count 5 และไม่ contains username
  - ครั้งที่ 6 (IP `.20`) → **429** `RATE_LIMITED` envelope + `Retry-After: 899` + `retryAfterSeconds: 899` + `requestId`; ลบ row (จำลองหมด window) → 401 อีกครั้ง
  - owner fixture: ผิด 2 ครั้ง (IP `.30`, `.31`) → row count 2; ล็อกอินถูกต้อง (IP `.32`) → **200** + `or_session` (HttpOnly/SameSite=Lax/Path=/) + account row ถูกล้างเป็น 0 + `GET /api/me` 200
  - per-IP: ครั้งแรกจาก IP `203.0.114.40` สร้าง Better Auth row `/sign-in/username`; ตั้ง count `loginByIp.max = 30` (จำลองถึงเพดาน) → username ใหม่จาก IP เดิมได้ **429** `RATE_LIMITED` + `Retry-After: 897` (ไม่สร้าง account row เพิ่ม) — IP อื่น `.41` ยังได้ 401; ไม่มี board/user fixture ใหม่; cleanup `auth_rate_limit` = 0
- **ยังไม่รัน:** full DB integration suites (`auth.integration.test.ts` incl. per-account shared DB), full e2e/security/perf suites, production HTTPS/Vercel real IP headers/multi-instance race, Firefox/Safari/device/axe/perf; smoke scripts เดิมไม่ได้รันซ้ำ (login ปกติครั้งเดียวต่อ run + clear rate limit อยู่แล้ว)

## ข้อจำกัด / ต่อไป

- **Fixed window จาก last failure:** account ถูกบล็อก 15 นาทีจากครั้งผิดล่าสุด (ไม่ใช่ progressive backoff/นับเฉพาะ window คงที่); pre-check อ่าน row ไม่ได้ reserve slot แบบ atomic — concurrent failures มากกว่า 5 พร้อมกันอาจทำให้ count เกิน 5 เล็กน้อย แต่คำขอถัดไปถูกบล็อก; ยังไม่มี test race นี้
- **Username key exact string:** HMAC ของ `body.username` ตามที่ส่ง (Better Auth ตั้ง `usernameNormalization:false`; client trim ก่อนส่ง) — malformed/non-string ไม่สร้าง key; key เก็บแค่ digest 43 chars ไม่เก็บ username ดิบ; ถ้ามี legacy user ที่ normalize ต่างต้องพิจารณาเพิ่มเติม
- **429 generic:** ข้อความเดียวกับ rate limit อื่น (`มีคำขอมากเกินไป กรุณาลองใหม่ภายหลัง`) + `Retry-After`; ไม่บอกว่าบัญชีมีจริงหรือไม่
- **Per-IP cap override:** Better Auth default 3/10วิ ถูก override เป็น 30/15นาทีตาม contract (ไม่มีการแยก short burst); global 100/min ยังบังคับ; IP มาจาก `x-forwarded-for`/`x-real-ip` ผ่าน Better Auth (ต้องตั้ง trusted proxy headers บน production/Vercel ให้ถูกต้อง)
- **ยังไม่ทำ:** rate-limit buckets อื่น (mutation 120/min/user, media URL, upload, export, realtime commands, capsule/OD, reauth), structured logging/central redaction, CSP report-only/external image host allowlist, style-src unsafe-inline, production HTTPS verification, full suites — ค้างตาม ADR-0154
