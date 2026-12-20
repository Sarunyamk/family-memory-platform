# 16 — โดเมนและ UX ของ Family Legacy

Type: grilling
Status: claimed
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

## Progress

- Owner: Codex; 2026-12-20. รับหลัง 15 resolved ที่ 608971b ตรวจ frontier/dependencies 07/09 resolved แล้ว; ยัง Phase 0.2 ไม่เลือก library/provider หรือเริ่ม implementation.
- Family Legacy ในที่นี้คือคลังความรู้ครอบครัว เช่นสูตรอาหาร/กิจกรรม/ประเพณี/คำสอน เป็น Should ตาม baseline แต่เอกสารอยู่ใน destination ที่ต้องปิดก่อน coding. ไม่สร้างเกมออนไลน์เต็มระบบ/เชื่อม Recipe Book เดิมจากหมวดเนื้อหา.
- รอรอบแรก: Q1 หมวดสูตรอาหาร ประเพณี กิจกรรม/เกม คำสอน และอื่น ๆ เป็นรายการมีชื่อ/เนื้อหาและแนบรูปหรือคลิปได้; Q2 สิทธิ์ให้ active Family member รวม Viewer สร้างได้ ผู้สร้าง/Family Owner ที่ดูได้เป็นผู้แก้และจัดการ เช่นแนวทาง Story แต่ไม่ข้าม privacy หรือเปลี่ยนสิทธิ์กู้เดิม. ทั้งสองเป็นข้อเสนอ รอคำตอบ ไม่ใช้กฎ Story กับ Legacy โดยอัตโนมัติ.
- เตรียม [legacy decision document](../../../docs/legacy.md); ถัดไป structured recipe/ผู้ถ่ายทอด/แท็ก/metadata/lifecycle/การค้นหา/สื่อ/ความเชื่อมโยง Life Book/แผนตรวจรับ. Caption/transcript/crop/duplicate/media limits ยังไม่ถูกตัดตาม Story อัตโนมัติ งาน API/media/QA ยังรับช่วง 19/23/21.
