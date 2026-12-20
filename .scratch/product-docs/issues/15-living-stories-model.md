# 15 — โมเดลฉาก Living Stories และกฎการเล่น

Type: grilling
Status: resolved
Blocked by: 04, 07, 09
Created: 2026-12-17

## Question

กำหนดโมเดล Story/Scene และพฤติกรรม Player ให้ implement-ready (HITL; ใช้ผล research 04):

- Story: metadata (ชื่อ, ปก, เรื่องย่อ, วันที่เหตุการณ์/ปี, tags, linked members/boards/media), สถานะ draft/published/archived, visibility, ผู้สร้าง/แก้ไข, การ duplicate/delete; ใคร preview/publish/archive ได้
- Scene: ชนิดสื่อ (ภาพ/วิดีโอ/เสียงบรรยาย/ข้อความ), ลำดับ, ระยะเวลา, transition (fade, pan/zoom), caption/transcript, poster; scene ที่ไม่มีสื่อหรือข้อความยาว; limit 20 scenes และ scale
- เวลา/สื่อ: duration ต้องสอดคล้อง metadata อย่างไร, เสียงยาวกว่า scene ให้เลือกขยายหรือ trim โดยไม่ทำลายต้นฉบับ, ไฟล์ video ไม่มีเสียง/มีเสียง, เสียงบรรยายซ้อนเสียงในวิดีโอได้หรือไม่, volume control
- Player แนวฟิล์ม 35mm: เปิดมาเล่นอัตโนมัติหรือรอผู้ใช้ (ห้าม autoplay audio), ปุ่มเล่น/หยุด/ข้าม/ย้อน/seek/เปิดปิดเสียง/ปรับระดับเสียง, จบเรื่องแล้วทำอะไร, preload เฉพาะฉากถัดไป, fallback เป็นภาพ/ข้อความเมื่อสื่อเล่นไม่ได้, codec ที่รองรับ, mobile Safari/Chrome
- Accessibility/UX: caption/transcript แก้ได้และแสดงตลอด, keyboard, screen reader, reduced motion, ข้อความไทย ≥16px, touch targets, สถานะ loading/error/retry
- ความเชื่อมโยง: link จาก Profile/Board ไป Story, การนับ/แสดง Story ใน Life Book, สิทธิ์ Viewer เห็นเฉพาะ published
- ข้อตัดสินใจที่ต้องเป็น ADR/schema และ test scenarios

## Answer

Resolved 2026-12-20 — ปิดโมเดล/พฤติกรรม Story และขอบเขตตามคำตอบผู้ใช้ รวมจบเรื่อง/transition และตัดซับ/บทถอดเสียงออก. ไม่ใช่ API/media/QA freeze หรือผ่าน Phase 0 gate.

- [สเปก Stories](../../../docs/stories.md), Glossary และ ADR-0021/0022 รวมหนึ่งรูป/คลิปต่อฉาก metadata/ลำดับ/5 วินาที/เสียงเดิม/เต็มกรอบเต็มคลิป ร่างแยก published/readiness/failure/tags/conflict/lifecycle/restore/no-duplicate/สิทธิ์สร้างและจัดการ.
- ผู้ใช้ Q1 yes เรื่องจบแล้วหยุด เล่นซ้ำ/กลับ fade เบา/reduced motion; Q2 “ไม่ต้องทำคำบรรยาย” ตัดซับ/บทถอดเสียงของคลิปจากขอบเขต ไม่ใช่ตัดข้อความประกอบฉากที่ optional. Publish ไม่บังคับ transcript/speech flag. ไม่เพิ่มเป็น Should และไม่อ้างว่า caption/transcript baseline หรือ accessibility target เดิมครบแล้ว.
- [ST-01–20](../../../docs/stories.md) เป็นแผน ยังไม่รัน Story/device/a11y tests หรือใช้ mock tests แทน. QA 21 ต้อง trace ข้อยกเว้น caption/transcript และตรวจส่วน a11y ที่เหลือ; ไม่ประกาศผ่านมาตรฐานเต็ม.
- API 19 รับ draft/published/atomic publish/version/save conflict/authorization/lifecycle/restore/error/validation; Media 23 รับ upload/reuse/consent/audience/poster/codec/duration/reference/Life Book; Ops 20 รับ retention/persistence/recovery/private restore/free-tier inputs; QA 21 รับ device/limits/a11y/perf/evidence. ค่าขอบเขต/limits และ schema/routes ยังต้องปิดในงานปลายทาง ไม่เดา 20 scenes เป็น hard cap.
- ไม่เลือก provider/library/coding conventions ไม่เริ่ม implementation หรือเปลี่ยน Legacy/โมดูลอื่นจากกฎ Story. รอบคุย library/coding ยังต้องทำหลังเอกสารทั้งโครงการพร้อมตามคำสั่งผู้ใช้.

## Progress

สถานะล่าสุด resolved; Answer/stories/ADRs เป็นหลัก. ข้อเสนอและข้อความรอคำตอบด้านล่างเป็นประวัติการคุย ไม่ใช่ให้ถามซ้ำหรือเพิ่มฟีเจอร์ที่ผู้ใช้ตัดออก. ถัดไปตรวจ frontier แล้วเลือกงานพร้อมลำดับถัดไป ไม่เริ่ม code.

- Owner: Codex; 2026-12-20. เริ่มหลัง ticket 14 resolved ที่ 1ee48aa; ตรวจ frontier/dependencies 04/07/09 resolved แล้ว. ยัง Phase 0.2 ไม่เลือก library/provider หรือเริ่ม implementation.
- แหล่งปัจจุบัน: requirements LS-01–07, ADR-0004/0005/0006/0007 และผล research media 04 เป็น inputs; ไม่ใช้ข้อเสนอ research/prototype เป็นคำตอบผู้ใช้. บอร์ดไม่มีเสียง/วิดีโอ/การ์ด Story ไม่ได้ตัด feature ของ Story และ ADR-0018 ให้ Family Owner ทุกวัตถุเฉพาะบอร์ด ไม่ขยายมาที่ Story อัตโนมัติ.
- ยืนยันรอบแรกแล้ว: Story เน้นหลายรูป/วิดีโอ; แก้ published เป็น working draft ผู้ชมเห็นฉบับเดิมจน publish ใหม่ ตาม [ADR-0021](../../../docs/adr/0021-story-published-edition-and-working-draft.md). ไม่ตีความ many photos ว่าต้องหนึ่งใบต่อฉากโดยอัตโนมัติ.
- ยืนยันรอบสองแล้ว: bulk เลือกรูป/คลิปได้ ฉากละหนึ่งรูปหรือหนึ่งคลิป จัดลำดับใหม่ได้ ข้อความ/เสียงเสริมไม่บังคับและสร้างจากสื่อล้วนได้; Scene อยู่ใน Glossary แล้ว. Caption/transcript/alt baseline ยังต้องออกแบบ ไม่ถูกยกเลิก.
- ยืนยันรอบสามแล้ว: เปิดเรื่องรอกดเล่น ภาพเริ่ม 5 วินาทีปรับต่อฉาก คลิปจบไปต่อ มีหยุด/ย้อน/ข้าม; ตัด narration ออกจาก Story ไม่จัด Should อัตโนมัติ. ชื่อเรื่องบังคับ ปกจากสื่อแรกเปลี่ยนได้ เรื่องย่อ/วันที่ไม่บังคับ. แผน ST-01–06 ยังไม่รันจริง.
- ยืนยันรอบสี่แล้ว: เสียงเดิมคลิปเปิด/ปิดได้ ไม่มีเพลงหรือเพิ่มไฟล์เสียง; รูปครบกรอบ/คลิปเต็ม ไม่มี crop/trim Story รุ่นแรก ไม่เปลี่ยน Board crop. ขยายแผน ST-01–08 ซึ่งยังไม่รันจริง.
- ยืนยันรอบห้าแล้ว: publish ต้องมีชื่อ/อย่างน้อยหนึ่งฉาก/สื่อทุกฉากพร้อมตามสิทธิ์ ร่างเก็บงานไม่เสร็จได้; runtime media failure หยุดฉาก retry/skip ไม่ข้ามเงียบ fallback ตามสิทธิ์. เพิ่ม ST-09/10 ยังไม่รันระบบจริง.
- ยืนยันรอบหกแล้ว: archive แยกรายการปกติแต่ผู้มีสิทธิ์ดู published ในคลังได้/แก้เนื้อหาไม่ได้จนเปิดกลับ; unpublish ซ่อนจากผู้ชมเก็บข้อมูล/ร่างไม่ลบ original. เพิ่มตารางสถานะและ ST-11/12 ซึ่งยังไม่รันระบบจริง.
- ยืนยันรอบเจ็ดแล้ว: restore Story เป็นร่าง/ไม่เผยแพร่เอง/คงคลังเดิม โดยสิทธิ์/30 วันเดิม; ไม่มีสำเนาทั้ง Story ไม่จัด Should เพิ่มเอง. แผน ST-01–14 ยังไม่รันจริง.
- ยืนยันรอบแปดแล้ว: แท็กสมาชิกหลายคนระดับเรื่อง/เปิด Life Book ตามสิทธิ์ ไม่มีแท็กแยกฉาก/คำค้นอิสระ; draft conflict รายหลังเห็นล่าสุด/คงงานทบทวน ไม่ทับเอง. ผู้ใช้เพิ่มแก้เฉพาะผู้สร้างกับ Family Owner ตาม ADR-0022 ไม่ใช่ Editors ทั่วไปหรือผู้ถูกแท็ก; แผน ST-01–16 ยังไม่รันจริง.
- ยืนยันรอบเก้าแล้ว: active Family members รวม Viewer สร้าง Story ตนได้ ผู้สร้าง/Family Owner ที่ดูได้เท่านั้นแก้/publish/unpublish/archive/เปิดกลับ/ลบ Owner ไม่มี private/groups bypass. Restore สิทธิ์เดิม; เพิ่มตาราง Actor/ST-17/18 ยังไม่รันจริง.
- รอรอบถัดไป: Q1 จบเรื่องหยุดมีเล่นซ้ำ/กลับ ไม่วนหรือเปิดเรื่องอื่นเอง ใช้ fade เบา/ตัดตรงเมื่อ reduced motion ไม่ทำ pan/zoom ตัดขอบ; Q2 คลิปมีเสียงพูดผู้สร้าง/Family Owner ที่แก้ได้ระบุและใส่ข้อความ caption/transcript ก่อน publish ไม่มีถอดเสียงอัตโนมัติ/ไม่เพิ่ม narration คลิปไม่มีเสียงพูดและข้อความภาพยังไม่บังคับส่วนนี้. ทั้งสองยังเป็นข้อเสนอ; ต่อไปสรุป Player/contract/media/a11y/QA และ review scopeก่อน resolve.
- เตรียม [Stories decision document](../../../docs/stories.md) แยก baseline/คำถาม/งานที่ตามมา. ต่อไปคุยฉากข้อความล้วน/จำนวนสื่อ/duration/audio/Player/metadata/lifecycle/visibility/reference และแผนตรวจรับตาม dependency. งาน Media/consent/API/QA ยังรับช่วงใน 23/19/21.

## Comments

### 2026-12-20 — ยืนยันจบเรื่อง/transition และไม่ทำคำบรรยาย

ผู้ใช้ตอบ “Q1 yes,Q2 ไม่ต้องทำคำบรรยาย ทำเอกสารต่อได้เลย”: จบเรื่องหยุดมีเล่นซ้ำ/กลับ ไม่วนหรือเปิดเรื่องอื่นเอง fade เบา/reduced motion ตัดตรง; ปฏิเสธซับ/บทถอดเสียงของคลิปทั้งแบบกรอกเองและอัตโนมัติจากข้อเสนอ ไม่บังคับก่อน publish และไม่ตั้งเป็น Should เอง. ข้อความประกอบฉาก optional ยังตามคำตอบเดิม. ส่ง QA 21 ปรับ baseline/trace ข้อยกเว้น ไม่ทำเพิ่มเพราะ SRS เก่าหรืออ้างเป้า accessibility เต็มผ่านแล้ว.

### 2026-12-20 — ยืนยัน creation/lifecycle/private mapping

ผู้ใช้ตอบ “Q1 yes,Q2 yes,Q3 yes ทำเอกสารต่อได้เลย”: active Family members รวม Viewer สร้าง Story ของตนได้; ผู้สร้าง/Family Owner ทำ publish/unpublish/archive/เปิดกลับ/ลบเท่านั้น เช่นเดียวกับแก้ โดยสิทธิ์กู้ถังขยะเดิม. Family Owner ต้องมีสิทธิ์ดู private/groups ก่อน ไม่ bypass. บันทึก ADR-0022/ตารางสิทธิ์/ST-17/18; ไม่เพิ่มสิทธิ์แก้ Media Library/โปรไฟล์/Legacy หรือร่างของคนอื่นแก่ Viewer/ผู้ถูกแท็ก.

### 2026-12-20 — แท็ก/ชนกัน และจำกัดผู้แก้เรื่องเล่า

ผู้ใช้ตอบ “Q1 yes,Q2 yes ทำเอกสารต่อได้เลย lifestory คนที่สร้างแก้ไข ได้คนเดียวเท่านั้น และ family owner แก้ได้”. ในบริบทนี้ใช้กับ Living Stories ไม่ใช่ Life Book/Profile. ยืนยันแท็กสมาชิกหลายคนระดับเรื่อง ไม่แท็กแยกฉาก/คำค้นอิสระ และ optimistic draft conflict ให้รายหลังคงงานทบทวนกับล่าสุด. เพิ่มข้อจำกัดแก้เฉพาะผู้สร้าง Story กับ Family Owner; Editor/Group Owner คนอื่นไม่ได้จาก role อย่างเดียว ผู้ถูกแท็กไม่รับสิทธิ์แก้. ADR-0022 บันทึกคำตอบนี้; creation/lifecycle actor mapping/private bypass ไม่ได้รับการอนุมัติโดยปริยาย.

### 2026-12-20 — ยืนยัน restore-as-draft และไม่มีสำเนา

ผู้ใช้ตอบ “Q1 yes,Q2 yes ไม่มีทำสำเนาดีกว่า ทำเอกสารต่อได้เลย”: restore Story เป็นร่างไม่เผยแพร่เอง คงคลังเดิมถ้ามี ผู้มีสิทธิ์ตรวจ/publish ใหม่; ระยะ/สิทธิ์กู้ยัง ADR-0007. ไม่มีทำสำเนาทั้ง Story ไม่จัด Should เพิ่มเอง สร้างเรื่องใหม่เลือกสื่อเดิมได้ตามสิทธิ์. ไม่ใช้คำตอบนี้อนุมัติแท็กระดับฉาก/concurrency/library หรือเปลี่ยนสิทธิ์ private ของผู้กู้.

### 2026-12-20 — ยืนยัน archive และ unpublish

ผู้ใช้ตอบ “Q1 yes,Q2 yes ทำเอกสารต่อได้เลย”: ผู้มีสิทธิ์จัดการเก็บ Story ในคลังแยกจากรายการปกติ ผู้มีสิทธิ์ดูยังอ่านฉบับเผยแพร่จากคลังได้ แต่แก้เนื้อหาไม่ได้จนเปิดกลับ; ผู้มีสิทธิ์เผยแพร่ unpublish ซ่อนจากผู้ชม โดยคงข้อมูล/ร่างให้แก้และ publish ใหม่ ไม่ลบ original. ไม่เปิด draft-only ให้ Viewer และไม่ถือว่าตอบสถานะหลัง restore/duplicate แล้ว.

### 2026-12-20 — ยืนยัน readiness และ runtime media failure

ผู้ใช้ตอบ “Q1 yes,Q2 yes ทำเอกสารต่อได้เลย”: publish ต้องมีชื่อ อย่างน้อยหนึ่งฉาก ทุกไฟล์พร้อมใช้; ร่างบันทึกงานไม่เสร็จได้. ถ้าสื่อโหลด/เล่นไม่ได้ระหว่างดูให้หยุดฉากพร้อมลองใหม่หรือข้าม ไม่ข้ามเองเงียบ ๆ. ใช้ร่วมสิทธิ์/consent เดิม ไม่ใช้ retry/fallback เปิดข้อมูลที่ถูกถอน; ยังต้องกำหนด API/Media matrix/error mapping และมี QA จริง.

### 2026-12-20 — ยืนยันเสียงคลิปและแสดงสื่อเต็ม

ผู้ใช้ตอบ “Q1 yes,Q2 yes ทำเอกสารต่อได้เลย”: ใช้เสียงเดิมของคลิป พร้อมเปิด/ปิดเสียง ไม่ทำเพลงพื้นหลังหรือเพิ่มไฟล์เสียง; Story แสดงรูปครบไม่ตัดขอบและใช้วิดีโอเต็มคลิป รุ่นแรกไม่มี crop/trim. เป็นกฎเฉพาะ Story ไม่เปลี่ยน crop Board และไม่ตัด audio ทั้งระบบ. ST-07/08 เป็นแผนตรวจรับ ยังไม่รันระบบจริง.

### 2026-12-20 — ยืนยัน playback/metadata และตัด narration

ผู้ใช้ตอบ “Q1 yes ไม่ต้องทำเสียงบรรยาย ,Q2 yes ทำเอกสารต่อได้เลย”: เปิดเรื่องรอกดเล่น ภาพ default 5 วินาทีปรับต่อฉากได้ คลิปเล่นตามความยาวแล้วไปต่อ มีหยุด/ย้อน/ข้าม; ตัดเสียงบรรยายออกจาก Story แทนข้อเสนอก่อนหน้าที่ให้ optional (ไม่จัดเป็น Should อัตโนมัติ). ชื่อเรื่องบังคับ ปกจากสื่อแรกเปลี่ยนได้ เรื่องย่อ/วันที่เหตุการณ์ไม่บังคับ. ยังไม่ใช่คำตอบเรื่องเสียงเดิมในคลิป/เพลงพื้นหลัง/crop/trim/validation ก่อน publish.

### 2026-12-20 — ยืนยันหนึ่งสื่อต่อฉากและข้อความ/เสียงเป็นตัวเลือก

ผู้ใช้ตอบ “Q1 yes,Q2 yes ทำเอกสารต่อได้เลย” ต่อข้อเสนอเลือกหลายรูป/คลิปพร้อมกันแล้วฉากละหนึ่งรูปหรือหนึ่งคลิป (10+2 เป็น 12 ฉาก) จัดลำดับใหม่ได้ และข้อความ/เสียงบรรยายไม่บังคับ ทำเรื่องจากรูป/คลิปอย่างเดียวได้. ปิดความไม่ชัดของคำว่า “หลายรูป” รอบก่อน; ไม่ใช้คำตอบนี้ตัด caption/transcript/alt จาก baseline หรือยืนยันฉากข้อความล้วน/เสียงซ้อนวิดีโอ/ค่า duration โดยปริยาย.

### 2026-12-20 — ยืนยันให้คุยต่อและเน้นหลายรูป/วิดีโอ

ผู้ใช้ถามว่า Living Stories คือเรื่องเล่าหรือไม่และขอข้ามชั่วคราว แต่เปลี่ยนใจทันทีว่า “ไม่ข้ามๆๆ คุณถามต่อได้เลย” ก่อนมีการเปลี่ยนสถานะ/พักงาน จึงคง claimed และไม่มีการ defer/drop/MVP scope change.

ต่อมาผู้ใช้ตอบ “Q1 yes โฟกัสเป็นรูปหลายๆรูปและวิดีโอดีกว่า ,Q2 yes ทำเอกสารต่อได้เลย”. บันทึกให้ Story เน้นหลายภาพ/คลิป และ Q2 ยืนยันแก้ published ผ่านร่างแยกจน publish ใหม่. ยังไม่ freeze ว่ารูปต่อฉากต้องหนึ่งใบ เพราะคำตอบเน้นหลายรูป; ต้องคุยวิธีจัดรูปต่อ. เสียงเสริมไม่ถูกตัดออกโดยปริยาย และไม่เพิ่มสิทธิ์ role จากคำตอบนี้.
