# ADR-0164 — IT-016 increment 9 CSP Reporting API endpoint declaration

วันที่: 2026-12-31
สถานะ: implemented + verified + committed 2026-12-31 (code `b5d0b16`); docs commit แยก topic
เกี่ยวข้อง: [ADR-0163](0163-it016-csp-report-uri-collector.md), [ADR-0157](0157-it016-structured-server-logging-and-redaction.md), [ADR-0153](0153-it016-csp-nonce-and-strict-dynamic.md), [ADR-0152](0152-it016-security-headers-and-csp.md), [work-plan.md](../work-plan.md) IT-016

## บริบท / ขอบเขต

- IT-016 increment 8 (ADR-0163) เพิ่ม `report-uri /api/security/csp-report` และ collector ที่รองรับทั้ง `application/csp-report` (legacy) และ `application/reports+json` (Reporting API) แต่ยังไม่มี `Reporting-Endpoints` header/`report-to` directive ให้ browser สมัยใหม่ส่งผ่าน Reporting API
- รอบนี้เป็น **IT-016 increment 9**: ประกาศ endpoint ผ่าน `Reporting-Endpoints` header + `report-to csp-endpoint` directive ใน production CSP โดยคำนวณ absolute URL จาก `NEXT_PUBLIC_APP_URL`; dev ไม่ประกาศ; ไม่มี dependency/schema/migration/Worker
  - `CSP_REPORT_GROUP = "csp-endpoint"`
  - `resolveCspReportEndpointUrl(appUrl)`: รับเฉพาะ `http:`/`https:` → `${origin}/api/security/csp-report` (ตัด path/query ของ appUrl)
  - `buildReportingEndpointsHeader(appUrl)`: `csp-endpoint="<absolute endpoint>"` หรือ `null` ถ้า appUrl ไม่ถูกต้อง
  - `buildContentSecurityPolicy`: เมื่อ `!isDev` เพิ่ม `report-uri /api/security/csp-report` เหมือนเดิม + `report-to csp-endpoint` เมื่อ endpoint URL resolve ได้ (ต้องมี `options.appUrl`)
  - `buildSecurityHeaders`: เมื่อ `!isDev` และมี `options.appUrl` ที่ถูกต้อง เพิ่ม header `Reporting-Endpoints: csp-endpoint="..."`; dev ไม่มีทั้ง report-to และ Reporting-Endpoints
  - `next.config.ts` ส่ง `appUrl` ให้ `buildSecurityHeaders`; `src/proxy.ts` ส่ง `appUrl` ให้ `buildContentSecurityPolicy` (CSP ต่อ request ตรงกับ header)
- **ไม่อยู่ในรอบนี้ / ค้างต่อ:**
  - `Content-Security-Policy-Report-Only` policy (ยังไม่เปิดนโยบายทดลอง เช่น style-src ไม่มี unsafe-inline เพราะ inline styles ทั่วแอปจะทำให้เกิดรายงานจำนวนมาก)
  - external image host allowlist เข้มกว่า `https:`, `style-src` unsafe-inline, per-request access logging/log sink/retention/alerting, production HTTPS verification, full suites
  - real-browser Reporting API delivery proof บน HTTPS (smoke headless ไม่ส่ง report จริง; synthetic reports+json ผ่าน)

## การตัดสินใจ / Implementation

### 1. Endpoint helpers (`src/lib/security/csp-report.ts` + test)

- `CSP_REPORT_GROUP = "csp-endpoint"`
- `resolveCspReportEndpointUrl(appUrl)`:
  - `new URL(appUrl)`; ถ้า protocol ไม่ใช่ `http:`/`https:` → `null`; catch → `null`
  - คืน `${url.origin}${CSP_REPORT_PATH}` (ไม่รวม path ของ appUrl)
- `buildReportingEndpointsHeader(appUrl)`: `resolveCspReportEndpointUrl` → `${CSP_REPORT_GROUP}="${url}"` หรือ `null`
- Tests +1: valid https/http (origin only), invalid protocol/URL/undefined → null, header format

### 2. CSP + headers (`src/lib/security/security-headers.ts` + test)

- `SecurityHeaderOptions.appUrl?: string`
- `buildContentSecurityPolicy`: prod → `report-uri /api/security/csp-report`; ถ้า `resolveCspReportEndpointUrl(options.appUrl)` → เพิ่ม `report-to csp-endpoint`; dev ไม่มีทั้งสอง
- `buildSecurityHeaders`: prod + appUrl ถูกต้อง → push `{ key: "Reporting-Endpoints", value: 'csp-endpoint="..."' }`; dev ไม่มี
- Tests: prod + appUrl มี `report-to csp-endpoint` และ header `Reporting-Endpoints`; prod ไม่ส่ง appUrl ยังมี report-uri แต่ไม่มี report-to/header; dev ไม่มี report-uri/report-to/header

### 3. Config wiring

- `next.config.ts` `headers()` ส่ง `appUrl` (ค่าเดียวกับที่ใช้เช็ค https) ให้ `buildSecurityHeaders` → header ทุก path `/:path*`
- `src/proxy.ts` ส่ง `appUrl` ให้ `buildContentSecurityPolicy` → CSP response/request header มี `report-to csp-endpoint` ตรงกับ `Reporting-Endpoints`
- `buildSecurityHeaders` ยังตั้ง `includeContentSecurityPolicy: false` ใน next.config (CSP ส่งจาก proxy เท่านั้น)

## หลักฐาน

- Unit: **541 passed / 50 skipped** (172 passed / 14 skipped files; +1 test csp-report endpoint helpers) — `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test`, `pnpm build` ผ่าน; ไม่มี dependency/schema/migration/Worker change
- Targeted smoke `smoke-it016-inc9-reporting-api.mjs` (production build `next start` + dev DB `foundation_dev`; server stdout `server-reporting.log`; log `smoke-it016-inc9-run1.log`) — **PASS**:
  - `GET /login`: CSP มี `report-uri /api/security/csp-report` + `report-to csp-endpoint` + policy เดียว; `Reporting-Endpoints: csp-endpoint="http://localhost:3000/api/security/csp-report"`
  - Browser (headless Chromium) เปิด `/login` แล้ว inject inline `<script>` เพื่อกระตุ้น CSP violation: ไม่มี live report ส่งถึง endpoint (`liveViolationEntries []`) — fallback synthetic `POST /api/security/csp-report` `application/reports+json` → 204 และ server log `security.csp_violation` (มีอย่างน้อย 1 รายการ; document URL query ถูก redact โดย logger)
  - cleanup `auth_rate_limit` 0; cleanup checker 0 ทุกตัว (existingMedia 1)
- **ยังไม่รัน:** real-browser Reporting API delivery บน HTTPS/เบราว์เซอร์จริง (headless Chromium ไม่ส่ง report; ต้องทดสอบ manual/device), `Content-Security-Policy-Report-Only`, full e2e/integration/security suites, production HTTPS/log drain/Firefox/Safari/device/perf

## ข้อจำกัด / ต่อไป

- **Reporting API delivery ยังไม่ proven ใน browser จริง:** `Reporting-Endpoints` + `report-to csp-endpoint` ถูกส่งใน response/header แล้ว แต่ headless Chromium smoke ไม่ได้ส่ง violation report จริงถึง endpoint; synthetic `application/reports+json` ผ่าน collector; ต้องตรวจบน HTTPS/เบราว์เซอร์จริง (Chrome/Firefox/Safari support ต่างกัน; legacy `report-uri` ยังคงไว้เป็น fallback)
- `report-to`/`Reporting-Endpoints` ใช้ absolute URL จาก `NEXT_PUBLIC_APP_URL`; ถ้า env ผิด/ไม่มี protocol → ไม่มี report-to/header (ยังมี report-uri relative); ถ้า deploy อยู่หลัง path prefix ต้องปรับ helper
- ยังไม่มี `Content-Security-Policy-Report-Only` (นโยบายทดลอง) — ต้องรอ style-src/inline-style migration
- Endpoint ยังเป็นสาธารณะ ไม่มี CSRF/session; body cap 16 KiB + per-IP 120/min + redacted log (ADR-0163) — ยังไม่มี global cap/metric dropped report
- งาน IT-016 / IT-014C increment 7 / IT-011 2C / deploy ยังค้างตามเดิม
