# สถานะปัจจุบัน / เริ่มทำงานต่อที่นี่

อัปเดต: 2026-12-21

ไฟล์นี้เป็น snapshot ส่งต่องาน ให้ตรวจ `git status` และสถานะ ticket จริงก่อนลงมือเสมอ; [roadmap](roadmap.md) กำหนดขอบเขต phases ส่วน ticket เป็นแหล่งสถานะงานย่อย

## ตอนนี้อยู่ตรงไหน

- **Phase 0 — Grill & Documentation / ขั้น 0.2 — กำลังปิดคำถาม**
- แหล่งข้อกำหนดหลัก: [requirements](requirements.md), [คำถามเปิด](open-questions.md), ADRs และ tickets; baseline SRS/prototype/research ไม่ใช่ข้อกำหนดล่าสุดหรือผลทดสอบระบบจริงเพียงลำพัง
- Active: [17 On This Day](../.scratch/product-docs/issues/17-on-this-day-line.md) claimed, owner Codex; ยืนยันวันเหตุการณ์/Family timezone/หน้าแรกแล้ว ยืนยัน29ก.พ./เรียงปีล่าสุดและเพิ่มเดือน+ปีแล้ว UXรายเดือนตลอดเดือนแยกหัวข้อยืนยันแล้ว ซ่อนเฉพาะตัว/รวมpublished archiveยืนยันแล้ว รอempty/error/ข้ามรอบ/trace. [23 Media/Life Book](../.scratch/product-docs/issues/23-memory-media-life-book.md) resolvedเฉพาะโมเดล รวมoutputJPEG/PNGหนึ่งรูปแบบต่อภาพ. งานรับช่วง [review23](../.scratch/product-docs/media-life-book-review.md)/[HANDOFF](../.scratch/product-docs/HANDOFF.md). MED50/LB20/QT26 Planned; resolved19/claimed1/open3. ยังไม่ผ่านruntime/free-tier fit.
- ยังไม่เริ่ม Phase 1 / setup ระบบจริง; prototype เป็น mock ไม่ใช่ระบบ production
- การเพิ่ม checklist/workflow รอบนี้ไม่ใช่การ resolve คำถามผลิตภัณฑ์

**คำสั่งผู้ใช้เพิ่มเติม (2026-12-18):** เรื่อง library และแนวทางเขียนโค้ดให้คุยภายหลัง เมื่อเอกสารพร้อมแล้ว ต้องกลับมาถามผู้ใช้อีกครั้งก่อนเริ่ม code รวมถึง setup/scaffold; ตอนนี้ยังไม่ต้องถามหรือกำหนด coding conventions แทนผู้ใช้

## ทำต่อจากตรงไหน

### งานเตรียมเอกสารที่มอบหมายให้ OpenCode (2026-12-19)

- ผู้ใช้ขอใช้ OpenCode ฟรีทำงานที่ทำได้ต่อเนื่องและแจ้งเมื่อพบ usage limit จริง; ไม่เปลี่ยนขอบเขต Phase 0 หรืออนุมัติ implementation/library แทน
- Model: `opencode/deepseek-v4.1-flash-free`; session: `ses_d7358f458ffe1VJqD8cfrLI9uP`
- Worktree: `C:/Users/Mink/Desktop/works/family-memory-book-opencode-phase0`, branch `docs/opencode-phase0-prep` จาก commit `3c98358`; main ยังอยู่ repo เดิม
- คำสั่งงาน: [delegation brief](../.scratch/product-docs/opencode-delegation.md); output เฉพาะ `.scratch/product-docs/opencode-prep/` ใน worktree นั้น เป็น proposals/คำถาม/ผลตรวจ ไม่ใช่ decisions ที่ยืนยัน
- สถานะล่าสุด: ผู้ใช้สั่งหยุดและเลิกใช้ OpenCode; หยุด CLI และเรียก `session.interrupt` ได้ผล `interrupted: true` แล้ว ไม่มีงาน OpenCode ที่อนุญาตให้เดินต่อ และยังไม่พบ model quota error
- รอบแรกมี 6 drafts + REVIEW/HANDOFF (8 ไฟล์) ใน worktree แยก; รอบแก้ตาม [coordinator review notes](../.scratch/product-docs/opencode-review-notes.md) ถูกหยุดระหว่างทำ จึงยังไม่ตรวจรับ/import/commit drafts เหล่านั้น และไม่ใช้ข้อค้นพบ provider เป็นผลยืนยันของโครงการ
- OpenCode ห้าม commit/push/เปลี่ยน requirements/resolve HITL tickets; main ตรวจ/import/commit ภายหลัง ไม่ใช้ scope นี้ตอบคำถามแทนผู้ใช้หรือเผาโควตาด้วยงานที่ไม่มีประโยชน์

### ลำดับงานหลัก

1. อ่าน [workflow](agents/workflow.md) แล้วตรวจ git/tickets ล่าสุด
2. คำตอบ pilot/งบที่ได้รับบันทึกใน `## Comments` ของ [map](../.scratch/product-docs/map.md) แล้ว ส่วนที่ยังไม่ตอบคงไว้ด้านล่าง ไม่ถามซ้ำว่าต้องเผื่อ 10 editors/งบเท่าไร
3. งานบัญชีปิดแล้ว อ่าน [account lifecycle](account-lifecycle.md)/[authentication](authentication.md) แทนเปิดถามซ้ำ: no self-leave Family, optional groups, Inactive คงข้อมูล, grant ครั้งเดียวไม่หมดอายุเอง และป้องกันผู้ดูแลคนสุดท้าย
4. Research R2/media, LINE/cron และ ops resolved แล้ว อ่านรายงานที่ map อ้างก่อนใช้ข้อเท็จจริง ไม่ทำวิจัยซ้ำโดยไม่มีเหตุใหม่; หากเริ่ม ticket อื่นให้ตรวจ frontier สดและหลีกเลี่ยงการเปิด non-research decision หลายเรื่องพร้อมกัน
5. 13/14/15/18/23 ปิดโมเดลแล้ว อ่านquotas/ADRsล่าสุดควบคู่. Active17 On This Dayยืนยันวัน/หน้าแรกแล้ว ยืนยัน29ก.พ./เรียงปีล่าสุดและเพิ่มเดือน+ปีแล้ว UXรายเดือนตลอดเดือนแยกหัวข้อยืนยันแล้ว ซ่อนเฉพาะตัว/รวมpublished archiveยืนยันแล้ว รอempty/error/ข้ามรอบ/trace; API19/Ops20/QA21รับcontract/processing/cleanup/งบ/แผนทดสอบ ไม่เริ่มcode.

ได้รับคำตอบครบ: ไม่เปิด self-leave Family ใหญ่แต่ผู้ดูแลถอดสิทธิ์ได้โดยข้อมูลคงอยู่; ออกกลุ่มย่อยไม่กระทบตระกูลใหญ่; grant รอใช้จนถูกถอน; ป้องกัน Active Super Admin คนสุดท้าย ดู account-lifecycle/ADR-0012/0013 ไม่ถามคำตอบเหล่านี้ซ้ำ

สองเส้นทางข้างต้นคือการคุยกับผู้ใช้และการวิจัยข้อเท็จจริง ไม่ใช่การสั่งเริ่มทั้งสองงานจากไฟล์นี้ทันที ยึดคำสั่งผู้ใช้และ scope ของ session ที่กำลังทำ

## คำถาม pilot และคำตอบล่าสุด

- [x] ได้ข้อมูลเบื้องต้น: สัปดาห์แรกประมาณ 10 คนพร้อมกัน ส่วนใหญ่ดู; ตายายมีลูกจริง 8 คน และอยากได้บอร์ดแก้ร่วมกันคล้าย FigJam — หลักฐานใน Comments ของ map
- [x] ผู้ใช้ยืนยันให้ทั้ง 10 คนแก้บอร์ดเดียวกันพร้อมกันได้; ต้องใช้เป็น requirement ไม่ใช่แค่ 10 connections ทั้งระบบ
- [x] ผู้ใช้ยืนยันใช้กันเองในครอบครัว ให้ใช้ฟรีและไม่ใช้ library เสียเงิน; ยึดงบบริการตั้งต้น 0 บาท ไม่เลือก paid plan/อัปเกรดเอง ต้องวิจัยความเป็นไปได้จริงก่อนเลือก
- [x] ได้ประมาณการบัญชีทั้งหมด30 และคนคาดใช้งานจริง12 ไม่เปลี่ยนข้อกำหนด10editorsบอร์ดเดียว
- [x] เริ่มต้นตระกูลใหญ่1Family และอาจ3Family Groups ไม่คูณพื้นที่หรือquotaตามกลุ่มย่อย
- [x] ผู้ใช้ตอบว่าจำนวนรูป/วิดีโอเริ่มต้นยังไม่ทราบ ให้ทำเอกสารต่อ; ไม่ใช้0หรือเต็มquotaแทนforecast
- [ ] ข้อมูล/หลักฐานที่ยังไม่มี: viewersพร้อมกันเพิ่ม ปริมาณไฟล์จริง/แนวโน้มอัปโหลด และจำนวนสมาชิกกลุ่มเมื่อจำเป็น; ไม่ต้องถามตัวเลขที่ยังไม่ทราบซ้ำเพื่อเดินเอกสาร

คำถามนี้ช่วยเลือกบริการ ไม่ได้บล็อกการอ่านเอกสารหรือการคุย login/invite ทุกประเด็น รายการข้อขัดแย้งอื่นอยู่ใน [open questions](open-questions.md)

## Checklist ความพร้อม Phase 0

- [x] มี baseline SRS, Glossary, ADRs, map และ decision tickets
- [x] มี prototype สำหรับทบทวน UI ของ Must features พร้อมข้อจำกัด
- [x] รวม requirements ปัจจุบันและตาราง supersession โดยเก็บ baseline เดิม
- [x] แยกคำถามเปิดและลิงก์ไปผู้รับคำตอบ
- [x] มี roadmap, สารบัญ, workflow และ snapshot ส่งต่องาน
- [ ] ได้คำตอบ pilot/งบและข้อจำกัดบริการที่เกี่ยวข้อง
- [x] Research R2/media, LINE/cron และ backup/observability ครบ พร้อมแหล่งทางการ/unknowns; ยังไม่ใช่การเลือก provider หรือผ่าน free-tier feasibility
- [x] ปิดบัญชี/คำเชิญและข้อขัดแย้ง self-profile/account lifecycle พร้อม spec/ADRs และ review
- [x] แตก ticket Memory/Media/Life Book และผูก dependency ไป API contract
- [x] ปิดโมเดล Memory/Media/Life Book รวมreuse/visibility/consent ตาม23/ADR-0032–0034; contract/processing/งบ/ผลจริงส่ง19/20/21
- [x] ปิดผังต้นไม้และพฤติกรรมขนาดใหญ่ในขอบเขตเอกสาร พร้อมแผนตรวจรับ; runtime/benchmark ยังต้องทำใน QA
- [x] ปิดโมเดล/UX บอร์ดและ semantics/logical architecture ของ realtime/conflict/undo ใน tickets 13/14 พร้อม ADRs/แผนตรวจรับ; ยังไม่ใช่ผล runtime ผ่าน
- [ ] ปิด API/พารามิเตอร์/หลักฐาน free-tier fit ของ realtime และคุย provider/library ตามรอบก่อน implementation ที่ผู้ใช้กำหนด
- [x] ปิดโมเดล/พฤติกรรม Capsule พร้อม ADR-0027/0028/0029/CAP-01–32 และ TC-AC trace; ยังไม่ใช่ runtime/contract freeze
- [ ] ปิดโมเดล/พฤติกรรม OD บนเว็บ; พัฒนาหลัง main features ส่วน LINE ภายหลัง
- [ ] ปิด API, ops และ QA/delivery พร้อมแก้ข้อขัดแย้ง authorization ข้ามโมดูล
- [ ] มี architecture/data model/API/UX/media/realtime/ops/test specs ตาม decisions ที่ยืนยัน
- [ ] แตก implementation tasks พร้อม FR/AC → task → test → milestone
- [ ] เมื่อเอกสารพร้อม กลับมาคุย library/แนวทางเขียนโค้ดกับผู้ใช้ และบันทึกข้อสรุปที่ยืนยันก่อน setup/scaffold หรือเขียน implementation
- [ ] ตรวจ phase gate และบันทึกความพร้อมก่อนเริ่ม Phase 1

ติ๊กเมื่อมีหลักฐานที่อ้างถึงได้ งานที่คุยอยู่แต่ยังไม่ยืนยันให้คง `[ ]` และบันทึกความคืบหน้าใน ticket อย่าใช้จำนวนช่องที่ติ๊กเป็นเปอร์เซ็นต์ความเสร็จ

## บันทึกส่งต่อรอบล่าสุด

- ทำแล้ว: ปรับ [HTML prototype](../prototype/README.md) บอร์ดเป็นพื้นที่เลื่อน/ซูมและแผ่นบอร์ด มีขอบวัตถุ/เครื่องมือ/สิทธิ์ผู้สร้างกับผู้เพิ่ม ตาม [ADR-0017](adr/0017-family-board-space-and-object-ownership.md); ทุกสมาชิกรวม Viewer สร้างบอร์ดได้ ผู้สร้างและ Family Owner จัดแผ่นได้.
- ทดลอง: [เปิดบอร์ด](http://127.0.0.1:5501/prototype/index.html#/boards) เมื่อ local preview server ยังทำงาน; ไฟล์เปิดตรงได้ด้วย. ไม่ reset ข้อมูล localStorage ของผู้ใช้.
- หลักฐานรอบ prototype เดิม: [15 Node tests](../prototype/tests/README.md), JavaScript syntax และ Chrome visual smoke; เป็น mock ก่อนข้อกำหนดล่าสุด ไม่ใช่ mobile device/multi-client/production acceptance.
- ตรวจเอกสารรอบล่าสุด: relative links303ผ่าน, tracker19resolved/1claimed/3open active17 deps05/07/09resolved, OTD-01–11ต่อเนื่องไม่ซ้ำ, Comments/baseline/research/diff whitespaceผ่าน. OTDยังPlanned ไม่มีruntime/device/QAจริง.
- ล่าสุด: 13/14/15 ปิดเฉพาะโมเดล/พฤติกรรมแล้ว 15 ใช้ชื่อ Memories/สองรูปแบบ/หมวด-ธีม/Like ตาม ADR-0024 พร้อม MM-01–18/ST trace; ยังไม่รันจริง. API/media/limits/provider-fit/QA ยังรับช่วง ไม่เพิ่ม UI หรือเริ่ม implementation.
- Active/ถัดไป: 17claimed. วัน/รายเดือน/หน้าแรก/29ก.พ./เรียงปีล่าสุด/ซ่อนเฉพาะตัวจบรอบ/รวมpublished archivereadonlyยืนยันแล้ว. ข้อเสนอรอบสุดท้ายด้านUXที่ยังไม่อนุมัติ: Q1 ถ้าไม่มีรายการที่แสดงได้ ให้ซ่อนหัวข้อนั้น; ขณะโหลดแสดงสถานะกำลังโหลด และถ้าโหลดผิดพลาดแจ้งพร้อมปุ่มลองใหม่ ไม่แสดงว่าไม่มีความทรงจำ. Q2 หน้าเว็บที่เปิดค้างเมื่อข้ามวัน/เดือนตามFamily timezoneให้ปรับรายการเป็นรอบปัจจุบันอัตโนมัติ; กลับเข้าเว็บก็ตรวจเวลา/สิทธิ์ล่าสุด ไม่ค้างการ์ดรอบเก่าเพราะยังไม่เปิดอ่าน. ไม่เพิ่มpopupหรือLINE. งานเทคนิค19/20/21รับต่อ ไม่เริ่มcode.
- Phase 0.2 คงเดิม; การแก้ prototype เป็นงาน UX ที่ผู้ใช้ระบุโดยตรง ไม่ผ่าน Phase 0 gate และไม่ยกเว้นรอบคุย library/coding ก่อน setup ระบบจริง.
- Git: ตรวจ git status/log จริงก่อนรายงาน commit; snapshot นี้ไม่ยืนยัน working tree สะอาด. OpenCode ยังหยุดและ drafts ยังไม่ตรวจรับ.

หลังทำงานแต่ละรอบ ให้อัปเดตบล็อกนี้และ checklist ที่เกี่ยวข้องตาม [ขั้นตอนส่งต่อ](agents/workflow.md) เพื่อให้ agent ถัดไปเห็นงานล่าสุดและการกระทำถัดไปที่ชัดเจน
