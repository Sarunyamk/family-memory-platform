# สถานะปัจจุบัน / เริ่มทำงานต่อที่นี่

อัปเดต: 2026-12-18

ไฟล์นี้เป็น snapshot ส่งต่องาน ให้ตรวจ `git status` และสถานะ ticket จริงก่อนลงมือเสมอ; [roadmap](roadmap.md) กำหนดขอบเขต phases ส่วน ticket เป็นแหล่งสถานะงานย่อย

## ตอนนี้อยู่ตรงไหน

- **Phase 0 — Grill & Documentation / ขั้น 0.2 — เตรียมปิดคำถาม**
- เสร็จล่าสุด: รวม requirements ปัจจุบัน แยก open questions และ sync map (commit `43831a5`); เพิ่ม roadmap, ระบบส่งต่องาน และจุดตรวจให้ถามแนวทางโค้ดก่อน implementation ในชุดเอกสารส่งต่อรอบนี้ ตรวจ commit ของชุดนี้จาก Git จริง
- ยังไม่มี decision ticket ที่ claim อยู่ ณ snapshot นี้: resolved 8, open 14
- ยังไม่เริ่ม Phase 1 / setup ระบบจริง; prototype เป็น mock ไม่ใช่ระบบ production
- การเพิ่ม checklist/workflow รอบนี้ไม่ใช่การ resolve คำถามผลิตภัณฑ์

**คำสั่งผู้ใช้เพิ่มเติม (2026-12-18):** เรื่อง library และแนวทางเขียนโค้ดให้คุยภายหลัง เมื่อเอกสารพร้อมแล้ว ต้องกลับมาถามผู้ใช้อีกครั้งก่อนเริ่ม code รวมถึง setup/scaffold; ตอนนี้ยังไม่ต้องถามหรือกำหนด coding conventions แทนผู้ใช้

## ทำต่อจากตรงไหน

1. อ่าน [workflow](agents/workflow.md) แล้วตรวจ git/tickets ล่าสุด
2. ถ้าผู้ใช้ตอบเรื่อง pilot/งบด้านล่าง ให้บันทึกคำตอบพร้อมที่มาใน `## Comments` ของ [map](../.scratch/product-docs/map.md) และอัปเดตสถานะคำถาม อย่าถือว่ามีคำตอบจนกว่าผู้ใช้ตอบจริง
3. สำหรับการคุยต่อที่เสนอไว้: [ชีวิตบัญชี การเชิญ และหลายครอบครัว](../.scratch/product-docs/issues/11-auth-invite-multifamily.md) พร้อมเริ่ม (dependencies resolved แล้ว) ให้ claim ก่อนเริ่ม grilling และใช้ `grilling` + `domain-modeling`; เริ่มจากวิธี login/เข้าใช้งานครั้งแรก แล้วค่อยเดินคำถามที่พึ่งคำตอบนั้น
4. หากผู้ใช้สั่งเดิน frontier โดยไม่เลือกเรื่อง ให้เรียงตาม tracker: [ตรวจสอบ R2 และ media pipeline](../.scratch/product-docs/issues/04-r2-media.md) เป็นรายการแรก ยังไม่ได้เริ่ม; ทำตามโหมด research ของ ticket และใช้ subagent ตามข้อตกลง map ไม่ให้ agent หลัก resolve research แทน
5. เมื่อบัญชี/คำเชิญปิดแล้ว ดู [แผนก่อน coding](../.scratch/product-docs/pre-code-plan.md) และ dependencies ล่าสุดเพื่อเลือกเรื่องถัดไป; Memory/Media/Life Book ยังต้องแตก decision ticket ก่อนเริ่มรอบนั้น

สองเส้นทางข้างต้นคือการคุยกับผู้ใช้และการวิจัยข้อเท็จจริง ไม่ใช่การสั่งเริ่มทั้งสองงานจากไฟล์นี้ทันที ยึดคำสั่งผู้ใช้และ scope ของ session ที่กำลังทำ

## คำถามที่ส่งให้ผู้ใช้แล้ว ยังไม่ได้ตอบ

- [ ] ขนาด pilot: จำนวน Family, User ที่เข้าแอปจริง และคนเปิด/แก้บอร์ดเดียวกันพร้อมกัน แยกจากจำนวน Member ในผัง
- [ ] งบรวมบริการต่อเดือน และเงื่อนไขว่าช่วงทดลองต้องใช้ฟรีทั้งหมดหรือจ่ายบางส่วนได้

คำถามนี้ช่วยเลือกบริการ ไม่ได้บล็อกการอ่านเอกสารหรือการคุย login/invite ทุกประเด็น รายการข้อขัดแย้งอื่นอยู่ใน [open questions](open-questions.md)

## Checklist ความพร้อม Phase 0

- [x] มี baseline SRS, Glossary, ADRs, map และ decision tickets
- [x] มี prototype สำหรับทบทวน UI ของ Must features พร้อมข้อจำกัด
- [x] รวม requirements ปัจจุบันและตาราง supersession โดยเก็บ baseline เดิม
- [x] แยกคำถามเปิดและลิงก์ไปผู้รับคำตอบ
- [x] มี roadmap, สารบัญ, workflow และ snapshot ส่งต่องาน
- [ ] ได้คำตอบ pilot/งบและข้อจำกัดบริการที่เกี่ยวข้อง
- [ ] Research R2/media, LINE/cron และ backup/observability ครบ
- [ ] ปิดบัญชี/คำเชิญและข้อขัดแย้ง self-profile/account lifecycle
- [ ] แตกและปิด Memory/Media/Life Book รวมกฎ reuse/visibility/consent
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

- ทำแล้ว: จัดเอกสารปัจจุบัน; เพิ่มภาพรวม Phase 0–7 และทางเริ่มต่อสำหรับ agent ใหม่; บันทึกคำสั่งให้กลับมาคุย library/แนวทางเขียนโค้ดหลังเอกสารพร้อมก่อน setup/scaffold
- หลักฐาน: [requirements](requirements.md), [open questions](open-questions.md), [roadmap](roadmap.md), [workflow](agents/workflow.md) และ resolved tickets ที่ map อ้างไว้
- ยังไม่ทำ: research เพิ่ม, grilling บัญชี/คำเชิญ, scaffold/install หรือ feature implementation
- การตรวจรอบนี้: ลิงก์เอกสาร/รูปแบบ diff และความตรงกันของ snapshot กับ ticket metadata; ไม่มีการรัน application tests จากการเพิ่มเอกสาร
- Git: ก่อนสรุปสถานะ commit ให้ใช้ `git status --short` / `git log -1` จริง; ไฟล์นี้ไม่ถือเป็นหลักฐานว่า working tree สะอาดหรือ commit ล่าสุดคือค่าใด

หลังทำงานแต่ละรอบ ให้อัปเดตบล็อกนี้และ checklist ที่เกี่ยวข้องตาม [ขั้นตอนส่งต่อ](agents/workflow.md) เพื่อให้ agent ถัดไปเห็นงานล่าสุดและการกระทำถัดไปที่ชัดเจน
