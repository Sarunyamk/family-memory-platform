# 16 — โดเมนและ UX ของ Family Legacy

Type: grilling
Status: resolved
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

Resolved 2026-12-20 — **Disposition: removed by user / ตัดขอบเขต**.

**เปลี่ยนขอบเขต 2026-12-20:** ผู้ใช้สั่ง “Legacy ตัดออก ไม่ทำ”. ตัด Family Legacy/คลังความรู้ครอบครัว รวมสูตรอาหาร ประเพณี กิจกรรม/เกม และคำสอนในโมดูลนี้ออกจากผลิตภัณฑ์ ไม่เลื่อนไป phase ถัดไปหรือเก็บเป็น backlog อัตโนมัติ. Ticket 16 ปิดเพราะตัดขอบเขต ไม่ใช่พัฒนาหรือทดสอบเสร็จ. เอกสารเดิม/ADR-0023/LG เป็นประวัติที่ไม่ใช้สั่ง implementation; ไม่กระทบหมวดกิจกรรมใน Memories.

ใช้ [ADR-0025](../../../docs/adr/0025-remove-family-legacy-from-product-scope.md). ไม่รอคำตอบ recipe/ผู้ถ่ายทอดอีก ไม่เพิ่ม API/schema/UX/QA/phase release gates ของ Legacy. คงประวัติด้านล่างเพื่อ audit ไม่ใช่ implementation complete.


<!-- เติมเมื่อ resolved -->

## Progress

- ปิดตามคำสั่งตัดโมดูล 2026-12-20 ไม่ถามคำถาม Legacy ต่อ. อัปเดต requirements/roadmap/pre-code plan/roles/Glossary/map/STATUS และถอน API dependency. งาน Legacy เก่าใน Progress ด้านล่างเป็นประวัติที่ถูกแทนด้วย ADR-0025.

- กลับมาทำต่อ 2026-12-20, owner Codex หลัง 15 ปิดรอบปรับ Memories. ตรวจ dependency 07/09 resolved แล้ว ไม่มี decision ticket อื่น active. คงหมวด/สิทธิ์ Legacy จาก 5514394/ADR-0023; ไม่ย้ายหมวด/ธีม/Like ของ Memories มา Legacy เอง.
- Next: Q1 สูตรอาหารมีส่วนผสม/ขั้นตอนเพิ่มแถวได้แบบไม่บังคับ ปริมาณ/หน่วยข้อความอิสระ หรือเขียนสูตรในเนื้อหาปกติได้; Q2 ผู้ถ่ายทอดไม่บังคับเลือก Member ในผังแม้ไม่มีบัญชี แยกจากผู้บันทึก ไม่ให้สิทธิ์แก้หรือเปลี่ยนเจ้าของจากการระบุ. ยังต้องรอผู้ใช้ตอบทั้งสอง ไม่ตีความคำตอบ Memories เป็นคำตอบนี้.

- พัก 2026-12-20 ตามผู้ใช้กลับไปทบทวนเรื่องเล่าใน ticket 15 (claimed). เก็บคำตอบหมวด/สิทธิ์ Legacy จาก 5514394; Q1 recipe/Q2 ผู้ถ่ายทอดยังไม่ได้ตอบ ไม่ตีความคำตอบเรื่องเล่าเป็นคำตอบ Legacy. กลับมา claim เมื่อ 15 ปิดรอบปรับใหม่.

- Owner: Codex; 2026-12-20. รับหลัง 15 resolved ที่ 608971b ตรวจ frontier/dependencies 07/09 resolved แล้ว; ยัง Phase 0.2 ไม่เลือก library/provider หรือเริ่ม implementation.
- Family Legacy ในที่นี้คือคลังความรู้ครอบครัว เช่นสูตรอาหาร/กิจกรรม/ประเพณี/คำสอน เป็น Should ตาม baseline แต่เอกสารอยู่ใน destination ที่ต้องปิดก่อน coding. ไม่สร้างเกมออนไลน์เต็มระบบ/เชื่อม Recipe Book เดิมจากหมวดเนื้อหา.
- ยืนยันรอบแรกแล้ว: หมวดสูตรอาหาร/ประเพณี/กิจกรรม-เกม/คำสอน/อื่น ๆ มีชื่อ/เนื้อหา รูป/คลิปเสริม; ทุก active Family member รวม Viewer สร้าง ผู้สร้าง/Family Owner ที่ดูได้เท่านั้นแก้และจัดการ ไม่ bypass privacy/เพิ่มสิทธิ์กู้ ตาม ADR-0023. LG-01–04 ยัง Planned.
- รอรอบถัดไป: Q1 สูตรอาหารมีส่วนผสม/ขั้นตอนเพิ่มแถวได้แบบไม่บังคับ ปริมาณ/หน่วยเป็นข้อความอิสระ และเขียนเป็นเนื้อหาปกติได้; Q2 ผู้ถ่ายทอดไม่บังคับ เลือก Member ในผังแม้ไม่มี User แยกจากผู้สร้าง ไม่เพิ่มสิทธิ์แก้/เปลี่ยนเจ้าของ. ทั้งสองเป็นข้อเสนอ; ต่อไป metadata/lifecycle/search/สื่อ/Life Book/QA.
- เตรียม [legacy decision document](../../../docs/legacy.md); ถัดไป structured recipe/ผู้ถ่ายทอด/แท็ก/metadata/lifecycle/การค้นหา/สื่อ/ความเชื่อมโยง Life Book/แผนตรวจรับ. Caption/transcript/crop/duplicate/media limits ยังไม่ถูกตัดตาม Story อัตโนมัติ งาน API/media/QA ยังรับช่วง 19/23/21.

## Comments

### 2026-12-20 — ผู้ใช้ตัด Legacy ออกทั้งหมด

คำสั่งตรง “Legacy ตัดออก ไม่ทำ”. ยกเลิกโมดูลจาก scope ทั้ง Must/Should และแผนส่งมอบ ไม่เลื่อน phase หรือย้ายเป็น backlog. คำตอบหมวด/สิทธิ์/ข้อเสนอสูตรอาหารเดิมเก็บเป็นประวัติ; ไม่ต้องยืนยัน recipe/ผู้ถ่ายทอดต่อ. ดู ADR-0025.

### 2026-12-20 — ยืนยันหมวดและสิทธิ์

ผู้ใช้ตอบ “Q1 yes,Q2 yes ทำเอกสารต่อได้เลย”: สูตรอาหาร ประเพณี กิจกรรม/เกม คำสอน และอื่น ๆ มีชื่อ/เนื้อหา แนบรูป/คลิปได้; active Family members รวม Viewer สร้างได้ ผู้สร้าง/Family Owner ที่ดูได้เท่านั้นแก้และจัดการรูปแบบสิทธิ์เดียวกับ Story. ไม่ bypass privacy หรือเพิ่มสิทธิ์กู้ ไม่ถือว่ารับ flow/media exclusions ของ Story มาทั้งหมด. เก็บ ADR-0023/legacy และแผน LG-01–04 ซึ่งยังไม่รันระบบจริง.
