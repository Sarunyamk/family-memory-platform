# 12 — การจัดผังต้นไม้ ขนาดใหญ่ และการนำทาง

Type: grilling
Status: open
Blocked by: 01, 07, 08
Created: 2026-12-17

## Question

กำหนดพฤติกรรม Family Tree สำหรับข้อมูลจริง 300–1,000 คน 10 รุ่น บนมือถือ (HITL; ใช้ prototype/ผล research 01 ประกอบ):

- การจัดวางอัตโนมัติด้วย ELK: ทำฝั่ง server หรือ client, จัดรุ่น/คู่สมรส/กลุ่มลูกอย่างไร, ลำดับพี่น้อง, parent ไม่ทราบ/step/adopt/former partner แสดงอย่างไร; ใครเห็น/แก้ layout และ layout เป็น shared ต่อ Family หรือ personal ต่อ User; บันทึกตำแหน่ง manual/reset/version conflict อย่างไร
- การมองเห็นภาพ: overview vs zoom ใกล้, level-of-detail, การพับ/ขยายกิ่ง, virtualization/viewport culling, จำนวน node ที่โหลด; พฤติกรรมเมื่อเกินเป้าประมาณ 1,000 คนหรือ 10 รุ่น
- การนำทาง: pan/pinch/wheel, +/-/Fit/center selected, ค้นหาแล้ว focus, deep link, เปิด Life Book แล้วย้อนกลับต้องคืน zoom/viewport เดิม, list view + filter, breadcrumb
- แสดงเส้นประเภทต่าง ๆ (parent-child/partner/adopt/step/former) และ legend อย่างไรไม่ให้ข้อมูลแน่นจนอ่านไม่ออก; ไม่บังคับเพศ
- accessibility/keyboard: ทางเลือกที่ไม่ต้องลาก, การเลื่อน/ซูมด้วยคีย์บอร์ด, screen reader, focus order; reduced motion
- export ภาพผัง (Should ตาม FT-08) อยู่ในขอบเขตเอกสารหรือไม่ และผลต่อ layout/performance
- ข้อตัดสินใจที่ต้องเป็น ADR และ benchmark/test scenarios

## Answer

<!-- เติมเมื่อ resolved -->
