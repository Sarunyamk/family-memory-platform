# 15 — โมเดลฉาก Living Stories และกฎการเล่น

Type: grilling
Status: claimed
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

## Progress

- Owner: Codex; 2026-12-20. เริ่มหลัง ticket 14 resolved ที่ 1ee48aa; ตรวจ frontier/dependencies 04/07/09 resolved แล้ว. ยัง Phase 0.2 ไม่เลือก library/provider หรือเริ่ม implementation.
- แหล่งปัจจุบัน: requirements LS-01–07, ADR-0004/0005/0006/0007 และผล research media 04 เป็น inputs; ไม่ใช้ข้อเสนอ research/prototype เป็นคำตอบผู้ใช้. บอร์ดไม่มีเสียง/วิดีโอ/การ์ด Story ไม่ได้ตัด feature ของ Story และ ADR-0018 ให้ Family Owner ทุกวัตถุเฉพาะบอร์ด ไม่ขยายมาที่ Story อัตโนมัติ.
- รอรอบแรก: Q1 หนึ่งฉากมีรูปหรือวิดีโอหลักหนึ่งชิ้นพร้อมข้อความ ฉากรูปเพิ่มเสียงบรรยายได้ (การซ้อนเสียงกับวิดีโอคุยแยก); Q2 แก้ Story ที่ published แล้วให้แก้เป็นร่างแยก ผู้ชมยังเห็นฉบับเผยแพร่เดิมจนผู้มีสิทธิ์กดเผยแพร่อีกครั้ง. ทั้งสองยังเป็นข้อเสนอ รอผู้ใช้ ไม่ freeze schema/สิทธิ์หรือทำ implementation.
- เตรียม [Stories decision document](../../../docs/stories.md) แยก baseline/คำถาม/งานที่ตามมา. ต่อไปคุยฉากข้อความล้วน/จำนวนสื่อ/duration/audio/Player/metadata/lifecycle/visibility/reference และแผนตรวจรับตาม dependency. งาน Media/consent/API/QA ยังรับช่วงใน 23/19/21.
