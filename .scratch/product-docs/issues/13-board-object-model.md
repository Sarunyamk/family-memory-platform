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

- Owner: Codex; 2026-12-19. Ticket ยัง claimed: คำตอบ UX/ownership บอร์ดส่วนแรกยืนยันแล้ว แต่ schema/ชนิดวัตถุ/lifecycle ยังไม่ครบ ไม่ resolve แทนผู้ใช้.
- ผู้ใช้สั่งแก้ **HTML prototype ปัจจุบัน** เพื่อทบทวนบอร์ดตามภาพ draw.io/FigJam; เป็นข้อยกเว้นงาน mock ใน Phase 0 ไม่อนุมัติ setup/implementation ระบบจริงหรือข้ามรอบคุย library/coding.
- ยืนยันแล้ว: พื้นที่รวมบอร์ดเลื่อน/ซูมได้ แผ่นบอร์ดมีขอบ มุมกว้างเห็นชื่อก่อน วัตถุต้องอยู่ภายใน; ทั้ง Family เห็นทุกบอร์ด ไม่มีบอร์ดกลุ่ม/private; สมาชิกทุกคนรวม Viewer สร้างบอร์ดและเพิ่มวัตถุได้.
- สิทธิ์: ผู้สร้างบอร์ดจัดการทุกวัตถุ ผู้ร่วมเพิ่มแก้/ย้าย/ย่อขยาย/หมุน/ล็อก/ลบเฉพาะของตน; ผู้สร้างบอร์ดและ Family Owner จัดตำแหน่ง/ขนาดแผ่นได้ ไม่ให้ Owner แก้วัตถุคนอื่นอัตโนมัติ. ดู [ADR-0017](../../../docs/adr/0017-family-board-space-and-object-ownership.md).
- Prototype ปรับ canvas/เครื่องมือ/สิทธิ์/ขอบวัตถุ/การบันทึก localStorage และ undo แยกผู้ใช้แล้ว; presence มีป้ายจำลอง ไม่ใช่ realtime. [ผลตรวจและวิธีลอง](../../../prototype/tests/README.md): 15 Node tests ผ่าน, syntax ผ่าน, Chrome visual smoke. ไม่อ้างว่า production/multi-client/device acceptance ผ่าน.
- 2026-12-19 — ผู้ใช้รับรีวิว prototype แล้ว ให้ทำเอกสารต่อ. ยืนยันตอนสร้างเลือกประเภทบอร์ดได้ default “ความทรงจำดีดี” ตัวอย่าง “วันดีดี”/“ไปเที่ยว”; ไม่ใช่เพียงแผ่นขาว ดีไซน์จริงคุยตอนพัฒนา. รวมข้อกำหนดและ checklist ใน [boards](../../../docs/boards.md); ไม่ปรับ prototype เพิ่มรอบนี้.
- ถัดไป: รอยืนยัน Q1 ประเภทเริ่มต้น 3 แบบข้างต้น เลือกหนึ่งและเปลี่ยนภายหลังโดยเก็บวัตถุ/ตำแหน่งเดิม; Q2 ชุดวัตถุรุ่นแรกเสนอรูป/ข้อความ/sticky/แท็กสมาชิก/เส้น/รูปทรงพื้นฐาน (สี่เหลี่ยม วงกลม ลูกศร), เสียง/วิดีโอ/การ์ด Story คุยรอบถัดไป ไม่ถือว่าตัดออกแล้ว. ทั้งสองยังเป็นข้อเสนอ รอคำตอบ; จากนั้นคุย fields/styles/layers/reference, lifecycle แผ่น, UX และ quota. เปลี่ยนชื่อ/ลบใน mock จำกัดผู้สร้างชั่วคราว ไม่ใช้เป็นคำตอบ policy.
- Actual realtime/conflict/undo/network/provider ส่ง ticket 14, authorization contract ส่ง 19, media reuse/consent ส่ง 23; ไม่ claim เพิ่ม ไม่เลือก library/provider. รอบ coding ยังต้องถามหลังเอกสารพร้อมตามคำสั่งเดิม.

## Comments

### 2026-12-19 — รับรีวิว prototype และเพิ่มประเภทบอร์ด

ผู้ใช้ขอให้ตอนสร้างเลือกประเภท เช่น “ความทรงจำดีดี”, “วันดีดี”, “ไปเที่ยว” โดย default คือ “ความทรงจำดีดี”; แผ่นไม่ใช่เพียงสี่เหลี่ยมขาว และให้ค่อย design ตอน code. ผู้ใช้ระบุว่า “ตอนนี้ prototype โอเคแล้ว ทำเรื่องเอกสาร หรือทำขั้นตอนต่อไปได้เลย”. จึงบันทึกข้อกำหนดและเดิน ticket ต่อ ไม่ใช้เป็นการอนุมัติ lifecycle ทุกปุ่มของ mock หรือเริ่ม setup ระบบจริง.

บันทึกด้านล่างเป็นประวัติก่อน claim; สถานะปัจจุบันยึด metadata/Progress ด้านบน.

### 2026-12-18 — ข้อมูลผู้ใช้ก่อนเริ่มคุยรายละเอียด

ผู้ใช้ต้องการประสบการณ์บอร์ดแก้ร่วมกันคล้าย FigJam และกังวลข้อมูล/รูปภาพถูกแก้พร้อมกัน ช่วงสัปดาห์แรกคาดมีผู้ใช้พร้อมกันประมาณ 10 คน ส่วนใหญ่ดู; ข้อมูลเต็มและข้อที่ยังไม่ยืนยันอยู่ใน `## Comments` ของ [map](../map.md)

ยังต้องคุยชนิดเครื่องมือและ interaction ที่ต้องการจริง ไม่ถือว่าเลือกทุก feature ของ FigJam หรือสรุปกฎ lock/conflict/undo แล้ว การแก้ข้อมูล Member Profile/เปลี่ยนรูปต้องแยกกฎจากการย้ายวัตถุบนบอร์ด; realtime semantics อยู่ใน ticket ที่เกี่ยวข้อง สถานะ ticket นี้ยัง open ไม่ได้เริ่ม claim/resolve

คำตอบผู้ใช้เพิ่มเติม 2026-12-18: ต้องรองรับทั้ง 10 คนแก้บอร์ดเดียวกันพร้อมกันได้ เว็บให้ครอบครัวใช้ฟรีและไม่ใช้ library เสียเงิน; ยึดงบบริการตั้งต้น 0 บาท ตรวจ free-tier fit ก่อนเลือกสถาปัตยกรรม ดูรายละเอียดใน Comments ล่าสุดของ [map](../map.md) ยังไม่ resolve กฎ conflict/undo หรือเลือก provider


### 2026-12-19 — คำตอบและการเปลี่ยนขอบเขตบอร์ด

ผู้ใช้ตอบ Q1/Q2/Q3 yes เรื่อง private allowlist/explicit deny/group-default ในรอบแรก ต่อมาอธิบายใหม่ชัดเจนว่า “บอร์ดจะมีเฉพาะบอร์ดของตระกุลใหญ่เท่านั้น ที่ทุกคนในตระกุลใหญ่ใช้งานได้” และขอแก้ prototype HTML เดิม. กรณี private/group Board จึงถูกแทนด้วย ADR-0017 ไม่ใช้คำตอบเก่าสร้างบอร์ดขัดกับขอบเขตล่าสุด. หลัก explicit deny เหนือ grant ยืนยัน แต่ scope/representation/contract ยังส่งต่อ ticket 19; private ของโมดูลอื่นไม่ถือว่าปิดแล้ว.

คำตอบล่าสุด: “ใช่ เฉพาะวัตถุของตัวเอง ผู้สร้างบอร์ดจัดการได้ทั้งหมด”; ตำแหน่ง/ขนาดแผ่นให้ “ผู้สร้างบอร์ดนั้น และ family owner”; สิทธิ์สร้างบอร์ดคือ “สมาชิกทุกคนสร้างบอร์ดใหม่ได้”. การแก้ภาพ/ข้อความในบอร์ดไม่เปลี่ยนเจ้าของ Profile/Media หรือสิทธิ์โมดูลอื่น.
