# สถานะปัจจุบัน / เริ่มทำงานต่อที่นี่

อัปเดต: 2026-12-18

ไฟล์นี้เป็น snapshot ส่งต่องาน ให้ตรวจ `git status` และสถานะ ticket จริงก่อนลงมือเสมอ; [roadmap](roadmap.md) กำหนดขอบเขต phases ส่วน ticket เป็นแหล่งสถานะงานย่อย

## ตอนนี้อยู่ตรงไหน

- **Phase 0 — Grill & Documentation / ขั้น 0.2 — กำลังปิดคำถาม**
- เสร็จล่าสุด: รวม requirements ปัจจุบัน แยก open questions และ sync map (commit `43831a5`); เพิ่ม roadmap, ระบบส่งต่องาน และจุดตรวจให้ถามแนวทางโค้ดก่อน implementation ในชุดเอกสารส่งต่อรอบนี้ ตรวจ commit ของชุดนี้จาก Git จริง
- Active: [บัญชี/คำเชิญ](../.scratch/product-docs/issues/11-auth-invite-multifamily.md) (main agent, ยืนยัน Inactive และ single-use Family grants/eligibility แล้ว เหลือ leave/ownership/grant lifecycle); research สื่อ/LINE/ops เสร็จและตรวจรับแล้ว รวมมี 23 tickets: resolved 11, claimed 1, open 11; ตรวจ ticket จริงสำหรับผลล่าสุด
- ยังไม่เริ่ม Phase 1 / setup ระบบจริง; prototype เป็น mock ไม่ใช่ระบบ production
- การเพิ่ม checklist/workflow รอบนี้ไม่ใช่การ resolve คำถามผลิตภัณฑ์

**คำสั่งผู้ใช้เพิ่มเติม (2026-12-18):** เรื่อง library และแนวทางเขียนโค้ดให้คุยภายหลัง เมื่อเอกสารพร้อมแล้ว ต้องกลับมาถามผู้ใช้อีกครั้งก่อนเริ่ม code รวมถึง setup/scaffold; ตอนนี้ยังไม่ต้องถามหรือกำหนด coding conventions แทนผู้ใช้

## ทำต่อจากตรงไหน

1. อ่าน [workflow](agents/workflow.md) แล้วตรวจ git/tickets ล่าสุด
2. คำตอบ pilot/งบที่ได้รับบันทึกใน `## Comments` ของ [map](../.scratch/product-docs/map.md) แล้ว ส่วนที่ยังไม่ตอบคงไว้ด้านล่าง ไม่ถามซ้ำว่าต้องเผื่อ 10 editors/งบเท่าไร
3. บัญชี/คำเชิญ: login/ผู้ดูแล/self-profile ยืนยันแล้ว; [ADR-0010](adr/0010-account-deactivation-preserves-family-data.md) Inactive ไม่ลบอะไร, [ADR-0011](adr/0011-single-use-additional-family-creation-grants.md) หนึ่ง grant สร้างเพิ่มหนึ่ง Family และ User ที่เคยเข้าร่วมแล้วต้องขอ ถัดไปปิด leave/ownership edge cases และอายุ grant ไม่ถามคำตอบเหล่านี้ซ้ำและไม่รวมปิดบัญชีกับการออก Family
4. Research R2/media, LINE/cron และ ops resolved แล้ว อ่านรายงานที่ map อ้างก่อนใช้ข้อเท็จจริง ไม่ทำวิจัยซ้ำโดยไม่มีเหตุใหม่; หากเริ่ม ticket อื่นให้ตรวจ frontier สดและหลีกเลี่ยงการเปิด non-research decision หลายเรื่องพร้อมกัน
5. เมื่อบัญชี/คำเชิญปิดแล้ว ดู [แผนก่อน coding](../.scratch/product-docs/pre-code-plan.md) และ dependencies ล่าสุดเพื่อเลือกเรื่องถัดไป; [Memory/Media/Life Book](../.scratch/product-docs/issues/23-memory-media-life-book.md) มี ticket แล้ว รอผล media research และการคุยกับผู้ใช้

ส่งรอบถัดไปแล้วรอคำตอบ: (1) ออกจาก Family คงโปรไฟล์/เนื้อหาหรือไม่ (2) grant ที่ไม่ใช้หมดอายุเองไหม (3) ป้องกันระงับ/ถอด Super Admin คนสุดท้ายหรือไม่ ตัวเลือกแนะนำยังไม่ใช่คำตอบผู้ใช้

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
- [ ] ปิดบัญชี/คำเชิญและข้อขัดแย้ง self-profile/account lifecycle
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

- ทำแล้ว: บันทึก Inactive คงข้อมูลทั้งหมดใน ADR-0010/Glossary/authentication/requirements; บันทึก single-use creation grant และผู้ที่เคยเข้าร่วมต้องขอใน ADR-0011 พร้อม sync ข้อกำหนดเก่า
- หลักฐาน: [requirements](requirements.md), [open questions](open-questions.md), [roadmap](roadmap.md), [workflow](agents/workflow.md) และ resolved tickets ที่ map อ้างไว้
- ยังไม่ทำ: ปิด account/Family lifecycle และ operational recovery runbook, เลือก library/รับรองงบศูนย์, สร้างบัญชี/แสดง recovery codes จริง, restore drill, scaffold/install หรือ feature implementation
- ประเด็นใหม่จาก research: R2 ไม่มี hard bill cap ที่ยืนยันได้; LINE ฟรีอาจไม่พอส่งทุกวัน; Neon Free restore ไม่แทน backup 30 วัน; weekly×4 ต้อง clarify กับ 30 วัน — ดู open questions
- การตรวจรอบนี้: 11 เอกสารที่เปลี่ยน/เพิ่มและ 140 local links ผ่าน; ADR-0010/0011 เชื่อมข้อตกลงล่าสุด, account ticket ยังคง claimed และแยกคำถามค้างจากคำตอบที่ยืนยัน ไม่ signup/setup หรือรัน application tests
- Git: ก่อนสรุปสถานะ commit ให้ใช้ `git status --short` / `git log -1` จริง; ไฟล์นี้ไม่ถือเป็นหลักฐานว่า working tree สะอาดหรือ commit ล่าสุดคือค่าใด

หลังทำงานแต่ละรอบ ให้อัปเดตบล็อกนี้และ checklist ที่เกี่ยวข้องตาม [ขั้นตอนส่งต่อ](agents/workflow.md) เพื่อให้ agent ถัดไปเห็นงานล่าสุดและการกระทำถัดไปที่ชัดเจน
