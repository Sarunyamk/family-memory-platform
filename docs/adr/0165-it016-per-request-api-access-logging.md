# ADR-0165 — IT-016 increment 10 Per-request API access logging via runApiRoute

วันที่: 2026-12-31
สถานะ: implemented + verified 2026-12-31 (code `be0915e`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0164](0164-it016-csp-reporting-api-endpoints.md), [ADR-0157](0157-it016-structured-server-logging-and-redaction.md), [ADR-0156](0156-it016-mutation-and-media-access-rate-limits.md), [ADR-0152](0152-it016-security-headers-and-csp.md), [api-cross-cutting-contract.md](../api-cross-cutting-contract.md) §2.1, [work-plan.md](../work-plan.md) IT-016

## บริบท / ขอบเขต

- Contract §2.1 กำหนด structured log ต่อ request ที่มี `requestId`, `actorId` (ถ้ามี), route/method, outcome, latency; ไม่มี body/passphrase/media/signed URL, public invite/recovery ต้อง redact token/code; ADR-0157 มี structured logger + redaction แต่ยังไม่มี access log ต่อ request (มีเฉพาะ error/info ของ realtime + unhandled API error)
- รอบนี้เป็น **IT-016 increment 10**: เพิ่ม access log ต่อ API request ผ่าน `runApiRoute` (ทุก custom API route ใช้อยู่แล้ว) โดยเปลี่ยน signature ให้รับ `request` เพื่ออ่าน method/path/query stripping + วัด latency; ไม่เพิ่ม dependency/schema/migration/Worker
  - **Call sites:** เปลี่ยน `runApiRoute(requestId, async () => {` → `runApiRoute(request, requestId, async () => {` ทั้ง **124 call sites ใน 97 route files** (mechanical replacement; route params ทุกไฟล์ชื่อ `request` ตรวจแล้ว); 3 route files ไม่ใช้ `runApiRoute` (exempt): `auth/[...all]`, `health`, `security/csp-report`
  - **Access log helper:** `src/server/http/access-log.ts` (+test)
    - `normalizeAccessLogRoute(url)`: ใช้ `url.pathname` เท่านั้น (ตัด query string ทุกกรณี — invite/recovery token ใน query ไม่ถูก log) + แทน UUID dengan `:id` (ลด cardinality/PII)
    - `classifyAccessOutcome(status)`: `2xx → success`, `3xx → redirect`, `4xx → client_error`, `5xx → server_error`
    - `logApiAccess({ request, requestId, status, startedAtMs, nowMs? })` → `logServerInfo("api.request", { requestId, method, route, status, outcome, durationMs })` — **ไม่ log headers/cookies/body/query/URL เต็ม**
  - **`runApiRoute(request, requestId, handler)`** (`src/server/http/run-api-route.ts`):
    - success → log `api.request` info แล้วคืน response
    - `ApiError` → map envelope + log `api.request` (status 4xx/5xx ตาม error) โดยไม่ log `api.unhandled_error`
    - unknown error → log `api.unhandled_error` (requestId/errorType เท่านั้น) + generic 500 + log `api.request` status 500
    - latency วัดจากก่อนเรียก handler ถึงได้ Response object (ไม่รวม streaming body)
  - **Coverage test:** `src/server/http/api-route-access-log-coverage.test.ts` — ทุก route file ที่ไม่อยู่ใน 3 exemptions ต้องมี `runApiRoute(request, requestId`; ตรวจ signature/log wiring ของ `run-api-route.ts`
- **ไม่อยู่ในรอบนี้ / ค้างต่อ:**
  - `actorId` ใน access log: session ถูก resolve ภายใน handler จึงไม่รู้ใน `runApiRoute` โดยไม่ทำ DB lookup ซ้ำ; ใช้ `requestId` correlate กับ audit/error log (ตามด้วย Ops/observability)
  - Page (non-API) request logging, `auth/[...all]` catch-all access log, `health` probe log (ตั้งใจ exclude), `security/csp-report` (log เฉพาะ violation)
  - Log sink/retention/alerting/dashboard/sampling (Ops/IT-019), production HTTPS log drain, worker structured logging
  - CSP Report-Only/external image host allowlist, style-src unsafe-inline, production HTTPS verification, full suites

## การตัดสินใจ / Implementation

### 1. Access log helper (`src/server/http/access-log.ts` + test)

- `ApiAccessOutcome = "success" | "redirect" | "client_error" | "server_error"`
- `normalizeAccessLogRoute(url)`: `url.pathname.replace(UUID_PATTERN, ":id")` (regex UUID 8-4-4-4-12 case-insensitive)
- `classifyAccessOutcome(status)`: ≥500 server_error, ≥400 client_error, ≥300 redirect, อื่น success
- `logApiAccess`: `new URL(request.url)`; `durationMs = Math.max(0, Math.round((nowMs ?? Date.now()) - startedAtMs))`; `logServerInfo("api.request", {...})` (ผ่าน `redactLogContext` เดิม; context เป็น primitive ทั้งหมด)
- Tests 3 เคส: normalize UUID/query removed, outcome map, structured entry fields + no secret query/header leak

### 2. `runApiRoute` signature (`src/server/http/run-api-route.ts` + test) + 124 call sites

- `runApiRoute(request: Request, requestId: string, handler: () => Promise<Response>)`
- `startedAtMs = Date.now()`; ทุก branch log access ก่อน return:
  - success: `logApiAccess({ request, requestId, status: response.status, startedAtMs })`
  - ApiError: `apiErrorResponse` → `logApiAccess` ด้วย status ของ envelope
  - unknown: `logServerError("api.unhandled_error", { requestId, errorType })` → `internalErrorResponse` → `logApiAccess` status 500
- Tests 3 เคส: ApiError map + `api.request` log (`route: /api/test/:id`, status 409, client_error, ไม่มี console.error), unknown error → `api.unhandled_error` + `api.request` status 500 + generic envelope/no leak, success → `api.request` 200 success + durationMs
- Mechanical call-site update: 124 occurrences / 97 route files (`return runApiRoute(requestId, async () => {` → `return runApiRoute(request, requestId, async () => {`); all 3 non-runApiRoute route files documented as exemptions in coverage test

### 3. Coverage (`src/server/http/api-route-access-log-coverage.test.ts`)

- สแกน `src/app/api/**/route.ts` ทุกไฟล์: ถ้าไม่อยู่ใน `EXEMPTIONS` (auth catch-all, health, security/csp-report) ต้องมี substring `runApiRoute(request, requestId`; `EXEMPTIONS.size === 3`
- ตรวจ `run-api-route.ts` signature ใหม่ + `logApiAccess` + `api.unhandled_error`

## หลักฐาน

- Unit: **547 passed / 50 skipped** (174 passed / 14 skipped files; +6 tests: `access-log.test.ts` 3, `run-api-route.test.ts` +1, `api-route-access-log-coverage.test.ts` 2) — `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test`, `pnpm build` ผ่าน; ไม่มี dependency/schema/migration/Worker change
- Targeted smoke `smoke-it016-inc10-access-log.mjs` (production build `next start` + dev DB `foundation_dev`; server stdout `server-access.log`; log `smoke-it016-inc10-run1.log`) — **PASS**:
  - owner login (auth route) → `GET /api/me?token=secret-query` (session cookie) → 200; server log `{"requestId":"<uuid>","method":"GET","route":"/api/me","status":200,"outcome":"success","durationMs":4150,"timestamp":"...","level":"info","event":"api.request"}`
  - unauth `GET /api/families/{familyId}/boards?secret=abc` → 401; log route `/api/families/:id/boards`, status 401, outcome `client_error`, durationMs 1
  - ตรวจ log ทั้งไฟล์: ไม่มี `secret-query`, `secret=abc`, `or_session=`, `csrfToken`; cleanup `auth_rate_limit` 0; cleanup checker 0 ทุกตัว (existingMedia 1)
- **ยังไม่รัน:** full e2e/integration/security suites, production HTTPS/log drain/alerting, actorId correlation, auth catch-all/health/csp-report access log, page request logging, Firefox/Safari/device/perf

## ข้อจำกัด / ต่อไป

- **ไม่มี `actorId` ใน access log:** `runApiRoute` ไม่ resolve session (เลี่ยง DB lookup ซ้ำ); ใช้ `requestId` เชื่อมกับ audit event/idempotency/error log; ถ้าต้องการ actorId ต้องเพิ่ม context จาก handler หรือ session resolver ที่ cache ต่อ request
- **ไม่ครอบคลุมทุก request:** API routes 97/100 files ผ่าน `runApiRoute`; exemptions: `auth/[...all]` (login/logout/change-password), `/api/health` (ตั้งใจไม่ log), `/api/security/csp-report` (log เฉพาะ violation); page/RSC requests และ static assets ไม่ log
- **Latency เป็นเวลาจนถึง Response object สร้างเสร็จ** ไม่รวมเวลาส่ง body/stream (media/PDF streaming) — ใช้เป็น approximation
- **Log volume:** ทุก API GET/POST/PATCH ถูก log ระดับ info; ยังไม่มี sampling/retention/log drain/alerting ตาม Ops/IT-019; free-tier log quota ยังไม่วัด
- **Route normalization:** แทนเฉพาะ UUID; path อื่น (static segments) คงเดิม; ไม่มี query string/body/header/cookie; ถ้ามี route segment ที่เป็น secret ในอนาคตต้องเพิ่ม redaction
- งาน IT-016 / IT-014C increment 7 / IT-011 2C / deploy ยังค้างตามเดิม
