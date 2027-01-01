# ADR-0219 — IT-016 increment 16: Page access logging via wrapped Server Component pages

วันที่: 2027-01-02
สถานะ: implemented + verified + committed 2027-01-02 (code `f1d372d`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0165](0165-it016-per-request-api-access-logging.md), [ADR-0169](0169-it016-access-log-actor-id-context.md), [ADR-0157](0157-it016-structured-server-logging-and-redaction.md), [api-cross-cutting-contract.md](../api-cross-cutting-contract.md) §2.1, [work-plan.md](../work-plan.md) IT-016

## บริบท / ขอบเขต

- Contract §2.1 กำหนด structured log ต่อ request ที่มี `requestId`, `actorId` (ถ้ามี), route/method, outcome, latency; ไม่มี body/passphrase/media/signed URL; public invite/recovery ต้อง redact token/code — IT-016 increment 10–12 ทำ API access log (`api.request`) + `actorId` context ผ่าน `runApiRoute` ครบแล้ว แต่ page/RSC requests ยังไม่ถูก log (ADR-0165/0167/0169)
- รอบนี้เป็น **IT-016 increment 16**: เพิ่ม page access log สำหรับ Server Component pages โดยไม่ใช้ middleware/proxy และไม่พึ่ง Next internals เรื่อง HTTP status — ครอบทุก `src/app/**/page.tsx` (33 หน้า) ด้วย `withPageAccessLog(routeTemplate, Page)` ให้ page ทำงานใน `runWithAccessLogContext` เดียวกับ session resolution จึงได้ `actorId`; log `page.request` เมื่อ page handler คืนค่าหรือ throw และ rethrow error เดิมทุกกรณี
- **ไม่มี dependency/schema/migration/Worker/API/UI change** (ไม่เปลี่ยน markup, route, response)
- **ไม่อยู่ในรอบนี้:** unknown path 404 ที่ไม่ match `page.tsx` (ไม่มีการ execute page), การแยก prefetch/RSC cache hit, log sink/retention/alerting/dashboard (Ops/IT-019), production HTTPS/log drain, Worker structured logging, full suites

## การตัดสินใจ / Implementation

### 1. Page access helper (`src/server/observability/page-access-log.ts` + test)

- `normalizePageAccessRoute(route)`: แทน dynamic segments `[familyId]`/`[memberId]`/`[groupId]` ด้วย `:id` (เช่น `/families/[familyId]/exports` → `/families/:id/exports`) เพื่อ low cardinality และไม่มี UUID จริงใน log; query string/URL ไม่ถูกส่งเข้า log เลย
- `classifyPageThrownError(error)`: อ่านเฉพาะ `digest` (ไม่ log message) — `NEXT_REDIRECT;...` parse status 303/307/308 → outcome `redirect`; `NEXT_HTTP_ERROR_FALLBACK;401|403|404` → outcome ตาม status (`client_error`); ทั้งสองเป็น control flow (`controlFlow: true`, rethrow โดยไม่ log error); error อื่น → 500 `server_error`, `controlFlow: false`
- `logPageAccess({ route, requestId, status, startedAtMs, nowMs? })`: `logServerInfo("page.request", { requestId, actorId? (จาก access-log context), method: "GET", route: normalized, status, outcome, durationMs })` — ใช้ `classifyAccessOutcome` เดิม; ไม่มี headers/cookies/query/body/IP/username
- `withPageAccessLog(route, Page)`: overload รองรับ page ไม่มี props และมี props (typed); wrapper สร้าง `requestId` (`randomUUID`), `startedAtMs`, รัน `runWithAccessLogContext(async () => { ... })`; สำเร็จ → log 200 `success` แล้วคืนผล; throw → classify; ถ้าไม่ใช่ control flow → `logServerError("page.unhandled_error", { requestId, route: normalized, errorType })` (redacted; ไม่มี message/stack), log `page.request` ตาม classification แล้ว rethrow error เดิม; `durationMs` = เวลาจน page handler คืน element (ไม่รวม streaming/child render)

### 2. Page wiring (33 pages)

- ทุก `src/app/**/page.tsx`: เปลี่ยน `export default async function X` → `async function X` + เพิ่ม import และ `export default withPageAccessLog("<route template>", X)`; route template ตรงกับ path ไฟล์ (dynamic segments คงใน source แล้ว normalize ตอน log)
- `actorId`: page loader เรียก `getViewerSession`/`getCurrentUserSessionFromHeaders` → `setAccessLogActorId(user.id)` ใน context ของ wrapper; anonymous page ไม่มี `actorId`; `getViewerSession` ยังเป็น React cache เดียวต่อ request
- `src/server/http/access-log.ts`: เปลี่ยนชื่อ type `ApiAccessOutcome` → `AccessLogOutcome` ใช้ร่วม API + page (ไม่มี caller อื่น)

### 3. Coverage / tests

- `page-access-log.test.ts` 7 tests: normalize, classify redirect/404/unknown, log structure, success + actorId from render context, prop-based typed anonymous page, redirect/notFound rethrow + no error log + no destination leak, unknown error redacted `page.unhandled_error` + 500 `page.request` + rethrow
- `page-access-log-coverage.test.ts` 2 tests: ทุก `page.tsx` (>=30 หน้า) ต้องมี `export default withPageAccessLog("<route>", ...)` ตรง route ไฟล์; helper ใช้ structured logger/control-flow constants และไม่มี `console.`

## ไฟล์

- New: `src/server/observability/page-access-log.ts`, `.test.ts`, `-coverage.test.ts` (+ ADR-0219)
- Modified: `src/server/http/access-log.ts` (type rename) + `src/app/**/page.tsx` 33 ไฟล์ (import + named page + wrapped default export)
- Docs: ADR-0219, README/STATUS/PROGRESS/work-plan/shared-code-registry/implementation-tasks-draft
- **ไม่มี:** backend/API/schema/migration/dependency/Worker change; ไม่เปลี่ยน UI/markup/route

## หลักฐาน

- Checks: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test` **751 passed / 75 skipped** (+9 passed: page-access-log 7 + coverage 2), `pnpm build` ผ่าน (Next page validation ผ่านทุกหน้า)
- API smoke `smoke-it016-inc16-page-access-log.mjs` (production build `next start` + dev DB + temp user/family clone credential hash; server log `server-page-access.log`) — **PASS run2**:
  - 7 `page.request` entries: anon `/login` 200 success (no actorId); anon `/account?secret=abc` 307 redirect (no actorId); anon `/` 200 success; auth `/account?secret=xyz` 200 success actorId = temp user; auth `/families/<uuid>/exports` → route `/families/:id/exports` 200 success actorId; auth `/families/<uuid>/groups/<missing uuid>` → route `/families/:id/groups/:id` 404 `client_error` actorId; signed-in `/login` 307 redirect actorId
  - ทุก entry มี `requestId`/method `GET`/status/outcome/durationMs/timestamp; ไม่มี `url`/`query`/`headers`
  - control flow (redirect/notFound) ไม่มี `page.unhandled_error`; unknown path `/definitely-missing-...` ไม่มี `page.request` (ไม่มี page execution)
  - raw log ไม่มี `secret=abc`, `secret=xyz`, `or_session=`, `or_csrf=`, CSRF token, passphrase, username, familyId, missing groupId; cleanup users/families/sessions/rateLimit = 0
  - หมายเหตุ run1: smoke คาด HTTP 404 ของ `/families/<id>/members/<missing>/edit` แต่ route นั้นมี `loading.tsx` จึง stream response ด้วย HTTP 200 ก่อน `notFound()` (page log ยัง classify 404 semantic) → smoke เปลี่ยนไปทดสอบ group route ที่ไม่มี loading boundary (HTTP 404) จึง PASS run2; ไม่ใช่บั๊กแอป
- **ยังไม่รัน:** full e2e/integration/security suites, production log drain/alerting, Firefox/Safari/device/perf

## ข้อจำกัด / ต่อไป

- Page log `status` เป็น semantic outcome ของ page handler: `notFound()` ที่ throw หลัง response เริ่ม stream (เช่น route ที่มี `loading.tsx`) อาจทำให้ HTTP response จริงเป็น 200 แต่ log บันทึก 404 ตาม digest — ระบุใน docs แล้ว; ไม่ได้ intercept HTTP layer
- `durationMs` = เวลาที่ page handler ใช้จนคืน element/reject (ครอบ data loaders หลัก) ไม่รวม React streaming/child render และไม่รวม static assets; ถ้าในอนาคตมี child Server Component ที่ load ข้อมูลเอง จะไม่ถูกวัดรวม
- ไม่ cover: unknown path 404 ที่ไม่มี `page.tsx`, API route handlers (มี `api.request` แยก), `error.tsx`/loading boundaries, layout loaders ที่ throws นอก page wrapper; prefetch/RSC cache hit (ถ้า Next ไม่ execute page) ไม่ log; Client-side navigation ที่ execute page component จะ log ตามปกติ
- `requestId` ของ page เป็น UUID ต่อ render ไม่ได้ผูกกับ API requestId ภายใน; `actorId` เป็น internal user UUID เท่านั้น; ไม่ log username/PII/URL params/query
- helper ต้องรันบน Node runtime (ใช้ `node:crypto` + `AsyncLocalStorage`) — pages ปัจจุบันเป็น Node runtime เพราะ Prisma/auth; ถ้ามี edge runtime page ในอนาคตต้องทบทวน
- Log sink/retention/alerting/dashboard/log drain (Ops/IT-019), production HTTPS, Worker structured logging, CSP remaining (`style` unsafe-inline), full suites ยังค้างตามเดิม; งาน IT-017 tree PDF/IT-018 action mapping/Ops ยังค้าง
