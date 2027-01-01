# ADR-0207 — IT-016 increment 15: Opt-in CSP Report-Only policy (inline-style removal probe)

วันที่: 2027-01-01
สถานะ: implemented + verified + committed 2027-01-01 (code `ac88dd6`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0152](0152-it016-security-headers-and-csp.md), [ADR-0153](0153-it016-csp-nonce-and-strict-dynamic.md), [ADR-0205](0205-it016-csp-image-media-host-allowlist.md), [work-plan.md](../work-plan.md)

## บริบท / ขอบเขต

- ปิดรายการค้าง IT-016 **CSP Report-Only policy** — ต้องการช่องทาง monitor นโยบายที่เข้มขึ้นก่อนบังคับใช้ โดยไม่ทำให้หน้าเว็บพัง
- รอบนี้เพิ่ม **opt-in** `CSP_REPORT_ONLY=1` → response header `Content-Security-Policy-Report-Only` ที่ใช้ policy เดียวกับ enforced (script nonce/strict-dynamic, img/media exact R2 + `CSP_IMAGE_HOSTS`, connect worker/R2, report-uri/report-to) ยกเว้น **`style-src 'self'`** (ไม่มี `'unsafe-inline'`) เพื่อวัด inline-style violations ก่อนตัด unsafe-inline จริง
- ค่าเริ่มต้น **ปิด** — ไม่มี header Report-Only ใน dev/prod จนตั้ง env; **ไม่มี schema/migration/dependency/Worker/backend API change**

## การตัดสินใจ / Implementation

1. **`src/lib/security/security-headers.ts`:**
   - แยก `buildCspDirectives(options, styleSources)` ใช้ร่วมกัน; `buildContentSecurityPolicy` คง `style-src 'self' 'unsafe-inline'`
   - เพิ่ม `buildReportOnlyContentSecurityPolicy(options)` — directive อื่นเหมือน enforced แต่ `style-src 'self'`
2. **`src/proxy.ts`:** สร้าง `cspOptions` ครั้งเดียว; ถ้า `process.env.CSP_REPORT_ONLY === "1"` ตั้ง response header `Content-Security-Policy-Report-Only` = `buildReportOnlyContentSecurityPolicy(cspOptions)`; enforced header/request nonce เดิมไม่เปลี่ยน
3. **`.env.example`:** เพิ่มคอมเมนต์ optional `CSP_REPORT_ONLY=1`
4. **Tests:** +1 test — enforced ยังมี `'unsafe-inline'`, report-only เป็น `style-src 'self'` + nonce/strict-dynamic + img/media exact allowlist + connect/reporting/upgrade + dev variant ไม่มี report-uri; security suite **19 passed / 3 files**

## หลักฐาน

- `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test` **691 passed / 63 skipped** (+1), `pnpm build` ผ่าน
- Header check ด้วย dev server build ล่าสุด:
  - `CSP_REPORT_ONLY` ไม่ตั้ง (ค่าเริ่มต้น): `/login` ไม่มี `Content-Security-Policy-Report-Only`; enforced CSP ยัง `style-src 'self' 'unsafe-inline'`, img/media exact R2 origin
  - `CSP_REPORT_ONLY=1`: `/login` มี `Content-Security-Policy-Report-Only` โดย `style-src 'self'`, `script-src 'self' 'nonce-...' 'strict-dynamic'`, `img-src`/`media-src` exact R2 origin, `report-uri /api/security/csp-report`, `report-to csp-endpoint`; enforced CSP ยังทำงานเดิม
- ข้อจำกัด: ยังไม่ได้ทดสอบ browser smoke โดยเปิด Report-Only ค้างไว้ (โดยเจตนาเป็น off by default; เมื่อเปิดอาจมีรายงาน inline style จำนวนมากไปที่ collector ที่มี per-IP 120/min); ยังไม่ลบ `style-src 'unsafe-inline'` จริง (ต้องย้าย inline styles/Tailwind style props); production HTTPS/log sink/Ops monitoring ยังไม่ทำ; ไม่มี backend/API/schema/migration/dependency/Worker change
