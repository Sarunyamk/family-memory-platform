# สถานะปัจจุบัน / เริ่มทำงานต่อที่นี่

อัปเดต: 2026-12-19

ไฟล์นี้เป็น snapshot ส่งต่องาน ให้ตรวจ `git status` และสถานะ ticket จริงก่อนลงมือเสมอ; [roadmap](roadmap.md) กำหนดขอบเขต phases ส่วน ticket เป็นแหล่งสถานะงานย่อย

## ตอนนี้อยู่ตรงไหน

- **Phase 0 — Grill & Documentation / ขั้น 0.2 — กำลังปิดคำถาม**
- เสร็จล่าสุด: รวม requirements ปัจจุบัน แยก open questions และ sync map (commit `43831a5`); เพิ่ม roadmap, ระบบส่งต่องาน และจุดตรวจให้ถามแนวทางโค้ดก่อน implementation ในชุดเอกสารส่งต่อรอบนี้ ตรวจ commit ของชุดนี้จาก Git จริง
- งานเสร็จล่าสุด: [บัญชี/คำเชิญ](../.scratch/product-docs/issues/11-auth-invite-multifamily.md) resolved หลังตรวจรับ account-lifecycle/authentication/ADR-0008–0013; active: [ticket 12 ผังต้นไม้](../.scratch/product-docs/issues/12-tree-layout-scale.md), owner Codex; รวม 23 tickets: resolved 12, claimed 1, open 10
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
5. Codex claim [ผังต้นไม้ ขนาดใหญ่ และการนำทาง](../.scratch/product-docs/issues/12-tree-layout-scale.md) แล้ว: ยืนยัน fallback ผังใหญ่/รายชื่อเพิ่มใน ADR-0014 และรวม [สเปกผัง/แผนตรวจรับ](tree-layout.md) แล้ว; รอคำตอบ UX เมื่อ Family Editors แก้ความสัมพันธ์เดียวกันพร้อมกัน และ review/handoff ก่อน resolve ดู checklist/OQ-10; ยังไม่ย้ายไป code

ได้รับคำตอบครบ: ไม่เปิด self-leave Family ใหญ่แต่ผู้ดูแลถอดสิทธิ์ได้โดยข้อมูลคงอยู่; ออกกลุ่มย่อยไม่กระทบตระกูลใหญ่; grant รอใช้จนถูกถอน; ป้องกัน Active Super Admin คนสุดท้าย ดู account-lifecycle/ADR-0012/0013 ไม่ถามคำตอบเหล่านี้ซ้ำ

สองเส้นทางข้างต้นคือการคุยกับผู้ใช้และการวิจัยข้อเท็จจริง ไม่ใช่การสั่งเริ่มทั้งสองงานจากไฟล์นี้ทันที ยึดคำสั่งผู้ใช้และ scope ของ session ที่กำลังทำ

## คำถาม pilot และคำตอบล่าสุด

- [x] ได้ข้อมูลเบื้องต้น: สัปดาห์แรกประมาณ 10 คนพร้อมกัน ส่วนใหญ่ดู; ตายายมีลูกจริง 8 คน และอยากได้บอร์ดแก้ร่วมกันคล้าย FigJam — หลักฐานใน Comments ของ map
- [x] ผู้ใช้ยืนยันให้ทั้ง 10 คนแก้บอร์ดเดียวกันพร้อมกันได้; ต้องใช้เป็น requirement ไม่ใช่แค่ 10 connections ทั้งระบบ
- [x] ผู้ใช้ยืนยันใช้กันเองในครอบครัว ให้ใช้ฟรีและไม่ใช้ library เสียเงิน; ยึดงบบริการตั้งต้น 0 บาท ไม่เลือก paid plan/อัปเกรดเอง ต้องวิจัยความเป็นไปได้จริงก่อนเลือก
- [ ] ขนาด pilot ที่เหลือ: จำนวน Family/User รวม และ viewers เพิ่มเติมนอกเหนือจาก 10 editors ในห้องเดียวกัน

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
- [ ] ปิด Memory/Media/Life Book รวมกฎ reuse/visibility/consent กับผู้ใช้
- [ ] ปิดผังต้นไม้และพฤติกรรมขนาดใหญ่
- [ ] ปิดวัตถุบอร์ด/realtime/conflict/undo และเลือก provider
- [ ] ปิด Story, Legacy, On This Day/LINE และ Capsule
- [ ] ปิด API, ops และ QA/delivery พร้อมแก้ข้อขัดแย้ง authorization ข้ามโมดูล
- [ ] มี architecture/data model/API/UX/media/realtime/ops/test specs ตาม decisions ที่ยืนยัน
- [ ] แตก implementation tasks พร้อม FR/AC → task → test → milestone
- [ ] เมื่อเอกสารพร้อม กลับมาคุย library/แนวทางเขียนโค้ดกับผู้ใช้ และบันทึกข้อสรุปที่ยืนยันก่อน setup/scaffold หรือเขียน implementation
- [ ] ตรวจ phase gate และบันทึกความพร้อมก่อนเริ่ม Phase 1

ติ๊กเมื่อมีหลักฐานที่อ้างถึงได้ งานที่คุยอยู่แต่ยังไม่ยืนยันให้คง `[ ]` และบันทึกความคืบหน้าใน ticket อย่าใช้จำนวนช่องที่ติ๊กเป็นเปอร์เซ็นต์ความเสร็จ

## บันทึกส่งต่อรอบล่าสุด

- ทำแล้วรอบนี้: บันทึก Q1/Q2 fallback/รายชื่อ และรวม tree-layout พร้อม TR-01–18/navigation/a11y/methodology draft; อัปเดต prototype README ให้ไม่ใช้ mock เป็นกฎล่าสุด; ticket 12 ยัง claimed โดย Codex ไม่ resolve
- หลักฐาน: [requirements](requirements.md), [open questions](open-questions.md), [roadmap](roadmap.md), [workflow](agents/workflow.md) และ resolved tickets ที่ map อ้างไว้
- รอคำตอบ: UX เมื่อผู้มีสิทธิ์แก้ความสัมพันธ์เดียวกันพร้อมกัน (เสนอแจ้งข้อมูลล่าสุด/คงฟอร์มให้ทบทวนเหมือนโปรไฟล์) ตาม Progress ของ ticket 12; review สเปก/แผนก่อน resolve. ยังไม่ปิด decisions ของ Memory/Boards/Stories/Should, operational recovery runbook, เลือก library/รับรองงบศูนย์, สร้างบัญชี/แสดง recovery codes จริง, restore drill, scaffold/install หรือ feature implementation
- ประเด็นใหม่จาก research: R2 ไม่มี hard bill cap ที่ยืนยันได้; LINE ฟรีอาจไม่พอส่งทุกวัน; Neon Free restore ไม่แทน backup 30 วัน; weekly×4 ต้อง clarify กับ 30 วัน — ดู open questions
- การตรวจรอบนี้: diff ผ่าน; ตรวจ 8 เอกสาร/145 local links ไม่พบลิงก์หาย และ TR-01–18 ไม่ซ้ำ; ตรวจ UX skill 2 queries และ W3C sources 2 หน้าเพื่อร่างแผน a11y. ไม่ signup/setup หรือรัน application tests/build/benchmark; checklist แผนทดสอบไม่ใช่ผลทดสอบผ่าน
- Git: ก่อนสรุปสถานะ commit ให้ใช้ `git status --short` / `git log -1` จริง; ไฟล์นี้ไม่ถือเป็นหลักฐานว่า working tree สะอาดหรือ commit ล่าสุดคือค่าใด

หลังทำงานแต่ละรอบ ให้อัปเดตบล็อกนี้และ checklist ที่เกี่ยวข้องตาม [ขั้นตอนส่งต่อ](agents/workflow.md) เพื่อให้ agent ถัดไปเห็นงานล่าสุดและการกระทำถัดไปที่ชัดเจน
