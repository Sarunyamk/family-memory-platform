# ADR-0152 — IT-016 increment 1 Security headers + Content-Security-Policy

วันที่: 2026-12-30
สถานะ: implemented + verified + committed 2026-12-30 (code `013e047`); docs commit แยก topic
เกี่ยวข้อง: [ADR-0035](0035-tech-stack-libraries-conventions-and-scaffold.md), [ADR-0046](0046-v1-freeze-and-phase0-gate.md), [ADR-0146](0146-it014c-worker-cron-outbox-status-profile-avatars-password-change.md), [api-cross-cutting-contract.md](../api-cross-cutting-contract.md), [api-parameter-register.md](../api-parameter-register.md), [work-plan.md](../work-plan.md) Phase 6 / IT-016

## บริบท / ขอบเขต

- IT-016 security/privacy hardening ยังไม่เริ่มอย่างเป็นทางการ และถูกอ้างถึงซ้ำในงานก่อนหน้า (CSP สำหรับ profile-photo avatar URLs, security headers, IT-014C increment 7) — รอบนี้เป็น **IT-016 increment 1** แบบ slice เล็กที่ตรวจผลได้จริงใน repo/dev:
  - **Security headers ทุก response (หน้าเว็บ + API + 401):** ผ่าน `next.config.ts` `headers()` source `/:path*` โดยสร้างค่าจาก pure helper `src/lib/security/security-headers.ts`:
    - `Content-Security-Policy` (prod): `default-src 'self'`, `script-src 'self' 'unsafe-inline'`, `style-src 'self' 'unsafe-inline'`, `img-src 'self' data: blob: https:`, `font-src 'self' data:`, `media-src 'self' blob: https:`, `connect-src 'self' <wss worker origin จาก REALTIME_WORKER_URL>`, `object-src 'none'`, `frame-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `frame-ancestors 'none'`, `manifest-src 'self'`, `worker-src 'self' blob:`
    - Dev (`NODE_ENV=development`) เท่านั้นที่เปิด `'unsafe-eval'` ใน script-src และ `ws:`/`wss:`/`http:` เพิ่มเติมสำหรับ HMR/เครื่องมือ local
    - `NEXT_PUBLIC_APP_URL` เป็น `https://` เท่านั้นที่จะเพิ่ม `upgrade-insecure-requests`, `Strict-Transport-Security: max-age=31536000; includeSubDomains` (localhost/http ไม่มี HSTS/upgrade เพื่อไม่ทำ local production start พัง)
    - Headers อื่น: `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`, `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()`, `Cross-Origin-Opener-Policy: same-origin`, `Cross-Origin-Resource-Policy: same-origin`, `Origin-Agent-Cluster: ?1`; คง `poweredByHeader: false`
  - **Profile-photo avatar URLs ภายใต้ CSP:** avatar URLs ที่ validate ใน ADR-0146 (`http(s)` หรือ `data:image/png;base64,...` ≤1024) ใช้ `img-src https:` + `data:` + `blob:` (dev เพิ่ม `http:`) — รูป https host ใดก็โหลดได้ (background-image layer) แต่ script/object/frame ถูกจำกัด; ถ้า host ถูกบล็อก/โหลดไม่ขึ้น `PresenceAvatar` ยังมี initials fallback เดิม
  - **Media:** signed R2 URLs (`https://...r2.cloudflarestorage.com/...`) ใช้ `img-src https:`/`media-src https:` + Next/Image unoptimized (`<img>` ตรง) — ไม่ต้องเพิ่ม domain allowlist; realtime WebSocket (`wss://<worker host>`) มาจาก `REALTIME_WORKER_URL` ที่ next.config อ่านตอน start/build
- **ไม่อยู่ในรอบนี้ / ค้างต่อ (IT-016 ส่วนที่เหลือ):**
  - CSP nonce/strict-dynamic เพื่อลด/เลิก `'unsafe-inline'` (ปัจจุบัน Next App Router inline bootstrap/flight scripts + Tailwind/inline styles ต้องใช้ unsafe-inline; ต้องออกแบบ nonce ผ่าน middleware/proxy + ทดสอบทุกหน้า)
  - CSRF token review (มี origin guard แล้วใน mutation routes), cookie flags audit, rate-limit expansion, redirect allowlist, log/audit redaction audit ครบทุก route, CSP report-only/report-uri, external image host allowlist เข้มกว่า `https:`
  - HSTS/production CSP verification บน HTTPS จริง (ต้องมี production URL/deploy), full security/e2e suites
  - IT-014C increment 7/production, IT-011 media 2C/consent hold, proof/staging/production migration deploy
- **ไม่มีการเปลี่ยน:** schema/migration/dependency/Worker/route handlers (ไม่แตะ business logic)

## การตัดสินใจ / Implementation

### 1. Pure header builder (`src/lib/security/security-headers.ts` + test)

- `buildContentSecurityPolicy({ isDev, isHttps, realtimeWorkerUrl? })`:
  - `realtimeConnectSource`: parse `REALTIME_WORKER_URL` (http/https เท่านั้น) → `wss://host` (https) หรือ `ws://host` (http) แล้วเพิ่มใน `connect-src`; URL ไม่ถูกต้อง/ไม่มี → ข้าม
  - `script-src` prod `'self' 'unsafe-inline'`, dev + `'unsafe-eval'`
  - `connect-src` prod `'self'` (+ worker origin); dev + `ws:` `wss:` (HMR)
  - `img-src` prod `'self' data: blob: https:`, dev + `http:`; `media-src 'self' blob: https:`
  - `object-src 'none'`, `frame-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `frame-ancestors 'none'`, `manifest-src 'self'`, `worker-src 'self' blob:`
  - `isHttps` → เพิ่ม `upgrade-insecure-requests`
- `buildSecurityHeaders(options)` → list ของ `{ key, value }` รวม CSP + nosniff/referrer/XFO/Permissions-Policy/COOP/CORP/Origin-Agent-Cluster (+ HSTS เมื่อ `isHttps`)
- Tests 3 เคส: production CSP (worker origin, ไม่มี unsafe-eval/upgrade), dev relaxations + https HSTS/upgrade + ws worker http → `ws://`, baseline headers และไม่มี HSTS บน http

### 2. Next config (`next.config.ts`)

- import `buildSecurityHeaders` (relative path) + อ่าน `NEXT_PUBLIC_APP_URL` (default `http://localhost:3000`) และ `REALTIME_WORKER_URL` จาก env
- `headers()` คืน `[{ source: "/:path*", headers: buildSecurityHeaders({ isDev: process.env.NODE_ENV === "development", isHttps: appUrl.startsWith("https://"), realtimeWorkerUrl: process.env.REALTIME_WORKER_URL }) }]`
- คง `poweredByHeader: false` และ `serverExternalPackages` เดิม

## หลักฐาน

- Unit: **478 passed / 47 skipped** (152 passed / 14 skipped files; +3 tests `security-headers.test.ts`) — `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test`, `pnpm build` ผ่าน; ไม่มี dependency/migration/Worker change
- Targeted smoke `smoke-it016-security-headers.mjs` (production build `next start` + dev DB `foundation_dev` + dev Worker; owner fixture; log `smoke-it016-security-run1.log`) — **PASS**:
  - `fetch /login` + `/api/families/{id}/boards` (unauth 401) มี CSP + headers ครบ: CSP prod มี `default-src 'self'`, `script-src 'self' 'unsafe-inline'` (ไม่มี `'unsafe-eval'`), `style-src 'self' 'unsafe-inline'`, `img-src 'self' data: blob: https:`, `font-src 'self' data:`, `media-src 'self' blob: https:`, `connect-src 'self' ...`, `object-src 'none'`, `frame-ancestors 'none'`, `base-uri 'self'`, `form-action 'self'`, ไม่มี `upgrade-insecure-requests`; `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`, `Permissions-Policy` camera=() ฯลฯ, `Cross-Origin-Opener-Policy: same-origin`, `Cross-Origin-Resource-Policy: same-origin`, `Origin-Agent-Cluster: ?1`, ไม่มี `Strict-Transport-Security` บน localhost http, ไม่มี `X-Powered-By`
  - authenticated API (`GET /api/families/{id}/boards`) มี CSP เดียวกับหน้าเว็บ + nosniff + COOP
  - ขอ `POST .../realtime-token` ได้ `wsUrl` (`wss://family-memory-realtime-dev.sarunya46mk.workers.dev/...`) และ CSP `connect-src 'self' wss://family-memory-realtime-dev.sarunya46mk.workers.dev` ตรงกัน
  - เปิด `/families/{id}/boards` (authenticated) → CSP header ครบ; เปิด board overlay ที่มี image object → `.our-board-image-frame img` มี signed src จาก `https://…r2.cloudflarestorage.com/...`, realtime status `connected` (WebSocket ผ่าน CSP), ไม่มี console CSP violation / page error; screenshot `boards-smoke-it016/01-csp-board-overlay.png`
  - cleanup DB: fixtureBoards 0, familyBoards 0, orphanUploads 0, existingMedia 1, rateLimit 0, orphanBoardObjects 0, outbox orphans 0, idempotency รอบนี้ 0
- **ยังไม่รัน:** full e2e/integration/security suites, production HTTPS HSTS/CSP (ต้องมี production URL/deploy), dev `pnpm dev` HMR กับ CSP (มี dev relaxations ใน helper + unit test แต่ไม่ได้เปิด dev server ทดสอบ), CSP nonce/report-only, Firefox/Safari/device

## ข้อจำกัด / ต่อไป

- **`'unsafe-inline'` ยังอยู่ใน script-src/style-src:** Next App Router inline bootstrap/flight scripts + inline styles/Tailwind ต้องใช้; ลดด้วย CSP nonce/strict-dynamic ต้องมี middleware/proxy + ปรับทุกหน้า (ยังไม่ทำ) — CSP นี้ยังกัน object/frame/base/form/worker และจำกัด connect/img/font/media ตามรายการ
- **`img-src https:` กว้างกว่า host allowlist:** เพื่อรองรับ `auth_user.image` URLs (profile avatars) และ signed R2 URLs; host ภายนอกใด ๆ โหลดเป็นรูปได้แต่ไม่ execute script; ถ้าต้องการ allowlist เข้มต้องมีนโยบาย/environment list + fallback initials (ตอนนี้ fallback มีอยู่)
- **HSTS/upgrade-insecure-requests** เปิดเฉพาะเมื่อ `NEXT_PUBLIC_APP_URL` เป็น `https://`; localhost `next start` (http) จึงไม่มี headers เหล่านี้ — ต้องตรวจบน production HTTPS จริงก่อนปิด IT-016
- **CSP connect-src** ผูก worker host จาก `REALTIME_WORKER_URL` ตอน server start/build; ถ้า worker URL เปลี่ยนต้อง rebuild/restart; dev เท่านั้นที่มี `ws: wss:`/`'unsafe-eval'`
- **ส่วนที่เหลือของ IT-016:** CSRF token review, cookie flags audit, rate-limit expansion, redirect allowlist, log/audit redaction audit, CSP nonce/report-only, HTTPS production verification; ค้างเดิม IT-014C increment 7/production, IT-011 media 2C, full e2e/integration/Firefox/Safari/device/real screen reader/perf, proof/staging/production migration deploy
