# 02 — ตรวจสอบ Auth และช่องทางส่งอีเมล

Type: research
Status: open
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

<!-- เติมเมื่อ resolved -->
