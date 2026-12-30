# ADR-0154 — IT-016 increment 3 CSRF double-submit + session cookie policy

วันที่: 2026-12-31
สถานะ: implemented + verified + committed 2026-12-31 (code `b7086a0`); docs commit แยก topic
เกี่ยวข้อง: [ADR-0153](0153-it016-csp-nonce-and-strict-dynamic.md), [ADR-0152](0152-it016-security-headers-and-csp.md), [ADR-0046](0046-v1-freeze-and-phase0-gate.md), [ADR-0039](0039-phase0-route-and-technical-defaults-signoff.md), [ADR-0056](0056-real-auth-login-invite-recovery-help.md), [api-cross-cutting-contract.md](../api-cross-cutting-contract.md), [api-parameter-register.md](../api-parameter-register.md), [work-plan.md](../work-plan.md) IT-016

## บริบท / ขอบเขต

- ต่อจาก IT-016 increment 1 (security headers/CSP, ADR-0152) และ increment 2 (per-request CSP nonce + strict-dynamic, ADR-0153) — frozen baseline D5a/ADR-0046 กำหนด session cookie flags (`or_session` บน HTTP dev / `__Secure-or_session` บน HTTPS prod, HttpOnly/Secure/SameSite=Lax/Path=/) และ CSRF double-submit `X-CSRF-Token` + Origin/Referer allowlist ทุก mutation รวม login/logout/invite/recovery; ADR-0056 บันทึกว่ายังขาด explicit CSRF token header
- รอบนี้เป็น **IT-016 increment 3** ปิดช่องว่างหลักที่ตรวจสอบได้จริงใน repo/dev แบบไม่เพิ่ม dependency และไม่แตะ schema/migration/Worker/business logic:
  - **CSRF double-submit (`or_csrf` + `X-CSRF-Token`)** ครบทุก mutation route ที่ใช้ cookie/auth boundary
  - **Session cookie flags แบบ explicit** ใน Better Auth config (HttpOnly + SameSite=Lax + Secure ตาม protocol + Path=/ + `useSecureCookies` ให้ Better Auth ใส่ `__Secure-` prefix บน https)
  - **Rate-limit rule เพิ่มสำหรับ `/change-password`** (5/15 นาที ตาม contract passphrase/reauth proposal; ใช้ shared `auth_rate_limit` เดิม)
  - **Audit coverage:** automated unit test สแกน `src/app/api/**/route.ts` ว่า mutation route ทุกไฟล์ใช้ `guardMutationOrigin` (origin + CSRF) หรือเป็น exemption ที่มีเหตุผลและผูก guard จริง; ตรวจ redirect allowlist (`resolveSafeNextPath`) และ log/audit redaction เดิม
- **ไม่อยู่ในรอบนี้ / ค้างต่อ:**
  - CSRF token ผูก session/rotate ตอน login (ตอนนี้ token เป็น browser-scoped cookie คงที่จนกว่า cookie หาย/ผิดรูปแบบ + SameSite=Lax + Origin/Referer allowlist; double-submit เป็น stateless)
  - Rate-limit bucket อื่นนอกจาก `/sign-in/username` + `/change-password` + invite public per-IP (login per-account vs per-IP, mutation ทั่วไป 120/min/user, media access URL, upload, export, realtime commands ฯลฯ ยังเป็นข้อเสนอ/ตัวเลข provisional)
  - Structured logging/central redaction pipeline และ audit viewer (log เดิมตรวจแล้วไม่มี secret; `redactAuditChangeSummary` ครอบ audit changeSummary เดิม)
  - CSP report-only/report-uri, external image host allowlist เข้มกว่า `https:`, `style-src` unsafe-inline (inline style attributes), production HTTPS verification, full security/e2e/integration suites

## การตัดสินใจ / Implementation

### 1. CSRF token helpers (`src/lib/security/csrf.ts` + `csrf.test.ts`)

- Constants ใหม่ใน `src/lib/constants/auth.ts`: `CSRF_COOKIE_NAME = "or_csrf"`, `CSRF_HEADER_NAME = "X-CSRF-Token"`
- `generateCsrfToken()`: `randomBytes(32).toString("base64url")` (43 chars, 256-bit); `isValidCsrfTokenFormat()` บังคับ `[A-Za-z0-9_-]{32,128}`
- `csrfTokensMatch(cookieToken, headerToken)`: ตรวจ format ทั้งคู่ + `timingSafeEqual` (length check ก่อน)
- `isAllowedCsrfRequest({ method, cookieHeader, headerToken })`: อนุญาต `GET`/`HEAD`/`OPTIONS`; method อื่นต้องมี cookie `or_csrf` (parse จาก `Cookie` header รองรับ percent-decoding) เท่ากับ header `X-CSRF-Token`
- `resolveCsrfTokenForCookie(existing)`: ใช้ค่าเดิมถ้า format ถูก ไม่สร้างใหม่ทุก request; `buildCsrfCookieOptions(isHttps)`: `httpOnly: false` (client อ่านเพื่อส่ง header), `sameSite: "lax"`, `secure: isHttps`, `path: "/"`

### 2. Proxy issuance (`src/proxy.ts`)

- เพิ่มการอ่าน `or_csrf` จาก request cookie → `resolveCsrfTokenForCookie` → ถ้าไม่มี/ผิดรูปแบบ set `Set-Cookie` บน response (`buildCsrfCookieOptions(isHttps)` จาก `NEXT_PUBLIC_APP_URL`) โดยยังคง per-request CSP nonce เดิมทุกอย่าง
- ทุกหน้า/API ผ่าน matcher เดิม `/((?!_next/static|_next/image|favicon.ico).*)`; browser ได้ cookie จาก document/API response แรกก่อนส่ง mutation

### 3. Server enforcement

- Error code ใหม่: 403 `INVALID_CSRF_TOKEN` ข้อความ `"คำขอไม่ผ่านการตรวจสอบความปลอดภัย"` (`domain/constants/api-errors.ts`) + `invalidCsrfResponse(requestId)` ใน `src/server/auth/origin-guard.ts`
- `guardMutationOrigin(request, requestId)` (`src/server/http/guard-mutation-origin.ts`) ยังคงชื่อเดิมเพื่อไม่ให้ต้องแก้ 80+ route: ตรวจ Origin/Referer allowlist → ไม่ผ่าน 403 `INVALID_ORIGIN`; จากนั้นตรวจ CSRF → ไม่ผ่าน 403 `INVALID_CSRF_TOKEN`; ผ่านคืน `null`
- Auth boundary `handleAuthRequest` (`src/server/auth/handler.ts`) ตรวจ Origin → CSRF (ก่อน passphrase policy/Better Auth) ดังนั้น login/logout/change-password และ auth routes อื่นได้ login-CSRF protection; public sign-up disabled คงตอบ 404 generic เหมือนเดิม
- Exemptions ที่ตั้งใจ: `src/app/api/internal/realtime/outbox/flush/route.ts` ใช้ internal Bearer secret ไม่ใช้ cookie/session (Worker cron/callers ไม่มี CSRF cookie); `src/app/api/auth/[...all]/route.ts` delegate ไป `handleAuthRequest` ที่ตรวจ origin + CSRF แล้ว; `guardMutationOrigin` ถูกเรียกในทุก custom mutation route อื่น (สแกน 99 route files / 84 ไฟล์ที่ export mutation methods: guarded 82 + exemptions 2; automated coverage test)
- Client (`src/lib/api/csrf.ts`): `readCsrfTokenFromCookieString` + `withCsrfHeader(headers)` อ่าน `document.cookie` เฉพาะ browser, เติม `X-CSRF-Token` เมื่อ token format ถูก (ไม่อ่าน/เก็บใน localStorage)
- Wiring: `send-json-envelope.ts`, `post-json-envelope.ts`, `post-better-auth-request.ts` และ direct same-origin mutation fetch helpers ทั้งหมด (boards delete/release, member images/media upload, memories delete/discard/draft upload, tree root); `put-media-upload-file.ts` (signed R2 PUT URL) ตั้งใจไม่ใส่ CSRF header เพราะเป็น cross-origin signed URL ไม่ได้ใช้ cookie auth
- Mutation-route coverage test (`src/server/http/mutation-route-csrf-coverage.test.ts`): สแกน `src/app/api/**/route.ts` ทุกไฟล์ที่ export `POST|PUT|PATCH|DELETE` ต้องเรียก `guardMutationOrigin(` หรืออยู่ใน exemption list; ตรวจ `handler.ts` มี `isAllowedCsrfRequest` + `invalidCsrfResponse`

### 4. Session cookie policy + change-password rate limit

- `src/server/auth/auth-cookie-policy.ts` (+test): `resolveAuthCookiePolicy(appUrl)` → `{ useSecureCookies: appUrl.startsWith("https://"), defaultCookieAttributes: { httpOnly: true, sameSite: "lax", secure: useSecureCookies, path: "/" } }`
- `src/server/auth/config.ts` ใช้ `useSecureCookies` + `defaultCookieAttributes` explicit; คง `cookies.session_token.name = "or_session"` — บน http dev cookie เป็น `or_session` (ไม่ Secure), บน https prod Better Auth ใส่ `__Secure-` prefix → `__Secure-or_session` + Secure ตาม ADR-0046
- `AUTH_RATE_LIMITS.changePassword = { windowSeconds: 15*60, max: 5 }` + Better Auth `customRules["/change-password"]` (shared `auth_rate_limit` storage เดิม; ยังไม่ runtime-test flow นี้เพราะยังไม่มี UI change-password)

### 5. Audit เดิม (redirect + log/audit redaction)

- **Redirect allowlist:** `resolveSafeNextPath` (`src/features/auth/utils/resolve-safe-next-path.ts` + test) ปฏิเสธ absolute/protocol-relative/backslash/control/`/login`/`/api/` แล้ว; login page + `buildLoginHref` ใช้ตัวนี้; login form `window.location.assign(nextPath)` ใช้ค่าที่ผ่าน sanitize; server-side `redirectIfSignedIn` ใช้ nextPath เดียวกัน — ไม่พบช่องว่างต้องแก้เพิ่มในรอบนี้
- **Log/audit redaction:** `redactAuditChangeSummary` (`src/server/audit/redact-audit-summary.ts` + test) ตัด key ต้องห้าม (`passphrase|password|secret|token|hash|recoverycode|activationcode|signedurl|downloadtoken|cookie|sessionid`) แบบ recursive ก่อนเขียน/อ่าน audit changeSummary; ตรวจ `console.*` ใน `src/server` (board edit session/outbox/notify/revoke) พบเฉพาะ `boardId`/`objectId`/`familyId`/`eventType`/`reason`/aggregate counts ไม่มี body/password/token/cookie/signed URL — คงเดิม; ยังไม่มี structured logging pipeline กลาง (ค้าง IT-019/Ops)

## หลักฐาน

- Unit: **494 passed / 47 skipped** (157 passed / 14 skipped files; +14 tests: `src/lib/security/csrf.test.ts` 5, `src/lib/api/csrf.test.ts` 2, `auth-cookie-policy.test.ts` 2, `guard-mutation-origin.test.ts` 3, `mutation-route-csrf-coverage.test.ts` 2) — `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test`, `pnpm build` ผ่าน (build ยังมี `ƒ Proxy (Middleware)` + dynamic pages ครบ); DB integration helpers 14 ไฟล์ถูกอัปเดตให้ส่ง `or_csrf` + `X-CSRF-Token` (test-only `src/server/http/csrf-test-headers.ts`) แต่ **ไม่ได้รัน full integration suites** ตามข้อกำหนด lightweight checks
- Targeted smoke `smoke-it016-inc3-csrf-cookies.mjs` (production build `next start` + dev DB `foundation_dev` + dev Worker; owner fixture; log `smoke-it016-inc3-run1.log`) — **PASS**:
  - `GET /login` → `Set-Cookie: or_csrf=<43 chars>` เดียว, `Path=/`, `SameSite=Lax`, ไม่มี `HttpOnly` (double-submit อ่านได้), ไม่มี `Secure` บน http dev; `GET /login` ครั้งถัดไปพร้อม cookie เดิม → ไม่ rotate/new Set-Cookie
  - `POST /api/auth/sign-in/username` พร้อม Origin + cookie/header matching → 200; `or_session` มี `HttpOnly`, `SameSite=Lax`, `Path=/`, ไม่มี `Secure` บน http dev
  - `POST /api/auth/invitations/inspect` Origin ถูกต้อง + `or_csrf` cookie แต่ไม่มี header → 403 `INVALID_CSRF_TOKEN` envelope + `requestId`; header ผิด → 403 `INVALID_CSRF_TOKEN`; token ถูกแต่ไม่มี Origin → 403 `INVALID_ORIGIN`
  - authenticated `POST /api/families/{id}/boards` มี session + Origin + `or_csrf` แต่ไม่มี `X-CSRF-Token` → 403 `INVALID_CSRF_TOKEN` และไม่มี board ถูกสร้างใน DB; ใส่ header ตรง → 201 + `PUT sheet-layout` 200
  - browser fresh context: `/login` ได้ `or_csrf` (httpOnly false, SameSite Lax, Path /, secure false); login ผ่าน UI สำเร็จ (client `postBetterAuthRequest` ส่ง header เอง), `or_csrf` คงเดิมหลัง login, `or_session` httpOnly/SameSite Lax/Path /; เปิด `/families/{id}/boards` → เปิด overlay → realtime status `connected` (POST realtime-token ผ่าน CSRF) → สร้างข้อความผ่าน UI → POST objects 201 + object แสดง; ไม่มี 403 mutation/page error; screenshot `boards-smoke-it016-inc3/01-csrf-board.png`
  - cleanup DB: fixtureBoards 0, familyBoards 0, viewerUsers 0, orphanUploads 0, existingMedia 1, rateLimit 0, orphanBoardObjects 0, outboxOrphans 0, recentBoardIdem 0
- **ยังไม่รัน:** full e2e/integration/security suites (รวม `/change-password` rate-limit runtime), production HTTPS (`__Secure-or_session` + Secure + HSTS/CSP), dev `pnpm dev` HMR, Firefox/Safari/device, full axe/perf; temp smoke scripts เก่าที่เรียก mutation route ตรง ๆ ต้องเพิ่ม `or_csrf` cookie + `X-CSRF-Token` ก่อนรันซ้ำ (ไม่ได้แก้ temp scripts เก่าในรอบนี้)

## ข้อจำกัด / ต่อไป

- **Stateless double-submit:** `or_csrf` ไม่ผูกกับ session ID และไม่ rotate ตอน login/logout; ป้องกันด้วย SameSite=Lax + Origin/Referer allowlist + header echo; ถ้าต้องการ session-bound token/rotate ต้องออกแบบเพิ่ม (เช่น HMAC(sessionId) หรือ server-side token store) — เป็น security review รอบถัดไป
- **Auth exemption:** `internal/realtime/outbox/flush` ใช้ Bearer secret (constant-time compare) และไม่รับ cookie; ถ้าเปลี่ยนเป็น cookie auth ต้องเพิ่ม CSRF guard
- **Routes ที่ยังไม่ครบจาก IT-016:** rate-limit buckets อื่น (login per-account/30 per-IP, mutation 120/min/user, media URL 300/min/user, upload, export, realtime commands), CSP report-only/external image host allowlist, style-src unsafe-inline, structured log pipeline, production HTTPS verification, full security suites
- **ไม่มี schema/migration/dependency/Worker/business logic change**; error code `INVALID_CSRF_TOKEN` เพิ่มใน catalog (record ใน api-parameter-register/open-questions/ADR นี้)
