# Backup policy revision — media 1+1 และฐานข้อมูล 2 weekly snapshots

วันที่: 2026-12-23; สถานะ: ผู้ใช้ยืนยัน 2026-12-23 (แก้รายละเอียด OQ-12/ADR-0007 เฉพาะจำนวนสำเนา/รอบสำรอง; กฎอื่นคงเดิม)

## บริบท

นโยบายเดิม OQ-12 (2026-12-22) กำหนด 5 weekly snapshots เก็บชุดละ ≥30 วัน พร้อมพื้นที่ประมาณ 5× (compressed dump + retained media). ตรวจสอบพื้นที่จริง R2 Free = 10 GB-month/บัญชี (EV-011): ถ้าสำรอง media ครบ 5 ชุดจะเหลือ media หลักเพียง ~1.5–1.7 GB. ผู้ใช้เลือกนโยบายที่ประหยัดพื้นที่และเข้าใจง่ายขึ้น

## ข้อตัดสินใจ

- **Media:** เก็บ **ของจริง 1 ชุด + สำเนาสำรอง 1 ชุด (1+1 = 2 สำเนา)** ไม่เก็บ media ย้อนหลัง 5 ชุด. สำเนาสำรองอยู่ใน R2 บัญชีเดียวกัน (private prefix/bucket แยกจาก path ที่แอปเสิร์ฟ) อัปเดตตามรอบ backup รายสัปดาห์; ไม่เก็บหลายเวอร์ชันของไฟล์เดียวกัน. การลบถาวรตาม ADR-0031/deletion ledger ต้องไม่ถูก backup คืนชีพ.
- **ฐานข้อมูล:** สำรอง **รายสัปดาห์ 2 snapshots** (เก็บชุดล่าสุด 2 ชุด; สร้างชุดใหม่รายสัปดาห์และลบชุดเก่าสุดเมื่อเกิน 2 ชุดหลัง backup ใหม่สำเร็จ) — RPO ≤7 วัน, RTO เป้า 24 ชม. คงเดิม; **ไม่รับประกันการเก็บ ≥30 วันแบบเดิม**; export/restore drill ต้องพิสูจน์กับ 2 ชุดนี้.
- **พื้นที่/เพดาน:** R2 ฟรี 10 GB-month ต้องพอต่อ primary + backup (ประมาณ 2× สำหรับ media) + DB dumps/export/temp; เพดาน media หลักที่ปลอดภัยประมาณ **4.5 GB** (เผื่อ margin ~1 GB จาก 5 GB หลังหาร 2) — Ops20 ต้อง freeze เพดาน Family/system จริงและ alert. เมื่อเต็มให้ `STORAGE_FULL` บล็อก upload ใหม่แต่ยังดู/แก้/ลบได้; ไม่มี paid auto-upgrade.
- **ข้อจำกัดที่ยอมรับ:** สำเนาเดียวช่วยกันไฟล์หลักหาย/เสียหายระดับหนึ่ง แต่ไม่กันบัญชี R2 หายทั้งบัญชี และย้อนเวอร์ชันเก่าไม่ได้; ฐานข้อมูลย้อนได้เฉพาะ 2 ชุดล่าสุด; ไม่มี paid plan.

## ผลตามมา

- แก้เอกสารที่เกี่ยวข้อง: [ADR-0007](0007-privacy-consent-retention-export-deletion.md) (บันทึก supersession เฉพาะ backup rotation), `ops-go-live-draft.md`, `api-parameter-register.md`, `api-reference-cleanup-contract.md`, `api-trace-matrix.md`, `phase0-proof-plan-draft.md`, `test-plan-draft.md`, `desk-check-official-2026-12-22.md`, `phase0-exit-checklist.md`, tickets 19/20/21 และ proof evidence log (EV-012).
- **ไม่มี runtime proof ของ rotation 2 weekly/media copy ใน ADR นี้; ยังไม่ resolve ticket 19/20/21; ไม่เริ่ม code.**
