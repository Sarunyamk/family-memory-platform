# ADR-0205 — IT-016 increment 13: CSP `img-src`/`media-src` exact host allowlist

วันที่: 2027-01-01
สถานะ: implemented + verified + committed 2027-01-01 (code `8dfb568`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0152](0152-it016-security-headers-and-csp.md), [ADR-0153](0153-it016-csp-nonce-and-strict-dynamic.md), [ADR-0201](0201-security-csp-r2-upload-origin-connect-src.md), [work-plan.md](../work-plan.md)

## บริบท / ขอบเขต

- ต่อจาก ADR-0201 (CSP `connect-src` R2 upload origin) — `img-src` และ `media-src` ยังใช้ wildcard `https:` (dev เพิ่ม `http:`) ทำให้รูป/สื่อจากโฮสต์ภายนอกใดก็ได้ถูกโหลดได้ แม้แอปปัจจุบันใช้ signed R2 URL และ `data:`/`blob:` เท่านั้น
- รอบนี้ทำ **IT-016 ส่วน external image host allowlist** แบบแคบ ปลอดภัย และไม่กระทบ flow ปัจจุบัน:
  - `img-src` = `'self' data: blob:` + R2 origin (`https://<R2_ACCOUNT_ID>.r2.cloudflarestorage.com` เมื่อ configure) + external image hosts ที่ตั้งผ่าน `CSP_IMAGE_HOSTS` (ไม่ใส่ wildcard `https:`/`http:`)
  - `media-src` = `'self' blob:` + R2 origin เท่านั้น
  - `connect-src` คงเดิม (worker wss/ws + R2 upload origin)
- **ไม่อยู่ในรอบนี้:** CSP Report-Only policy, `style-src 'unsafe-inline'` removal, production HTTPS/CDN proof, full security suites; no backend/API/schema/migration/dependency/Worker change

## การตัดสินใจ / Implementation

1. **`src/lib/security/security-headers.ts`:**
   - `SecurityHeaderOptions.imageHosts?: readonly string[]`
   - `normalizeCspImageHosts(hosts)`: รับเฉพาะ bare `https://` origin — ปฏิเสธ http, credentials, wildcard `*`, path/query/hash, whitespace/quote/semicolon; normalize เป็น `url.origin` และ dedupe; คืน `[]` ถ้าไม่มี valid
   - `parseCspImageHostsEnv(raw)`: split comma → `normalizeCspImageHosts`
   - `buildContentSecurityPolicy`: แทน `img-src ... https:` และ `media-src ... https:` ด้วย exact allowlist ข้างต้น; dev ไม่เพิ่ม `http:` ใน `img-src` อีก; directive อื่น/report-uri/report-to/HSTS/nonce ไม่เปลี่ยน
2. **`src/proxy.ts`:** ส่ง `imageHosts: parseCspImageHostsEnv(process.env.CSP_IMAGE_HOSTS)` เข้า `buildContentSecurityPolicy` (proxy ยังเป็นเจ้าของ per-request CSP)
3. **`.env.example`:** เพิ่มคอมเมนต์ + ตัวอย่าง `CSP_IMAGE_HOSTS=https://images.example.com` (optional; R2 host มาจาก `R2_ACCOUNT_ID` อัตโนมัติ)
4. **Tests (`security-headers.test.ts`):** อัปเดต expectation เดิม + เพิ่ม 2 tests:
   - allowlist รับ exact https origins (dedupe/port) และ reject http/path/credentials/query/semicolon/wildcard/invalid; `img-src`/`media-src` มี R2 origin + hosts ตามลำดับ; ไม่มี wildcard token `https:`
   - parser `CSP_IMAGE_HOSTS` comma-separated + ค่าว่าง/undefined
   - security suite **18 passed / 3 files**

## หลักฐาน

- `pnpm format:check` ผ่าน, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test` **686 passed / 63 skipped** (+2 จาก 684), `pnpm build` ผ่าน
- CSP header จาก dev server (`/login`):
  - `img-src 'self' data: blob: https://<R2_ACCOUNT_ID>.r2.cloudflarestorage.com`
  - `media-src 'self' blob: https://<R2_ACCOUNT_ID>.r2.cloudflarestorage.com`
  - `connect-src 'self' wss://family-memory-realtime-dev.sarunya46mk.workers.dev https://<R2_ACCOUNT_ID>.r2.cloudflarestorage.com`
- Browser smoke `smoke-memories-video-upload-new.mjs` **PASS run2** (production build + dev DB + R2 จริง ใต้ CSP ใหม่): real-R2 `upload_new` persisted, video upload + `<video>` signed R2 URL `readyState 4`/`errorCode null`, player forward/backward/reduced static; full-page axe 2 states 0 violations; overflow 3 states 0/clipped 0; `pageErrors 0` รวม CSP console errors; cleanup DB 0/0/0/0/0/0/0
- ข้อจำกัด: รูปภายนอก/avatar URL นอก R2 ต้องตั้ง `CSP_IMAGE_HOSTS` เป็น exact https origin (ไม่มี wildcard); `data:` อนุญาตเฉพาะ `img-src`; ยังไม่ทำ CSP Report-Only, style-src unsafe-inline, production HTTPS/CDN verification, Firefox/Safari/device, full security suites
