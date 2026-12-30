# ADR-0163 — IT-016 increment 8 CSP report-uri collector

วันที่: 2026-12-31
สถานะ: implemented + verified + committed 2026-12-31 (code `183c2a4`); docs commit แยก topic
เกี่ยวข้อง: [ADR-0162](0162-inline-delete-confirm-keyboard-and-escape.md), [ADR-0157](0157-it016-structured-server-logging-and-redaction.md), [ADR-0156](0156-it016-mutation-and-media-access-rate-limits.md), [ADR-0153](0153-it016-csp-nonce-and-strict-dynamic.md), [ADR-0152](0152-it016-security-headers-and-csp.md), [api-cross-cutting-contract.md](../api-cross-cutting-contract.md) §2.1, [work-plan.md](../work-plan.md) IT-016

## บริบท / ขอบเขต

- IT-016 ส่วนที่เหลือระบุ **CSP report-only/report-uri** ยังไม่ทำ; production CSP ปัจจุบัน (ADR-0153) บังคับใช้กับหน้าเว็บแล้วแต่ไม่มีช่องทางรับ violation reports จาก browser
- รอบนี้เป็น **IT-016 increment 8** เพิ่ม `report-uri` ใน production CSP + endpoint รับรายงาน CSP แบบไม่ต้องมี session/CSRF (browser เป็นผู้ส่ง) พร้อม body cap, per-IP rate limit และ structured log แบบ redacted; ไม่เพิ่ม dependency/schema/migration/Worker:
  - **CSP directive:** production CSP (`!isDev`) เพิ่ม `report-uri /api/security/csp-report` (dev ไม่ใส่เพื่อเลี่ยง noise ตอน HMR)
  - **Collector endpoint:** `POST /api/security/csp-report`
    - รับเฉพาะ `application/csp-report` (legacy `{"csp-report":{...}}`) และ `application/reports+json` (Reporting API array `{type:"csp-violation", body:{...}}`); content-type อื่น/body ว่าง/JSON เสีย/เกิน 16 KiB → `204` เงียบ ไม่ log
    - อ่าน body แบบ stream จำกัด **16 KiB** (`readLimitedTextBody`; เกินแล้ว cancel stream)
    - Rate limit ต่อ IP **120/นาที** (`csp-report:<ip>` ใน `auth_rate_limit` shared DB; เกิน → `204` เงียบ ไม่ log; ถ้า rate-limit DB ล่ม → `204` เงียบ)
    - Parsing แบบ bounded: สรุปเฉพาะ `directive` (effective/violated directive), `blockedUri`, `documentUri` (สูงสุด 300 chars) สูงสุด 10 รายการ/request; **ไม่ log `script-sample`, source-file, body ดิบ**
    - Log ผ่าน `logServerWarn("security.csp_violation", { directive, blockedUri, documentUri })` → structured JSON + `redactLogContext` ตัด query string เป็น `?[REDACTED]` (กัน token ใน signed/invite URL) และ cap/redact key
    - Endpoint ไม่มี session/cookie state; เขียนเฉพาะ `auth_rate_limit` counter และ log; **ไม่ใช้ `guardMutationOrigin`/CSRF** (browser ไม่มี CSRF token สำหรับรายงาน) — อยู่ใน exemption list ของ coverage tests พร้อมเหตุผล; rate limit แยก per-IP ไม่ใช้ `requireCurrentUserSession`
- **ไม่อยู่ในรอบนี้ / ค้างต่อ:**
  - `Content-Security-Policy-Report-Only` header / ทดสอบนโยบายเข้มขึ้น (เช่น `style-src` ไม่มี unsafe-inline) — ยังไม่เปิด; รอบนี้เป็น `report-uri` บน enforcing policy
  - `report-to` / Reporting API `Report-To` header (แม้ endpoint รองรับ `application/reports+json` แล้ว) — ยังไม่ declarative header
  - external image host allowlist เข้มกว่า `https:`, `style-src` unsafe-inline, production HTTPS verification
  - log sink/alerting/dashboard จาก `security.csp_violation` (Ops/IT-019), full security/e2e/integration suites

## การตัดสินใจ / Implementation

### 1. Shared constants/parser (`src/lib/security/csp-report.ts` + test)

- `CSP_REPORT_PATH = "/api/security/csp-report"`, `CSP_REPORT_MAX_BYTES = 16 * 1024`, `CSP_REPORT_MAX_ITEMS = 10`
- `isCspReportContentType(contentType)` → `"legacy"` (`application/csp-report`) | `"reporting"` (`application/reports+json`) | `null` (รองรับ `; charset=...`)
- `summarizeCspReports(contentType, rawBody)`:
  - ตรวจ content-type + empty + `rawBody.length > CSP_REPORT_MAX_BYTES` → `[]`; `JSON.parse` ปลอดภัย
  - legacy: object `csp-report` → `directive` จาก `effective-directive` / `violated-directive` (เอา token แรก), `blocked-uri`, `document-uri`
  - reporting: array → เฉพาะ `type === "csp-violation"` + `body` object; รับ `effectiveDirective`/`violatedDirective`/legacy keys, `blockedURL`, `documentURL`; slice ≤10
  - ค่า string ถูก trim/ตัดความยาว (`directive` ≤80, URIs ≤300); ไม่คืน field อื่น (ไม่มี script-sample)
- Tests 4 เคส: content-type detection, legacy summary bounded/no script-sample, reporting array skip non-CSP, invalid/wrong-type/empty/oversize/excess items

### 2. CSP header (`src/lib/security/security-headers.ts` + test)

- `buildContentSecurityPolicy`: เพิ่ม ``report-uri ${CSP_REPORT_PATH}`` เมื่อ `!options.isDev` (ก่อน `upgrade-insecure-requests` ถ้า https); dev ไม่ใส่
- Security headers tests: prod CSP มี `report-uri /api/security/csp-report`; dev CSP ไม่มี

### 3. Body cap (`src/server/http/read-limited-body.ts` + test)

- `readLimitedTextBody(request, maxBytes)`: stream reader รวม byte จนเกิน cap → `reader.cancel()` + คืน `null`; ไม่มี body → `""`; decode UTF-8
- Tests 3 เคส: within limit (รวมข้อความไทย), exceed cap → null, no body → empty

### 4. Per-IP limiter (`src/server/rate-limit/csp-report-rate-limit.ts` + test) + constants

- `AUTH_RATE_LIMITS.cspReportByIp = { windowSeconds: 60, max: 120 }` (provisional)
- `consumeCspReportRateLimit(request, db, now?)`: key `csp-report:<getRequestIp(request)>` ผ่าน `consumeFixedWindowRateLimit` เดิม; คืน boolean `allowed` (route เลือก drop เงียบ)
- Tests 2 เคส: key ใช้ IP แรกจาก `x-forwarded-for` + bucket 120/60, เกิน cap → false

### 5. Route (`src/app/api/security/csp-report/route.ts`) + coverage tests

- `POST`: content-type check → `readLimitedTextBody` → `consumeCspReportRateLimit` (catch DB error → 204) → `summarizeCspReports` → `logServerWarn("security.csp_violation", {...})` ต่อรายการ → `204 no-store`
- Exemptions: `mutation-route-csrf-coverage.test.ts` เพิ่ม `security/csp-report/route.ts` (browser report ไม่มี CSRF/session; body cap + per-IP + redacted log); `mutation-route-rate-limit-coverage.test.ts` เพิ่ม exemption (ใช้ `consumeCspReportRateLimit` per IP) + test ตรวจ route เรียก `consumeCspReportRateLimit`, `readLimitedTextBody`, `CSP_REPORT_MAX_BYTES`; `ALLOWED_EXEMPTIONS.size` 4 → 5
- Route ใช้ `dynamic = "force-dynamic"`; Next proxy ยังติด CSP/nonce/CSRF cookie ตามเดิม (ไม่กระทบ)

## หลักฐาน

- Unit: **540 passed / 50 skipped** (172 passed / 14 skipped files; +10 tests: `csp-report.test.ts` 4, `read-limited-body.test.ts` 3, `csp-report-rate-limit.test.ts` 2, coverage +1) — `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test`, `pnpm build` ผ่าน; ไม่มี dependency/schema/migration/Worker change
- Targeted smoke `smoke-it016-inc8-csp-report.mjs` (production build `next start` + dev DB `foundation_dev`; server stdout redirected `server-csp-report.log`; log `smoke-it016-inc8-run1.log`) — **PASS**:
  - `GET /login` CSP header มี `report-uri /api/security/csp-report` และมี policy เดียว
  - POST legacy `application/csp-report` (`x-forwarded-for: 203.0.119.10`) → **204**; server log JSON `{"directive":"script-src-elem","blockedUri":"https://evil.example/app.js?[REDACTED]","documentUri":"http://localhost:3000/families/x/boards?[REDACTED]","timestamp":"...","level":"warn","event":"security.csp_violation"}`; ไม่มี `secret123`/`secret-sample` ใน log
  - POST Reporting API `application/reports+json` (1 csp-violation + 1 deprecation) → **204** + log 1 รายการ (`directive: "img-src"`, query ถูก redact)
  - `application/json` → **204**, ไม่มี log; body >16 KiB → **204**, ไม่มี log
  - seed `auth_rate_limit` key `csp-report:203.0.119.50` count 120 → POST จาก IP นั้น → **204**, ไม่มี log เพิ่ม
  - cleanup `auth_rate_limit` → 0; `check-it013d-cleanup.mjs` → fixtureBoards 0, familyBoards 0, viewerUsers 0, orphanUploads 0, existingMedia 1, rateLimit 0, orphanBoardObjects 0
- **ยังไม่รัน:** live browser-generated CSP violation report (smoke ส่ง synthetic payload; browser ปกติไม่มี violation), regression smoke CSP nonce/headers เดิมไม่ได้รันซ้ำ, full e2e/integration/security suites, production HTTPS/log drain, Firefox/Safari/device/perf

## ข้อจำกัด / ต่อไป

- **`report-uri` เป็น directive แบบ legacy** (Chrome/Firefox/Safari ยังรองรับ) — ยังไม่ส่ง `Report-To`/`report-to` header และไม่ได้เพิ่ม `Content-Security-Policy-Report-Only` สำหรับทดสอบนโยบายใหม่; endpoint รองรับ `application/reports+json` ไว้แล้วเมื่ออนาคตเพิ่ม `report-to`
- **ไม่มี Origin check:** endpoint สาธารณะสำหรับ browser reports; ไม่มี session/cookie; กัน abuse ด้วย body cap 16 KiB + per-IP 120/min + log summary bounded (≤10 รายการ, ไม่มี sample/body) — ผู้โจมตีอาจ spoof report payload เพื่อเติม log ได้จำกัดต่อ IP; ยังไม่มี global cap/queue
- **ข้อมูลใน URL:** log `blockedUri`/`documentUri` ถูกตัด query string (`?[REDACTED]`) และ cap 300 chars; path อาจมี UUID/route จริง; ไม่ log referrer/body; ถ้า URL path เองมีข้อมูลอ่อนไหวจะไม่ถูก redact (แอปใช้ path IDs ไม่ใช่ secrets)
- **Rate limit เงียบ:** เกิน 120/นาที/IP, body เกิน, content-type ผิด, DB ล่ม → 204 โดยไม่แจ้ง; ไม่มี metric นับ dropped reports (ต้องอาศัย log/ops เพิ่ม)
- **ถ้า `auth_rate_limit` DB ล่ม:** รายงานถูก drop ทั้งหมด (ไม่ทำให้หน้าเว็บ error)
- **ยังไม่ทำ:** CSP Report-Only/report-to/external image host allowlist, `style-src` unsafe-inline, log sink/alerting, production HTTPS verification, full suites
