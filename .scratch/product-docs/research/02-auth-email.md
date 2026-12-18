# 02 — Auth และช่องทางส่งอีเมล (Research)

> Decision update 2026-12-18: ผู้ใช้เลือกไม่ผูกอีเมล/LINE/social แล้ว ให้ใช้ [authentication spec](../../../docs/authentication.md)/[ADR-0009](../../../docs/adr/0009-local-invite-login-and-device-sessions.md) เป็นปัจจุบัน ข้อเสนอ OTP/magic link/email provider ด้านล่างเก็บเป็น research history ไม่ใช่ default ที่อนุมัติ; ความเข้ากันได้ของ baseline auth แบบ no-email ต้องตรวจภายหลัง และยังไม่เลือก library

- **วันที่ตรวจสอบ:** 2026-12-18 (snapshot ณ วันนี้)
- **Ticket:** [02-auth-email.md](../issues/02-auth-email.md) (Type: research, AFK)
- **สถานะ:** research resolved — ใช้เป็นฐานตัดสินใจใน ticket 11 (HITL) และประกอบ ticket 01 (stack เวอร์ชัน)
- **Caveat กลาง:** ราคา/โควตา/เวอร์ชัน/ชื่อ endpoint และค่า default ของไลบรารีเปลี่ยนได้ตลอด **ต้องตรวจซ้ำตอน implement (must re-check at implementation)** ทุกครั้งก่อนตั้งค่า production; ข้อความใดที่ตรวจจาก official source ไม่ได้จะระบุว่า "must re-check at implementation" ชัดเจน

---

## 0. สรุปสำหรับตัดสินใจ (TL;DR)

- **Better Auth (MIT, npm `better-auth@1.7.30` ณ 2026-12-18) เข้ากับ stack เป้าหมายได้ครบ:** Next.js App Router (`toNextJsHandler` + `nextCookies`), Prisma adapter (`prismaAdapter`), Neon/serverless Postgres ผ่าน pooled connection string, email OTP plugin, magic link plugin, passkey plugin (`@better-auth/passkey`, เพิ่มทีหลังได้), session cookie แบบ opaque token + cookie cache, built-in rate limiter, origin/CSRF checks
- **ไม่มี blocker ระดับสถาปัตยกรรม** แต่มี caveat สำคัญ: Prisma adapter ยังไม่รองรับ Prisma 8 (ใช้ Prisma 7 + `@prisma/adapter-pg`/`@prisma/adapter-neon`), ต้องรันบน **Node.js runtime** (ไม่ใช่ Edge), rate limit ต้องเปลี่ยนจาก memory → database/secondary storage บน serverless, `trustedOrigins`/`baseURL` ต้องตั้งให้ถูกกับ Vercel preview, OTP ควรเก็บแบบ hashed/encrypted ไม่ใช่ `plain` default
- **การเชิญผู้ใช้:** Better Auth ไม่มีระบบ "คำเชิญสมาชิก Family" ในตัวนอกเหนือจาก organization plugin; และ organization plugin ผูก member กับ `user` ทำให้ไม่ตรงกับโมเดลที่ `Member` ไม่จำเป็นต้องมี `User` (ticket 07) → แนะนำ **ตารางคำเชิญของเราเอง + ส่งลิงก์ด้วย magic link/OTP ของ Better Auth** (ตัดสินรายละเอียดใน ticket 11)
- **อีเมล transactional:** แนะนำ **Resend เป็นผู้ให้บริการตั้งต้น** — Free 3,000 อีเมล/เดือน, 100/วัน, 3 verified domains, 30-day retention, signed webhooks, rate limit 10 req/s ต่อ team; พอสำหรับ dev/staging และ production ขนาดเล็ก 1 ตระกูล (~300 คน) แต่ **onboarding 300 คำเชิญในวันเดียวจะชนเพดาน 100/วัน** → ต้องทยอยส่ง หรืออัปเกรด Pro $20/เดือน (50,000/เดือน, ไม่มี daily cap) หรือใช้ Postmark Basic $15/เดือน / SES ($0.10–$0.16/1,000)
- **Better Auth ไม่มีค่าใช้จ่าย:** open source MIT ครบ; "Better Auth Infrastructure" (dashboard/audit log/transactional email) เป็น **managed service เสริม ไม่จำเป็น** — Starter ฟรี, Pro $20/เดือน
- **ทางเลือกสำรองถ้าพบ blocker:** Clerk (Hobby ฟรี 50,000 MRU/app; Pro $25/เดือน; passkey ต้อง Pro; B2B invitation ฟรีแต่จำกัด 20 members/org, custom roles ต้อง add-on $100/เดือน) และ Supabase Auth (Free 50,000 MAU; แต่ map ระบุ Supabase Auth ไม่ได้เลือก และใช้ R2 คู่ Supabase ไม่ได้)
- **คำแนะนำ stack:** Better Auth + Resend + Prisma 7 บน Neon pooled connection, Node.js runtime บน Vercel; เริ่มด้วย **email OTP และ/หรือ magic link** (ไม่มีรหัสผ่าน) + passkey เปิดทีหลัง; ใช้ PostgreSQL ตารางเดียวกับแอป

---

## 1. Better Auth — ความเข้ากันได้กับ stack

### 1.1 ข้อมูลแพ็กเกจและ license (ตรวจจริงจาก npm, 2026-12-18)

| รายการ | ค่า | แหล่ง |
|---|---|---|
| Package | `better-auth` | https://www.npmjs.com/package/better-auth |
| Version ล่าสุดที่เห็น | **1.7.30** (publish ~10 วันก่อนวันที่ตรวจ) | npm page |
| License | **MIT** | npm page |
| Adapter แยก | `@better-auth/prisma-adapter` (Prisma 7), `@better-auth/passkey`, `@better-auth/redis-storage` | Better Auth docs (adapters/prisma, plugins/passkey) |
| เวอร์ชันอย่างเป็นทางการของ Prisma adapter | รองรับ Prisma 7 + PostgreSQL driver adapter; **Prisma 8 (RC) ยังไม่รองรับ** (issue #9636) | https://www.better-auth.com/docs/adapters/prisma |

> Must re-check at implementation: version `better-auth`, `@better-auth/prisma-adapter`, Prisma 7.x/8.x และ peer dependency ตอนติดตั้งจริง (ticket 01 ครอบ stack versions)

### 1.2 Checklist ความสามารถตามที่ ticket ถาม

| ความสามารถ | รองรับ? | วิธีการ / ข้อสังเกต | แหล่ง official |
|---|---|---|---|
| Next.js App Router | ✅ | mount handler ที่ `app/api/auth/[...all]/route.ts` ด้วย `toNextJsHandler(auth)`; client ใช้ `createAuthClient` จาก `better-auth/react`; RSC/Server Action เรียก `auth.api.getSession({ headers: await headers() })`; ใช้ `nextCookies()` เป็น plugin **ตัวสุดท้าย** เพื่อให้ Set-Cookie ทำงานจาก Server Action | https://www.better-auth.com/docs/integrations/next |
| Next.js 16+ (proxy.ts) | ✅ | Next 16 เปลี่ยน middleware → proxy; Better Auth ระบุว่า fully compatible; ใช้ `getSessionCookie` / `getCookieCache` ใน `proxy.ts` สำหรับ optimistic redirect เท่านั้น | docs/integrations/next |
| Prisma adapter | ✅ | `prismaAdapter(prisma, { provider: "postgresql" })`; Prisma 7 ใช้ `@prisma/adapter-pg` (หรือ `@prisma/adapter-neon`); joins เปิดได้ด้วย `advanced.database.joins: true` (รองรับตั้งแต่ 1.4.0) | docs/adapters/prisma, docs/concepts/database |
| Neon / serverless Postgres | ✅ | ใช้ pooled connection string (`-pooler`) กับ Prisma Client; migration ใช้ direct connection; PgBouncer transaction mode รองรับ protocol-level prepared statements แต่ไม่รองรับ `SET`/`LISTEN`/`PREPARE` ระดับ SQL | https://neon.com/docs/connect/connection-pooling, Prisma Neon guide |
| Email OTP | ✅ | plugin `emailOTP` จาก `better-auth/plugins` + `emailOTPClient`; endpoint `POST /email-otp/send-verification-otp`, `POST /sign-in/email-otp`, `verify-email`, `request-password-reset`, `change-email`; default OTP 6 หลัก, หมดอายุ 300 วินาที, `allowedAttempts` 3, `resendStrategy: "rotate"` | https://www.better-auth.com/docs/plugins/email-otp |
| Magic link | ✅ | plugin `magicLink` + `magicLinkClient`; `POST /sign-in/magic-link`, `GET /magic-link/verify`; default หมดอายุ 300 วินาที; token ใช้ครั้งเดียวแบบ atomic; rate limit default `{ window: 60, max: 5 }` | https://www.better-auth.com/docs/plugins/magic-link |
| Passkey ภายหลัง | ✅ | แพ็กเกจแยก `@better-auth/passkey` (ใช้ SimpleWebAuthn ภายใน); `passkeyClient`; เพิ่มตาราง `passkey` (migrate/generate) + ตั้ง `rpID`/`origin`; รองรับ conditional UI, passkey-first registration | https://www.better-auth.com/docs/plugins/passkey |
| Session cookies | ✅ | cookie เป็น session token แบบ server-side (ตาราง `session`, default อายุ 7 วัน, `updateAge` 1 วัน); `httpOnly` + `Secure` ใน production (`useSecureCookies`); เปิด `cookieCache` (compact/jwt/jwe, maxAge 5 นาที) เพื่อลด DB read ได้ แต่การ revoke อาจล่าช้าถึง `maxAge` | https://www.better-auth.com/docs/concepts/session-management, docs/reference/options |
| การเชิญผู้ใช้ (invite) | ⚠️ ต้องสร้างเอง | ไม่มี invite สำหรับ domain model ของเราใน core; `organization` plugin มี invitation/member/role/hook ครบ (invite, accept, reject, cancel, resend, requireEmailVerificationOnInvitation) **แต่ member ผูกกับ user เสมอ** และ role เป็นของ plugin → ขัดกับ `Member` ที่ไม่จำเป็นต้องมี `User` (ticket 07) จึงแนะนำตาราง `Invitation` ของเราเอง + magic link/OTP พิสูจน์อีเมล (รายละเอียดเป็นของ ticket 11) | https://www.better-auth.com/docs/plugins/organization |
| Rate limiting | ✅ | built-in per-path/per-IP; production default window 10 วิ, max 100; custom rules ต่อ path; return 429 + `X-Retry-After`; storage `"memory"` (default) / `"database"` (สร้างตาราง `rateLimit`) / `"secondary-storage"`; serverless ควรใช้ database/secondary storage; มี IPv6 `/64` subnet + trustedProxies/ipAddressHeaders | https://www.better-auth.com/docs/concepts/rate-limit |
| Origin/CSRF checks | ✅ (default เปิด) | `trustedOrigins` (default = baseURL; รองรับ wildcard/dynamic function), ตรวจ Origin header + Fetch Metadata; `callbackURL` ถูก validate กัน open redirect; **ห้ามปิด** `advanced.disableCSRFCheck` / `disableOriginCheck`; `baseURL` แบบ object (`allowedHosts`, `fallback`, `protocol`) รองรับ preview domain (`*.vercel.app`) — ต้องตั้งอย่างระมัดระวังไม่ให้ trust กว้างเกิน | https://www.better-auth.com/docs/reference/options |
| Runtime Node vs Edge | ⚠️ Node | route handler และการเรียก Prisma/pg ต้องใช้ **Node.js runtime**; Edge middleware เรียก DB ไม่ได้ → ใช้ cookie-only check หรือ Node runtime (Next 16+ proxy) และ validate session ในหน้า/route จริงเสมอ (`getSessionCookie` ไม่ validate) | docs/integrations/next |
| Background tasks บน Vercel | ✅ | `advanced.backgroundTasks: { handler: waitUntil }` (จาก `@vercel/functions`) สำหรับ cleanup/analytics/rate-limit counters; docs แนะนำ `waitUntil` ใน serverless เมื่อส่งอีเมลใน `sendVerificationOTP`/`sendMagicLink` | docs/reference/options (backgroundTasks), plugins/email-otp |

### 1.3 Schema / ตารางที่ต้องมี

| ตาราง | จำเป็นเมื่อ | หมายเหตุ |
|---|---|---|
| `user` | core | Better Auth core schema; เพิ่ม `additionalFields` ได้ (เช่น `lang`) และตั้ง `input: false` กับ field ที่ server เป็นเจ้าของ |
| `session` | core | เก็บ token, userId, expiresAt, ipAddress, userAgent |
| `account` | core | เก็บความสัมพันธ์ผู้ให้บริการ (credential สำหรับ email OTP / reset รหัสผ่าน) |
| `verification` | core + emailOTP/magic link | เก็บ OTP token/identifier และ magic link token; มี prefix (`magic-link:`) และ `storeIdentifier` แบบ hashed ได้ |
| `rateLimit` | เฉพาะเมื่อ `rateLimit.storage: "database"` | ต้อง generate/migrate เพิ่ม; หลีกเลี่ยง memory บน serverless |
| `passkey` | เฉพาะเมื่อเปิด passkey plugin (ภายหลัง) | เพิ่มทีหลังผ่าน migration ได้ |
| ตารางธุรกิจของแอป (`Family`, `Member`, `Invitation`, ฯลฯ) | ของเราเอง | ใช้ Prisma และ DB เดียวกัน; ไม่ใช่ schema ของ Better Auth |

- **การ generate/migrate กับ Prisma:** ใช้ `npx auth@latest generate` (อัปเดต `schema.prisma`) แล้ว `npx prisma migrate dev --name add-better-auth` + `npx prisma generate`; **CLI `migrate` ของ Better Auth ไม่รองรับ Prisma** (รองรับเฉพาะ built-in Kysely) และ `getMigrations()` แบบ programmatic ก็ไม่รองรับ Prisma/Drizzle → ห้ามเดา schema เอง ให้ generate
- **Runtime schema validation:** Better Auth เช็ค schema ตอนใช้งานครั้งแรก (ปิดได้ที่ `advanced.database.validateSchema: false`); กับ Prisma ตรวจจาก schema definition ไม่ได้ตรวจว่า migration ถูก apply จริง
- แหล่ง: https://www.better-auth.com/docs/adapters/prisma, https://www.better-auth.com/docs/concepts/database

### 1.4 Connection pooling (Neon + Vercel + Prisma)

- Neon pooled hostname = direct hostname + `-pooler`; PgBouncer โหมด `pool_mode=transaction`, `max_client_conn=10000`, `default_pool_size = 90% ของ max_connections`; compute 0.25 CU มี `max_connections` ~112 (แอปใช้ได้ ~105 direct connections)
- ใช้ **pooled connection string** สำหรับ Prisma Client ที่รันบน Vercel (ผ่าน driver adapter `@prisma/adapter-pg` หรือ `@prisma/adapter-neon`); ใช้ **direct connection** สำหรับ `prisma migrate`, `pg_dump`, `LISTEN/NOTIFY`, session-level settings
- ข้อจำกัด transaction mode: ไม่รองรับ `SET`/`RESET` (รวม `SET search_path`), `LISTEN`/`NOTIFY`, `PREPARE`/`DEALLOCATE` ระดับ SQL, temp tables บางแบบ, session advisory locks → ถ้าต้องใช้ ให้ใช้ direct connection หรือ `SET LOCAL` ใน transaction
- Prisma config แยก `DATABASE_URL` (pooled, runtime) กับ `DIRECT_URL` (direct, `prisma.config.ts` สำหรับ CLI); Prisma docs แนะนำ pooled string ใน `DATABASE_URL` และ direct ใน config
- Cold start ของ Neon (compute idle หลัง 5 นาที, scale-to-zero) อาจทำให้ connect timeout → เพิ่ม `connect_timeout`/`pool_timeout` ได้
- **สรุป:** ไม่มี blocker; เป็น constraint การตั้งค่า env + Prisma adapter เท่านั้น
- แหล่ง: https://neon.com/docs/connect/connection-pooling, https://www.prisma.io/docs/orm/overview/databases/neon, https://www.better-auth.com/docs/adapters/prisma

### 1.5 Rate limiting, CSRF/origin และ security posture ที่ควรตั้ง

- **Rate limit:** เปิดใน production (default เปิด, dev ปิด) → ตั้ง `rateLimit.storage: "database"` (มีตาราง `rateLimit`) หรือ `secondary-storage`; กำหนด `customRules` เข้มกับ `/email-otp/send-verification-otp`, `/sign-in/magic-link`, `/sign-in/email-otp`, `/magic-link/verify`; magicLink มี default rule `{ window: 60, max: 5 }`; **ต้องเพิ่ม app-level limit ต่อผู้รับ/อีเมล** (เช่น ส่ง OTP ไปอีเมลเดิมไม่เกิน N ครั้ง/ชั่วโมง) เพราะ limiter ของ Better Auth นับตาม IP/path — must re-check at implementation
- **IP detection บน Vercel:** ตั้ง `advanced.ipAddress.ipAddressHeaders` / `trustedProxies` ให้ตรงกับ edge ของ Vercel (ต้องตรวจ header ที่ Vercel ตั้งจริงตอน implement; default คือ `x-forwarded-for`); ระวังอย่า trust header ที่ client ปลอมได้
- **Origin/CSRF:** เปิด default ไว้ (Origin header + Fetch Metadata + validate redirect URL); `trustedOrigins` เริ่มจาก `baseURL` และเพิ่มเฉพาะ origin ที่ควบคุมได้; Vercel preview ใช้ `baseURL.allowedHosts` แบบเฉพาะเจาะจง (เช่น `preview-*.our-roots.vercel.app`) ไม่ควรใส่ `*.vercel.app` ทั้งหมดใน production; **ห้ามตั้ง `disableCSRFCheck`/`disableOriginCheck: true`**
- **Cookies:** default `httpOnly` + `Secure` ใน production + `sameSite` (ตรวจค่า default ตอน implement); ถ้าเปิด `cookieCache` ตั้ง `maxAge` สั้น (≤ 5 นาที) หรือปิดสำหรับ endpoint ที่ต้องการ revoke ทันที; `crossSubDomainCookies` ไม่จำเป็นถ้าใช้ domain เดียว
- **Secret:** ต้องตั้ง `BETTER_AUTH_SECRET` (≥ 32 ตัวอักษร, สุ่มด้วย `openssl rand -base64 32`); production throw ถ้าไม่ตั้ง; รองรับ `BETTER_AUTH_SECRETS` สำหรับ rotation; ตั้ง `baseURL` (`BETTER_AUTH_URL`) ชัดเจน ไม่พึ่ง request inference
- **OTP/Magic link hardening:**
  - `emailOTP`: default `storeOTP: "plain"` → **ควรตั้ง `"hashed"` หรือ encrypted**; `allowedAttempts` default 3; `expiresIn` default 300; `resendStrategy: "reuse"` ลดปัญหา email มาช้าแต่ทำให้มี OTP เดียวที่ยังใช้ได้ (เลือกตาม ticket 11)
  - `magicLink`: ใช้ครั้งเดียวแบบ atomic; ถ้าใช้ `secondaryStorage` ต้องรองรับ `getAndDelete`; `storeToken: "hashed"` เป็นทางเลือก
  - `sendVerificationOTP`/`sendMagicLink`: docs แนะนำ **อย่า await การส่งอีเมล** เพื่อลด timing attack บน serverless ให้ใช้ `waitUntil` (ดู backgroundTasks)
  - `emailOTP` sign-in OTP ให้ผู้ใช้ที่ยังไม่สมัครถูกสมัครอัตโนมัติ (ตั้ง `disableSignUp: true` ได้ถ้าต้องการ invite-only) — สำคัญกับ product ที่ต้อง invite/จำกัดสิทธิ์: ต้องตัดสินใน ticket 11
- แหล่ง: docs/concepts/rate-limit, docs/reference/options, docs/plugins/email-otp, docs/plugins/magic-link, docs/concepts/session-management, docs/installation

### 1.6 ต้นทุน/ข้อจำกัดของ Better Auth

| รายการ | รายละเอียด | แหล่ง |
|---|---|---|
| Framework | MIT, ใช้ฟรีทั้งหมด รวม plugin OTP/magic link/passkey/organization | npm + docs |
| Managed Infrastructure (ไม่จำเป็น) | Starter ฟรี: 1 dashboard seat, audit log 10,000/เดือน (เก็บ 1 วัน), security detections 1,000/เดือน; Pro $20/เดือน: audit log 20,000/เดือน (เก็บ 7 วัน), 10,000 detections, transactional email $0.001/อีเมล, SMS $0.09/SMS, SSO 1 connection, directory sync; Enterprise custom — เป็นบริการ dashboard/observability เสริมสำหรับ self-hosted Better Auth ไม่ต้องใช้เพื่อให้ auth ทำงาน | https://www.better-auth.com/pricing |
| ข้อจำกัด technical | Prisma 8 ยังไม่รองรับ adapter; Edge runtime ใช้ DB ไม่ได้; Prisma ต้อง generate schema ผ่าน CLI; rate limit ต้องย้าย storage บน serverless; OTP/TTL/throttle ต้องตั้งเอง | ตามหัวข้อ 1.2–1.5 |

> Must re-check at implementation: ราคา Infrastructure และรายละเอียด feature ที่เปลี่ยนได้; ไม่กระทบ decision เพราะไม่ใช่ dependency

---

## 2. ผู้ให้บริการอีเมล transactional

### 2.1 ตารางเปรียบเทียบ (ตรวจ official pricing/docs 2026-12-18)

| หัวข้อ | **Resend** | **Postmark** | **Amazon SES** |
|---|---|---|---|
| แหล่ง official | https://resend.com/pricing, https://resend.com/docs/knowledge-base/account-quotas-and-limits, https://resend.com/docs/dashboard/domains/introduction | https://postmarkapp.com/pricing | https://aws.amazon.com/ses/pricing/, https://docs.aws.amazon.com/ses/latest/dg/request-production-access.html, https://docs.aws.amazon.com/ses/latest/dg/quotas.html |
| Free tier | 3,000 อีเมล/เดือน (sent + received), **100 อีเมล/วัน** (รีเซ็ตเที่ยงคืน UTC), 3 verified domains, 3 inboxes, 1 webhook endpoint, 30-day data retention | **100 อีเมล/เดือน** ตลอดชีพ (Developer plan), 45-day retention, สูงสุด 10 domains, sandbox mode, event webhooks | ไม่มี free tier แบบถาวร: ใหม่ได้เครดิต Free Tier สูงสุด $200 (ใช้ได้ใน 6 เดือนแรก, ต้องใช้ภายใน 12 เดือนนับจากสมัคร); ราคาต่อปริมาณ |
| ราคา paid ตั้งต้น | Pro **$20/เดือน** = 50,000 อีเมล/เดือน (overage $0.90/1,000), ไม่มี daily limit, 10 domains, 5 webhook endpoints | Basic **$15/เดือน** = 10,000 อีเมล/เดือน (overage $1.80/1,000), unlimited/day, 5 domains; Pro $16.50/เดือน (custom retention, 10 domains); Platform $18/เดือน | แบบ à la carte **$0.10/1,000**; แผน Essentials **$0.16/1,000** (0–10M/เดือน) — บัญชีใหม่/default อยู่ Essentials ตั้งแต่ 21 ก.ค. 2026; Pro $0.22/1,000 + ค่าคงที่ $105/account/region/เดือน; Enterprise $0.23/1,000 + $500/เดือน |
| Sender domain | **ต้อง verify domain ที่เป็นของเรา** ก่อนส่ง (ไม่ส่งจาก shared/public domain); รองรับหลาย subdomain (แนะนำแยก subdomain สำหรับ transactional เช่น `auth.example.com`), ตั้ง DKIM/SPF/DMARC ได้ | ต้องมี sender signature หรือ verified domain (มี DKIM/SPF/DMARC); Free จำกัด 10 domains | ต้อง verify ทุก identity ที่ใช้เป็น From/Source/Sender/Return-Path; บัญชีใหม่อยู่ใน **sandbox** ส่งได้เฉพาะอีเมล/โดเมนที่ verify (หรือ mailbox simulator), จำกัด 200 ข้อความ/24 ชม. และ 1 ข้อความ/วินาที; ต้องขอกู้ sandbox (production access) โดย AWS ตอบกลับภายใน 96 ชม. (อาจนานกว่านั้น) |
| Rate limit | default **10 requests/second ต่อ team** (ทุก API key ใช้ pool ร่วมกัน; ไม่มี burst allowance); Batch API ส่งได้สูงสุด 100 อีเมล/คำขอ (นับเป็น 1 request) | ไม่ได้ระบุตัวเลขชัดในหน้า pricing (must re-check ใน docs ตอน implement) | ขึ้นกับ sending quota/sending rate ของบัญชี (sandbox 1 msg/s, 200/day); ต้องขอเพิ่ม quota |
| Bounce/spam protection | ต้องรักษา bounce rate < 4% และ spam rate < 0.08% ไม่งั้นอาจถูก pause; มี automatic suppression list | มี suppression management, automatic suppression; pricing ระบุ event webhooks/secure webhook endpoints | มี suppression list/account-level; sandbox ปิด suppression management; ต้องตั้ง bounce/complaint handling เอง (ปกติผ่าน SNS — must re-check ตอน implement) |
| Log/data retention | **30 วัน** ทุกแผน (Free/Pro/Scale) — เก็บใน DB เองถ้าต้องการนานกว่า; Enterprise flexible | **45 วัน** เป็น default (custom retention add-on เริ่ม $5/เดือน; Pro ขึ้นไปปรับได้ถึง 365 วัน) | ไม่มี retention ของ message content แบบ dashboard แบบ Resend/Postmark (must re-check at implementation) |
| Webhook/แจ้งเตือน | Free 1 endpoint, Pro 5, Scale 10; signed webhook endpoints; รับ events ทั้งหมด; inbound email ผ่าน webhooks | มี event webhooks + secure webhook endpoints (ทุกแผน); inbound email processing | แจ้งเหตุการณ์ผ่าน SNS (bounce/complaint/delivery) — ต้องตั้งเอง; มี Mail Manager สำหรับ inbound (คิดเพิ่ม) |
| ข้อดีกับ Our Roots | ตั้งง่าย, React Email, free tier ใจกว้างพอสำหรับ 1 ตระกูล, signed webhooks, suppression อัตโนมัติ | deliverability ดีมาก, retention 45 วัน, sandbox mode สำหรับ dev | ถูกมากเมื่อ volume สูง, อยู่ใน AWS ecosystem |
| ข้อเสีย/ความเสี่ยง | daily cap 100 อาจชนช่วง invite 300 คนพร้อมกัน; ต้อง verify domain; 30 วัน retention | Free 100/เดือนน้อยมาก (ได้แค่ dev), Basic $15/เดือนแพงกว่า SES มาก | setup ซับซ้อน (IAM, domain verification, production access request, SNS), sandbox จำกัด, billing/บัญชี AWS เพิ่มเข้ามาใน stack ที่ map ระบุแค่ Vercel/Neon/R2/LINE |

### 2.2 ประมาณปริมาณอีเมลของ Our Roots (เพื่อเลือกแผน)

สมมติฐาน: 1 Family ≈ 300 สมาชิก, ไม่มี billing, การแจ้งเตือนหลักอยู่ในแอป/LINE (ตาม map), อีเมลใช้กับ auth + invite + account events

| ช่วง | รายการ | ประมาณการ |
|---|---|---|
| Onboarding ตระกูลแรก | 300 คำเชิญ + 300 คน sign-in ครั้งแรก (OTP/link อย่างละ 1–2 อีเมล) | ~600–900 อีเมล; **ถ้ารวมในวันเดียวเกิน 100/วัน** (ชน Resend Free daily cap) |
| steady state ต่อเดือน | ผู้ใช้ active ~120 คน × 2 ครั้ง/เดือน (OTP/link) + invite สมาชิกใหม่/เปลี่ยนอีเมลเล็กน้อย | ~250–500 อีเมล/เดือน |
| ต่อวัน (steady) | กระจายทั่วเดือน | ~10–30 อีเมล/วัน |
| ถ้าเปิดอีเมลแจ้งเตือนรายวัน (เช่น On This Day) | 300 คน × 30 วัน | 9,000/เดือน → เกิน Free ทุกเจ้า; ควรใช้ in-app/LINE เป็นหลัก (สอดคล้อง map) |

**สรุปความพอดี:**
- **dev/staging:** Resend Free พอ (100/วัน, 3 domains — แยก `staging.`/`dev.` subdomain ได้); Postmark Free 100/เดือนพอกับ dev เท่านั้น
- **production ขนาดเล็ก (1–2 ตระกูล):** Resend Free พอใน steady state แต่ช่วง onboarding ต้องทยอยส่ง invite (ไม่เกิน 100/วัน) หรือใช้ Pro $20/เดือน (50,000/เดือน) — คุ้มและตัดปัญหา daily cap; Postmark Basic $15/เดือนก็ใช้งานได้แต่แพงกว่า SES และได้ 10,000/เดือน
- **ถ้าโตหลายตระกูล:** Resend Pro ($20/เดือน 50k) หรือ SES ($0.10–0.16/1,000) เมื่อปริมาณมากพอที่จะคุ้มกับ overhead ของ AWS; ค่าใช้จ่าย SES ที่ 50,000 อีเมล/เดือน ≈ $5–8 (à la carte/Essentials) + overhead
- **ข้อควรระวัง:** ราคา USD ทั้งหมด ยังไม่รวม VAT/ภาษีและค่าเงิน; must re-check at implementation

---

## 3. ทางเลือกอื่นถ้าพบ blocker

| ทางเลือก | Free tier / ราคา | จุดที่เกี่ยวข้อง | ข้อควรระวัง |
|---|---|---|---|
| **Clerk** | Hobby ฟรี 50,000 MRU/app (MRU = ผู้ใช้ที่กลับมา ≥24 ชม.หลังสมัคร), 3 dashboard seats; Pro $25/เดือน ($20/เดือนถ้าจ่ายรายปี) รวม 50,000 MRU; Business $300/เดือน | Email codes, email links (magic link) ใช้ได้ใน Hobby; **passkey ต้อง Pro**; B2B (organizations, invitations) ฟรีในทุกแผนแต่จำกัด 100 MRO/app และ **20 members/org**; custom roles/rolesets + unlimited members ต้อง add-on $100/เดือน ($85 รายปี); logs Hobby 1 วัน, Pro 7 วัน, Business 30 วัน | ราคา/ฟีเจอร์ผูกกับ MRU และจำนวน org; ข้อมูลผู้ใช้ไปอยู่กับ Clerk (vendor lock-in, data residency ต้องตรวจ); Our Roots 1 ตระกูล 300 คน + หลาย family อาจชนเพดาน 20 members/org ถ้าพึ่ง organization ของ Clerk; ไม่เหมาะเป็นค่าเริ่มต้นเพราะมีค่าใช้จ่ายและไม่ใช้ DB เดียวกับแอป |
| **Supabase Auth** | Free: 50,000 MAU, 500 MB DB, 2 active projects, project pause หลังไม่มีกิจกรรม 1 สัปดาห์; Pro $25/เดือน: 100,000 MAU (เกิน $0.00325/MAU), custom SMTP, ลบ branding ออกจากอีเมล, auth audit logs 7 วัน | มี email OTP, magic link, MFA, SSO, custom SMTP | **map ระบุชัดว่า Supabase Auth ไม่ได้เลือก** และใช้ R2 คู่ Supabase ไม่ได้ (Free มี storage 1 GB และ realtime); ถ้าเลือก Supabase Auth จะกลายเป็น dependency ใหม่นอก stack (Vercel+Neon+R2+LINE) และต้องดูแลข้อมูล auth แยกจาก Neon → ใช้เป็น fallback สุดท้ายเท่านั้น |
| **Amazon SES** | จ่ายตามใช้ (ดู §2) | ราคาถูกที่สุดเมื่อโต | ไม่ใช่ทางเลือกแทน Better Auth — เป็นแค่ผู้ให้บริการอีเมลทางเลือก; ต้องขอกู้ sandbox + ตั้ง SNS |

**สรุปทางเลือก auth:** Better Auth ยังเป็นตัวเลือกที่เหมาะที่สุด เพราะใช้ Neon Postgres + Prisma ตัวเดียวกัน, ไม่มีค่าใช้จ่ายต่อ MAU, เปิด OTP/magic link/passkey ได้เอง, ข้อมูลอยู่ในมือเรา; Clerk/Supabase Auth เก็บไว้เป็น fallback ถ้าเจอ blocker จริง (เช่น Prisma 8 adapter ยังไม่รองรับ → ใช้ Prisma 7 ตามที่ docs แนะนำ)

---

## 4. คำแนะนำ (Candidate stack direction)

**Auth:** Better Auth (MIT) บน Next.js App Router (Node.js runtime) + Prisma 7 + Neon pooled connection
- เริ่มด้วย **email OTP และ/หรือ magic link** (ไม่มีรหัสผ่าน) — ทั้งสองมี plugin พร้อมใช้; passkey เปิดเป็นเฟสถัดไปด้วย `@better-auth/passkey`
- ตั้ง `baseURL` + `trustedOrigins` (หรือ `allowedHosts` สำหรับ preview) ให้ชัด, `BETTER_AUTH_SECRET` ≥ 32 chars, `rateLimit.storage: "database"`, `storeOTP: "hashed"`, `nextCookies()` เป็น plugin สุดท้าย, `backgroundTasks: waitUntil` บน Vercel
- การเชิญ/บทบาท: ใช้ตารางธุรกิจของเราเอง (`Invitation`, `Member`, role ตาม ticket 22/09) + ส่งลิงก์เชิญที่ผูกกับ magic link/OTP ของ Better Auth; **ไม่ใช้ organization plugin เป็นแหล่งความจริงของ membership** เว้นแต่ ticket 11 จะพิสูจน์ว่าเข้ากันได้ (organization plugin member ต้องมี user record)
- Schema: generate ด้วย `npx auth@latest generate` → `prisma migrate dev` → `npx prisma generate`; ตาราง core `user`, `session`, `account`, `verification` (+ `rateLimit` ถ้าใช้ database storage, `passkey` เมื่อเปิด passkey)

**อีเมล:** **Resend** เป็นผู้ให้บริการตั้งต้น
- dev/staging: Free plan + verified domain(s) (ใช้ subdomain แยก staging)
- production เล็ก: เริ่ม Free (ทยอย invite ≤100/วัน) หรือ **Pro $20/เดือน** ทันทีที่ต้องการ onboarding 300 คนในวันเดียว/หลายตระกูล — ไม่มี daily limit
- ทางเลือกถ้าไม่ชอบ Resend: Postmark Basic $15/เดือน (10,000/เดือน) หรือ SES (ถูกสุดที่ volume สูงแต่ ops เยอะ)
- ต้องตั้ง verified domain (DKIM/SPF/DMARC), รับ signed webhook (Resend Free ได้ 1 endpoint) เก็บ event ที่จำเป็นใน DB เองถ้าต้องเกิน 30 วัน, และจัดการ bounce/suppression

---

## 5. ความเสี่ยงและประเด็นที่ต้องตัดสินใน ticket 11 (HITL)

1. **ไม่มีรหัสผ่าน + invite-only:** email OTP sign-in สมัครผู้ใช้ใหม่อัตโนมัติ (ถ้าไม่ตั้ง `disableSignUp: true`) — ต้องตัดสินว่าใครสมัครเองได้ (Family แรกสร้างเองได้ตาม map) vs ต้องมีคำเชิญ (การเพิ่ม Family/สมาชิกตาม ticket 09/11)
2. **Daily quota ของ Resend Free (100/วัน)** อาจชนตอนเชิญ 300 คนพร้อมกัน → นโยบายทยอยส่ง/คิว หรือเลือก Pro ตั้งแต่ production
3. **Prisma 8 ยังไม่รองรับ Better Auth adapter** → ต้อง pin Prisma 7 จนกว่า adapter จะรองรับ (ตรวจ issue #9636 ตอน implement)
4. **Rate limit ต่ออีเมล/ผู้รับ** ไม่มีในตัว Better Auth (นับตาม IP/path) → ต้องออกแบบ app-level throttle + audit (ticket 09/10) กัน email bombing/ enumeration
5. **Vercel preview origins:** ต้องกำหนด `allowedHosts`/`trustedOrigins` ให้แคบและตรวจ header IP ที่ Vercel ตั้งจริง
6. **Retention/log:** Resend เก็บ log 30 วัน, Postmark 45 วัน — ถ้าต้องเก็บบันทึกการส่งเพื่อ audit/หลักฐาน consent (ticket 10) ต้องเก็บ webhook events เองใน DB; ระวังไม่เก็บเนื้อหาอีเมลที่มี OTP/token ใน log
7. **Email enumeration / account linking:** แนะนำข้อความตอบกลับแบบไม่เปิดเผยว่ามีบัญชีอยู่หรือไม่ (Better Auth มี behavior นี้กับ endpoint บางตัว — ตรวจตอน implement), และตั้ง `disableSignUp` ให้เหมาะกับ invite flow

---

## 6. Official sources ที่ใช้ตรวจ (ณ 2026-12-18)

**Better Auth**
- https://www.better-auth.com/docs/integrations/next
- https://www.better-auth.com/docs/adapters/prisma
- https://www.better-auth.com/docs/concepts/database
- https://www.better-auth.com/docs/concepts/session-management
- https://www.better-auth.com/docs/concepts/rate-limit
- https://www.better-auth.com/docs/reference/options
- https://www.better-auth.com/docs/plugins/email-otp
- https://www.better-auth.com/docs/plugins/magic-link
- https://www.better-auth.com/docs/plugins/passkey
- https://www.better-auth.com/docs/plugins/organization
- https://www.better-auth.com/docs/installation
- https://www.better-auth.com/pricing
- https://www.npmjs.com/package/better-auth (version 1.7.30, MIT)

**Neon / Prisma**
- https://neon.com/docs/connect/connection-pooling (last updated 2026-12-15)
- https://www.prisma.io/docs/orm/overview/databases/neon

**อีเมล**
- https://resend.com/pricing
- https://resend.com/docs/knowledge-base/account-quotas-and-limits
- https://resend.com/docs/dashboard/domains/introduction
- https://postmarkapp.com/pricing
- https://aws.amazon.com/ses/pricing/
- https://docs.aws.amazon.com/ses/latest/dg/request-production-access.html

**ทางเลือก**
- https://clerk.com/pricing
- https://supabase.com/pricing

> หมายเหตุ: เอกสารนี้เป็น snapshot ณ 2026-12-18 — ตัวเลขราคา/โควตา/เวอร์ชัน/ค่า default ทั้งหมด **must re-check at implementation** ก่อนตั้ง production
