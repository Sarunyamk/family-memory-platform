# 08 — ความหมายของความสัมพันธ์และเครือญาติ (kinship graph)

Type: grilling
Status: resolved
Blocked by: 07
Created: 2026-12-17

## Question

กำหนดกฎของกราฟความสัมพันธ์ให้ชัดก่อนทำ schema, validation และการคำนวณเครือญาติ (HITL):

- ชนิด edge: parent-child (มีทิศทาง) และ partner (คู่สมรส/คู่ชีวิต) — ต้องมี subtype/สถานะอะไร เช่น biological, adoptive, step, foster, married, partnered, former, unknown; รองรับหลายคู่สมรส/อดีตคู่สมรสอย่างไร; ห้ามบังคับเพศหรือคำเรียกพ่อ/แม่ตามเพศ
- parent ที่ไม่ทราบข้อมูล, parent เดียว, adoption, step-parent, อดีตคู่สมรส, ความสัมพันธ์ซ้ำ, self-link และ parent cycle — invariant และข้อความ error ที่ผู้ใช้ควรเห็น
- กฎการ derive: พี่น้อง (ร่วม parent อย่างน้อยหนึ่งคน), พี่น้องต่างพ่อ/ต่างแม่, ปู่ย่าตายาย, ลูก/หลาน, จำนวนลูก/หลาน/พี่น้อง; ความสัมพันธ์แบบ adopt/step นับเป็นลูก/หลานหรือแสดงแยก
- ความสัมพันธ์ข้ามรุ่น/ข้ามรุ่นหลายชั้น, การแต่งงานระหว่างญาติ (ถ้าเกิดในข้อมูลจริง), การมีคู่สมรสหลายคนและลูกจากหลายคู่ — แสดงในผังและคำนวณอย่างไร
- จำนวนรุ่นไม่จำกัดในโมเดลแต่ทดสอบถึง 10 รุ่น: ต้องมีข้อจำกัด/แนวทางป้องกันข้อมูลผิดปกติอย่างไร
- เมื่อลบ/ซ่อน Member หรือ Relationship: ผลต่อกราฟ, ประวัติ, สื่อ/เรื่องเล่าที่อ้างอิง
- **UX การเพิ่ม/แก้ไขความสัมพันธ์:** จุดเข้า (การ์ดในผัง / หน้าครอบครัวใน Life Book / หน้าจัดการสมาชิก), เลือกสมาชิกเดิมหรือสร้างใหม่, เลือกประเภท + subtype/สถานะ, กรณีเพิ่มลูกเมื่อมีคู่สมรสหลายคนต้องเลือก parent edges อย่างไร, ทางลัด “เพิ่มพี่น้อง” ที่ต้องสร้าง/ใช้ parent ร่วม, preview/confirm, ข้อความ error ภาษาไทย, undo/ยืนยันก่อนลบ, การจัดตำแหน่งใหม่หลังเพิ่ม, และการป้องกันการลากเส้นเชื่อมเป็นทางเดียว (ต้องมีปุ่ม/เมนูทางเลือก)
- คำศัพท์ที่ลง `GLOSSARY.md` และ invariants ที่ต้องมีใน DB constraints + service validation + tests

## Answer

ปิด ticket 08 แล้ว (2026-12-18) — **ยืนยันว่าใช่: คนที่มี parent ร่วมกันจะเป็นพี่น้องกันโดยอัตโนมัติ** เพราะระบบคำนวณจาก `parent` edge แบบเรียลไทม์ ไม่มีข้อมูล “พี่น้อง” แยกให้ต้องดูแล; ถ้าเพิ่ม/ลบ parent edge ป้ายพี่น้องและจำนวนพี่น้องจะอัปเดตเอง (ถ้ายังร่วม parent อีกคนอยู่ก็ยังเป็นพี่น้องกันต่อ)

ข้อสรุปหลัก:

- **เก็บจริง 2 ชนิด:** `Parent-Child Relationship` (มีทิศทาง parent → child; subtype `biological | adoptive | step | foster | unknown`; `roleLabel` ไม่บังคับ เช่น พ่อ/แม่/ป๊า/ม้า; ไม่บังคับเพศ) และ `Partner Relationship` (ไม่มีทิศทาง; หนึ่งคู่มีหนึ่ง edge; status `married | partnered | former`; `startYear`/`endYear` เป็นปี พ.ศ. หรือ `null`; มีคู่หลายคน/อดีตคู่หลายคนได้)
- **Step-parent:** ต้องเพิ่มเป็น parent edge subtype `step` เอง; การเพิ่มคู่สมรสใหม่ของพ่อแม่ไม่สร้าง step-parent edge อัตโนมัติ
- **Derive จากกราฟ:** พี่น้อง (ร่วม parent ≥ 1; ร่วม 2 = ร่วมพ่อแม่เดียวกัน, ร่วม 1 = ต่างพ่อ/ต่างแม่), ปู่ย่าตายาย (parent of parent), หลาน (child of child); นับรวมทุก subtype แบบ distinct Member และแสดง breakdown ตาม subtype
- **Invariants:** block self-link, duplicate edge, cross-family reference และ parent cycle; ไม่มี hard cap จำนวน parent edge; ถ้า biological เกิน 2 คนให้เตือน + confirm แต่ไม่ block; partner ระหว่างญาติทางเลือดทำได้พร้อมเตือน/confirm
- **ลบ/กู้คืน:** Relationship และ Member ใช้ soft delete + restore; ลบ Member ซ่อน edge ที่เกี่ยวข้องแต่ไม่ลบถาวร; ลบ parent edge แล้วคำนวณ generation ลูกหลานใหม่ยกเว้นคนที่ override; ลบ edge ไม่ลบ Member/สื่อ/เนื้อหา
- **ขอบเขตคำเรียก v1:** derive เฉพาะ พ่อแม่ / คู่สมรส / ลูก / พี่น้อง / ปู่ย่าตายาย / หลาน; ลุง/ป้า/น้า/อา/ลูกพี่ลูกน้องยังไม่ทำป้ายอัตโนมัติ (แสดงเป็นญาติผ่านเส้นทาง/กลุ่ม)
- **UX ที่ตกลงไว้:** เพิ่มจากคน (การ์ดในผัง / หน้าครอบครัวใน Life Book / หน้าจัดการสมาชิก), เลือกสมาชิกเดิมหรือสร้างใหม่, preview, error ภาษาไทย, เพิ่มพี่น้องเป็นทางลัดด้วย parent ร่วม, เพิ่มลูกเมื่อมีคู่สมรสหลายคนต้องเลือก parent set, ไม่มี drag-only

อ้างอิง: `GLOSSARY.md`, `docs/adr/0003-relationship-graph-derived-kinship.md`
