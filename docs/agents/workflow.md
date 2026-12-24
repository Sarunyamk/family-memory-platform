# กฎเริ่มงาน ทำงาน และส่งต่อสำหรับ agent

ใช้กับทุก agent ที่มาทำงานใน repo นี้; คำสั่งล่าสุดของผู้ใช้กำหนด scope งาน เอกสารนี้ช่วยเลือกจุดเริ่มต่อ ไม่ใช่อนุญาตให้เริ่ม research/deploy/push หรือเปลี่ยนข้อกำหนดนอกคำสั่งผู้ใช้

## 1. อ่านก่อนเริ่ม

1. อ่าน [AGENTS.md](../../AGENTS.md) และ [STATUS](../STATUS.md) เพื่อทราบ phase, งานล่าสุด, คำถามค้างและ next action
2. ใช้ [สารบัญ](../INDEX.md) เลือกเอกสารที่เกี่ยวข้อง อ่าน [requirements](../requirements.md), [open questions](../open-questions.md), [Glossary](../../GLOSSARY.md) และ ADR ที่เกี่ยวข้องตาม [domain rules](domain.md)
3. ถ้างานเกี่ยวกับการวางแผน อ่าน [map](../../.scratch/product-docs/map.md) และ [pre-code plan](../../.scratch/product-docs/pre-code-plan.md); อ่าน [roadmap](../roadmap.md) เพื่อดู phase gate ไม่ต้องโหลดทุก ticket ทุกครั้ง
4. ตรวจ `git status --short`, `git log -1` และ diff ที่ทับกับงาน อย่าลบ/เขียนทับการเปลี่ยนแปลงที่มีอยู่
5. อ่าน ticket ที่จะทำ พร้อม `Type`, `Status`, `Blocked by` และ `## Answer` ของ dependencies ที่จำเป็น ตรวจ metadata จริง อย่าเลือกจาก snapshot อย่างเดียว

## 2. เลือกและ claim งาน

- ผู้ใช้ระบุงานหรือ ticket ให้ทำสิ่งนั้นใน scope; งาน review/status/จัดเอกสารไม่ถือว่าต้อง claim หรือ resolve decision ticket ผลิตภัณฑ์โดยอัตโนมัติ
- ถ้าสั่งเดิน map โดยไม่เลือก ticket ใช้ frontier ของ [issue tracker](issue-tracker.md): open, dependencies resolved และไม่ claimed; เลขน้อยก่อน ข้าม `Scheduling: deferred-by-user` ตามคำสั่งผู้ใช้/ADR ที่ระบุขอบเขต อย่า claim หรือถามต่อเองจนผู้ใช้ขอกลับมาทำ.
- แยก HITL (ต้องคุยผู้ใช้) กับ AFK research; ทำตามชนิดงานและข้อตกลงใน map ไม่ตอบแทนผู้ใช้เพื่อปิด ticket
- ก่อนเริ่มแก้ decision ticket ตั้ง `Status: claimed`; บันทึกผู้รับผิดชอบ วันที่ งานที่กำลังทำและ next action ใน `## Progress` และชี้ active ticket จาก STATUS
- ถ้า ticket ถูก claim อยู่แล้ว อ่าน Progress และตรวจว่ามี session/agent ทำอยู่หรือไม่ก่อนรับช่วง ไม่ overwrite หรือ resolve งานคู่ขนานโดยไม่ประสาน
- Phase 0 ใช้ข้อตกลงเดิม: ไม่เกินหนึ่ง non-research decision ticket ต่อ session; research ใช้ subagent ตาม ticket/map และห้าม push/PR เว้นผู้ใช้สั่ง

## 3. ใช้ skills ตามงาน

| งาน | แนวทาง |
| --- | --- |
| เดินแผน/decision map | Wayfinder และ tracker ของ repo |
| Grilling ticket | อ่านและใช้ `grilling` + `domain-modeling`; ถ้าผู้ใช้เรียก `grill-with-docs` ตัวนั้นใช้สอง skills นี้ร่วมกัน |
| UI/UX review หรือ implementation | `ui-ux-pro-max` ร่วมกับ requirements/ข้อจำกัด prototype |
| Research | ตามโหมด ticket, ตรวจแหล่งจริงและบันทึก sources/วันที่ตรวจ; คำแนะนำ provider ไม่ใช่ข้อตัดสินใจอัตโนมัติ |

ใช้ SKILL.md ที่ติดตั้งและเข้าถึงได้ใน session นั้น ไม่พึ่งคำสั่งเฉพาะ OpenCode หาก skill ที่จำเป็นเรียกตรงไม่ได้แต่มีไฟล์ให้อ่าน ใช้คำแนะนำจากไฟล์ผ่านเครื่องมือที่รองรับ; ถ้าหายจริงให้แจ้งข้อจำกัดตามขอบเขตงาน

## 4. ทำและบันทึกระหว่างทาง

- ข้อเท็จจริงให้ agent หาเอง; คำถามการตัดสินใจให้ผู้ใช้ตอบ พร้อมข้อเสนอ/ผลกระทบที่เข้าใจได้ ถามตาม dependency และไม่ถามซ้ำสิ่งที่ยืนยันแล้วโดยไม่มีเหตุใหม่
- เก็บคำตอบ/ที่มาใน `## Comments`; เก็บงานค้าง/ข้อเสนอที่ยังไม่ยืนยันใน `## Progress` แยกจาก `## Answer` ที่เป็น resolution
- ติดตามคำถามข้ามโมดูลใน open questions; คำถามใหม่ที่ชัดและยังไม่มี ticket ให้แตกเป็นไฟล์แยกใต้ `.scratch/<feature>/issues/` ตาม conventions และผูก dependencies
- ห้ามแก้ baseline SRS เพื่อลบประวัติ; อัปเดต requirements/ADR และตาราง supersession เมื่อมีคำตอบยืนยัน ถ้า ADR ขัดกันให้ชี้ข้อขัดแย้ง ไม่เลือกแทนผู้ใช้
- ถ้าหยุดรอคำตอบ ให้บันทึกคำถามที่รอใน ticket/STATUS พร้อม next action; ถ้ายังรับผิดชอบงานให้คง claimed ถ้าคืนงานให้ frontier ให้บันทึกเหตุผลก่อนเปลี่ยนกลับ open
- หลังผ่าน Phase 0 gate (2026-12-23) ให้ทำ implementation ตาม Phase 1–7 ตาม scope ที่ผู้ใช้สั่ง และยึด `docs/coding-conventions.md`/`docs/shared-code-registry.md`; ยังต้องบันทึกการเปลี่ยนแปลง scope/ข้อตกลงก่อนลงมือ

### จุดตรวจหลังเอกสารพร้อม ก่อนเริ่ม code

ผู้ใช้สั่งไว้ชัดเจนเมื่อ 2026-12-18 ว่าให้คุยเรื่อง library และแนวทางเขียนโค้ดภายหลัง ไม่ถามในช่วงจัดเอกสารนี้ เมื่อเอกสารพร้อมและจะเริ่ม implementation ให้กลับมาถามผู้ใช้เรื่องดังกล่าวก่อน รวมถึงก่อน setup/scaffold

นำทิศทาง stack/research เดิมมาเป็นข้อมูลประกอบ แล้วให้ผู้ใช้กำหนดหรือยืนยันแนวทางที่ต้องการ บันทึกข้อสรุปไว้ในเอกสารโครงการที่เหมาะสมและลิงก์จาก AGENTS/STATUS ก่อนลงมือ ห้ามถือว่าการอนุมัติเอกสารทั่วไปหรือการมี stack baseline เป็นการตอบคำถามนี้แล้ว หากผู้ใช้เปลี่ยนคำสั่งภายหลังให้บันทึกคำสั่งใหม่และยึดตามนั้น

### Incremental UI/TSX slices (บังคับก่อนเริ่ม UI/TSX)

- **หนึ่ง slice = หนึ่งหน่วยที่ตรวจได้:** หนึ่งหน้า หนึ่ง flow หรือหนึ่ง component family; เริ่มที่ UI slice 0 (app shell/design tokens/shared primitives + preview ที่รันได้) ก่อนหน้า feature แรก; ห้ามรวมหลายหน้า/หลาย flow ไว้ใน slice เดียว
- **ก่อนลงมือ:** ระบุขอบเขต, ไฟล์, acceptance และ checks ของ slice สั้น ๆ; งาน backend/contract ที่ slice ต้องใช้ต้องแยกส่งตรวจ/อนุมัติก่อน ไม่ซ่อนใน UI slice
- **ทำและตรวจเฉพาะ slice:** ยึด [coding-conventions.md](../coding-conventions.md) §6.1 และ §8 (Server Components First, `'use client'` เฉพาะ leaf ที่จำเป็น, loading/empty/error/conflict/no-permission, mobile-first 360px, Thai typography, keyboard/focus/alt/reduced motion, อัปเดต shared-code-registry เมื่อเพิ่ม shared code); รัน local dev/preview ที่เปิดดูได้จริง + checks ตาม §3.2 (`format:check`, `lint`, `typecheck`, `test`, `build`; UI/flow → `test:e2e`/axe ตาม scope) และบันทึกผลจริง/ข้อจำกัด
- **หยุดส่งตรวจทุก slice:** ส่งสรุป (สิ่งที่เปลี่ยน, ไฟล์, คำสั่ง/ผลรันจริง, ข้อจำกัด/ความเสี่ยง, `git diff --stat`, แผน commit ตาม topic) แล้วรอผู้ใช้ตรวจ/อนุมัติก่อน `git commit`/`git push` และก่อนเริ่ม slice ถัดไป; ถ้าสั่งแก้ → แก้ → ตรวจใหม่ → อัปเดตเอกสาร/PROGRESS/STATUS → ส่งตรวจใหม่
- **หลังอนุมัติ:** commit/push ตาม topic ของ slice นั้น ๆ แล้วจึงเริ่ม slice ถัดไป; เอกสาร (PROGRESS/STATUS/shared-code-registry/README ตามผลกระทบ) ต้องอัปเดตทุก slice

## 5. Resolve และตรวจหลักฐาน

1. ตรวจว่าคำถามของ ticket ได้คำตอบครบตาม scope มีผู้ใช้ยืนยันส่วน HITL และไม่มีสมมติฐานที่เปลี่ยนพฤติกรรมหลงเหลือ
2. เติม `## Answer` พร้อม gist/ลิงก์หลักฐาน, ตั้ง `Status: resolved` แล้วเพิ่ม pointer ใต้ Decisions so far ของ map ตาม tracker; research ใช้ขั้นตอนแยกที่ ticket กำหนด โดย agent หลัก sync map หลังรับผล
3. อัปเดต Glossary/ADR/requirements/open questions ที่ได้รับผลกระทบเฉพาะส่วนที่ตกลงแล้ว
4. รันการตรวจที่เหมาะกับงาน: เอกสารตรวจ links/metadata/diff; implementation ตรวจ tests/build ตาม scope และ phase gates ห้ามอ้างว่าผ่านสิ่งที่ไม่ได้รัน

## 6. Checklist ก่อนจบรอบ / ส่งต่อ

- [ ] อัปเดต ticket ที่ทำ: คำตอบยืนยัน, ความคืบหน้า, ข้อค้าง และ next action
- [ ] อัปเดต [PROGRESS.md](../PROGRESS.md) ก่อนส่งตรวจทุกครั้ง: ติ๊กงานที่เสร็จพร้อมหลักฐาน, ระบุงานถัดไป/สิ่งที่รออนุมัติ, ห้ามติ๊กผ่านงานที่ยังไม่มีหลักฐาน
- [ ] งาน UI/TSX: แบ่งเป็น slice ย่อยตาม §4 (เริ่ม UI slice 0), รัน preview + checks ของ slice, หยุดส่งตรวจ/รออนุมัติและ commit ตาม topic ก่อนเริ่ม slice ถัดไป
- [ ] อัปเดตเอกสารที่เกี่ยวข้องให้ครบ (STATUS, ADR/spec, README, shared-code-registry, ticket/checklist ตามผลกระทบ) ก่อนส่งให้ผู้ใช้ตรวจ
- [ ] อัปเดต [STATUS](../STATUS.md): phase/ขั้น, active ticket, งานเสร็จล่าสุด, คำถามที่รอ, สิ่งที่ยังไม่ทำ และ next action
- [ ] ติ๊ก phase checklist เฉพาะที่มีหลักฐาน; ถ้า phase เปลี่ยน sync [roadmap](../roadmap.md) และลิงก์หลักฐาน gate
- [ ] ตรวจ diff/links หรือ tests ตามงาน และบันทึกผลกับข้อจำกัดจริง
- [ ] **ตรวจ/อนุมัติก่อน commit (กฎ 2026-12-23):** หลังเขียน+ทดสอบเสร็จ ให้ส่งสรุป (สิ่งที่เปลี่ยน, ไฟล์ที่แก้, ผลทดสอบจริง, ข้อจำกัด/ความเสี่ยง, `git diff --stat`, แผนแบ่ง commit ตาม topic) ให้ผู้ใช้ตรวจ และ **รออนุมัติก่อน `git commit`/`git push` ทุกครั้ง รวมเอกสาร**; ห้าม commit/push เองก่อนได้อนุมัติ (แทนคำสั่งเดิม 2026-12-18); เมื่ออนุมัติแล้วจึง commit/push ตาม topic ที่แยกไว้และรายงาน commit + งานถัดไป (ผู้ใช้สั่ง 2026-12-23: ห้ามรวมหลายเรื่องใน commit เดียว)
- [ ] ตรวจ `git status`/`git diff --check`/links/tests ตาม scope ก่อนส่งตรวจ; อ้างผลเฉพาะที่รันจริง
- [ ] ยึด [coding-conventions.md](../coding-conventions.md) + [shared-code-registry.md](../shared-code-registry.md): แยกไฟล์ตามหน้าที่, kebab-case, Server Components First, Zod env, constants แยกโฟลเดอร์/ไฟล์ตามเรื่อง, อัปเดต registry เมื่อเพิ่ม/แก้ shared code
- [ ] สรุปให้ผู้ใช้เห็นผล งานค้าง และจุดเริ่มต่อ โดยไม่ต้องพึ่งประวัติ chat

บล็อกส่งต่อใน STATUS ควรตอบได้ในหนึ่งหน้าจอ: ตอนนี้อยู่ไหน → ทำอะไรแล้ว → รออะไร → เปิด ticket ไหนและทำอะไรต่อ หลักฐานรายละเอียดให้อยู่ใน ticket/docs ที่ลิงก์ไว้
