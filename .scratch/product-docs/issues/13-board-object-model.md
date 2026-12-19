# 13 — โมเดลวัตถุบอร์ดและการแก้ไขบอร์ด

Type: grilling
Status: claimed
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

## Progress

- 2026-12-19 — Owner: Codex. ผู้ใช้สั่ง “ok continue” หลังปิด ticket 12; dependencies 07/09 resolved และ Git main สะอาดที่ 81eb2ef ก่อนเริ่ม. เริ่มเฉพาะ ticket 13 ไม่ claim realtime/API หรือเริ่ม implementation.
- รอบแรกปิดพื้นฐานสิทธิ์ก่อนชนิดวัตถุ: OQ-02 private allowlist ให้ดูเทียบสิทธิ์แก้ และ explicit deny เทียบ role grants; OQ-03 ค่าเริ่มต้นผู้ชมเมื่อ Group Editor สร้างบอร์ดจากกลุ่ม. ทุกข้อยังเป็นข้อเสนอ ไม่มีคำตอบแทนผู้ใช้.
- คำถามรอคำตอบ: (1) private allowlist ให้ดูอย่างเดียว แม้เป็น Editor ต้องมีสิทธิ์แก้ตาม scope และเจ้าของบอร์ดอนุญาตแก้เพิ่ม (เสนอใช่; Viewer ไม่ได้สิทธิ์แก้บอร์ดจาก allowlist); (2) explicit deny action ใน scope ที่ตรงกับบอร์ดชนะ grant จาก role อื่น เช่น ห้าม A แก้ในกลุ่ม X แม้มี Family Editor, ไม่ถือว่าการเป็น Group Viewer คือ deny และไม่ถอนสิทธิ์ดูจากการห้ามแก้ (เสนอใช่); (3) Group Editor สร้างจากกลุ่มให้ default ผู้ชมเป็นกลุ่มนั้น ตัวเลือกทั้ง Family ใช้ได้เฉพาะผู้มีสิทธิ์สร้างเนื้อหาระดับ Family, ไม่ขยายสิทธิ์จากการเปลี่ยนผู้ชม (เสนอใช่).
- ต่อจากคำตอบจึง sync authorization/visibility decisions แล้วไล่ชนิด object/transform/layers/reference/lifecycle และ UX. 10 simultaneous editors/งบศูนย์/online multiplayer และกฎโปรไฟล์ ADR-0016 เป็นข้อกำหนดที่ยืนยันแล้ว ไม่ถามซ้ำหรือเอากฎ profile-conflict ไปแทน board merge/undo.
- ไม่เลือก library/provider, ไม่ใช้ OpenCode draft เป็นข้อกำหนด และไม่รัน build/benchmark/application tests ในงานเตรียมคำถามนี้.

## Comments

บันทึกด้านล่างเป็นประวัติก่อน claim; สถานะปัจจุบันยึด metadata/Progress ด้านบน.

### 2026-12-18 — ข้อมูลผู้ใช้ก่อนเริ่มคุยรายละเอียด

ผู้ใช้ต้องการประสบการณ์บอร์ดแก้ร่วมกันคล้าย FigJam และกังวลข้อมูล/รูปภาพถูกแก้พร้อมกัน ช่วงสัปดาห์แรกคาดมีผู้ใช้พร้อมกันประมาณ 10 คน ส่วนใหญ่ดู; ข้อมูลเต็มและข้อที่ยังไม่ยืนยันอยู่ใน `## Comments` ของ [map](../map.md)

ยังต้องคุยชนิดเครื่องมือและ interaction ที่ต้องการจริง ไม่ถือว่าเลือกทุก feature ของ FigJam หรือสรุปกฎ lock/conflict/undo แล้ว การแก้ข้อมูล Member Profile/เปลี่ยนรูปต้องแยกกฎจากการย้ายวัตถุบนบอร์ด; realtime semantics อยู่ใน ticket ที่เกี่ยวข้อง สถานะ ticket นี้ยัง open ไม่ได้เริ่ม claim/resolve

คำตอบผู้ใช้เพิ่มเติม 2026-12-18: ต้องรองรับทั้ง 10 คนแก้บอร์ดเดียวกันพร้อมกันได้ เว็บให้ครอบครัวใช้ฟรีและไม่ใช้ library เสียเงิน; ยึดงบบริการตั้งต้น 0 บาท ตรวจ free-tier fit ก่อนเลือกสถาปัตยกรรม ดูรายละเอียดใน Comments ล่าสุดของ [map](../map.md) ยังไม่ resolve กฎ conflict/undo หรือเลือก provider
