# Living Stories — สเปกเรื่องเล่าและแผนตรวจรับ

> **ทบทวนล่าสุด 2026-12-20:** [ticket 15](../.scratch/product-docs/issues/15-living-stories-model.md) เปิดใหม่ (claimed). เน้นรูป/วิดีโอ สมาชิกสร้างได้ ผู้ชมตาม Family/กลุ่มย่อยและกดถูกใจได้ ผู้สร้างแก้ได้. สิทธิ์ Family Owner ต้องยืนยันเพราะ “เหมือนบอร์ด” กับ “ผู้สร้างคนเดียว” ยังไม่ตรงกัน; ชื่อ “ความทรงจำ” และหน้าดูอัลบั้มเป็นข้อเสนอ. Story/ADR-0022/ST เดิมด้านล่างเป็นฐานประวัติในส่วนที่ทบทวน ไม่ใช่การอนุมัติ scope รุ่นใหม่ครบแล้ว.

สถานะ: ปิดโมเดล/พฤติกรรมใน [ticket 15](../.scratch/product-docs/issues/15-living-stories-model.md), Phase 0.2 ยังดำเนินต่อ. ใช้ร่วม [requirements](requirements.md), [permissions](permissions.md), ADR-0021/0022; API/schema/media/limits/device และหลักฐานจริงยังไม่ freeze ไม่ใช่ Phase 0 exit

## 1. ขอบเขตที่ยืนยัน

- เรื่องเล่าเน้นหลายรูปและวิดีโอ เลือกหลายชิ้นแล้วสร้างฉากละหนึ่งรูปหรือหนึ่งคลิป จัดลำดับใหม่ได้ เช่น 10 รูป + 2 คลิป = 12 ฉาก
- ข้อความประกอบแต่ละฉากเป็นตัวเลือก สร้างเรื่องจากภาพ/คลิปล้วนได้. ไม่มีฉากข้อความล้วนในโมเดลสื่อหลักที่ยืนยัน
- ใช้เสียงเดิมของคลิปและมีเปิด/ปิดเสียง; คลิปไม่มีเสียงไม่ถือว่าผิดพลาด. ไม่มี narration/อัดเสียง/เพลงพื้นหลัง/นำเข้าไฟล์เสียงเพิ่ม และไม่จัดเป็น Should เอง
- รูปแสดงครบกรอบ รักษาสัดส่วน ไม่ตัดขอบ; วิดีโอเต็มคลิป ไม่มี crop/trim Story รุ่นแรก ไม่แก้ original. กฎ crop วัตถุบน Board คงเดิม
- ไม่มีสำเนาทั้ง Story ตามคำย้ำผู้ใช้ ไม่ใส่ใน backlog เอง. สร้างเรื่องใหม่และ reuse สื่อที่มีสิทธิ์ได้ แต่ไม่เพิ่มสิทธิ์ Media ต้นทาง
- **ไม่มีซับหรือบทถอดเสียงของคลิป** ตามคำตอบล่าสุด ไม่ต้องกรอก/จัดทำ/ถอดเสียงเองหรืออัตโนมัติก่อน publish. ข้อความประกอบฉากเป็นคนละส่วนและยังเลือกใส่ได้; ไม่แก้ไฟล์วิดีโอต้นฉบับเพื่อเอาข้อความที่เป็นส่วนสื่อออก

การเลือกขอบเขตนี้แทน caption/transcript สำหรับ Story ที่เคยเป็น baseline. QA 21 ต้องปรับเกณฑ์และ trace ข้อยกเว้นอย่างตรงไปตรงมา ไม่สร้างเพิ่มจาก baseline หรืออ้างว่าผ่านเป้าด้าน caption/transcript เต็มแล้ว. Alt/labels/focus/keyboard/reduced motion/contrast/ขนาดตัวอักษรและ touch target ตามข้อกำหนดอื่นยังต้องออกแบบและตรวจ ไม่ถูกตัดทั้งหมด

## 2. Metadata และข้อมูลเชิงโดเมน

| ส่วน | ข้อมูล/กติกาที่ต้องรองรับ | งานที่ยังส่งต่อ |
| --- | --- | --- |
| Story | ชื่อบังคับ ปกจากตัวอย่างสื่อแรกเปลี่ยนได้ เรื่องย่อ/วันที่เหตุการณ์ไม่บังคับ; ผู้สร้างเครดิตคงเดิม ผู้ชมตาม visibility | min/max/ค่า default อื่น, cover fallback และ source permissions ใน 19/23/21 |
| Scene | Media หลักหนึ่งรูปหรือคลิป ลำดับ ข้อความไม่บังคับ; ระยะเวลาภาพเริ่ม 5 วินาทีปรับต่อฉากได้ คลิปใช้ความยาวเต็ม | duration metadata/codec/processing/ค่าขอบเขต/validation ใน 23/19/21 |
| Member tags | หลาย Member ระดับทั้งเรื่อง แตะเปิด Life Book ตามสิทธิ์; ไม่แยกฉาก/ไม่มีแท็กคำค้นอิสระ | ชื่อ/รูป/placeholder/restore references ใช้ตัวตน Member และ ADR-0007 ร่วม 23/19 |
| Working draft | งานที่แก้ได้และยังไม่เปลี่ยนฉบับผู้ชม; ร่างเก็บงานที่สื่อยังไม่พร้อมได้ | วิธี autosave/storage/revision/คำสั่งแก้ซ้อนใน 19 ไม่ใช้ local draft 24h ของ Board อัตโนมัติ |
| Published edition | ฉบับที่ผู้ชมเห็นตามสิทธิ์ ขณะมี draft กำลังแก้ยังเห็นฉบับเดิม | Atomic publish/edition references/revision retention ใน 19/20/23 |

Event Date ใช้ความละเอียดปี/เดือน/วันตามกฎเดิม แยกจากปีเกิด Member ไม่เดาวันที่เหตุการณ์จาก upload. แท็กไม่สร้าง Member ใหม่ ไม่แก้โปรไฟล์ ไม่เพิ่ม Group membership/allowlist/view/edit ให้ผู้ถูกแท็ก. Life Book แสดงได้เฉพาะฉบับ/สถานะ/สื่อที่ผู้ชมมีสิทธิ์ตาม 23/19

## 3. Player และความล้มเหลว

- เปิดเรื่องมารอผู้ชมกดเล่น ไม่เริ่มเรื่อง/เสียงเอง. ภาพเล่นตามระยะเวลาต่อฉาก คลิปจบแล้วไปฉากถัดไป มี play/pause/ย้อน/ข้าม และ seek/volume ตาม baseline; ตำแหน่ง/วิธีแสดง controls ให้ UX/QA ออกแบบ ไม่เลือก library ตอนนี้
- จบเรื่องให้หยุด มีเล่นซ้ำ/กลับ ไม่วนหรือเปิดเรื่องอื่นเอง. ใช้ fade เบา ๆ และตัดตรงเมื่อ reduced motion ไม่ทำ pan/zoom บังคับที่ตัดขอบสื่อ
- Preload ฉากถัดไปตาม baseline ไม่ใช่โหลดไฟล์ทุกฉากพร้อมกันโดยไม่มี resource budget; เทคนิค culling/cache/bandwidth/อุปกรณ์จริงส่ง Media/QA
- โหลดหรือเล่นไม่ได้ให้หยุดฉาก มีลองใหม่/ข้าม ไม่ข้ามเงียบ. ไม่ลบฉาก/ไฟล์จากเรื่องเพราะเครือข่ายผู้ชมล้มเหลว
- Poster/ข้อความ fallback ต้องยังมีสิทธิ์ดู; เมื่อไม่มีสิทธิ์/ถอน consent ให้ placeholder ที่ไม่เปิดข้อมูลต้องห้าม. Retry ไม่ข้ามสิทธิ์ และ readiness ก่อน publish ไม่ได้รับประกันว่าเครือข่ายตอนดูจะไม่ล้มเหลว

Codec/errors/retryable/processing และ URL ที่ออกแล้ว/การ revoke อยู่ใน 23/19/OQ-07. ยังไม่รับรองว่าเล่นได้ทุก browser หรือ immediate revocation จริงจากการเขียน flow นี้

## 4. สิทธิ์และการแก้ชน

ทุก active User ที่ยังเข้า Family ได้รวม Viewer สร้าง Story ตนได้. ผู้สร้างและ Family Owner ที่ดูเรื่องได้เท่านั้นแก้ metadata/ฉาก/ลำดับ/แท็ก และ publish/unpublish/archive/เปิดกลับ/ลบ ไม่ใช่ Editor/Group Owner/ผู้ถูกแท็กทั่วไป. ยังตรวจบัญชี/membership/role/ownership/visibility/capability/สถานะล่าสุด ไม่มี Family Owner private/groups bypass

| Action | ผู้สร้างเรื่อง | Family Owner ที่ดูเรื่องได้ | สมาชิก/Editor ที่ไม่เข้าเงื่อนไข |
| --- | --- | --- | --- |
| สร้าง Story ตน | ได้ในฐานะ active Family member | ได้ | ได้ในฐานะ active Family member รวม Viewer |
| แก้/ดู draft ตนหรือเรื่องที่จัดการได้ | ได้ตาม authorization/สถานะ | ได้ตาม authorization/สถานะ | ไม่ได้จาก Viewer/Editor/tag อย่างเดียว |
| Publish/unpublish/archive/เปิดกลับ/ลบ | ได้ตาม validation/สถานะ | ได้ตาม validation/สถานะ | ไม่ได้ |
| กู้ถังขยะ ≤30 วัน | ต้องมีสิทธิ์กู้แยก ไม่ได้จากผู้สร้างอย่างเดียว | ตาม ADR-0007 | Super Admin กู้ตามเดิม ไม่ใช่เพราะ Editor/tag |

Restore ไม่เพิ่ม private read ให้ผู้กู้; blind restore ของ private ยังต้องออกแบบใน OQ-09/API/ops. การสร้าง Story ไม่ให้แก้ Media Library/Member Profile/Legacy ทั้งหมด. ไม่ยก Board reservation/undo/local-draft policy มาใช้ Story โดยปริยาย

ถ้าผู้สร้างกับ Family Owner (หรือผู้มีสิทธิ์หลายหน้า) แก้ draft เดียวกันแล้วอีกคนบันทึกก่อน ผู้บันทึกทีหลังเห็นฉบับล่าสุดและคงงานที่กรอกไว้ทบทวนก่อน retry ไม่ silent overwrite/auto-merge. API 19 รับ version/precondition/จุด commit/publish ชน save/revoke/archive; การคงฉบับเดิมไม่ชะลอซ่อน/ถอนสิทธิ์หรือ consent ต้นทาง

## 5. เผยแพร่ คลัง ลบ และกู้

| เหตุการณ์/สถานะ | ผลที่ยืนยัน |
| --- | --- |
| บันทึกร่าง | ไม่เผยแพร่เอง เก็บงานสื่อที่ยังจัด/อัปโหลดไม่เสร็จได้ โดยไม่ข้ามสิทธิ์/ชื่อที่บังคับ |
| Publish | ต้องมีชื่อ อย่างน้อยหนึ่งฉาก ทุกสื่อพร้อมและผ่านสิทธิ์/consent ปัจจุบัน; ไม่มีเงื่อนไขซับ/บทถอดเสียง. ไม่ผ่านให้คงร่าง/ฉบับเดิม ไม่ publish บางส่วนเงียบ ๆ |
| แก้ published | แก้ผ่าน draft ผู้ชมเห็นฉบับเผยแพร่เดิมจนผู้มีสิทธิ์ publish ใหม่ |
| Archive | แยกจากรายการ Stories ปกติ ผู้ที่มีสิทธิ์ยังดู published จากคลัง แต่แก้เนื้อหาไม่ได้จนเปิดกลับ; draft-only ไม่เผยแพร่หรือให้ Viewer เห็นเอง |
| Unpublish | ซ่อนฉบับจากผู้ชมรวมหน้า Story ลิงก์เดิมตามสถานะปัจจุบัน คงเนื้อหา/ร่างให้ผู้มีสิทธิ์แก้และ publish ใหม่ ไม่ลบ original |
| Soft delete | ซ่อนจากช่องทางปกติ ไม่ลบสื่อที่ยังใช้อยู่ที่อื่น; retention/ผู้กู้ตาม ADR-0007 |
| Restore | กลับเป็นร่าง ไม่เผยแพร่เอง คงคลังเดิมถ้ามี ผู้มีสิทธิ์เปิดกลับ/ตรวจ/publish ใหม่; เก็บข้อมูล/ร่าง/ฉบับเดิมตาม retention ไม่ทิ้งข้อมูลหรือให้ผู้กู้ดู private เพิ่ม |
| Duplicate | ไม่มีฟีเจอร์ทำสำเนาทั้ง Story; reuse สื่อในเรื่องใหม่ตามสิทธิ์ได้ |

ตารางเป็นผลเชิงพฤติกรรม ไม่บังคับ enum/flags/schema. การรวม archived Story ใน Life Book/ตัวกรอง และ source access/consent/restore mapping ยังให้ 23/19 ออกแบบตามสิทธิ์เดิม

## 6. แผนตรวจรับ

ทุกแถว **Planned — ยังไม่รันกับระบบจริง**. ไม่ใช้ผล mock tests เป็น Story playback/device/accessibility evidence

| ID | เหตุการณ์และผลที่ยืนยัน | Trace |
| --- | --- | --- |
| ST-01 | เลือก 10 รูป/2 คลิปได้ 12 ฉาก สลับลำดับแล้ว preview/player ใช้ลำดับเดียวกัน | LS-01/02 |
| ST-02 | สร้างเรื่องจากรูป/คลิปล้วนได้ ข้อความไม่บังคับ และไม่มีเครื่องมือ narration เพิ่มตามขอบเขตล่าสุด | LS-01/02; คำตอบ ticket 15 |
| ST-03 | แก้/บันทึกร่างของ published แล้วผู้ชมยังเห็นฉบับเดิมจนผู้มีสิทธิ์ publish ใหม่ | ADR-0021 |
| ST-04 | เปิดเรื่องรอกดเล่น ภาพ default 5 วินาที/ค่าที่ปรับ คลิปเล่นจบแล้วไปต่อ และหยุด/ย้อน/ข้ามได้ | LS-03/04 |
| ST-05 | ชื่อเรื่องบังคับ เปลี่ยนปกได้ ไม่กรอกเรื่องย่อ/วันที่ได้ และไม่เดาวันที่เหตุการณ์จาก upload | LS-01/02 |
| ST-06 | การคงฉบับเผยแพร่ไม่เปิดเนื้อหาที่ถูกถอนสิทธิ์/consent; Viewer ทั่วไปที่ไม่มีฐานผู้สร้าง/สิทธิ์แก้ไม่เห็น draft ส่วนผู้สร้างเข้าร่างตนได้ตาม authorization ล่าสุด | LS-05–07; ADR-0007/0022 |
| ST-07 | คลิปมีเสียงใช้เสียงเดิมและเปิด/ปิดเสียงได้ คลิปเงียบไม่ถือว่าผิดพลาด; ไม่มีเพลง/ไฟล์เสียงเพิ่มหรือนำเข้า narration | LS-03/04; คำตอบ ticket 15 |
| ST-08 | รูปแนวตั้ง/นอน/สัดส่วนต่างกันยังเห็นครบโดยไม่ตัดขอบ/ยืดบิด คลิปใช้เต็มความยาว; ไม่มี crop/trim ของ Story และไม่แก้ต้นฉบับหรือการวางใน Board | LS-01–04; ขอบเขต Media |
| ST-09 | ร่างที่สื่อยังอัปโหลด/ไม่พร้อมเก็บงานต่อได้ แต่ publish ไม่ผ่านจนชื่อ/อย่างน้อยหนึ่งฉาก/ทุกสื่อพร้อมและมีสิทธิ์ครบ; ล้มเหลวแล้วร่าง/ฉบับเผยแพร่เดิมไม่หาย | Publish readiness; ADR-0021; contract 19/23 |
| ST-10 | สื่อโหลด/เล่นไม่ได้ตอนดูหยุดฉาก มี retry/skip ไม่ข้ามเงียบ; fallback เฉพาะข้อมูลที่ยังมีสิทธิ์ มิฉะนั้น placeholder ไม่เปิดข้อมูลที่ถูกถอน | LS-05–07; Media/API/QA |
| ST-11 | Archive แยกรายการปกติ ผู้ชมที่มีสิทธิ์ยังอ่านฉบับเผยแพร่จากคลัง แต่แก้เนื้อหาไม่ได้จนเปิดกลับ; draft-only ไม่เผยแพร่หรือให้ Viewer เห็นเอง | Story archive; role/scope |
| ST-12 | Unpublish ซ่อนฉบับจากผู้ชมและตรวจสถานะเมื่อเปิด Story ลิงก์เดิม แต่คงเนื้อหา/ร่างให้ผู้มีสิทธิ์แก้/เผยแพร่ใหม่ ไม่ลบ original | Story unpublish; ADR-0021/0007 |
| ST-13 | กู้เรื่องที่เคย published กลับเป็นร่าง ไม่ปรากฏแก่ผู้ชมเอง คงคลังเดิมถ้ามี และต้องผ่าน readiness/สิทธิ์ก่อน publish ใหม่; ผู้กู้ไม่รับสิทธิ์อ่าน private เพิ่มจาก restore | Story restore; ADR-0007/0021 |
| ST-14 | ไม่มีปุ่ม/flow ทำสำเนาทั้ง Story; สร้างเรื่องใหม่เลือกใช้ Media เดิมตามสิทธิ์ได้โดยไม่เพิ่มสิทธิ์ไฟล์/คัดลอกข้อมูล private อัตโนมัติ | ขอบเขต Story; Media/API |
| ST-15 | แท็กสมาชิกหลายคนที่ระดับเรื่อง เปิด Life Book ตามสิทธิ์ ไม่มีแท็กแยกฉาก/คำค้นอิสระ; tag ไม่ให้แก้ Story/โปรไฟล์หรือเข้าถึงเรื่องจำกัดผู้ชมเพิ่ม | Story tags; ADR-0022/Media |
| ST-16 | ผู้สร้าง/Family Owner ที่เข้าถึงได้แก้ร่าง ส่วน non-creator Editor ไม่ได้; บันทึกซ้อนแล้วรายหลังเห็นล่าสุด/คงงานทบทวนก่อน retry ไม่ทับเองหรือใช้ role สูงลัด precondition | ADR-0022; API/QA |
| ST-17 | Active Family Viewer สร้าง Story ตนและเข้าร่าง/จัดการตนได้; คนไม่อยู่ Family/Inactive/ไม่มีบัญชีสร้างไม่ได้ และไม่เปิดร่างคนอื่น | Story creation/identity grants; ADR-0022 |
| ST-18 | ผู้สร้าง/Family Owner ที่ดูได้เท่านั้นทำ publish/unpublish/archive/เปิดกลับ/ลบ; non-creator Editor/tag ไม่ได้ และ Family Owner ที่ดู private/groups ไม่ได้ยังแก้ไม่ได้; สิทธิ์กู้ถังขยะแยกไม่ให้ private read เพิ่ม | ADR-0022/0007; authorization API |
| ST-19 | จบเรื่องหยุด มีเล่นซ้ำ/กลับ ไม่วนหรือเล่นเรื่องอื่นเอง; fade เบาและตัดตรงเมื่อ reduced motion โดยไม่ใช้ pan/zoom ตัดขอบสื่อ | Player end/transition; คำตอบ ticket 15 |
| ST-20 | ไม่มี UI/field/เงื่อนไข publish สำหรับซับหรือบทถอดเสียง และไม่ถอดเสียงอัตโนมัติ; ข้อความประกอบฉากยังไม่บังคับตามเดิม ขอบเขตนี้ไม่ใช้เป็นหลักฐานผ่านเป้า caption/transcript เดิม | ขอบเขตล่าสุด; QA 21 |

## 7. งานส่งต่อและขอบเขตการปิด ticket

| ผู้รับช่วง | ผลที่ต้องปิดก่อน implementation |
| --- | --- |
| API 19 | Draft/published references/atomic publish/version/save conflict, actor/visibility/capability/revoke, lifecycle/restore/no-duplicate, error mapping และ validation/ค่า min-max |
| Media/Life Book 23 | Upload/reuse/consent/ผู้ชมสื่อต้นทาง/processing/poster/codec/duration/alt, member/reference fallbacks และการรวม Story ใน Life Book ตาม published/สิทธิ์ |
| Ops 20 | Revision/persistence/retention/backup/ข้อมูลค้าง/การ restore private โดยไม่เปิด body และ free-tier fit inputs |
| QA 21 | ST-01–20/device/browser/a11y/reduced motion/perf/multi-client save conflict/validation และขอบเขต caption/transcript ที่ user ตัดออก |

20 scenes เป็นเป้าชุดตรวจเดิม ไม่ใช่ hard cap หรือ unlimited upload ที่ผู้ใช้อนุมัติ; quota/ขนาด/ชนิด/จำนวนไฟล์และค่าระยะเวลาต้องปิดใน Media/API/QA. Library/provider/coding conventions ต้องคุยหลังเอกสารทั้งโครงการพร้อม ก่อน setup/implementation ตามคำสั่งผู้ใช้. การปิด ticket 15 คือโมเดล/พฤติกรรมและ handoff ไม่ใช่การปิด API/media/ops/QA หรือผ่าน Phase 0 gate
