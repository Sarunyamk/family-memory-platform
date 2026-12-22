# Privacy / consent request flow — unified record + manual Ops workflow

วันที่: 2026-12-22; สถานะ: ผู้ใช้ยืนยัน D2a/D2b ใน Phase 0 sign-off 2026-12-22

> **อัปเดต 2026-12-22 ([ADR-0041](0041-privacy-sla-calendar-days.md)):** การนับ SLA เปลี่ยนจาก 7 วันทำการเป็น **7 วันตามปฏิทิน (168 ชั่วโมง นับจาก `received`; ไม่หักเสาร์–อาทิตย์/วันหยุด)**; กฎ pause ครั้งเดียวที่ `awaiting_requester` พร้อม reason/audit และรายละเอียดอื่นคงเดิม.

## ข้อตัดสินใจ

ใช้ **unified privacy/consent request record + manual Ops workflow** (ไม่แยก flow ต่อโมดูล และไม่รับเฉพาะอีเมล/ติดต่อนอกระบบ) โดยมีค่าตามชุดที่ยืนยัน:

- **เจ้าของภาพรวม/ข้อขัดแย้ง:** Platform Super Admin (SA) เป็นเจ้าของภาพรวมและผู้ตัดสินข้อขัดแย้ง; FO/Family Editor ใน scope ส่งคำขอแทน Member ที่ไม่มี User ได้; ไม่สร้าง role ใหม่ใน v1
- **Triage/resolve:** SA หรือผู้ที่ SA มอบหมายผ่าน runbook/audit; FO/Editor ช่วยเฉพาะคำขอของ Member ใน scope ที่ตนส่ง/ดูแล
- **SLA:** เป้าหมาย 7 วันทำการ นับจาก `received`; หยุดนับเมื่อ `awaiting_requester` ได้ครั้งเดียวพร้อม reason/audit; รายละเอียดปฏิทินวันหยุด/timezone/alert ให้ Ops20 กำหนดเป็นแนวปฏิบัติโดยไม่เปลี่ยนเป้าหมาย 7 วันทำการ
- **คำขอซ้ำ:** หนึ่งคำขอเปิดต่อ `(subject, type, targetRef)`; ซ้ำตอบ `409 PRIVACY_REQUEST_OPEN` เฉพาะผู้มีสิทธิ์เห็นคำขอ; ห้าม auto-merge ข้ามคน
- **Retention:** เก็บ metadata/audit 1 ปีหลังปิด; summary ที่มีข้อมูลส่วนตัวให้ redact/purge ตาม Ops20
- **Member ไม่มี User:** SA/Ops จัดทำ/ส่งมอบผ่านช่องทางที่ยืนยันตัวตนแล้วตาม runbook + audit; **ไม่สร้าง User อัตโนมัติ และไม่ใช้ User export API**
- **ยกเลิก:** ผู้ขอยกเลิกได้จนกว่า irreversible action (เช่น permanent delete) จะเริ่ม; หลังจากนั้นปฏิเสธพร้อม state/audit
- **Member ที่ผูก User ถูกขอลบ:** ไม่ลบ/ปิด User/membership/role อัตโนมัติ; แยกคำขอ/การดำเนินการตาม privacy ของ User/profile
- **การตอบกลับ:** User เห็นสถานะ/ผลในแอป; Member ไม่มี User/Ops ตอบผ่านช่องทางที่ประกาศ; **ไม่มี automated email/SMS/LINE ใน v1**
- **Routes:** ใช้ privacy routes ตาม RF-09 (unified flow, ไม่มี public unauthenticated API); รายละเอียด action/field/error/precedence ยังต้อง freeze ใน contract

หลัก ADR-0007/0006 เดิมยังคง: ทุกคำขอต้องผ่านสิทธิ์/validation ของโมดูลนั้น ไม่มี bypass/break-glass; ผู้จัดการคำขอไม่อ่าน private/body/Capsule ก่อนเวลา; consent withdraw ต้องผ่าน consent hold; audit ครบ; ไม่มี auto-delete/unhide.

## ผลตามมาและสิ่งที่ยังต้องทำ

- บันทึกใน [api-privacy-request-flow.md](../api-privacy-request-flow.md) และ sign-off ที่ [api-signoff-sheet.md](../../.scratch/product-docs/api-signoff-sheet.md); routes ตาม RF-09 ใน [ADR-0039](0039-phase0-route-and-technical-defaults-signoff.md)
- ยังต้อง freeze ชื่อ field/enum/route สุดท้าย, ปฏิทิน/timezone ของ Ops20, วิธี purge retention, audit schema และพิสูจน์ PRIV-01–10/Operations/QA21
- **ไม่มี runtime/QA proof ใน ADR นี้; ไม่ resolve ticket 19/20/21**
