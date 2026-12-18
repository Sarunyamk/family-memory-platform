# 10 — ความยินยอม ความเป็นส่วนตัว การเก็บรักษา export และการลบ

Type: grilling
Status: resolved
Blocked by: 09
Created: 2026-12-17

## Question

กำหนดข้อกำหนดผลิตภัณฑ์ด้าน privacy/consent/retention/export/delete (HITL; เป็นข้อกำหนดผลิตภัณฑ์ ไม่ใช่คำแนะนำทางกฎหมาย และต้องให้ผู้เชี่ยวชาญตรวจก่อนเปิดใช้จริง):

- consent/notice: การอัปโหลดภาพหรือข้อมูลของบุคคลอื่น (รวมผู้เยาว์/ผู้เสียชีวิต), ภาพที่สร้างหรือตกแต่งด้วย AI ต้องติดป้าย/เก็บ metadata อย่างไร, การเพิกถอน consent, คำขอแก้ไข/ซ่อนภาพ/ข้อมูล, ช่องทางติดต่อผู้ดูแล
- สิทธิ์ของเจ้าของข้อมูล: ดู/แก้/ส่งออก/ลบข้อมูลของตน, การขอออกจาก Family, การปิดบัญชี, ผลต่อเนื้อหาที่ตนสร้าง/ถูก tag; สมาชิกที่ไม่มีบัญชีขอลบ/แก้ผ่านใคร
- การลบ Family/Member/Media/Memory/Board/Story/Legacy/Capsule: soft delete → purge timeline, สิ่งที่ยังถูกอ้างอิง, สิ่งที่ต้องเก็บใน backup/audit, การลบไฟล์ R2 และ derived files, capsule ที่ยังไม่เปิด
- retention: ระยะเก็บ soft-deleted, audit log, delivery log, คำเชิญ, ไฟล์ upload ที่ล้มเหลว, backup; นโยบายเมื่อไม่มีการใช้งาน/บัญชีไม่ยืนยัน
- export: ใครขอได้ (Owner? ทุก User?), รูปแบบ JSON + media manifest + ไฟล์ต้นฉบับ, ขอบเขต (ทั้ง Family หรือเฉพาะข้อมูลตน), ความถี่/ขนาด, ความปลอดภัยของไฟล์ export, วิธีส่งมอบ/ลิงก์หมดอายุ
- การจัดการกรณีข้อมูลรั่ว/เหตุขัดข้อง: แจ้งผู้ใช้, protect secret, บันทึก incident — ระดับผลิตภัณฑ์ที่ต้องระบุ
- ข้อตัดสินใจที่ต้องเป็น ADR/ข้อกำหนดในเอกสาร final

## Answer

ปิด ticket 10 แล้ว (2026-12-18) — ข้อสรุปหลัก (เป็นข้อกำหนดผลิตภัณฑ์ ไม่ใช่คำแนะนำทางกฎหมาย; ต้องให้ผู้เชี่ยวชาญตรวจก่อนเปิดใช้จริง):

- **Consent/notice (Q1 = yes):** ก่อนอัปโหลดภาพ/เสียง/วิดีโอ/เรื่องราวที่มีบุคคลอื่น (รวมผู้เยาว์/ผู้เสียชีวิต) ต้องยืนยันว่าได้รับอนุญาตหรือเป็นผู้ปกครอง/ทายาท; ระบบบันทึกหลักฐาน (ใคร เมื่อไร เนื้อหาใด) + แสดงข้อความแจ้ง; ถ้าขอถอน consent → ซ่อนเนื้อหาชั่วคราวจนตรวจสอบ; v1 ไม่ทำ consent flow รายบุคคลที่ block ทุกภาพ
- **AI image + metadata (Q2 = yes):** MVP ไม่มี AI generation/API; ตอนอัปโหลดภาพโปรไฟล์/การ์ดต้องระบุว่าสร้าง/ตกแต่งด้วย AI หรือไม่; ถ้าใช่แสดงป้าย “AI” + เก็บ metadata; ไม่มี auto-detection; แก้ป้ายได้ถ้าผิด + ปุ่มรายงาน; ลบ GPS/พิกัดจาก preview/thumbnail, original private
- **สิทธิ์เจ้าของข้อมูล + Member ไม่มีบัญชี + ช่องทางติดต่อ (Q3 = yes):** User ดู/แก้โปรไฟล์ตัวเอง, ขอ export/ลบ/ซ่อน/แก้ไขข้อมูลของตน; Member ไม่มี User ทำผ่าน Family Owner/Editor หรือช่องทางติดต่อ; ข้อขัดแย้งให้ Super Admin ตัดสิน; บันทึก + audit; ช่องทาง = ฟอร์มในแอป + อีเมลที่ประกาศ; เป้าหมายตอบกลับ 7 วันทำการ
- **ออกจาก Family/ปิดบัญชี (Q4 = yes):** เนื้อหาที่สร้างใน Family เป็นของ Family — ไม่ลบเนื้อหาอัตโนมัติ; export/ขอ deletion ก่อนออกได้; ข้อมูลส่วนตัวในโปรไฟล์ถูกลบ/ไม่แสดง; เนื้อหาที่ยังอยู่แสดง “อดีตสมาชิก” หรือไม่ระบุตัวตน; เนื้อหาที่ถูก tag ยังอยู่เว้นแต่ขอถอด/ซ่อน; Member ในผังยังอยู่เว้นแต่ขอ deletion
- **Soft delete → purge (Q5 = yes):** ซ่อนทันที; กู้คืนได้ 30 วันโดย Family Owner/Super Admin; หลัง 30 วัน purge DB + R2 (original/thumbnail/preview/derived) + search index + notification; เก็บ tombstone ใน audit; สื่อที่ยังถูกอ้างอิงไม่ถูกลบจนไม่มี reference; ลบ Member ซ่อนโปรไฟล์/relationships, เนื้อหายังอยู่, purge ลบโปรไฟล์/edge และแสดง “สมาชิกที่ถูกลบ”; Capsule ที่ยังไม่เปิดไม่ถูก purge ก่อนวันเปิด (ถ้า Family ถูกลบให้เก็บแยกจนถึงวันเปิดหรือผู้ส่งถอน — รายละเอียด ticket 18)
- **Retention (Q6 = yes):** soft-deleted 30 วัน; audit log 1 ปี; LINE delivery log 90 วัน; invitation 30 วันหลังหมดอายุ/ใช้; failed upload 24 ชม.; export file 7 วัน; backup 30 วัน (weekly ×4; RPO 7 วัน/RTO 24 ชม.); บัญชายังไม่ยืนยัน 7 วัน; บัญชีไม่ใช้งานไม่ลบเนื้อหาครอบครัวอัตโนมัติ
- **Export (Q7 = yes):** User ทุกคน export ข้อมูลตัวเอง (โปรไฟล์ + เนื้อหาที่สร้าง); Family Owner + Super Admin export ทั้ง Family กรองตาม visibility ของผู้ขอ (private คนอื่นไม่รวม); ZIP = JSON + media manifest + ไฟล์ต้นฉบับ; signed link 7 วัน; 1 active export ต่อผู้ใช้; audit ทุกครั้ง
- **Incident (Q8 = yes):** incident register (ใคร เมื่อไร ข้อมูลใด ผลกระทบ การแก้ไข); Super Admin ดูแล; แจ้ง Family Owner + ผู้ใช้ที่ได้รับผลกระทบภายใน 72 ชั่วโมงหลังทราบเหตุ (หรือเร็วที่สุด); revoke session/signed URL, rotate secret, จำกัดการเข้าถึง; ข้อกำหนดระดับผลิตภัณฑ์ ไม่ใช่คำแนะนำกฎหมาย

อ้างอิง: `GLOSSARY.md`, `docs/adr/0007-privacy-consent-retention-export-deletion.md`
