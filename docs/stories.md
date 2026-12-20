# Living Stories — เริ่มปิดโมเดลฉากและการเผยแพร่

สถานะ: [ticket 15](../.scratch/product-docs/issues/15-living-stories-model.md) claimed, owner Codex, Phase 0.2; ยังไม่ใช่ spec/schema/API ที่ freeze. ใช้ [requirements](requirements.md) เป็นจุดเริ่ม ข้อเสนอรอบนี้ยังรอคำตอบ

## ฐานที่มีอยู่และขอบเขต

- Living Stories เป็น Must feature แยกจาก Memory Boards. การตัดเสียง/วิดีโอ/การ์ด Story ออกจากบอร์ดรุ่นแรกไม่ใช่การตัดจาก Story
- Baseline LS-01–07 มี Story/Scene, draft/published/archived, ภาพ/วิดีโอ/ข้อความ/เสียง, ลำดับ/ระยะเวลา, Player พร้อม play/pause/ข้าม/ย้อน/seek/mute/volume, ไม่ autoplay เสียง, caption/transcript/fallback; รายละเอียดผลใช้งานยังต้องยืนยันตาม ticket นี้
- ใช้ scoped role/visibility เดิมตาม requirements และ ADR-0004/0005/0006/0007; Viewer เห็นเฉพาะ published ที่เข้าถึงได้. ข้อยกเว้นทุกคนร่วมเพิ่มและ Family Owner แก้ทุกวัตถุของบอร์ดไม่เพิ่มสิทธิ์ Story
- Media ใช้ consent/reference/access rules ของต้นทางร่วม ticket 23; ไม่ขยายสิทธิ์สื่อเพราะนำเข้า Story. Event Date แยกจากปีเกิด Member ตาม Glossary
- ทิศทางภาพแบบฟิล์ม/ธีมจาก baseline เป็น input สำหรับ UX ไม่ยืนยันทุกพฤติกรรมของ prototype หรือเลือก library/animation engine

## คำถามรอบแรก — ยังเป็นข้อเสนอ

| เรื่อง | ข้อเสนอ | ประเด็นที่จะคุยหลังคำตอบ |
| --- | --- | --- |
| โครงสร้างฉาก | หนึ่งฉากใช้รูปหรือวิดีโอหลักหนึ่งชิ้นพร้อมข้อความ และฉากรูปใส่เสียงบรรยายเพิ่มได้ | ข้อความล้วน, เสียงกับวิดีโอซ้อนกัน, caption/transcript, duration/transition และการแก้ media เดิม |
| แก้ฉบับที่เผยแพร่ | แก้เป็นร่างแยก ผู้ชมยังเห็นฉบับเผยแพร่เดิมจนผู้มีสิทธิ์กดเผยแพร่รอบใหม่ | ผู้ preview/ผู้ publish ตาม scope, แก้ visibility ระหว่างร่าง/เผยแพร่, validation และ archive/delete/restore |

ตารางนี้ไม่ใช่คำตอบที่ยืนยันแล้ว ไม่ถือว่าเพิ่มสิทธิ์สร้าง/แก้/เผยแพร่แก่ role ใดจากการเสนอ flow

ข้อเสนอให้คงฉบับเผยแพร่เดิมใช้กับการแก้เนื้อหาปกติ ไม่ใช่เหตุให้ชะลอการซ่อน/ถอดสิทธิ์/ถอน consent ของข้อมูลต้นทาง; การเข้าถึงยังตรวจสิทธิ์ปัจจุบันตามกฎเดิม และต้องออกแบบร่วม 23/19

## งานที่ต้องปิดต่อ

- Story metadata: ชื่อ ปก เรื่องย่อ Event Date tags/linked Members และ references ที่จำเป็น; บังคับ/optional/ค่าเริ่มต้น
- Scene content/ลำดับ/ระยะเวลา/สื่อเสียง/ข้อความ และกติกาเมื่อไฟล์พร้อมไม่ครบ/เล่นไม่ได้; ไม่แก้ต้นฉบับโดยการ trim/จัดฉาก
- Player บนมือถือ: เริ่ม/หยุด/ข้าม/ย้อน/seek/เสียง/จบเรื่อง, reduced motion, caption/transcript/alt และ keyboard/screen reader
- draft/published/archived, การแก้ซ้อน, duplicate/delete/restore และตาราง visibility/ownership/capabilities; ไม่ใช้กฎบอร์ดแทน
- เป้าเดิม 20 scenes เป็น input QA ไม่ใช่ hard cap ใหม่ที่ผู้ใช้ยืนยันแล้ว; ขนาดไฟล์/codec/limits/provider-fit ส่ง 23/21/20
- แผน FR/AC → scenarios → implementation/QA evidence ร่วม 19/21; ยังไม่รัน Story playback/device/accessibility tests รอบนี้

สถานะและคำถามปัจจุบันอยู่ Progress ของ ticket. เมื่อเอกสารทั้งโครงการพร้อมยังต้องกลับมาคุย library/coding กับผู้ใช้ก่อน setup/implementation ตามข้อตกลงเดิม
