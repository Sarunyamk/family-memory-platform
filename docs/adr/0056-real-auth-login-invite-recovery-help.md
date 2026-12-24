# ADR-0056 — Real auth feature: login, invite, recovery help, and session/logout

วันที่: 2026-12-24
สถานะ: committed 2026-12-24 (6 topic commits `5352524`…`c256be3`; GitHub Actions run `51570945606` success) — ถัดไปคือ [ADR-0057](0057-real-app-shell-members-profile-life-book.md); ไม่เปลี่ยนข้อตัดสินใจผลิตภัณฑ์ v1 ใน [ADR-0046](0046-v1-freeze-and-phase0-gate.md)
เกี่ยวข้อง: [ADR-0006](0006-authorization-permission-matrix-and-audit.md), [ADR-0009](0009-local-invite-login-and-device-sessions.md), [ADR-0015](0015-required-member-birth-year.md), [ADR-0035](0035-tech-stack-libraries-conventions-and-scaffold.md), [ADR-0055](0055-ui-slice3-auth-login-invite-recovery-preview.md), [coding-conventions.md](../coding-conventions.md) §6.1, [workflow.md](../agents/workflow.md) §4

## บริบท

- ผู้ใช้สั่ง 2026-12-24: **ไม่ทำ preview ใหม่อีก** — ให้เขียนโค้ดจริงเป็น feature ย่อย ๆ ให้ตรวจการเขียนโค้ดได้ และแจ้ง URL `localhost:3000` เมื่อแต่ละฟีเจอร์เสร็จ; ลำดับแรกคือ **Auth จริง**
- Backend ที่มีอยู่แล้ว: Better Auth `/api/auth/*` (`sign-in/username`, `sign-out`, session), `POST /api/auth/invitations/inspect`, `POST /api/auth/invitations/redeem`; ส่วน recovery redeem HTTP route และการออก recovery link/code โดย SA **ยังไม่มีใน repo** (มีเพียง recovery codes core จาก IT-004)
- หน้า preview auth เดิม (`/preview/auth/**`) ถูกเลิกใช้และลบออกแล้วในงานนี้

## สิ่งที่ implement

1. **Shared API/session foundation:**
   - `src/lib/api/api-envelope.ts` — types ของ envelope กลาง (`{ ok, data | error, requestId }`, fieldErrors, retryAfterSeconds ฯลฯ)
   - `src/lib/api/api-error-payload.ts` — fallback internal error payload จาก error catalog กลาง
   - `src/lib/api/read-api-envelope.ts` — parse envelope จาก `Response`, กัน HTML/non-JSON/unknown shape → internal error generic
   - `src/lib/api/post-json-envelope.ts` — same-origin JSON POST สำหรับ route ที่ตอบ envelope เสมอ + network fallback
   - `src/server/auth/current-session.ts` — แยก `getCurrentUserSessionFromHeaders(headers, db?)`
   - `src/server/auth/viewer-session.ts` — `getViewerSession()` แบบ React `cache()` + `next/headers` สำหรับ Server Components (enforce session policy/Active เหมือน API)
   - `src/server/env.ts` — normalize ค่า blank (`""`) ของ optional R2/backup (`R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `BACKUP_ENCRYPTION_KEY_BASE64`) เป็น unset; คงการ reject `FFMPEG_PATH=""` ตามเดิม + unit test
2. **Auth feature (`src/features/auth/`):**
   - Types/constants/schemas แยกไฟล์: `types.ts`, `constants/{auth-routes,auth-api-paths,login-content,invite-content,recovery-content,passphrase-content,passphrase-error-messages}.ts`, `schemas/{login-form-schema,invite-inspect-form-schema,invite-new-account-schema}.ts`
   - Utils: `extract-invitation-token.ts`, `resolve-safe-next-path.ts`, `build-login-href.ts`, `build-invite-href.ts`, `format-api-error-notice.ts`, `map-field-errors.ts`, `resolve-passphrase-error-message.ts`, `resolve-family-role-label.ts`, `post-better-auth-request.ts`, `request-sign-in.ts`, `request-sign-out.ts`, `request-invitation-inspect.ts`, `request-invitation-redeem.ts`
   - Hooks (`'use client'`): `use-passphrase-visibility.ts`, `use-login-form.ts`, `use-sign-out.ts`, `use-invite-flow.ts`, `use-invite-inspect-form.ts`, `use-invite-new-account-form.ts`, `use-invite-decline.ts`, `use-invite-existing-account-actions.ts`
   - Components: `auth-screen-layout.tsx`, `auth-error-summary.tsx`, `passphrase-field.tsx` (toggle 48px รับ props จาก RHF), `remember-device-field.tsx`, `login-form.tsx`, `invite-flow.tsx`, `invite-inspect-form.tsx`, `invite-details-card.tsx`, `invite-details-section.tsx`, `invite-new-account-form.tsx`, `invite-existing-account-actions.tsx`, `invite-decline-button.tsx`, `invite-accepted-card.tsx`, `invite-declined-card.tsx`, `recovery-help-card.tsx`, `sign-out-button.tsx`
   - `server/redirect-if-signed-in.ts` — server guard ให้ `/login` redirect ผู้ใช้ที่ login แล้วไป `next` ที่ปลอดภัย
3. **Routes และหน้าแรก:**
   - `/login` (`src/app/login/page.tsx`) — ฟอร์มชื่อเข้าใช้ + รหัสผ่าน (toggle) + จำอุปกรณ์ (ค่าเริ่มต้นไม่ติ๊ก) → `POST /api/auth/sign-in/username`; error generic จาก envelope; สำเร็จ redirect ไป `next` ที่ผ่าน `resolveSafeNextPath` หรือ `/`; ถ้ามี session อยู่แล้ว redirect ไป `next`
   - `/invite` (`src/app/invite/page.tsx`) — เปิดจาก `/invite?token=...` (หรือวางลิงก์/โทเคนเอง) + รหัสเปิดใช้งาน 6 หลัก → `POST /api/auth/invitations/inspect` → แสดงชื่อครอบครัว/โปรไฟล์สมาชิก/สิทธิ์; บัญชีใหม่ตั้งรหัสผ่าน+ยืนยัน → `POST /api/auth/invitations/redeem` (`accept:true`) รับ session cookie จาก response และแสดงการ์ดสำเร็จ; บัญชีเดิมต้อง login ด้วยบัญชีเดิมก่อน (ลิงก์ `/login?next=/invite?token=...`) แล้วกลับมากรอกรหัสอีกครั้ง; รองรับปฏิเสธ (`accept:false`) และข้อความ invalid/rate-limit generic
   - `/recovery` (`src/app/recovery/page.tsx`) — หน้าช่วยเหลือจริง (ขั้นตอนขอความช่วยเหลือจากผู้ดูแล + แจ้งว่ายังไม่เปิดฟอร์มกู้คืนอัตโนมัติ) ยังไม่มีฟอร์ม/ไม่ยิง API
   - `/` (`src/app/page.tsx`) — session-aware แบบบาง: signed-out แสดง CTA login/invite + สถานะระบบ; signed-in แสดงการ์ด "เข้าสู่ระบบแล้ว" (ชื่อเข้าใช้/ชื่อที่แสดง) + ปุ่มออกจากระบบ (`POST /api/auth/sign-out` แล้วกลับ `/`)
   - `src/components/ui/text-field.tsx` — รองรับ `ComponentPropsWithRef<"input">` เพื่อส่ง ref จาก RHF
4. **Retire preview auth:** ลบ `src/app/preview/auth/**` (9 หน้า), `src/features/auth` preview components/hooks (`login-preview-form`, `login-error-preview`, `login-loading-preview`, `invite-redeem-form`, `invite-invalid-notice`, `recovery-form`, `recovery-invalid-notice`, `use-preview-form-submit`), `src/features/ui-preview/{constants/auth-preview-content.ts,components/{auth-preview-shell,auth-preview-nav}.tsx}`, ลิงก์ “ดูตัวอย่างหน้า auth” ใน `/preview/ui`, และ `tests/e2e/auth-preview.spec.ts`
5. **Tests:** unit (`src/lib/api/read-api-envelope.test.ts`, `src/features/auth/schemas/auth-form-schemas.test.ts`, `src/features/auth/utils/{auth-utils,extract-invitation-token,resolve-safe-next-path}.test.ts`, `src/server/env.test.ts`) + E2E `tests/e2e/auth.spec.ts` (route interception)

## สมมติ/ข้อตัดสินใจของงานนี้

- **Invite link:** `/invite?token=<linkToken>`; `extractInvitationToken` รับ raw token, full/relative URL ที่มี `?token=`, หรือ `/invite/<token>` และตรวจรูปแบบ `[A-Za-z0-9_-]{16,256}`; token ยังอยู่ใน URL ตาม flow ที่ backend ออกลิงก์; activation code ไม่เก็บใน storage/URL
- **บัญชีเดิม:** หลัง inspect เห็น `accountMode:"existing"` — ถ้ายังไม่ login แสดงลิงก์ไป `/login?next=...`; เมื่อ login แล้วกลับมา `/invite?token=...` และกรอกรหัสอีกครั้ง; ไม่เก็บ activation code ข้ามหน้า; ไม่ตั้ง/รีเซ็ตรหัสผ่านเดิม
- **Generic errors:** ใช้ข้อความจาก API envelope กลาง (400 `INVITE_INVALID`, 401 `INVALID_CREDENTIALS`, 429 `RATE_LIMITED` + วินาที, 422 `VALIDATION_FAILED` map `fieldErrors.newPassphrase` ผ่าน `PASSPHRASE_ERROR_MESSAGES`); ไม่แสดงข้อความเดาเองหรือเปิดเผยบัญชี/ครอบครัว
- **Client validation:** React Hook Form + ZodResolver; login ตรวจแค่ required/ความยาวสูงสุด (username trim, passphrase ไม่ trim); invite ตรวจรูปแบบลิงก์+รหัส 6 หลัก; บัญชีใหม่ใช้ `validatePassphrase` เดียวกับ server (NFC, ASCII อังกฤษ 8–128 ตาม [ADR-0058](0058-english-only-passphrase-minimum-8.md), blocklist) + ยืนยันรหัสผ่าน (เทียบหลัง NFC); server ยังเป็นผู้ตัดสินสุดท้าย
- **Success handling:** Better Auth เก็บ success payload แบบ native (ไม่ใช่ envelope) — `post-better-auth-request` ถือ 2xx เป็นสำเร็จและ parse envelope เฉพาะ error; invite endpoints ใช้ envelope ทั้ง success/error
- **Next redirect:** `resolveSafeNextPath` รับเฉพาะ relative path เดียว (`/...`) ไม่รับ absolute/protocol-relative/backslash/control chars, `/api/*`, หรือ `/login` (กัน redirect loop); ค่าไม่ผ่าน fallback `/`
- **Recovery:** ยังไม่ทำฟอร์ม redeem เพราะ backend ยังไม่มี `POST /api/auth/recovery/redeem` + การออก recovery link/code โดย SA/attempt/expiry/revoke sessions; หน้าปัจจุบันเป็น help page จริงเท่านั้น; ต้องทำ backend slice แยกก่อนผูก UI
- **Env:** `.env` local อาจมีค่า R2/backup เป็น `""` ก่อนตั้งบริการ; normalization ทำเฉพาะ optional R2/backup เหล่านั้น; ไม่แก้ค่า secret/ไม่แตะ `.env`
- **Local database note:** ตอนตรวจ full-stack ด้วย `next start` ที่อ่าน `.env` ใน workspace นี้ การ query Prisma บน User ล้มเหลว (column not available) จึงตรวจกับ dev DB ผ่าน wrapper `with-dev-db.mjs`; ก่อนผู้ใช้ลอง login จริงควรตรวจว่า `DATABASE_URL` ใน `.env` ชี้ฐานข้อมูลที่ migrate ครบ (`foundation_dev`)

## ผลตรวจ local (2026-12-24)

- `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm build` → ผ่าน (`/login`, `/invite`, `/recovery`, `/` เป็น dynamic routes; preview auth routes หายไปจาก build)
- `pnpm test` → **113 passed / 36 skipped** (เพิ่ม 13 unit tests: API envelope 2, auth schemas 3, auth utils 3, extract token 2, safe next 2, env blank optional 1)
- `pnpm test:e2e` → **16 passed** (เดิม 10 + auth ใหม่ 6; mock API ด้วย Playwright route):
  - login validation/toggle/remember payload/generic 401 + axe 0 + no overflow
  - login success redirect ไป safe next `/invite?token=...` และ unsafe `https://evil.example` fallback `/`
  - invite prefilled link → inspect → new passphrase client validation → server 422 mapping → accept success card + request bodies
  - invite manual link entry, existing account signed-out prompt, start over, decline + axe 0
  - invalid invite generic error (ไม่เผยข้อมูลครอบครัว) + axe 0
  - home/recovery/auth pages + viewports 360/390/768/1440 no horizontal overflow + axe 0
- **Full-stack real check (dev DB ผ่าน wrapper, temporary fixtures):** login owner → `/` แสดง “เข้าสู่ระบบแล้ว” → sign out → เปิด `/invite?token=...` → inspect แสดงชื่อครอบครัว/โปรไฟล์/สิทธิ์ → ตั้งรหัสใหม่ → accept → การ์ดสำเร็จ → `/` แสดงผู้ใช้ใหม่ → reload ยังคง session → sign out → login ด้วยรหัสใหม่ผ่าน (ใช้เวลา ~38 วินาทีเพราะ Neon RTT); ลบ temp users/family/invitation แล้ว (audit_event เป็น append-only จึงยังมีแถว audit ของการทดสอบอยู่ใน dev DB ตาม constraint)
- **ทดลองเปิด UI:** `pnpm dev` หรือ `pnpm build && pnpm start` → `http://localhost:3000/login`, `http://localhost:3000/invite`, `http://localhost:3000/recovery`, `http://localhost:3000/`

## ข้อจำกัด/งานต่อ

- Recovery form/redeem ยังไม่มี — ต้องทำ backend (`POST /api/auth/recovery/redeem`, recovery link/code issuance โดย SA, attempts/expiry/revoke sessions/audit, migration ถ้าจำเป็น) แยกก่อน
- Existing-user accept/decline UI สาขา signed-in ยังไม่ได้ทดสอบด้วย browser กับ session จริง (ทดสอบฝั่ง UI แบบ signed-out + backend integration เดิม 7/7; โค้ดผูก `POST /api/auth/invitations/redeem` accept/decline ตาม contract)
- ยังไม่มี App Shell จริง, Members/Profile/Life Book/Family Tree canvas จริง; preview `/preview/ui/**` เดิมยังอยู่จนกว่าจะถูกแทนที่ใน increment ถัดไป
- ยังไม่มี Firefox/Safari/device จริง, 200% zoom, reduced-motion browser, visual regression, LCP/CLS; automated axe ไม่แทน manual a11y review
- CSRF: ใช้ Origin/Referer guard ของ auth boundary + same-origin fetch ตามที่มีอยู่; ยังไม่มี explicit CSRF token header (`X-CSRF-Token`) ตาม contract draft (เป็นงาน security review แยก)
- Local `.env` ยังไม่ชี้ DB ที่ migrate ครบใน workspace นี้ (ดูหมายเหตุด้านบน) — ไม่ได้แก้ `.env`

## ผลกระทบ

- เปลี่ยน `/`, เพิ่ม `/login`, `/invite`, `/recovery`, ลบ preview auth ทั้งชุด; shared API helpers + viewer session + env normalization; feature auth เปลี่ยนจาก preview เป็น real flow ที่ผูก API จริง
- ถัดไป: ให้ผู้ใช้ตรวจ UI และอนุมัติ commit/push ตาม topic → เริ่ม real App Shell + Members/Profile/Life Book (ใช้ session/family/member APIs จริง; retire preview `/preview/ui/**`) → real Family Tree
