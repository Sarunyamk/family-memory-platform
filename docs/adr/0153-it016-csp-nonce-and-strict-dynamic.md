# ADR-0153 — IT-016 increment 2 Per-request CSP nonce + strict-dynamic

วันที่: 2026-12-30
สถานะ: implemented + verified + committed 2026-12-30 (code `fbf34fd`); docs commit แยก topic
เกี่ยวข้อง: [ADR-0152](0152-it016-security-headers-and-csp.md), [ADR-0035](0035-tech-stack-libraries-conventions-and-scaffold.md), [api-parameter-register.md](../api-parameter-register.md), [work-plan.md](../work-plan.md) IT-016

## บริบท / ขอบเขต

- ต่อจาก IT-016 increment 1 (ADR-0152) ซึ่ง production CSP ยังใช้ `script-src 'self' 'unsafe-inline'` และ HSTS/img allowlist ยังเป็น baseline — รอบนี้ลด `'unsafe-inline'` ใน `script-src` ด้วย **per-request nonce + `'strict-dynamic'`** ผ่าน Next.js Proxy (`src/proxy.ts`, Next 16 convention เดิมชื่อ middleware) โดยไม่เพิ่ม dependency:
  - **Proxy สร้าง nonce ต่อ request:** `crypto.randomUUID().replace(/-/g, "")` (32 hex chars), สร้าง CSP ด้วย `buildContentSecurityPolicy({ isDev, isHttps, realtimeWorkerUrl, nonce })` แล้วส่งทั้ง request header `Content-Security-Policy` + `x-nonce` (Next อ่าน nonce จาก CSP request header ไปแปะ `<script nonce="...">` ให้เอง) และ response header `Content-Security-Policy`
  - **Production script policy:** `script-src 'self' 'nonce-<nonce>' 'strict-dynamic'` (ไม่มี `'unsafe-inline'`/`'unsafe-eval'`); style ยังคง `style-src 'self' 'unsafe-inline'` เพราะ inline style attributes/Tailwind ใช้ทั่วแอป (nonce ใช้กับ style attribute ไม่ได้)
  - **Dev policy:** คง `script-src 'self' 'unsafe-inline' 'unsafe-eval' 'nonce-...'` + `ws:`/`wss:`/`http:` เพิ่มเติมสำหรับ HMR/local
  - **All rendered pages ต้องได้ nonce:** เพิ่ม `export const dynamic = "force-dynamic"` ที่ `src/app/layout.tsx` และ `src/app/recovery/page.tsx` เพื่อให้ Next render per-request (รวม 404 `_not-found` boundary) แล้วแปะ nonce ให้ inline scripts ครบ — build output เปลี่ยน `/_not-found` และ `/recovery` เป็น `ƒ (Dynamic)`
  - **Header ownership:** `next.config.ts` ยังส่ง security headers อื่น (nosniff/referrer/XFO/Permissions-Policy/COOP/CORP/Origin-Agent-Cluster/HSTS ตาม https) ทุก path แต่ไม่ส่ง CSP แล้ว (`includeContentSecurityPolicy: false`) — CSP ส่งจาก `src/proxy.ts` matcher `/((?!_next/static|_next/image|favicon.ico).*)` เพื่อกัน duplicate policy (ไม่งั้น browser บังคับ strict ของ proxy + unsafe-inline ของ config ซ้อนกัน)
- **ไม่อยู่ในรอบนี้ / ค้างต่อ:**
  - CSP report-only/report-uri, external image host allowlist เข้มกว่า `https:`, style-src nonce/hash (ทำไม่ได้กับ inline style attribute โดยตรง; ต้องย้าย style attribute เป็น class/inline style hash), CSRF token review, cookie flags audit, rate-limit expansion, redirect allowlist, log/audit redaction audit
  - production HTTPS HSTS/CSP verification, dev `pnpm dev` HMR กับ strict nonce (unit tests + dev policy ใน helper มีแล้วแต่ยังไม่เปิด dev server ทดสอบ), full e2e/security/Firefox/Safari/device suites
  - IT-014C increment 7/production, IT-011 media 2C, proof/staging/production migration deploy
- **ไม่มีการเปลี่ยน:** schema/migration/dependency/Worker/route handler/business logic; เปลี่ยนเฉพาะ security headers, proxy และ page rendering mode (`force-dynamic`)

## การตัดสินใจ / Implementation

### 1. CSP helper (`src/lib/security/security-headers.ts` + test)

- `SecurityHeaderOptions` + `nonce?: string`; `buildContentSecurityPolicy`:
  - `nonceSource = nonce ? "'nonce-<nonce>'" : null`
  - prod + nonce: `script-src 'self' <nonce> 'strict-dynamic'` (ไม่มี unsafe-inline/eval)
  - prod ไม่มี nonce (fallback/test): `script-src 'self' 'unsafe-inline'`
  - dev: `script-src 'self' 'unsafe-inline' 'unsafe-eval'` (+ nonce ถ้ามี)
  - directive อื่นเหมือน ADR-0152 (style unsafe-inline, img https/data/blob, media https/blob, connect 'self' + worker wss/ws, object/frame none, base/form/frame-ancestors/manifest/worker, HSTS/upgrade เฉพาะ https)
- `buildSecurityHeaders(options)` เพิ่ม `includeContentSecurityPolicy?: boolean` (default true) — false → ไม่มี CSP header (ใช้เมื่อ proxy เป็นเจ้าของ CSP)
- Tests +2: production nonce → `script-src 'self' 'nonce-abc123' 'strict-dynamic'` ไม่มี unsafe-inline/eval; dev nonce → มี unsafe-inline + unsafe-eval + nonce; `includeContentSecurityPolicy: false` ตัด CSP แต่คง headers อื่น (รวมทั้งหมด 5 เคสในไฟล์)

### 2. Proxy (`src/proxy.ts`) + next.config

- `src/proxy.ts`: export `proxy(request: NextRequest)` (named export ตาม Next 16 proxy convention; Node.js runtime), สร้าง nonce 32 hex, อ่าน `NODE_ENV`, `NEXT_PUBLIC_APP_URL` (default `http://localhost:3000`), `REALTIME_WORKER_URL`; `requestHeaders = new Headers(request.headers)` set `x-nonce` + `Content-Security-Policy`; `const response = NextResponse.next({ request: { headers: requestHeaders }})`; `response.headers.set("Content-Security-Policy", csp)`; return response
- `config.matcher = ["/((?!_next/static|_next/image|favicon.ico).*)"]` — ครอบหน้าเว็บทุกหน้า + `/api/*` (รวม 401) + 404; static assets ยังได้ headers อื่นจาก next.config แต่ไม่ต้องมี CSP (ไม่ใช่ document)
- `next.config.ts`: `buildSecurityHeaders({ ..., includeContentSecurityPolicy: false })`; headers อื่นยังใช้ทุก `/:path*`
- `src/app/layout.tsx`: `export const dynamic = "force-dynamic"` + comment เหตุผล (nonce ต้องถึงทุก rendered page รวม `_not-found`); `src/app/recovery/page.tsx`: `export const dynamic = "force-dynamic"` เช่นกัน
- Build output: `ƒ Proxy (Middleware)` + `ƒ /_not-found` + `ƒ /recovery` (ไม่มี static page อื่นที่ไม่มี nonce)

## หลักฐาน

- Unit: **480 passed / 47 skipped** (152 passed / 14 skipped files; +2 tests security headers nonce/omit CSP) — `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test`, `pnpm build` ผ่าน (build แสดง Proxy + dynamic `/recovery`, `/_not-found`); ไม่มี dependency/migration/Worker change
- Targeted smoke `smoke-it016-csp-nonce.mjs` (production build `next start` + dev DB `foundation_dev` + dev Worker; owner fixture; log `smoke-it016-csp-nonce-run1.log`) — **PASS**:
  - fetch `/login` #1: CSP มี `'nonce-<32hex>'` + `'strict-dynamic'`, script-src ไม่มี `'unsafe-inline'`/`'unsafe-eval'`, style-src ยังมี `'unsafe-inline'`, CSP policy เดียว (ไม่ duplicate), headers nosniff/DENY/referrer/COOP/no x-powered-by ครบ; HTML 18 script tags ทุกตัวมี nonce ตรง header; fetch `/login` #2 ได้ nonce คนละค่า
  - fetch `/recovery` 200 → nonce CSP + 13 script tags มี nonce ครบ; fetch `/does-not-exist-...` 404 → nonce CSP + 13 script tags มี nonce ครบ (404 boundary dynamic)
  - fetch `/api/families/{id}/boards` unauth 401 → CSP nonce + `'strict-dynamic'` + `connect-src 'self' wss://family-memory-realtime-dev.sarunya46mk.workers.dev` + baseline headers
  - browser: เปิด `/recovery` → `/does-not-exist` (404) → `/login` → login สำเร็จ → สร้าง board + image object → เปิด `/families/{id}/boards` + board overlay → realtime status `connected` (WS ผ่าน strict CSP) + signed R2 image `img[src]` เป็น `https://…r2.cloudflarestorage.com/...` → ไม่มี console CSP violation/page error; screenshot `boards-smoke-it016-csp/01-csp-nonce-board.png`
  - cleanup DB: fixtureBoards 0, familyBoards 0, orphanUploads 0, existingMedia 1, rateLimit 0, orphanBoardObjects 0, outbox orphans 0, idempotency รอบนี้ 0
- **ยังไม่รัน:** full e2e/integration/security suites, production HTTPS (HSTS/upgrade + CSP nonce บน Vercel), dev `pnpm dev` HMR กับ nonce, CSP report-only/report-uri, Firefox/Safari/device; ยังมี `style-src 'unsafe-inline'` (จำเป็นสำหรับ inline style attributes)

## ข้อจำกัด / ต่อไป

- **`style-src` ยังใช้ `'unsafe-inline'`:** script-src ลด unsafe-inline ได้แล้ว แต่ `style-src` ยังต้อง `'unsafe-inline'` (inline style attributes/Tailwind/React style props ใช้ทั่วแอป; nonce ไม่ครอบ style attribute) — ถ้าจะลดต้องย้าย inline style เป็น class หรือใช้ hash/unsafe-hashes ซึ่งเป็นงานแยก
- **ทุกหน้าเป็น dynamic:** `force-dynamic` ที่ root layout + `/recovery` จำเป็นเพื่อให้ nonce ถูกแทรกใน `_not-found`/static pages; แอปเดิมเป็น dynamic อยู่แล้วเกือบทั้งหมด จึงไม่มีหน้า static ให้เสีย cache (แต่ `/recovery` เดิม static เปลี่ยนเป็น dynamic) — ตรวจ production latency/cache impact ใน Phase 6
- **Next อ่าน nonce จาก request CSP header:** proxy ตั้งทั้ง `x-nonce` และ `Content-Security-Policy` บน forwarded request + response; ถ้า Next เปลี่ยนกลไกในอนาคตต้องอัปเดต proxy; matcher ยกเว้น `_next/static`, `_next/image`, `favicon.ico` (static assets ไม่มี CSP document แต่ยังมี baseline headers จาก next.config)
- **ยังไม่รวม:** CSP report-only/report-uri, external image host allowlist เข้มกว่า `https:`, CSRF/cookies/rate-limit/redirect/redaction audit, production HTTPS verification, full security suites
- **ค้างเดิม:** IT-014C increment 7/production (`ROOM_APP_URL`+cron จริง, alert/metrics exporter, profile-photo upload UI, DO Hibernation proof, production Worker deploy/free-tier proof), IT-011 media 2C/consent hold, full e2e/integration/Firefox/Safari/device/real screen reader/perf, proof/staging/production migration deploy
