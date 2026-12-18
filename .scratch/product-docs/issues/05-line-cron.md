# 05 — ตรวจสอบ LINE Messaging API และ Vercel Cron

Type: research
Status: open
Blocked by: none
Created: 2026-12-17

## Question

รวบรวมข้อเท็จจริงสำหรับฟีเจอร์ On This Day + LINE และการแจ้งเตือน/organic scheduled jobs:

- LINE Official Account + Messaging API: account linking และการยืนยัน userId (รวมถึง LIFF ถ้าจำเป็น), webhook signature verification, push/reply/flex/template message, ปริมาณข้อความ/โควตาฟรี, rate limits, delivery status, idempotency/retry, ข้อจำกัดการส่งนอกเวลาหรือ broadcast, สถานะของ LINE Notify (ถ้าถูกยกเลิกแล้ว)
- Vercel Cron: ความถี่ต่ำสุด/ข้อจำกัดตามแผน, timezone (UTC), การยืนยัน identity ของ cron request, retry/observability, timeout, ข้อจำกัดที่ทำให้ไม่ควรถือ cron เป็น source of truth ของเวลา
- แนวทางทดสอบ webhook/cron ใน dev/staging และข้อควรระวังด้าน privacy (ไม่ส่งข้อมูลอ่อนไหว/ความทรงจำที่ซ่อน)
- ข้อเสนอแนะสถาปัตยกรรมและค่าใช้จ่าย/โควตาที่อาจเปลี่ยน

== โหมด: AFK ==
ทำโดย subagent เท่านั้น: ตรวจ official docs/pricing ปัจจุบัน บันทึกผลที่ `.scratch/product-docs/research/05-line-cron.md` แล้วเติม `## Answer` + ตั้ง `Status: resolved` โดยไม่แตะ `map.md` หรือ ticket อื่น

## Answer

<!-- เติมเมื่อ resolved -->
