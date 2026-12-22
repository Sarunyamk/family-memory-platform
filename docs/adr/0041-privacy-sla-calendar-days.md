# Privacy/consent request SLA — นับ 7 วันตามปฏิทิน

วันที่: 2026-12-22; สถานะ: ผู้ใช้ยืนยัน 2026-12-22 (แก้รายละเอียดการนับวันของ D2/ADR-0037; ไม่เปลี่ยนเป้าหมาย 7 วันหรือกฎ pause)

## ข้อตัดสินใจ

- **SLA คำขอ privacy/consent = 7 วันตามปฏิทิน (168 ชั่วโมง) นับจากเวลาที่คำขอเข้าสู่ `received`** — ไม่หักเสาร์–อาทิตย์และไม่หักวันหยุดนักขัตฤกษ์.
- **กฎ pause คงเดิมตาม ADR-0037:** หยุดนับได้ครั้งเดียวเมื่อสถานะเป็น `awaiting_requester` พร้อม reason/audit; เมื่อกลับมาดำเนินการต่อให้นับเวลาที่เหลือต่อจากจุดที่หยุด (เลื่อน `slaTargetAt` ตามระยะเวลาที่หยุด).
- เขตเวลา/รูปแบบการแสดงวันครบกำหนดและช่องทางแจ้งเตือนภายในองค์กรยังให้ Ops20 กำหนด (ไม่เปลี่ยนการนับ 7 วันตามปฏิทิน); ไม่มี automated email/SMS/LINE ถึงผู้ขอใน v1.

## ผลตามมา

- แก้เอกสารที่เกี่ยวข้อง: [ADR-0037](0037-privacy-consent-request-flow.md), [ADR-0007](0007-privacy-consent-retention-export-deletion.md) (บันทึก supersession เฉพาะการนับวัน), [api-privacy-request-flow.md](../api-privacy-request-flow.md), [api-parameter-register.md](../api-parameter-register.md), [architecture-data-model-draft.md](../architecture-data-model-draft.md), [requirements.md](../requirements.md), [INDEX.md](../INDEX.md), [STATUS.md](../STATUS.md), แบบฟอร์ม/checklist ที่เกี่ยวข้อง.
- **ไม่มี runtime/QA proof ใน ADR นี้; ไม่ resolve ticket 19/20/21; ไม่เริ่ม code.**
