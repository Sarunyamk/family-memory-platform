# 05 — ตรวจสอบ LINE Messaging API และ Vercel Cron

Type: research
Status: resolved
Blocked by: none
Created: 2026-12-17

## Progress

- Owner: research_line (subagent, coordinated by main agent)
- Claimed: 2026-12-18
- Scope: official-source LINE/cron research under zero-budget requirement; no product decisions
- Completed: 2026-12-18 — ตรวจเอกสารทางการ/ราคาและบันทึกรายงาน; ไม่สร้างบัญชีหรือทดสอบบริการจริง
- Next action: main agent รวมผลใน tracker; ถาม product decisions เรื่องความถี่/quota/เวลาส่งใน ticket ที่เกี่ยวข้อง

## Question

รวบรวมข้อเท็จจริงสำหรับฟีเจอร์ On This Day + LINE และการแจ้งเตือน/organic scheduled jobs:

- LINE Official Account + Messaging API: account linking และการยืนยัน userId (รวมถึง LIFF ถ้าจำเป็น), webhook signature verification, push/reply/flex/template message, ปริมาณข้อความ/โควตาฟรี, rate limits, delivery status, idempotency/retry, ข้อจำกัดการส่งนอกเวลาหรือ broadcast, สถานะของ LINE Notify (ถ้าถูกยกเลิกแล้ว)
- Vercel Cron: ความถี่ต่ำสุด/ข้อจำกัดตามแผน, timezone (UTC), การยืนยัน identity ของ cron request, retry/observability, timeout, ข้อจำกัดที่ทำให้ไม่ควรถือ cron เป็น source of truth ของเวลา
- แนวทางทดสอบ webhook/cron ใน dev/staging และข้อควรระวังด้าน privacy (ไม่ส่งข้อมูลอ่อนไหว/ความทรงจำที่ซ่อน)
- ข้อเสนอแนะสถาปัตยกรรมและค่าใช้จ่าย/โควตาที่อาจเปลี่ยน

== โหมด: AFK ==
ทำโดย subagent เท่านั้น: ตรวจ official docs/pricing ปัจจุบัน บันทึกผลที่ `.scratch/product-docs/research/05-line-cron.md` แล้วเติม `## Answer` + ตั้ง `Status: resolved` โดยไม่แตะ `map.md` หรือ ticket อื่น

## Answer

ผลวิจัยครบตาม scope อยู่ใน [รายงาน LINE/cron](../research/05-line-cron.md) ตรวจแหล่งทางการ 2026-12-18 แยกข้อเท็จจริง ข้อเสนอ และสิ่งที่ยังไม่ทราบอย่างชัดเจน

- LINE OA ไทยฟรี 300 ข้อความ/เดือน; reply ไม่นับ แต่ scheduled push นับตามผู้รับ ตัวอย่าง 10 คนทุกวันในเดือน 31 วัน = 310 จึงยังรับรอง free-tier fit ไม่ได้จนทราบผู้รับ/ความถี่ทั้งหมด; LINE Notify ยุติแล้ว
- ครอบคลุม linking/LIFF identity, raw-body signature, rate/quota, retry/dedupe, delivery limitations, privacy/log 90 วันตาม ADR-0007 และแนวทางทดสอบภายหลัง
- Legacy Vercel Cron Hobby วันละครั้ง/คลาดภายในชั่วโมง/no automatic retry; พบ Schedules public beta ใหม่ Hobby ทุก 15 นาที/jitter 15 นาที/5,000 runs ต่อรอบ จึงแยกจาก legacy และระบุความเสี่ยง beta/compute quota
- มีทางเลือกฟรีพร้อมข้อจำกัด ยังไม่เลือก provider/library และไม่เปลี่ยน product requirements; จำนวนผู้รับ, quota fallback, quiet hours/ความล่าช้า, เนื้อหาข้อความ, opt-in หลาย Family และการยอมรับ beta ยังต้องคุยผู้ใช้ ไม่ปิด decision tickets แทน
