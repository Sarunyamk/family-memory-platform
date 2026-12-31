# ADR-0169 — IT-016 increment 12 Access-log actorId via request context

วันที่: 2026-12-31
สถานะ: implemented + verified + committed 2026-12-31 (code `cce5436`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0165](0165-it016-per-request-api-access-logging.md), [ADR-0167](0167-it016-auth-catch-all-access-logging.md), [ADR-0157](0157-it016-structured-server-logging-and-redaction.md), [api-cross-cutting-contract.md](../api-cross-cutting-contract.md) §2.1, [work-plan.md](../work-plan.md) IT-016

## บริบท / ขอบเขต

- Contract §2.1 ระบุ structured log ต่อ request ให้มี `actorId` (ถ้ามี); ADR-0165/0167 log `api.request` ครบทุก route (ยกเว้น health/csp-report) และมี `requestId` correlate แต่ไม่มี `actorId` เพราะเลี่ยง DB lookup ซ้ำใน `runApiRoute` (session ถูก resolve ใน handler)
- รอบนี้เป็น **IT-016 increment 12**: ส่งต่อ `actorId` จาก session resolution ภายใน request ผ่าน `AsyncLocalStorage` context (request-scoped, isolated) แล้วให้ `logApiAccess` แนบ `actorId` เฉพาะเมื่อ resolve ได้; ไม่เพิ่ม dependency/schema/migration/Worker และไม่เปลี่ยน response/error envelope
- ขอบเขต: API routes ที่ใช้ session resolution ของเรา (`getCurrentUserSessionFromHeaders` → ครอบ `requireCurrentUserSession`/`requireFreshUserSession` 213 route callers + invitation redemption + auth route preSession) และ auth catch-all handler (`handleAuthRequest` เมื่อ cookie session ผ่าน) — login/คำขอที่ยังไม่ยืนยันตัวตนจะไม่มี `actorId`

## การตัดสินใจ / Implementation

### 1. Request-scoped context (`src/server/http/access-log-context.ts` + test)

- `AsyncLocalStorage<{ actorId?: string }>`
- `runWithAccessLogContext<T>(handler: () => Promise<T>): Promise<T>` — สร้าง context ใหม่ต่อ request
- `setAccessLogActorId(actorId: string): void` — เก็บ actorId ใน context ปัจจุบัน; นอก context หรือค่าว่าง = no-op (ปลอดภัยกับ unit/integration tests ที่เรียก handler ตรง)
- `getAccessLogActorId(): string | undefined` — อ่าน actorId ของ request ปัจจุบัน
- Tests 2 เคส: set/get ใช้ได้เฉพาะใน context และไม่ leak ออกนอก context; concurrent 2 contexts แยกค่ากัน (first รอ gate, second เสร็จก่อน → ได้คนละ actorId)

### 2. `runApiRoute` + `logApiAccess`

- `src/server/http/run-api-route.ts`: ครอบ handler + access logging ทั้งหมดใน `runWithAccessLogContext(async () => { ... })` — ทุก branch (success / ApiError / unknown error) log ภายใน context เดียวกัน; concurrent requests ไม่ปน actorId
- `src/server/http/access-log.ts`: `logApiAccess` อ่าน `getAccessLogActorId()` และใส่ `actorId` ใน event `api.request` เฉพาะเมื่อมีค่า; ฟิลด์เดิม (requestId/method/route/status/outcome/durationMs) คงเดิม; ยังไม่ log headers/cookies/body/query และยัง redact `/api/auth/reset-password/:token` + UUID→`:id`
- ตัวอย่าง log ที่ได้: `{"requestId":"…","actorId":"<user UUID>","method":"GET","route":"/api/me","status":200,"outcome":"success","durationMs":…,"timestamp":"…","level":"info","event":"api.request"}`; คำขอไม่มี session จะไม่มี key `actorId` เลย

### 3. Session-resolution wiring

- `src/server/auth/current-session.ts` → `getCurrentUserSessionFromHeaders` เรียก `setAccessLogActorId(user.id)` **หลัง** enforce idle/absolute policy และตรวจ user Active แล้วเท่านั้น; ครอบ `requireCurrentUserSession`/`requireFreshUserSession` (213 call sites), invitation redemption (existing-user mode), auth route preSession
- `src/server/auth/handler.ts` → `handleAuthRequest` เรียก `setAccessLogActorId(current.user.id)` หลัง `auth.api.getSession` + `enforceSessionPolicy` ผ่าน (ใน cookie branch) → auth GET/POST ที่มี session เช่น `/api/auth/get-session`, `/api/auth/sign-out`, revoke-session(s), change-password มี actorId; login request (ยังไม่มี session) ไม่มี actorId
- ไม่มีการ log username/display name/อีเมล — `actorId` เป็น internal user UUID ตาม contract และไม่ถูก redact โดย `FORBIDDEN_KEY_PATTERN`

### 4. Tests

- `access-log.test.ts` +1: `actorId` ปรากฏเฉพาะใน context; ไม่ปรากฏเมื่อเรียกนอก context
- `run-api-route.test.ts` +2: actorId ที่ handler set ถูก log + concurrent requests แยกกัน; actorId ยังถูก log เมื่อ thrown `ApiError` (ไม่ log `api.unhandled_error`)

## หลักฐาน

- Unit: **555 passed / 50 skipped** (176 passed / 14 skipped files; +5 tests: access-log-context 2, access-log +1, run-api-route +2) — `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test`, `pnpm build` ผ่าน; ไม่มี dependency/schema/migration/Worker change
- Targeted smoke `smoke-it016-inc12-actor-access-log.mjs` (production build `next start` + dev DB `foundation_dev`; server stdout `server-actor-access.log`; log `smoke-it016-inc12-run2.log`) — **PASS** (6 `api.request` entries):
  - unauth `GET /api/families/{familyId}/boards?secret=abc` → 401 `client_error`, ไม่มี `actorId`
  - anon `GET /api/auth/get-session` → 200, ไม่มี `actorId`
  - `POST /api/auth/sign-in/username` ถูกต้อง → 200 `success`, ไม่มี `actorId` (เริ่ม request แบบไม่มี session)
  - `GET /api/me` (session cookie) → 200; body `data.user.id = c65c9864-…` ตรงกับ log `actorId`
  - `GET /api/auth/get-session` (session cookie) → 200, `actorId = c65c9864-…`
  - `POST /api/auth/sign-out` → 200, `actorId = c65c9864-…`
  - ตรวจ log fragment: ไม่มี query `secret=abc`, `or_session=`, `or_csrf=`, CSRF token, passphrase, username; cleanup `auth_rate_limit` 0; cleanup checker 0 ทุกตัว (`existingMedia` 1)
  - หมายเหตุ run1: smoke assert ผิดรูป (`data.id` แทน `data.user.id`) — แก้ที่ smoke ไม่ใช่บั๊กแอป; run2 ผ่าน
- **ยังไม่รัน:** full e2e/integration/security suites, production HTTPS/log drain/alerting, page/RSC request logging, Firefox/Safari/device/perf

## ข้อจำกัด / ต่อไป

- `actorId` เป็น UUID ของ user เท่านั้น ไม่มี username/role; login request และ request ที่ไม่มี/ไม่ผ่าน session จะไม่มี `actorId`; `/api/auth` บาง endpoint ที่ไม่ผ่าน cookie session resolution (เช่น login เอง หรือ callback) ก็ไม่มี actorId ตามธรรมชาติของ request
- `AsyncLocalStorage` ต้องรันบน Node.js runtime — route handlers ปัจจุบันเป็น Node runtime (มี `node:crypto` อยู่แล้ว); ถ้าในอนาคตมี route/worker ที่ใช้ Edge runtime ต้องทบทวนการ propagate context
- หาก handler มีการ resolve หลาย session ใน request เดียว (ไม่ควรเกิด) ค่า `actorId` จะเป็นค่าล่าสุดที่ set; ไม่มี request-context สำหรับ page/RSC requests (ยังไม่ log หน้าเว็บ)
- Access log ยังไม่มี log sink/sampling/retention/alerting (Ops/IT-019), `health`/`security/csp-report` ยัง exempt; CSP Report-Only/external image host allowlist/style-src unsafe-inline/production HTTPS/full suites ยังค้างตามเดิม
- งาน IT-016 / IT-014C increment 7 / IT-011 2C / deploy ยังค้างตามเดิม
