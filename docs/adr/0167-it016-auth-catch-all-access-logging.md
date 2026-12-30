# ADR-0167 — IT-016 increment 11 Auth catch-all access logging

วันที่: 2026-12-31
สถานะ: implemented + verified + committed 2026-12-31 (code `30a826b`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0165](0165-it016-per-request-api-access-logging.md), [ADR-0157](0157-it016-structured-server-logging-and-redaction.md), [ADR-0163](0163-it016-csp-report-uri-collector.md), [api-cross-cutting-contract.md](../api-cross-cutting-contract.md) §2.1, [work-plan.md](../work-plan.md) IT-016

## บริบท / ขอบเขต

- ADR-0165 เพิ่ม `api.request` access log ผ่าน `runApiRoute` ครอบ 97 route files แต่ยกเว้น `auth/[...all]` (auth catch-all: login/logout/change-password/revoke/session) ไว้เป็น exemption; จึงยังไม่มี access log สำหรับ auth requests และ coverage exemption เหลือ 3 (`auth/[...all]`, `health`, `security/csp-report`)
- รอบนี้เป็น **IT-016 increment 11**: นำ auth catch-all เข้า `runApiRoute` และใช้ `requestId` เดียวกันระหว่าง access log กับ error envelope; เพิ่มการ redact token ใน path ของ Better Auth `/api/auth/reset-password/:token`; ลด exemption เหลือ 2; ไม่เพิ่ม dependency/schema/migration/Worker
- ผลลัพธ์: **98/100 route files** ผ่าน `runApiRoute` (126 call sites; exemptions: `health`, `security/csp-report`)

## การตัดสินใจ / Implementation

### 1. Auth catch-all ผ่าน `runApiRoute` (`src/app/api/auth/[...all]/route.ts`)

- `GET`: สร้าง `requestId = randomUUID()` → `runApiRoute(request, requestId, () => handleAuthRequest(request, requestId))`
- `POST`: สร้าง `requestId = randomUUID()` → `runApiRoute(request, requestId, async () => { ...pre-session/revoke hooks เดิม...; const response = await handleAuthRequest(request, requestId); ...; return response; })`
- latency ของ access log ครอบทั้ง handler + pre-session/revoke hooks; response สุดท้ายคือ response ที่ route คืน (status/outcome ตรง)
- unknown error ใน auth route ถูก map ผ่าน `runApiRoute` เป็น generic 500 envelope + `api.unhandled_error` log (requestId เดียวกัน) แทนการหลุดเป็น unhandled Next error

### 2. Shared `requestId` (`src/server/auth/handler.ts`)

- `handleAuthRequest(request: Request, requestId: string = randomUUID())` — รับ `requestId` จาก caller ได้; caller เดิม/integration tests ที่เรียกโดยไม่ส่งยังได้ค่า default เดิม
- error envelope ทุก branch ใน `handleAuthRequest` ใช้ `requestId` ที่ส่งเข้ามา ทำให้ `error.requestId` = `api.request.requestId` ใน log (correlate ได้ตรง)

### 3. Path token redaction (`src/server/http/access-log.ts`)

- Better Auth มี endpoint `/api/auth/reset-password/:token` (token อยู่ใน path แม้ UI ยังไม่เปิดใช้) จึงเพิ่ม `RESET_PASSWORD_TOKEN_PATTERN = /^(\/api\/auth\/reset-password)\/[^/]+/i` → แทนด้วย `/api/auth/reset-password/:token` ก่อน UUID collapse
- query string ถูกตัดทิ้งอยู่แล้ว (`?callbackURL=...` ไม่ถูก log); route อื่นไม่เปลี่ยน

### 4. Coverage + tests

- `src/server/http/api-route-access-log-coverage.test.ts`: ลบ `auth/[...all]/route.ts` ออกจาก `EXEMPTIONS` (เหลือ 2: health, security/csp-report), `EXEMPTIONS.size === 2`, เพิ่ม test ตรวจ auth route ใช้ `runApiRoute(request, requestId` + `handleAuthRequest(request, requestId)`
- `src/server/http/access-log.test.ts`: +1 test redact `/api/auth/reset-password/<token>` → `/api/auth/reset-password/:token` และ route อื่นไม่เปลี่ยน
- ใหม่ `src/server/auth/handler.test.ts`: `handleAuthRequest(request, "req-auth-shared")` กับ `/api/auth/sign-up/email` (blocked) → 404 envelope `requestId: "req-auth-shared"`

## หลักฐาน

- Unit: **550 passed / 50 skipped** (175 passed / 14 skipped files; +3 tests: access-log +1, handler.test 1, coverage +1) — `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test`, `pnpm build` ผ่าน; ไม่มี dependency/schema/migration/Worker change
- Targeted smoke `smoke-it016-inc11-auth-access-log.mjs` (production build `next start` + dev DB `foundation_dev`; server stdout `server-auth-access.log`; log `smoke-it016-inc11-run1.log`) — **PASS** (5 `api.request` entries):
  - POST `/api/auth/sign-in/username` ไม่มี CSRF → 403 `client_error`; log `requestId` ตรงกับ error envelope `requestId` (`bd68c288-…` = `requestIdCorrelation:true`)
  - POST `/api/auth/sign-in/username` ถูกต้อง → 200 `success`, `method: POST`, `durationMs: 5615`
  - GET `/api/auth/get-session` (มี session cookie) → 200 `success`, `method: GET`
  - GET `/api/auth/reset-password/secret-reset-token-xyz123?callbackURL=/login` → 302 `redirect`; log route `/api/auth/reset-password/:token` (token ถูก redact), ไม่มี `callbackURL`
  - POST `/api/auth/sign-out` (มี session + CSRF) → 200 `success`; revoke hook ทำงาน
  - ตรวจ log fragment ทั้งหมด: ไม่มี `secret-reset-token-xyz123`, `callbackURL`, `or_session=`, `or_csrf=`, CSRF token, username, passphrase, `rememberMe`; cleanup `auth_rate_limit` 0; cleanup checker 0 ทุกตัว (`existingMedia` 1)
- **ยังไม่รัน:** full e2e/integration/security suites, production HTTPS/log drain/alerting, actorId correlation, page request logging, Firefox/Safari/device/perf

## ข้อจำกัด / ต่อไป

- **ไม่มี `actorId`/username ใน access log** — คงความเป็นส่วนตัวและเลี่ยง DB/session lookup ซ้ำ; ใช้ `requestId` correlate กับ error envelope/audit log; auth failure/success แยกด้วย `outcome`/`status`
- **Direct `handleAuthRequest` callers** (integration tests/ภายใน) ที่ไม่ส่ง `requestId` จะสร้าง UUID เองและไม่ผ่าน `runApiRoute` จึงไม่มี access log — เฉพาะ HTTP route จริงเท่านั้นที่ log ครบ
- **Path token redaction ครอบเฉพาะ `/api/auth/reset-password/:token`** — ถ้าเปิดใช้ Better Auth endpoint อื่นที่มี secret ใน path ในอนาคต (เช่น magic-link/callback) ต้องเพิ่ม pattern ใน `normalizeAccessLogRoute` และ test
- **Auth route latency** รวม pre-session lookup + revoke hooks (ไม่ใช่แค่ Better Auth handler); ยังไม่รวม streaming body (ไม่มีใน auth)
- `health` และ `security/csp-report` ยัง exempt ตามเดิม (csp-report log เฉพาะ violation); page/RSC requests ไม่ log; ยังไม่มี sampling/retention/log drain/alerting (Ops/IT-019)
- งาน IT-016 / IT-014C increment 7 / IT-011 2C / deploy ยังค้างตามเดิม
