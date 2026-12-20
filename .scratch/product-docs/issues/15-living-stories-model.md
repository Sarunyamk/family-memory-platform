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
- ยืนยันรอบแรกแล้ว: Story เน้นหลายรูป/วิดีโอ; แก้ published เป็น working draft ผู้ชมเห็นฉบับเดิมจน publish ใหม่ ตาม [ADR-0021](../../../docs/adr/0021-story-published-edition-and-working-draft.md). ไม่ตีความ many photos ว่าต้องหนึ่งใบต่อฉากโดยอัตโนมัติ.
- ยืนยันรอบสองแล้ว: bulk เลือกรูป/คลิปได้ ฉากละหนึ่งรูปหรือหนึ่งคลิป จัดลำดับใหม่ได้ ข้อความ/เสียงเสริมไม่บังคับและสร้างจากสื่อล้วนได้; Scene อยู่ใน Glossary แล้ว. Caption/transcript/alt baseline ยังต้องออกแบบ ไม่ถูกยกเลิก.
- ยืนยันรอบสามแล้ว: เปิดเรื่องรอกดเล่น ภาพเริ่ม 5 วินาทีปรับต่อฉาก คลิปจบไปต่อ มีหยุด/ย้อน/ข้าม; ตัด narration ออกจาก Story ไม่จัด Should อัตโนมัติ. ชื่อเรื่องบังคับ ปกจากสื่อแรกเปลี่ยนได้ เรื่องย่อ/วันที่ไม่บังคับ. แผน ST-01–06 ยังไม่รันจริง.
- รอรอบถัดไป: Q1 คลิปเล่นเสียงเดิมได้มีเปิด/ปิดเสียง ไม่ทำเพลงพื้นหลัง/นำเข้าเสียงเพิ่ม; Q2 Story รุ่นแรกแสดงรูปครบไม่ตัดขอบและใช้คลิปเต็ม ไม่เพิ่ม crop/trim ใน Story (Board crop คงเดิม). ทั้งสองยังเป็นข้อเสนอ ไม่เหมารวมตัดเสียงต้นฉบับจากคำว่าไม่ทำ narration; ต่อไป transitions/fallback/tags/สิทธิ์/lifecycle/validation/media/QA.
- เตรียม [Stories decision document](../../../docs/stories.md) แยก baseline/คำถาม/งานที่ตามมา. ต่อไปคุยฉากข้อความล้วน/จำนวนสื่อ/duration/audio/Player/metadata/lifecycle/visibility/reference และแผนตรวจรับตาม dependency. งาน Media/consent/API/QA ยังรับช่วงใน 23/19/21.

## Comments

### 2026-12-20 — ยืนยัน playback/metadata และตัด narration

ผู้ใช้ตอบ “Q1 yes ไม่ต้องทำเสียงบรรยาย ,Q2 yes ทำเอกสารต่อได้เลย”: เปิดเรื่องรอกดเล่น ภาพ default 5 วินาทีปรับต่อฉากได้ คลิปเล่นตามความยาวแล้วไปต่อ มีหยุด/ย้อน/ข้าม; ตัดเสียงบรรยายออกจาก Story แทนข้อเสนอก่อนหน้าที่ให้ optional (ไม่จัดเป็น Should อัตโนมัติ). ชื่อเรื่องบังคับ ปกจากสื่อแรกเปลี่ยนได้ เรื่องย่อ/วันที่เหตุการณ์ไม่บังคับ. ยังไม่ใช่คำตอบเรื่องเสียงเดิมในคลิป/เพลงพื้นหลัง/crop/trim/validation ก่อน publish.

### 2026-12-20 — ยืนยันหนึ่งสื่อต่อฉากและข้อความ/เสียงเป็นตัวเลือก

ผู้ใช้ตอบ “Q1 yes,Q2 yes ทำเอกสารต่อได้เลย” ต่อข้อเสนอเลือกหลายรูป/คลิปพร้อมกันแล้วฉากละหนึ่งรูปหรือหนึ่งคลิป (10+2 เป็น 12 ฉาก) จัดลำดับใหม่ได้ และข้อความ/เสียงบรรยายไม่บังคับ ทำเรื่องจากรูป/คลิปอย่างเดียวได้. ปิดความไม่ชัดของคำว่า “หลายรูป” รอบก่อน; ไม่ใช้คำตอบนี้ตัด caption/transcript/alt จาก baseline หรือยืนยันฉากข้อความล้วน/เสียงซ้อนวิดีโอ/ค่า duration โดยปริยาย.

### 2026-12-20 — ยืนยันให้คุยต่อและเน้นหลายรูป/วิดีโอ

ผู้ใช้ถามว่า Living Stories คือเรื่องเล่าหรือไม่และขอข้ามชั่วคราว แต่เปลี่ยนใจทันทีว่า “ไม่ข้ามๆๆ คุณถามต่อได้เลย” ก่อนมีการเปลี่ยนสถานะ/พักงาน จึงคง claimed และไม่มีการ defer/drop/MVP scope change.

ต่อมาผู้ใช้ตอบ “Q1 yes โฟกัสเป็นรูปหลายๆรูปและวิดีโอดีกว่า ,Q2 yes ทำเอกสารต่อได้เลย”. บันทึกให้ Story เน้นหลายภาพ/คลิป และ Q2 ยืนยันแก้ published ผ่านร่างแยกจน publish ใหม่. ยังไม่ freeze ว่ารูปต่อฉากต้องหนึ่งใบ เพราะคำตอบเน้นหลายรูป; ต้องคุยวิธีจัดรูปต่อ. เสียงเสริมไม่ถูกตัดออกโดยปริยาย และไม่เพิ่มสิทธิ์ role จากคำตอบนี้.
