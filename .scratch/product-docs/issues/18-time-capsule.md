# 18 — กฎของ Time Capsule

Type: grilling
Status: claimed
Delivery: after-main-features
Blocked by: 07, 09, 10
Created: 2026-12-17

## Question

กำหนดกฎผลิตภัณฑ์ของ Time Capsule ให้ implement-ready (HITL):

- เนื้อหา: ข้อความ/รูป/เสียง/วิดีโอ, หลายรายการต่อ capsule?, ขนาด/จำนวนสูงสุด, ชื่อ/คำอธิบาย; linked members?
- ผู้รับ: User ใน Family เท่านั้น หรือเชิญอีเมล/LINE/บุคคลที่ยังไม่มีบัญชี?; ผู้รับขั้นต่ำ/สูงสุด; ผู้รับที่ถูกถอด/ออกจาก Family/ปิดบัญชีก่อนเปิด; ผู้ส่งเป็นผู้รับได้หรือไม่; ต้องยินยอมเป็นผู้รับหรือไม่
- เวลาเปิด: ต้องเป็นอนาคต, timezone (Family หรือผู้ส่ง), ความละเอียด (วันที่/เวลา), เวลาเปลี่ยน DST/อธิกสุรทิน; server time เป็น source of truth; นโยบายเมื่อเวลาผ่านไปขณะ offline/cron ล่ม
- สถานะ draft → sealed → unlocked: แก้/ลบได้ก่อน seal, หลัง seal ห้ามแก้/ถอน (หรือยกเลิกได้?), ผู้ส่งขอลบ/ปิดบัญชีก่อนเปิด, Admin/Owner เปิดแทนได้หรือไม่ (SRS: ไม่มีการเปิดอัตโนมัติโดย Admin; ต้องระบุว่า Owner ดู body ก่อนเวลาไม่ได้)
- การเข้าถึง: ก่อนเวลา API/media signed URL ต้องคืน 403/404 แม้รู้ ID; หลังเวลาเฉพาะผู้รับ; openedAt ต่อผู้รับ; แสดงสถานะ sealed กับ non-recipient อย่างไร; การ export/backup ต้องไม่ทำให้ sealed content รั่วก่อนกำหนด
- การแจ้งเตือน: in-app เมื่อถึงเวลา, email/LINE opt-in?; cron แจ้งเตือนล้มเหลวไม่กระทบสิทธิ์เปิด; retry/idempotency
- retention/delete หลังเปิด/กรณีไม่มีผู้รับเหลือ; audit; test scenarios (ก่อนเวลา, หลังเวลาแม้ cron ไม่รัน, ผู้ไม่ใช่ผู้รับ, ผู้รับถูกถอด, timezone/leap day) + ADR

## Answer

<!-- ยังไม่มีข้อสรุปโมเดล -->

## Progress

- Owner: Codex; 2026-12-21 ตามผู้ใช้ขออธิบาย/ถาม Time Capsule. ตรวจ 07/09/10 resolved; เป็น decision ticket เดียวที่ claimed. วางแผนตอนนี้ พัฒนาหลัง main features ไม่ข้าม pre-code discussion.
- [เอกสารตั้งต้น](../../../docs/time-capsule.md) แยก baseline กับข้อเสนอ. รอ Q1 ข้อความ/หลายรูป/หลายคลิป ไม่ทำเสียงแยก; Q2 ผู้รับ User ใน Family เดียวหนึ่งหรือหลายคนรวมตัวเอง ไม่เชิญนอก/ไม่ใช้กลุ่มอัตโนมัติ/Member ไม่มี User ยังไม่เป็นผู้รับ. ยังไม่ได้ยืนยันแทนผู้ใช้.

## Comments

### 2026-12-21 — ขอคำอธิบายและจัดลำดับหลัง main features

ผู้ใช้ให้แผนผัง บอร์ด ความทรงจำเสร็จก่อน แล้ว OD/Time Capsule ส่วน LINE ทีหลัง และถาม TC คืออะไร/มีคำถามอะไร. คำสั่งกำหนดลำดับพัฒนา ไม่ใช่คำตอบเนื้อหา/ผู้รับ/เวลา/สิทธิ์ครบ.
