# คลังความรู้ครอบครัว (Family Legacy)

สถานะ: [ticket 16](../.scratch/product-docs/issues/16-family-legacy.md) claimed, owner Codex, Phase 0.2. ยังเป็นการปิดโมเดล/UX ไม่ใช่ spec/schema/API ที่ freeze หรือการเริ่ม implementation

## จุดประสงค์และฐานที่มี

เก็บสิ่งที่ถ่ายทอดในครอบครัว เช่น สูตรอาหาร วิธีทำกิจกรรม ประเพณี กติกา หรือคำสอน ให้อ่านและส่งต่อเป็นความรู้. เป็น Should ตามลำดับส่งมอบ แต่เอกสารต้องครอบคลุมตาม destination ปัจจุบัน

- Baseline มีประเภทเนื้อหา ชื่อ/รายละเอียด ผู้ถ่ายทอด สมาชิกเกี่ยวข้อง/สื่อ การค้นหาและ visibility/lifecycle; ต้องคุยรายละเอียดตาม ticket นี้ ไม่ถือว่าพฤติกรรม prototype ยืนยันแล้ว
- ใช้ Family-scoped Member, Event Date และ privacy/consent/reference/retention จาก requirements/ADRs. ผู้ถ่ายทอดความรู้แยกจาก User ที่สร้างรายการได้; ยังต้องยืนยัน field/สิทธิ์และ flow
- หมวดกิจกรรม/เกมเป็นเนื้อหาวิธีเล่น/กิจกรรม ไม่เพิ่มแพลตฟอร์มเกมหรือเชื่อม Recipe Book เก่าเอง
- กฎ Story/Board ที่เพิ่งปิดเป็นข้อมูลประกอบ การตัดซับ/เสียง/duplicate/crop หรือ ownership ของโมดูลนั้นไม่ย้ายมาที่ Legacy โดยไม่ได้รับคำตอบ

## คำถามรอบแรก — ยังเป็นข้อเสนอ

| เรื่อง | ข้อเสนอ | สิ่งที่ต้องคุยต่อ |
| --- | --- | --- |
| ประเภทเนื้อหา | สูตรอาหาร ประเพณี กิจกรรม/เกม คำสอน และอื่น ๆ แต่ละรายการมีชื่อ/เนื้อหา แนบรูปหรือคลิปได้ | ฟิลด์บังคับ/recipe structured/สื่อ/limits และชื่อหมวดจริง |
| สิทธิ์ | Active Family member รวม Viewer สร้างได้ ผู้สร้าง/Family Owner ที่ดูได้เป็นผู้แก้และจัดการตาม scope; ไม่ bypass private/groups และไม่เพิ่มสิทธิ์กู้ | Action mapping/lifecycle/visibility/allowlist/concurrency และกรณีผู้สร้างดูแลต่อไม่ได้ |

ทั้งสองยังรอคำตอบ ไม่เพิ่มสิทธิ์ Viewer หรือเปลี่ยนข้อจำกัดของ Editor ใน Legacy จากคำตอบ Story โดยปริยาย

## งานที่ต้องปิดต่อ

- สูตรอาหารมีส่วนผสม/ปริมาณ/หน่วย/ขั้นตอนแยกหรือใช้ข้อความ; ประเภทอื่นเป็นรูปแบบใดและเปลี่ยนประเภทได้หรือไม่
- ชื่อ รายละเอียด ผู้ถ่ายทอด แหล่งที่มา/Event Date สมาชิกเกี่ยวข้อง สื่อ/ปก: required/optional/ค่าเริ่มต้นและ reference lifecycle
- draft/published/archived, edit/publish/unpublish/delete/restore/duplicate, version/history/save conflict และตารางสิทธิ์
- Search/filter ภาษาไทย/หมวด/สมาชิก, pagination และชุดตรวจขนาดข้อมูลร่วม API/QA
- แสดงใน Life Book/Profile/ลิงก์ที่เกี่ยวข้องเมื่อผู้ชมเข้าถึงได้ ไม่ขยายสิทธิ์จาก tag หรือ copy ข้อมูลต้นทางเอง
- API/media/consent/access/retention/ops/QA/FR-AC mapping ใน 19/23/20/21 โดยยังไม่เลือกบริการ/library หรือตัดสินขอบเขตสื่อจาก research recommendation เพียงอย่างเดียว

สถานะและคำถามปัจจุบันอยู่ Progress ของ ticket. ก่อน setup/coding ยังต้องคุย library/coding conventions เมื่อเอกสารโครงการพร้อมตามคำสั่งผู้ใช้
