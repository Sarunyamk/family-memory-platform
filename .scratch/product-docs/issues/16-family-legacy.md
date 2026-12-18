# 16 — โดเมนและ UX ของ Family Legacy

Type: grilling
Status: open
Blocked by: 07, 09
Created: 2026-12-17

## Question

กำหนด Family Legacy ให้ implement-ready (HITL):

- ประเภทเนื้อหา: สูตรอาหาร, กิจกรรม/เกม, กติกา, ประเพณี, คำสอน และประเภทอื่นที่ต้องมี; ฟิลด์ร่วม (ชื่อ, รายละเอียด, ผู้ถ่ายทอด/ผู้เล่า, สมาชิกที่เกี่ยวข้อง, สื่อ, แหล่งที่มา/วันที่)
- สูตรอาหารแบบ structured optional: ส่วนผสม (ชื่อ/ปริมาณ/หน่วย?), ขั้นตอน, จำนวนที่ได้, เวลา/ระดับไฟ, หมายเหตุ — ต้อง structured แค่ไหนและ validation อย่างไร; ประเภทอื่นใช้ prose อิสระ
- สถานะ draft/published/archived, visibility, author/contributor, ประวัติแก้ไข/undo (ต้องมีหรือไม่), การ duplicate/ลบ
- การค้นหา/filter: ข้อความไทย, ประเภท, สมาชิก, tag; performance และ pagination
- การเชื่อมโยง: แสดงใน Life Book/Profile ของสมาชิกที่เกี่ยวข้อง, link ไป-กลับ, เชื่อมจาก Board/Story หรือไม่; ไม่เชื่อม Recipe Book เดิม
- สิทธิ์ Owner/Editor/Viewer, consent เมื่อเนื้อหาเกี่ยวกับบุคคลอื่น/ภาพ, retention/delete
- ประสบการณ์มือถือ/accessibility และ test scenarios; ข้อตัดสินใจที่ต้องเป็น ADR/schema

## Answer

<!-- เติมเมื่อ resolved -->
