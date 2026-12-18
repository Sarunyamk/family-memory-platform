# 15 — โมเดลฉาก Living Stories และกฎการเล่น

Type: grilling
Status: open
Blocked by: 04, 07, 09
Created: 2026-12-17

## Question

กำหนดโมเดล Story/Scene และพฤติกรรม Player ให้ implement-ready (HITL; ใช้ผล research 04):

- Story: metadata (ชื่อ, ปก, เรื่องย่อ, วันที่เหตุการณ์/ปี, tags, linked members/boards/media), สถานะ draft/published/archived, visibility, ผู้สร้าง/แก้ไข, การ duplicate/delete; ใคร preview/publish/archive ได้
- Scene: ชนิดสื่อ (ภาพ/วิดีโอ/เสียงบรรยาย/ข้อความ), ลำดับ, ระยะเวลา, transition (fade, pan/zoom), caption/transcript, poster; scene ที่ไม่มีสื่อหรือข้อความยาว; limit 20 scenes และ scale
- เวลา/สื่อ: duration ต้องสอดคล้อง metadata อย่างไร, เสียงยาวกว่า scene ให้เลือกขยายหรือ trim โดยไม่ทำลายต้นฉบับ, ไฟล์ video ไม่มีเสียง/มีเสียง, เสียงบรรยายซ้อนเสียงในวิดีโอได้หรือไม่, volume control
- Player แนวฟิล์ม 35mm: เปิดมาเล่นอัตโนมัติหรือรอผู้ใช้ (ห้าม autoplay audio), ปุ่มเล่น/หยุด/ข้าม/ย้อน/seek/เปิดปิดเสียง/ปรับระดับเสียง, จบเรื่องแล้วทำอะไร, preload เฉพาะฉากถัดไป, fallback เป็นภาพ/ข้อความเมื่อสื่อเล่นไม่ได้, codec ที่รองรับ, mobile Safari/Chrome
- Accessibility/UX: caption/transcript แก้ได้และแสดงตลอด, keyboard, screen reader, reduced motion, ข้อความไทย ≥16px, touch targets, สถานะ loading/error/retry
- ความเชื่อมโยง: link จาก Profile/Board ไป Story, การนับ/แสดง Story ใน Life Book, สิทธิ์ Viewer เห็นเฉพาะ published
- ข้อตัดสินใจที่ต้องเป็น ADR/schema และ test scenarios

## Answer

<!-- เติมเมื่อ resolved -->
