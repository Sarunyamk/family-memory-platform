# ADR-0058 — English-only ASCII passphrase with minimum 8 characters

วันที่: 2026-12-24
สถานะ: committed 2026-12-24 — topic commit `3d853bc` (+ docs/evidence finalized in `29d52b9`) + CI run `51593306218` success; supersedes specific passphrase clauses in [ADR-0009](0009-local-invite-login-and-device-sessions.md), [authentication.md](../authentication.md), and API contract docs; ไม่เปลี่ยนข้อตัดสินใจผลิตภัณฑ์ v1 อื่นใน [ADR-0046](0046-v1-freeze-and-phase0-gate.md)
เกี่ยวข้อง: [ADR-0009](0009-local-invite-login-and-device-sessions.md), [ADR-0035](0035-tech-stack-libraries-conventions-and-scaffold.md), [ADR-0044](0044-better-auth-internal-email-placeholder.md), [ADR-0056](0056-real-auth-login-invite-recovery-help.md), [ADR-0057](0057-real-app-shell-members-profile-life-book.md), [authentication.md](../authentication.md), [requirements.md](../requirements.md)

## บริบท

- ผู้ใช้ยืนยันเมื่อ 2026-12-24: **รหัสผ่าน/passphrase ต้องเป็นภาษาอังกฤษเท่านั้น ไม่รับภาษาไทย** และ **ความยาวขั้นต่ำ 8 ตัวอักษรก็พอ**
- ข้อกำหนดเดิมระบุ passphrase 15–128 Unicode code points รองรับภาษาไทย/ช่องว่าง; ข้อกำหนดนี้ถูกแทนที่เฉพาะส่วนรหัสผ่าน ส่วนอื่นของ ADR-0009 (invite รายคน, activation code, session จำเครื่อง, recovery codes, rate limit, generic errors) คงเดิม
- บริบทเพิ่มเติม: ระหว่างตรวจ real app shell/members มีบัญชี fixture รหัสผ่านภาษาไทยซึ่งพิมพ์ยาก ผู้ใช้จึงขอให้เปลี่ยนเป็นภาษาอังกฤษและลดความยาวขั้นต่ำ

## การตัดสินใจ

- **ชุดอักขระที่รับ:** printable ASCII `0x20–0x7E` เท่านั้น (`A–Z`, `a–z`, `0–9`, สัญลักษณ์ภาษาอังกฤษทั่วไป และเว้นวรรค); **ปฏิเสธภาษาไทยและ Unicode/อักขระควบคุมอื่นทั้งหมด**
- **ความยาว:** 8–128 ตัวอักษร (นับ code points หลัง NFC); ไม่ trim ช่องว่างหน้า–หลัง
- **Blocklist/variety:** ใช้ blocklist ในระบบเดิม + เพิ่มรายการสั้นที่พบบ่อย (เช่น `password`, `12345678`, `qwertyuiop`) และขั้นต่ำ 4 ตัวอักษรไม่ซ้ำกัน
- **Failure codes:** `REQUIRED`, `NON_ASCII`, `TOO_SHORT`, `TOO_LONG`, `TOO_COMMON`; ข้อความไทยกลางระบุ “รหัสผ่านต้องใช้ภาษาอังกฤษเท่านั้น (A–Z, a–z, 0–9 และสัญลักษณ์)”
- **บังคับใช้ทั้ง client และ server:**
  - `AUTH_POLICY.passphraseMinLength = 8` (max 128 เดิม) → Better Auth `minPasswordLength` เป็น 8 โดยอัตโนมัติ
  - `validatePassphraseFormat` ตรวจ ASCII/ความยาว (ไม่มี blocklist) — ใช้กับฟอร์ม login และ server sign-in boundary; `validatePassphrase` ตรวจ format + blocklist/variety — ใช้กับ invite redeem/change-password
  - Login form (Zod/RHF) แสดง field error ชัดเจนก่อนส่ง; auth boundary `POST /api/auth/sign-in/username` ตรวจ format ซ้ำและตอบ **401 `INVALID_CREDENTIALS` generic** (ไม่บอกว่าผิดเพราะภาษา/สั้น) โดยไม่ส่งต่อไป Better Auth
  - `POST /api/auth/change-password` (Better Auth boundary) ตรวจ `newPassword` ด้วย `validatePassphrase` → 422 `VALIDATION_FAILED` fieldErrors (`newPassword` code)
  - Invite redeem server ใช้ `validatePassphrase` เดิม → 422 `VALIDATION_FAILED` (`newPassphrase` code); client map ข้อความตาม code รวม `NON_ASCII`
  - หน้า login แสดง hint “ใช้ภาษาอังกฤษ 8–128 ตัวอักษร”; หน้า invite new account แสดง hint “ตั้งรหัสผ่านภาษาอังกฤษ 8–128 ตัวอักษร ...”
- **Test fixtures:** เปลี่ยนรหัสผ่านใน test fixtures (integration/e2e/unit) จากภาษาไทยเป็นภาษาอังกฤษที่ผ่าน policy; คงยูนิทเทสต์ที่ยืนยันว่าภาษาไทยถูกปฏิเสธ; fixture ตรวจ UI ใช้ `OurRootsReview2026!` (ไม่ commit secret)

## ผลกระทบต่อเอกสาร

- อัปเดต [authentication.md](../authentication.md) (15–128 ไทย/Unicode → ASCII อังกฤษ 8–128), [requirements.md](../requirements.md) (บันทึก decision ใหม่), `api-action-contract.md`, `api-cross-cutting-contract.md`, `api-parameter-register.md`, `api-action-map.md`, [shared-code-registry.md](../shared-code-registry.md) (`validatePassphrase`/`validatePassphraseFormat`), ADR-0056 assumptions, และ `AGENTS`-related snapshots
- ADR-0009 ยังเป็นประวัติการเลือกวิธี login; เพิ่มหมายเหตุชี้ว่า clause รหัสผ่านถูกแก้โดย ADR-0058
- เอกสาร proof/desk-check เก่าที่บันทึกผลทดสอบภาษาไทยเป็นประวัติ ไม่ได้ลบ; ให้ยึด ADR-0058 สำหรับข้อกำหนดปัจจุบัน

## ผลตรวจ local (2026-12-24)

- `pnpm test` → **124 passed / 39 skipped** (+2 passed จาก 122: passphrase unit tests, auth form schema; +1 skipped = gated auth integration test ใหม่สำหรับปฏิเสธภาษาไทย/สั้น)
- Targeted DB integration (`with-dev-db.mjs`): `src/server/auth/auth.integration.test.ts` → **6/6 passed** (รวมเทสต์ใหม่: Thai และ too-short sign-in → 401 `INVALID_CREDENTIALS` envelope; fixture รหัสผ่านอังกฤษผ่าน login/rate-limit/session tests)
- `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm build` → ผ่าน (build แสดง route จริงเดิม ไม่มี preview)
- `pnpm test:e2e` → **9 passed** (auth 6 + smoke + family-pages 2) รวมเคส login/invite แสดง error ภาษาอังกฤษเท่านั้นและขั้นต่ำ 8 ตัวอักษร
- Targeted DB integration เพิ่ม: `src/server/auth/invitations.integration.test.ts` → **7/7 passed** (278.01s; ใช้ fixture รหัสผ่านอังกฤษ รวม redeem new/existing/decline/race/rate limit)
- ตรวจ UI ผ่าน fixture ที่รันอยู่: รหัสผ่าน `OurRootsReview2026!` (อังกฤษ 20 ตัวอักษร) login ผ่าน 200

- GitHub Actions run `51593306218` (push `29d52b9`) success หลัง commit/push ชุด tests/docs; fixture ตรวจ UI ถูกลบออกจาก dev DB แล้ว

## ข้อจำกัด

- ยังไม่มีหน้าเปลี่ยนรหัสผ่าน/session management ใน UI (มีเพียง guard ที่ auth boundary สำหรับ `/change-password` ของ Better Auth)
- เอกสารประวัติ/proof เก่าบางส่วนยังกล่าวถึงการรองรับภาษาไทยตามผลทดสอบเดิม; ไม่ได้แก้ย้อนหลัง
- ยังไม่มี Firefox/Safari/device/200% zoom/visual regression proof (เหมือนรอบก่อน)
- ต้อง rebuild/restart server ที่รันอยู่เพื่อให้โค้ด policy ใหม่ทำงานจริง (ทำก่อนสรุป)
