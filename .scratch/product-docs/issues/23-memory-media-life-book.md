# 23 — ความทรงจำ คลังสื่อ และการประกอบ Life Book

Type: grilling
Status: claimed
Blocked by: 04, 07, 09, 10
Created: 2026-12-18

## Question

ปิดช่องว่าง OQ-04/OQ-05 ใน open questions ให้ Memory/Media/Life Book มี domain model และ flow ที่นำไปออกแบบ schema/API ได้ (HITL; ใช้ผล research media เป็นข้อเท็จจริง ไม่เลือก library ในรอบนี้)

- Memory เป็นรายการที่ผู้ใช้สร้างเองได้หรือเกิดจาก Media/Board/Story; field บังคับ/optional, Event Date precision, tags, linked Members, สถานะและ lifecycle คืออะไร
- คลังสื่ออยู่ขอบเขต Family/เจ้าของอย่างไร ใคร upload/reuse/แก้ caption/alt/transcript/AI label/วันที่/tag/ถอด tag ได้; ไฟล์ซ้ำต้องเตือนหรือ deduplicate และ deduplicate ขอบเขตใด
- Life Book เป็นมุมมองรวม Profile/กราฟ/Memory/Board/Story อัตโนมัติ หรือมีบทและลำดับที่แก้เองได้; เรียงรายการไม่ทราบวันที่อย่างไร; ต้นทางแก้แล้วสะท้อนอย่างไร
- ตกลงตารางสิทธิ์ Media เมื่อถูกอ้างอิงจากเนื้อหาที่ผู้ชมกว้าง/แคบกว่า: block, placeholder หรือขอเปลี่ยนผู้ชมอย่างชัดเจน ห้ามขยายสิทธิ์เอง; portrait/card image ต้องสอดคล้องกับ Member Profile ที่เห็นทั้ง Family
- แยกการแก้ไฟล์ต้นฉบับ/เปลี่ยนรูปโปรไฟล์/แก้ caption ออกจากการย้ายหรือจัดวางรูปบน Board; หากสองคนแก้ source เดียวกันพร้อมกันจะป้องกันทับงาน/แสดง conflict อย่างไร
- เมื่อซ่อน/ถอน consent/soft delete/restore/purge ให้ references และ tag ในแต่ละโมดูลแสดงอย่างไร; shared media ไม่ถูก purge ขณะยังมี reference ตาม ADR-0007; export ไม่เปิดข้อมูลที่ไม่มีสิทธิ์
- Upload flow gallery/camera → consent → upload/processing → ready/error/retry; ขนาด/ชนิด/จำนวนไฟล์และ quota ที่ยอมรับภายใต้งบ 0 บาท จากผล research ไม่เลือกข้อจำกัดเอง
- หน้าจอและ acceptance ที่ขาดจาก prototype รวม Member editing, เพิ่มความทรงจำ, คลังสื่อ, tag/ถอด tag, รายงาน/ขอซ่อน และ fallback เมื่อไม่มีรูป
- ผลลัพธ์: entity/relations/invariants + visibility/reference matrix + UX flows + ตัวอย่าง edge cases + FR/AC mapping; อัปเดต Glossary/ADR เฉพาะเมื่อเกิดศัพท์/ข้อตัดสินใจที่ยืนยัน

## Answer

<!-- ยังไม่ resolved -->

## Progress

- ล่าสุด Q1/Q2 yes: ปรับโควตารายบุคคลเฉพาะจำนวน Board/Memories/Capsule แยกฟีเจอร์ เพดานสื่อ Memories20รูป+2คลิปคลิปละ10นาทีเหมือนกันทุกคนรวมผู้ดูแล ไม่เปลี่ยนจากการเพิ่มจำนวนรายการ. ลดโควตาต่ำกว่าที่มีแล้วไม่ลบของเดิม บล็อกสร้างเพิ่มจนยอดต่ำกว่าเพดานใหม่ ยังแสดงจำนวนใช้จริง/เพดาน. อัปเดต ADR-0030/quotas และ QT-01–09 Planned ยังไม่รันจริง.
- รอ Q1 คำขอเพิ่มต้องเลือกฟีเจอร์และจำนวนเพดานใหม่ที่ต้องการ เช่น5→10 เหตุผลไม่บังคับ มีคำขอรอพิจารณาได้หนึ่งรายการต่อ User/Family/ฟีเจอร์เพื่อไม่ส่งซ้ำ; Q2 ผู้ดูแลเลือกเพดานใหม่เองได้ (ไม่จำเป็นต้องเท่าที่ขอ) ใช้ต่อเนื่องจนถูกปรับอีกครั้ง ผู้ขอเห็นผลอนุมัติ/ปฏิเสธบนเว็บ ไม่เก็บเงินและไม่เป็นสิทธิ์ใช้ครั้งเดียว. ทั้งสองเป็นข้อเสนอ; ถัดไปคำขอซ้ำ/เปลี่ยนสิทธิ์/ผลพร้อมกัน และ bytes/พื้นที่รวม/Media-Lifebook.
- ขอบเขตoverride/ลดค่าใน Progressเก่าตอบแล้ว ไม่ถามซ้ำ; ยังclaimed Media/LifeBook/bytes/visibilityอื่นยังไม่ปิด.

- ล่าสุด Q1/Q2/Q3 yes พร้อมคำชี้แจง: ผู้ใช้ยืนยันต่อ User ต่อ Family รวมแบบร่าง/รายการคงอยู่, Memoriesผสม20รูป+2คลิปคลิปละ10นาที. FOดูแลโควตาทุกคนในFamilyใหญ่รวมกลุ่มย่อย. คำชี้แจงล่าสุดแทนถังขยะสำหรับBoard/Memories/Capsule: ยืนยันแล้วลบถาวร กู้ผ่านเว็บไม่ได้ คืนโควตาจำนวนเมื่อลบสำเร็จ ไม่ลบoriginalที่ใช้ที่อื่น. ตาม ADR-0031/quotas. Q3นับถังขยะถูกคำสั่งลบถาวรแทนเฉพาะสามโมดูลนี้; ไม่รอpurge30วัน แบบร่างยังนับ. QT-01–07 Planned ไม่ใช่runtime/free-tier fit.
- รอ Q1 ปรับโควตารายบุคคลเฉพาะจำนวน Board/Memories/Capsule แยกฟีเจอร์ก่อน เพดานสื่อ Memories20รูป+2คลิป/10นาทีเหมือนกันทุกคน; Q2 ลดโควตาต่ำกว่าที่มีแล้วไม่ลบของเดิม บล็อกสร้างเพิ่มจนยอดต่ำกว่าเพดานใหม่. ยังเป็นข้อเสนอ; ต่อไปวงจรคำขอ/ขนาดไฟล์/พื้นที่รวม/Media-Lifebookตามขอบเขต23.
- scope/ผสมสื่อ/นับDraftตอบแล้ว ไม่ถามซ้ำ. ยัง claimed โดยMedia/Life Book/bytes/visibility/requestsอื่นยังเปิด ไม่เริ่มcode.

- Owner: Codex; 2026-12-21 รับงาน quota/storage ตามผู้ใช้แทรก ตรวจ dependencies 04/07/09/10 resolved แล้ว พัก 17 กลับ open; มี decision ticket นี้ claimed เรื่องเดียว. ยัง Phase 0.2 ไม่เริ่ม implementation/เลือกบริการ.
- ข้อกำหนดใหม่: 5 Board/5 Memories/5 Capsule ต่อคน, Memories รูปไม่เกิน 20/วิดีโอไม่เกิน 2/ยาวไม่เกิน 10 นาที; ผู้ดูแลต้องเปลี่ยนโควตาก่อนสร้างเกินเช่นเดียวกัน สมาชิกขอเพิ่มและ FO/SA เพิ่มรายบุคคลได้ ตาม ADR-0030/quotas.
- รอ Q1 ต่อผู้ใช้ต่อ Family หรือทั้งบัญชี (เสนอแยก Family); Q2 สื่อผสม (เสนอ 20 รูป+2 คลิป คลิปละ10นาที); Q3 สถานะนับ (เสนอรวม draft/archive/trash จน purge). ยังเป็นข้อเสนอ ไม่สรุปว่า bytes/ความจุฟรีพอ.
- งานเดิม Media/Life Book/reuse/consent/visibility/reference/limits ยังเปิด ไม่ถือว่าตอบครบจากการตั้ง quota. QT-01–04 Planned ยังไม่รันจริง.

<!-- เติมเมื่อ resolved -->

## Comments

- 2026-12-20 — Family Legacy ตัดออกตามคำสั่งผู้ใช้/ADR-0025. ไม่ต้องรองรับ Legacy references/source publication/recipe/ผู้ถ่ายทอด/หน้าคลังความรู้ในโมเดล Media/Life Book หรือ QA. ไม่ตัด Media/Memory/Memories/Board และไม่ย้ายสูตรอาหารไปโมดูลอื่นเอง; ข้อความ Legacy ในประวัติไม่ใช่ scope ปัจจุบัน.

- 2026-12-20 — รับ 15 resolved: [stories](../../../docs/stories.md) หนึ่งรูป/คลิปต่อฉาก reuse source/full-frame/full-clip/เสียงเดิม ไม่ทำ narration/เพลง/ซับ-transcript/Story crop-trim. Caption/transcript ถูกตัดเฉพาะ Story ไม่ลบข้อกำหนด Media/Legacy ทุกโมดูล. รับ upload/processing/poster/codec/duration/consent/audience/reference/Member placeholder/Life Book filtering และ limits ก่อน freeze API; ห้าม tag/reuse/published edition เพิ่มสิทธิ์ต้นทางเอง. ไม่มีผล playback tests หรือเลือก provider จาก spec นี้.

- 2026-12-20 — Input 15 ยืนยัน active Family members รวม Viewer สร้าง Story ของตนได้และผู้สร้าง/Family Owner ที่ดูได้เป็นผู้จัดการ. ออกแบบ Media upload/reuse ในบริบท Story ที่มีสิทธิ์โดยไม่ให้ Viewer แก้ Media Library ทั้งหมดหรือข้ามสิทธิ์ original; private/groups ของ Story และสื่อต้นทางยังตรวจแยก ไม่มี Owner bypass. Tag ไม่ให้ผู้ถูกแท็กเห็น/แก้เรื่องเพิ่ม และ Life Book รวมได้เฉพาะฉบับ/สถานะที่ผู้ชมเข้าถึง.

- 2026-12-20 — Input 15 ยืนยัน archive ให้ดู published จากคลังตามสิทธิ์ แต่ unpublish ซ่อนฉบับจากผู้ชมโดยคงร่าง/ข้อมูล/Media. การรวม Story ใน Life Book ต้องตรวจสถานะเผยแพร่/สิทธิ์ปัจจุบัน ไม่ดึงร่างหรือเรื่องถอนเผยแพร่กลับมาเพียงเพราะมี tag/reference. วิธีแสดง/กรอง archived ใน Life Book ยังต้องออกแบบใน 23; restore-as-draft ยังเป็นคำถามไม่ใช่ผลตัดสินแล้ว.

- 2026-12-20 — Input 15 ยืนยันเสียงเดิมวิดีโอ/เปิดปิดเสียง ไม่มีเพลง/นำเข้าเสียงเพิ่ม และภาพเต็มกรอบ/คลิปเต็ม ไม่มี crop/trim Story รุ่นแรก. รับ duration metadata/poster/processing/reference ที่ไม่แก้ original; ไม่ตัด crop ของ Board หรือ audio ของโมดูลอื่น. Publish readiness/fallback/consent validation ยังอยู่คำถามถัดไปของ 15 และ contract 19/QA 21 ยังต้องพิสูจน์.

- 2026-12-20 — Input 15 ล่าสุด: Story ตัดเสียงบรรยายเพิ่มออก แทน optional narration รอบก่อน; ไม่ออกแบบ narration upload/record/mix จาก baseline ให้ Story โดยอัตโนมัติ. เสียงเดิมของวิดีโอ/เพลง/crop/trim ยังรอคำตอบ ไม่ลบความสามารถ audio ของโมดูลอื่น. Playback ภาพ default 5 วินาทีปรับได้และ metadata ชื่อ/ปก/เรื่องย่อ/วันที่ยืนยันแล้ว ดู [stories](../../../docs/stories.md); MIME/codec/limits/processing และ caption/transcript/fallback ยังประสาน 15/19/21.

- 2026-12-20 — Input 15 ยัง claimed: Story เน้นรูปหลายรูปและวิดีโอ และ published edition คงเดิมระหว่างแก้ร่างตาม ADR-0021. รับพิจารณา Media references/consent/unavailable/processing ระหว่าง draft เทียบ published; ไม่ copy สื่อต้นฉบับหรือขยายผู้ชมอัตโนมัติเพียงเพื่อสร้างฉบับเผยแพร่. จำนวนสื่อต่อฉาก/เสียงและ lifecycle ยังอยู่ใน 15 ไม่ถือว่าถูกตอบครบจากคำว่า “หลายรูป”.

- 2026-12-19 — ปิด input ticket 13: Q1 แท็กอิงชื่อเล่น/รูปปัจจุบัน เปิด Life Book และ Member ถูกลบใช้ placeholder ยืนยันแล้ว. Q2 user yes มาพร้อม “รูปหมายถึง profile หรอ รูป profile เห็นทุกคนอยู่แล้ว”; อธิบายกลับว่าถามรูปแปะบอร์ด ไม่ใช่ profile. รับช่วงยืนยัน media reference matrix ด้วยตัวอย่างรูปเที่ยวที่ private/groups เทียบ Board ทั้ง Family ก่อน freeze; ไม่ใช้คำตอบนี้เปลี่ยนสิทธิ์ original/profile media ทั้งระบบโดยปริยาย. ยังไม่ claim/resolve ticket 23.

- 2026-12-19 — รับ input ความคืบหน้า ticket 13: [boards](../../../docs/boards.md)/[MBT-14/23/28](../../../docs/board-acceptance.md) ยืนยัน crop เฉพาะการวาง เก็บ original และไม่กระทบ reuse ที่อื่น; Board เห็นทั้ง Family. ต้องปิดต้นทาง Media ที่ private/groups เทียบ Board, consent/references/restore/tag fallback และ upload/gallery/camera/quotas โดยไม่ขยายสิทธิ์เอง. แท็กเปิด Life Book ตามสิทธิ์ PP-01; ค่าแสดงปัจจุบัน/เมื่อถูกลบเป็นคำถามท้าย ticket 13 ยังไม่ใช่คำตอบแทนโมดูลนี้. ไม่ claim/resolve หรือเลือกบริการจากงานส่งต่อนี้.

- 2026-12-19 — รับ input จาก ticket 12: [tree-layout](../../../docs/tree-layout.md) / ADR-0014–0016 ยืนยันสิทธิ์โปรไฟล์กับ portrait/card references และ PDF ผังสำหรับสมาชิก Family รวม Viewer. รับช่วง consent/reuse/visibility/reference lifecycle ของรูปที่ใช้ ไม่ขยายสิทธิ์ PDF เป็น ZIP/สื่อต้นฉบับหรือ private ของโมดูลอื่น และไม่เปลี่ยนสิทธิ์บท Life Book จากการเป็นผู้ช่วยโปรไฟล์.

### 2026-12-18 — ที่มา

แตกจากช่องว่างที่ระบุใน [แผนก่อน coding](../pre-code-plan.md) และ [open questions](../../../docs/open-questions.md) เพื่อไม่ให้ API/schema handoff ผ่านโดย Memory/Media/Life Book ยังไม่มีกฎครบ; ยังไม่ได้ claim หรือคุยตัดสินใจแทนผู้ใช้

### 2026-12-21 — ขอเพดานสร้างและสิทธิ์ขอเพิ่มรายบุคคล

ผู้ใช้ต้องการคนละ 5 บอร์ด/5 ความทรงจำ/5 Capsule; ความทรงจำรูป20 หรือวิดีโอ2 ความยาว10นาที และมีปุ่มขอเพิ่มให้ FO/SA ปรับรายบุคคล รวมผู้ดูแลปรับตนเองได้หลังชนเพดาน ไม่ bypass อัตโนมัติ. บันทึก ADR-0030/quotas พร้อมคำถาม scope/ผสมสื่อ/นับถังขยะที่ยังไม่ยืนยัน. ขอบเขตไฟล์เป็น bytes/รวม storage ยังต้องปิด ไม่รับรอง free-tier fit.

### 2026-12-21 — ยืนยันหน่วยนับ สื่อผสม และลบถาวรหลังยืนยัน

ผู้ใช้ตอบ Q1/Q2/Q3 yes และชี้แจง Family Owner คือตระกูลใหญ่, แบบร่างนับด้วย และหลังยืนยันลบ Board/Memories/Capsule ให้ลบเลยกู้ไม่ได้แทนถังขยะ30วัน. ผู้ใช้ยืนยันต่อ User ต่อ Family รวมแบบร่าง/รายการคงอยู่, Memoriesผสม20รูป+2คลิปคลิปละ10นาที. FOดูแลโควตาทุกคนในFamilyใหญ่รวมกลุ่มย่อย. คำชี้แจงล่าสุดแทนถังขยะสำหรับBoard/Memories/Capsule: ยืนยันแล้วลบถาวร กู้ผ่านเว็บไม่ได้ คืนโควตาจำนวนเมื่อลบสำเร็จ ไม่ลบoriginalที่ใช้ที่อื่น.

ไม่มีการลบข้อมูลจริงรอบนี้ แก้เอกสาร/แผนตรวจรับและข้อแทนที่เท่านั้น. รอ Q1 ปรับโควตารายบุคคลเฉพาะจำนวน Board/Memories/Capsule แยกฟีเจอร์ก่อน เพดานสื่อ Memories20รูป+2คลิป/10นาทีเหมือนกันทุกคน; Q2 ลดโควตาต่ำกว่าที่มีแล้วไม่ลบของเดิม บล็อกสร้างเพิ่มจนยอดต่ำกว่าเพดานใหม่. ยังเป็นข้อเสนอ; ต่อไปวงจรคำขอ/ขนาดไฟล์/พื้นที่รวม/Media-Lifebookตามขอบเขต23.

### 2026-12-21 — ยืนยันปรับเฉพาะจำนวนและลดเพดานไม่ลบของเดิม

ผู้ใช้ตอบ “Q1 yes,Q2 yes ทำเอกสารต่อได้เลย”. ปรับโควตารายบุคคลเฉพาะจำนวน Board/Memories/Capsule แยกฟีเจอร์ เพดานสื่อ Memories20รูป+2คลิปคลิปละ10นาทีเหมือนกันทุกคนรวมผู้ดูแล ไม่เปลี่ยนจากการเพิ่มจำนวนรายการ. ลดโควตาต่ำกว่าที่มีแล้วไม่ลบของเดิม บล็อกสร้างเพิ่มจนยอดต่ำกว่าเพดานใหม่ ยังแสดงจำนวนใช้จริง/เพดาน.

รอ Q1 คำขอเพิ่มต้องเลือกฟีเจอร์และจำนวนเพดานใหม่ที่ต้องการ เช่น5→10 เหตุผลไม่บังคับ มีคำขอรอพิจารณาได้หนึ่งรายการต่อ User/Family/ฟีเจอร์เพื่อไม่ส่งซ้ำ; Q2 ผู้ดูแลเลือกเพดานใหม่เองได้ (ไม่จำเป็นต้องเท่าที่ขอ) ใช้ต่อเนื่องจนถูกปรับอีกครั้ง ผู้ขอเห็นผลอนุมัติ/ปฏิเสธบนเว็บ ไม่เก็บเงินและไม่เป็นสิทธิ์ใช้ครั้งเดียว. ทั้งสองเป็นข้อเสนอ; ถัดไปคำขอซ้ำ/เปลี่ยนสิทธิ์/ผลพร้อมกัน และ bytes/พื้นที่รวม/Media-Lifebook.
