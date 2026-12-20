# 17 — กฎของ On This Day + LINE

Type: grilling
Status: open
Blocked by: 05, 07, 09
Created: 2026-12-17

## Question

กำหนดกฎผลิตภัณฑ์ของ On This Day และการแจ้งเตือน LINE (HITL; ใช้ผล research 05):

- แหล่งข้อมูล: ความทรงจำ/เหตุการณ์/Story (ชื่อใหม่ Memories; ไม่มี Legacy ตาม ADR-0025) (ต้องเลือกว่าอะไรปรากฏ) — ใช้ event date ที่มีอย่างน้อยเดือน+วัน (ไม่ใช่วันอัปโหลด); รายการที่มีเพียงปีข้าม; **ปีเกิด/ปีเสียชีวิตของ Member เก็บเฉพาะปี (ไม่มีเดือน/วัน) จึงไม่ใช้กับ On This Day**; ความหมายของ “จำนวนปี”
- timezone: ใช้ timezone ของ Family (ค่าเริ่มต้น Asia/Bangkok) หรือ timezone ผู้ใช้; การเปลี่ยน timezone มีผลอย่างไร; นิยามวันของ digest
- ตัวเลือก opt-in: ระดับ Family/ผู้ใช้, ประเภทเนื้อหา, ความถี่ (ทุกวัน/สรุปรายสัปดาห์?), เวลาส่ง, เปิด/ปิดชั่วคราว, opt-out; ค่าเริ่มต้นคือปิดทั้งหมดจนกว่าผู้ใช้ยินยอมหรือไม่
- 29 ก.พ.: ส่ง 28 ก.พ., 1 มี.ค. หรือข้ามในปีอธิกสุรทิน; วันเกิด/วันครบรอบที่ไม่มีปี; วันที่ไม่ครบเดือน/วัน
- LINE: การผูกบัญชี LINE กับ User (account linking/ยืนยันตัวตน), หนึ่ง User หนึ่ง LINE หรือหลายบัญชี, การยกเลิกผูก, กรณี LINE ไม่พร้อม; ส่งเฉพาะผู้ที่ opt-in และผูกแล้ว
- เนื้อหา/ความเป็นส่วนตัว: ข้อความแจ้งเตือนต้องไม่เปิดเผยรายละเอียดอ่อนไหวบน lock screen, ไม่ส่งรายการที่ซ่อน/private/จำกัดสิทธิ์, aggregate count + deep link ในแอปหรือไม่
- ความน่าเชื่อถือ: idempotency key ต่อ recipient/event/date, retry แบบมีขอบเขต, delivery log, failure alert, ไม่ให้ cron ซ้ำส่งซ้ำ; Vercel Cron ไม่ใช่ source of truth
- UX หน้า Home/On This Day และ test scenarios (timezone, leap day, hidden content, opt-out, duplicate job) + ADR

## Answer

<!-- เติมเมื่อ resolved -->
