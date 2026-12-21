# สรุปส่งต่อหลัง compact

อัปเดต 2026-12-21 — อ่าน [STATUS](../../docs/STATUS.md) และตรวจ Git/ticket สดก่อนทำต่อ

## จุดเริ่มต่อ

- Phase 0.2: ปิดคำถามเอกสาร ยังไม่เริ่ม implementation/setup/scaffold
- Active [23 Media/Life Book](issues/23-memory-media-life-book.md): claimed, owner Codex
- Tracker: resolved 18 / claimed 1 / open 4; รายละเอียดคำตอบอยู่ใน tickets/ADRs ไม่ใช้ประวัติแชตแทนข้อกำหนด
- ใช้ [requirements](../../docs/requirements.md), [สารบัญ](../../docs/README.md), [workflow](../../docs/agents/workflow.md) และ [คำถามเปิด](../../docs/open-questions.md)

## คำตอบล่าสุด — ไม่ถามซ้ำ

- รูปไฟล์หลักฉบับเว็บ: ขอบยาวไม่เกิน 2048px และไฟล์ไม่เกิน 2MB รักษาสัดส่วน ไม่ตัดขอบ/ขยายภาพเล็ก
- ไม่เก็บต้นฉบับความละเอียดเดิมซ้ำถาวร ไม่เปลี่ยนไฟล์ในเครื่องผู้ใช้ ดาวน์โหลดได้ฉบับเว็บที่เก็บตามสิทธิ์
- วิดีโอต่อคลิปไม่เกิน 100MB และ 10 นาที ต้องผ่านทั้งคู่รวมชนิดไฟล์ที่รองรับ ไม่ผ่านแจ้งเหตุให้ส่งไฟล์ที่ผ่าน ไม่แปลงวิดีโอใหญ่ให้อัตโนมัติ
- ดู [media](../../docs/media.md) และ [ADR-0032](../../docs/adr/0032-web-image-primary-and-video-admission.md)

## การรับภาพเข้า — ผู้ใช้ยืนยันแล้ว

1. ภาพที่เลือกจากเครื่องรับขนาดไม่เกิน 20MB ก่อนปรับเป็นฉบับเว็บไม่เกิน 2MB; เกินให้เลือกภาพเล็กลง
2. รุ่นแรกรับเฉพาะภาพนิ่ง ไม่รับภาพเคลื่อนไหวหรือไฟล์กล้อง RAW; แจ้งเหตุ ไม่ตัด frame เงียบ

## คำถามถัดไป — ยังไม่อนุมัติ

ยืนยันแล้ว: คลังแสดงเฉพาะไฟล์ที่มีสิทธิ์ปัจจุบัน และใช้ซ้ำโดยไม่ขยายผู้ชมต้นทาง ตาม [ADR-0033](../../docs/adr/0033-media-library-visibility-and-bounded-reuse.md).

Q1 เสนอให้ผู้เพิ่มไฟล์เป็นเจ้าของข้อมูลประกอบของไฟล์ เช่น ชื่อภาพ/วันที่/แท็ก และ Family Owner ที่มีสิทธิ์เห็นไฟล์นั้นช่วยแก้ได้; การใช้ไฟล์ไปแปะไม่ได้สิทธิ์แก้ข้อมูลต้นทาง. Q2 เสนอให้การเปลี่ยนรูปที่วางในบอร์ดหรือความทรงจำเปลี่ยนเฉพาะจุดนั้น ไม่แทนไฟล์เก่าทุกที่อัตโนมัติ. ทั้งสองยังรอผู้ใช้ยืนยัน; ไม่เพิ่มสิทธิ์เห็นเนื้อหา Capsule/กลุ่มจากบทบาท.

ยังไม่เลือก supported formats/output format/quality, decoded-size bounds, library/provider, ค่า GB รวม หรือพิสูจน์ความจุบริการฟรี คุย ownership/reuse/visibility/consent/Profile/Life Book ต่อใน ticket23

## ข้อกำหนดข้ามโมดูลที่ต้องรักษา

- [Quotas](../../docs/quotas.md): ต่อ User ต่อ Family เริ่ม 5 Boards / 5 Memories / 5 Capsules รวมแบบร่าง ทุก role ถูกนับ ผู้ดูแลปรับเพดานจำนวนรายคนได้อย่างชัดเจน ไม่เพิ่มพื้นที่ไฟล์จริง
- Memories และ Capsule: ไม่เกิน 20 รูป + 2 คลิปต่อรายการ; Board ไม่จำกัดจำนวนรูป/วัตถุ แต่ยังติดข้อจำกัดไฟล์ พื้นที่ สิทธิ์ และสมรรถนะ
- พื้นที่ไฟล์เป็นกองกลาง Family; Super Admin ปรับ GB ภายใต้งบรวม Family Owner ดู/จัดการการใช้และขอเพิ่มได้ แต่ปรับ GB เองไม่ได้เว้นมีบทบาท Super Admin ด้วย
- ลบทั้ง Board/Memories/Capsule เป็นการลบถาวรหลังยืนยัน ไม่มีถังขยะ/restore; ไฟล์ที่ยังมี references ไม่ลบทิ้ง และคืนพื้นที่ตาม cleanup จริง ดู [ADR-0031](../../docs/adr/0031-confirmed-permanent-container-deletion.md)
- Family Owner จัดการบอร์ดได้ทั้งหมด สมาชิกจัดการเฉพาะวัตถุตนเอง; Memories ผู้สร้างและ Family Owner ที่มีสิทธิ์เห็นแก้ได้
- Capsule มีข้อจำกัดเนื้อหาก่อนเวลา แม้ Super Admin/Family Owner ก็ไม่ได้สิทธิ์อ่านเนื้อหาจากบทบาทอย่างเดียว ดู [Capsule](../../docs/time-capsule.md)

## งานถัดไปและขอบเขต

- [17 On This Day](issues/17-on-this-day-line.md) open พักคำถามเรื่องวันที่และการแสดงหน้าแรก ยังไม่ได้รับคำตอบ อย่านำคำตอบ media ไปตอบแทน
- พัฒนา Tree → Board → Memories ก่อน แล้ว On This Day บนเว็บ/Time Capsule; LINE ภายหลัง Legacy ตัดออก ไม่ใช่ backlog
- หลัง ticket23 ต่อ 17, API19, Ops20, QA21 ตาม dependencies จริง
- ใช้ [Glossary](../../GLOSSARY.md) และ ADRs; baseline SRS/research/prototype ไม่ใช่ข้อกำหนดล่าสุดหรือหลักฐาน runtime ผ่าน
- ผู้ใช้ต้องการคุย library และแนวทางเขียนโค้ดแยกหลังเอกสารพร้อม ก่อนแม้แต่ setup/scaffold ห้ามข้ามขั้นหรือถามในรอบเอกสารนี้
- ผู้ใช้อนุญาต local commit: แจ้งงาน → ทำ/ตรวจ → รายงานก่อน commit → แจ้ง hash และงานถัดไป ไม่ push/PR/ซื้อบริการ

## การตรวจและบริบท

- MED-01–11 และ QT-01–26 เป็นแผนตรวจรับ ยังไม่ได้ทดสอบระบบจริง/processing/ความจุฟรี
- รอบนี้ตรวจ Markdown links, tracker/IDs และ diff เท่านั้น อ่าน Git สดเพื่อทราบ commit และ working tree
- ผู้ใช้ขอ compact จึงเก็บสรุปนี้และลิงก์จาก STATUS; ไม่มีเครื่องมือบังคับ compact แชตโดยตรงในเซสชันนี้
- OpenCode หยุดแล้ว ไม่ส่งงานต่อให้ OpenCode
