# 02 — ตรวจสอบ Auth และช่องทางส่งอีเมล

Type: research
Status: resolved
Blocked by: none
Created: 2026-12-17

## Question

ตรวจสอบแนวทาง Auth ที่เข้ากับ Next.js App Router (Vercel) + Neon Postgres + Prisma โดยมี **Better Auth** เป็นตัวเลือกตั้งต้น:

- Better Auth รองรับ Next.js App Router, Prisma adapter, Neon/serverless Postgres, email OTP, magic link, passkey ภายหลัง, session cookies และการเชิญผู้ใช้หรือไม่/อย่างไร
- ต้องมี schema/table อะไรเพิ่ม, ข้อจำกัดเรื่อง connection pooling, runtime (Node vs Edge), CSRF/origin checks, rate limiting
- ผู้ให้บริการส่งอีเมล transactional (เช่น Resend, Postmark, SES หรืออื่น) ที่มี free tier/โควตาพอสำหรับ invite + OTP/magic link + เว็บhook/แจ้งเตือนที่เกี่ยวข้อง: ข้อจำกัด sender domain, ปริมาณ, log retention, ราคา
- ค่าใช้จ่าย/ข้อจำกัดของ Better Auth (open source, license, paid features) และทางเลือกถ้าพบ blocker (เช่น Supabase Auth, Clerk)

== โหมด: AFK ==
ทำโดย subagent เท่านั้น: ตรวจ official docs/pricing ปัจจุบัน บันทึกผลที่ `.scratch/product-docs/research/02-auth-email.md` แล้วเติม `## Answer` + ตั้ง `Status: resolved` โดยไม่แตะ `map.md` หรือ ticket อื่น

## Answer

- **Better Auth ใช้ได้ครบกับ stack:** Next.js App Router (`toNextJsHandler` + `nextCookies`), Prisma adapter (`prismaAdapter`), Neon pooled connection (`-pooler`) + direct สำหรับ migration, email OTP, magic link, passkey (`@better-auth/passkey` เพิ่มภายหลัง), session cookies (server-side token, default 7 วัน, cookieCache ได้), rate limit, origin/CSRF checks
- **License/ต้นทุน:** Better Auth เป็น MIT ใช้ฟรีทั้งหมด; Better Auth Infrastructure (dashboard/audit log) เป็น managed service เสริมไม่จำเป็น (Starter ฟรี, Pro $20/เดือน)
- **Caveats สำคัญ:** Prisma adapter รองรับ Prisma 7 แต่ยังไม่รองรับ Prisma 8 (issue #9636) → pin Prisma 7; ต้องรัน Node.js runtime (ไม่ใช่ Edge); rate limit บน serverless ต้องใช้ `storage: "database"` (เพิ่มตาราง `rateLimit`) หรือ secondary storage ไม่ใช่ memory; ตั้ง `storeOTP: "hashed"`, `BETTER_AUTH_SECRET`, `trustedOrigins`/`baseURL.allowedHosts` ให้แคบกับ Vercel preview, ใช้ `backgroundTasks: waitUntil` ตอนส่งอีเมล
- **Schema:** core `user`, `session`, `account`, `verification`; เพิ่ม `rateLimit` (ถ้าใช้ database storage) และ `passkey` (ภายหลัง); generate ด้วย `npx auth@latest generate` → `prisma migrate dev` → `prisma generate` (CLI `migrate` ของ Better Auth ไม่รองรับ Prisma)
- **Invite:** Better Auth ไม่มีระบบคำเชิญ Family ใน core; organization plugin มี invitation แต่ member ผูกกับ `user` เสมอ ซึ่งขัดกับ `Member` ที่ไม่จำเป็นต้องมี `User` (ticket 07) → แนะนำตาราง `Invitation` ของเราเอง + magic link/OTP พิสูจน์อีเมล (ตัดสินใน ticket 11)
- **อีเมลที่แนะนำ:** Resend เป็นผู้ให้บริการตั้งต้น — Free 3,000/เดือน + 100/วัน, 3 verified domains, 30-day retention, signed webhooks, rate limit 10 req/s ต่อ team; ต้อง verify domain (DKIM/SPF/DMARC) ก่อนส่ง
- **โควตากับปริมาณจริง:** 1 ตระกูล ~300 คน ใช้ steady state ~250–500 อีเมล/เดือน; แต่ onboarding 300 คำเชิญในวันเดียวชนเพดาน 100/วัน → ทยอยส่ง หรือ Resend Pro $20/เดือน (50,000/เดือน ไม่มี daily cap) หรือ Postmark Basic $15/เดือน (10,000/เดือน) / SES ($0.10–$0.16/1,000, sandbox 200/วัน + ต้องขอ production access)
- **ทางเลือกสำรอง:** Clerk (Hobby 50,000 MRU/app; Pro $25/เดือน; passkey ต้อง Pro; B2B จำกัด 20 members/org ฟรี, custom roles add-on $100/เดือน) และ Supabase Auth (Free 50,000 MAU) — เก็บเป็น fallback; map ระบุ Supabase Auth ไม่ได้เลือก
- **ข้อควรระวังเพิ่ม:** rate limit ของ Better Auth นับตาม IP/path → ต้องมี app-level throttle ต่ออีเมล/ผู้รับ; email OTP สมัคร user ใหม่อัตโนมัติถ้าไม่ตั้ง `disableSignUp: true`; ราคา/โควตา/เวอร์ชันทั้งหมดเป็น snapshot 2026-12-18 ต้องตรวจซ้ำตอน implement
- **รายละเอียดเต็ม + ตารางเทียบ provider + official sources:** [research/02-auth-email.md](../research/02-auth-email.md)
