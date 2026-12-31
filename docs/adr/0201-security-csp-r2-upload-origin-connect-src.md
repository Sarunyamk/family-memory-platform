# ADR-0201 — Fix CSP connect-src for direct R2 presigned uploads

วันที่: 2027-01-01
สถานะ: implemented + verified + committed 2027-01-01 (code `ae482ec`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0152](0152-it016-security-headers-and-csp.md), [ADR-0153](0153-it016-csp-nonce-and-strict-dynamic.md), [ADR-0065](0065-r2-real-upload-proof-and-sigv4-header-auth-fix.md), [ADR-0202](0202-member-create-profile-image-upload.md), [work-plan.md](../work-plan.md)

## บริบท / ขอบเขต

- ระหว่างทำ Member create image upload (ADR-0202) browser smoke พบว่า `PUT` ไป presigned R2 URL (`https://<R2_ACCOUNT_ID>.r2.cloudflarestorage.com/...`) ถูกบล็อกด้วย CSP `connect-src` ที่มีเพียง `'self'` + realtime worker `wss://...` (ADR-0152/0153) ทำให้ upload จาก browser ล้มเหลว (init/complete ผ่าน API ได้ แต่ PUT ไป R2 ไม่ได้; client ยกเลิก upload)
- แก้เฉพาะ CSP helper/proxy ให้เพิ่ม exact R2 origin จาก `R2_ACCOUNT_ID` ที่ configure ไว้ — **ไม่แตะ backend/API/schema/migration/dependency/Worker**; signed GET (`img-src`/`media-src https:`) ไม่เปลี่ยน
- ไม่อยู่ในรอบนี้: CSP allowlist เข้มกว่า `https:` สำหรับภาพ, style-src unsafe-inline, `connect-src` wildcard, production HTTPS verification, full security suites

## การตัดสินใจ / Implementation

- `src/lib/security/security-headers.ts`:
  - `SecurityHeaderOptions` เพิ่ม `r2AccountId?: string`
  - helper `r2UploadConnectSource(r2AccountId)` — ว่าง/ไม่ผ่าน `/^[a-zA-Z0-9-]+$/` → `null`; ผ่าน → `https://<id>.r2.cloudflarestorage.com`
  - `buildContentSecurityPolicy` เพิ่ม origin นี้ใน `connect-src` ต่อจาก realtime worker source (ทั้ง prod/dev เมื่อ configure; ไม่มีผลเมื่อ env ว่าง)
- `src/proxy.ts`: ส่ง `r2AccountId: process.env.R2_ACCOUNT_ID` เข้า `buildContentSecurityPolicy` (proxy เป็นเจ้าของ CSP response header; next.config headers ไม่เปลี่ยน)
- `src/lib/security/security-headers.test.ts`: +1 test — prod/dev มี R2 origin ใน `connect-src`, account id ที่มีอักขระ CSP-dangerous ถูก reject, ค่าว่างไม่เพิ่ม origin

## หลักฐาน

- Unit: `pnpm vitest run src/lib/security` **16 passed / 3 files**; full `pnpm test` **678 passed / 63 skipped** (รวม +1 test นี้ +13 tests ของ ADR-0202); `format:check`/`lint` (0 warnings)/`typecheck`/`build` ผ่าน
- CSP header จาก dev server (`/login`): `connect-src 'self' wss://family-memory-realtime-dev.sarunya46mk.workers.dev https://<R2_ACCOUNT_ID>.r2.cloudflarestorage.com`
- Browser smoke `smoke-member-create-image-upload.mjs` **PASS run7** — real browser `PUT` ไป R2 สำเร็จในทุก upload path (happy 2 รูป, duplicate use-existing, error retry, error skip), `pageErrors` 0 (รวม CSP console error collection), cleanup DB 0
- ข้อจำกัด: ใช้ได้เฉพาะ default R2 endpoint จาก `R2_ACCOUNT_ID` (ไม่มี env custom endpoint); production HTTPS/CSP verification และ full e2e/security suites ยังไม่รัน; ต้องตั้ง `R2_ACCOUNT_ID` ใน environment จริงเพื่อให้ได้ origin
