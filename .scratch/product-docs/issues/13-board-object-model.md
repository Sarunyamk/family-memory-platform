# 13 — โมเดลวัตถุบอร์ดและการแก้ไขบอร์ด

Type: grilling
Status: open
Blocked by: 07, 09
Created: 2026-12-17

## Question

กำหนด domain model และ UX การแก้ไข Memory Boards (HITL; realtime semantics แยกใน ticket 14):

- บอร์ด: หลายบอร์ดต่อ Family, ชื่อ/คำอธิบาย/ปก/เจ้าของ, visibility ตาม ticket 09, archive/delete/duplicate, ลำดับบอร์ด
- ชนิด object ที่รองรับจริงในเวอร์ชันแรก: รูปภาพ, sticky note, ข้อความ, การ์ดสมาชิก, เส้น, รูปทรงพื้นฐาน (ระบุชนิด), ลิงก์/การ์ด Story, สื่อเสียง/วิดีโอ (ต้องรองรับหรือไม่) — แต่ละชนิดมี field/สไตล์/ข้อจำกัดอะไร
- พิกัดและ transform: world coordinate x/y/w/h/rotation/zIndex/lock, จุดยึดการหมุน/ปรับขนาด, ขอบเขตขั้นต่ำ/สูงสุด, การจัดแนว/แนว snap (มีหรือไม่), layer order, group (มีหรือไม่)
- การอ้างอิงสื่อ/สมาชิก/Story: ใช้ Media ID ซ้ำได้, object ลบไม่ลบไฟล์ต้นฉบับ, เมื่อสื่อ/สมาชิก/Story ถูกซ่อนหรือลบแสดงอย่างไร; alt text/caption/rich text safety (ห้าม HTML/script; ข้อความ plain หรือ markup จำกัด)
- UX: view mode vs edit mode, เลือก/ลาก/ย่อ/ขยาย/หมุน/ล็อก/จัด layer, mobile bottom toolbar, เพิ่มรูปจาก gallery/camera, duplicate/delete, ปุ่ม Fit, empty/error/offline state, touch target 48px และ keyboard/accessibility
- undo/redo และ auto-save ในระดับคำสั่ง/สถานะ (แยก conflict/realtime ไป ticket 14); จำนวน object เป้าหมาย 200 ต่อบอร์ดและ scale ที่มากกว่า
- ข้อตัดสินใจที่ต้องเป็น ADR/schema และ test scenarios

## Answer

<!-- เติมเมื่อ resolved -->
