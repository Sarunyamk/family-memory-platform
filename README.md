# Our Roots — แพลตฟอร์มความทรงจำและผังครอบครัว

**Our Roots** (`family-memory-platform`) เป็นเว็บแอปสำหรับครอบครัวขนาดใหญ่หลายรุ่น ใช้บันทึกความสัมพันธ์ในครอบครัว ความทรงจำ รูปภาพ และวิดีโอ ให้ญาติทุกรุ่นดูและร่วมกันรักษาเรื่องราวของครอบครัวได้ โดยไม่ผูกบัญชีกับอีเมลหรือ LINE

> **สถานะโปรเจกต์:** อยู่ระหว่าง **Phase 0 — วางแผนและจัดทำข้อกำหนด** ยังไม่มีระบบ production และยังไม่เริ่มเขียนโค้ดจริง; เอกสาร contract หลายส่วนยังเป็นร่าง/รอ freeze; prototype ปัจจุบันเป็น mock เท่านั้น

## โปรเจกต์นี้ทำอะไร

- **ผังครอบครัวและ Member Profile** — เก็บโปรไฟล์สมาชิกแบบเรียบง่าย (ชื่อเล่น/ปีเกิด พ.ศ. หรือไม่ทราบปี) ความสัมพันธ์พ่อแม่–ลูก/คู่ และแสดงผังหลายรุ่น
- **Life Book** — หน้ารวมโปรไฟล์ของสมาชิกกับความทรงจำที่ถูกแท็กถึง โดยเรียงตามวันที่เหตุการณ์และกรองตามสิทธิ์
- **Memory Boards** — กระดานความทรงจำประจำครอบครัวที่สมาชิกร่วมกันวางรูป ข้อความ โน้ต แท็กสมาชิก และสติ๊กเกอร์ พร้อมแก้ไขร่วมกันแบบเรียลไทม์
- **Memories** — เรื่องเล่าความทรงจำในรูปแบบอัลบั้มหรือภาพเป็นฉาก รองรับรูปภาพและวิดีโอสั้น พร้อมผู้ชมระดับครอบครัวหรือกลุ่มย่อย
- **On This Day และ Time Capsule** — ฟีเจอร์เพิ่มเติมในภายหลัง: ย้อนดูความทรงจำในวัน/เดือนเดียวกัน และส่งข้อความ/สื่อไปยังวันในอนาคต
- **สิทธิ์และความเป็นส่วนตัว** — แยกขอบเขต Family/Group ด้วย roles 7 แบบ, consent, การขอ export/ลบ/แก้ไขข้อมูล และการป้องกันข้อมูลส่วนตัว
- **เป้าหมายการใช้งาน** — ใช้งานได้ฟรีในระดับบริการตั้งต้น (งบ 0 บาท), เริ่มต้นสำหรับครอบครัวใหญ่ 1 ตระกูลและอาจมีกลุ่มย่อย, รองรับผู้แก้บอร์ดพร้อมกันอย่างน้อย 10 คนในบอร์ดเดียว
- **ขอบเขตที่ตัดออก/เลื่อน** — Legacy ไม่อยู่ในผลิตภัณฑ์; LINE วางแผนภายหลัง; ไม่มี break-glass ให้ผู้ดูแลอ่านข้อมูลส่วนตัวในแอปรุ่นแรก

## สถานะปัจจุบัน

- **Phase 0.2** — กำลังปิดเอกสาร/สัญญา API: ticket ที่ยังทำงานหลักคือ API contract (19) ส่วน operations/go-live (20) และ QA/testing (21) ยังเปิดอยู่ใน tracker ภายใน
- **ยังไม่เลือก library/framework/provider** และยังไม่เริ่ม setup หรือ implementation — จะต้องคุยเรื่อง library, coding conventions และ scaffolding กับเจ้าของโปรเจกต์ก่อนเริ่มเขียนโค้ด
- **Prototype** เป็น HTML/CSS/JavaScript mock ที่เก็บข้อมูลใน `localStorage` ของเบราว์เซอร์ ใช้ดูแนวทาง UI และทดสอบแนวคิดเท่านั้น ไม่ใช่ระบบจริงและไม่ใช่หลักฐานว่า acceptance ผ่าน
- **สิ่งที่ยังต้องพิสูจน์/ตัดสิน** เช่น free-tier/พื้นที่เก็บข้อมูล, backup/restore, transport ของ realtime, auth library และรายละเอียด contract ที่ยังเป็นร่าง — ดู [open questions](docs/open-questions.md) และ [STATUS](docs/STATUS.md)

## ลำดับแผนงาน (Roadmap)

| Phase | ขอบเขต |
| --- | --- |
| 0 — Grill & Documentation | เก็บข้อกำหนด/สิทธิ์/UX/สถาปัตยกรรม/API/ops/QA ให้พร้อมก่อนเขียนโค้ด |
| 1 — Project Setup | scaffold โปรเจกต์, dependencies, env, CI และเครื่องมือพื้นฐาน |
| 2 — Foundation | บัญชี/คำเชิญ/session, Family/Group/roles, Member, media pipeline, audit และ jobs |
| 3 — Family Tree & Life Book | ผังครอบครัว, โปรไฟล์, Life Book |
| 4 — Memory Boards & Realtime | บอร์ดความทรงจำและการแก้ไขร่วมกัน |
| 5 — Memories | เรื่องเล่า/อัลบั้ม/ภาพเป็นฉาก |
| 6 — MVP Release Readiness | ทดสอบ security/a11y/performance/staging/restore drill และเตรียมเปิดใช้ |
| 7 — Should Features | On This Day เว็บ และ Time Capsule (LINE แยกภายหลัง) |

รายละเอียดทั้งหมดอยู่ใน [roadmap](docs/roadmap.md)

## เริ่มอ่านจากไหน

| เอกสาร | เนื้อหา |
| --- | --- |
| [ดัชนีเอกสาร](docs/INDEX.md) | รายการเอกสารทั้งหมดของโปรเจกต์และลำดับการอ่าน |
| [STATUS](docs/STATUS.md) | สถานะงานล่าสุด จุดเริ่มทำงานต่อ และสิ่งที่ยังค้าง |
| [Requirements](docs/requirements.md) | ข้อกำหนดปัจจุบันและตารางแทนที่ข้อความเก่า |
| [Open questions](docs/open-questions.md) | ประเด็นที่ยังไม่ตัดสินใจ/รอวิจัย |
| [Glossary](GLOSSARY.md) | คำศัพท์โดเมนกลางของโปรเจกต์ |
| [ADRs](docs/adr/) | บันทึกการตัดสินใจเชิงสถาปัตยกรรม/ผลิตภัณฑ์ |
| [Roadmap](docs/roadmap.md) | ขอบเขตและเกณฑ์ผ่านของแต่ละ Phase |
| [Prototype](prototype/README.md) | วิธีดู mock และข้อจำกัดของ prototype |
| [Agent workflow](docs/agents/workflow.md) | วิธีทำงาน/ส่งต่อสำหรับ agent หรือผู้ร่วมพัฒนา |

> `Our_Roots_SRS.md` เก็บไว้เป็น baseline เดิม ไม่ใช่ข้อกำหนดล่าสุดเพียงลำพัง — ให้ยึด [requirements](docs/requirements.md) และ ADR/คำตอบที่ยืนยันแล้ว

## ลองดู Prototype

Prototype เป็นไฟล์ static อยู่ในโฟลเดอร์ [`prototype/`](prototype/README.md):

- เปิด `prototype/index.html` ด้วยเบราว์เซอร์ หรือเสิร์ฟโฟลเดอร์นี้ด้วย static file server แล้วเข้าเส้นทาง `#/boards` เป็นต้น
- ข้อมูลถูกเก็บใน `localStorage` ของเบราว์เซอร์เครื่องนั้น ไม่มี backend/ฐานข้อมูล/ระบบ auth จริง
- ยังไม่มีคำสั่ง install/build/run ของตัวระบบจริงใน repo เพราะยังไม่เริ่ม implementation
- ผลทดสอบและข้อจำกัดของ mock อยู่ใน [prototype/README.md](prototype/README.md); ไม่ใช่ผลทดสอบระบบ production

## โครงสร้าง Repository

| ตำแหน่ง | หน้าที่ |
| --- | --- |
| `docs/` | ข้อกำหนด, ADRs, สัญญา API ร่าง, แผน ops/QA และเอกสารประกอบ |
| `docs/adr/` | Architecture/Product Decision Records |
| `prototype/` | HTML/CSS/JS mock และ tests ของ prototype |
| `.scratch/product-docs/` | tickets, research, review, handoff และแผนทำงานภายใน (ไม่ใช่เอกสาร canonical ทั้งหมด) |
| `GLOSSARY.md` | คำศัพท์โดเมน |
| `Our_Roots_SRS.md` | SRS baseline เดิม (มีส่วนที่ถูกแทนที่แล้ว) |
| `AGENTS.md` | กฎการทำงานของ agent ใน repo นี้ |
| `asset/` | ไฟล์ภาพประกอบเดิมของเอกสาร/prototype |

## แนวทางการทำงานต่อ

- เริ่มที่ [STATUS](docs/STATUS.md) → [Agent workflow](docs/agents/workflow.md) → [Requirements](docs/requirements.md) และ [Open questions](docs/open-questions.md); ตรวจ `git status` และ ticket ล่าสุดก่อนแก้เอกสารเสมอ
- เอกสารและ comment ใน tracker เขียนภาษาไทยเป็นหลัก; ข้อกำหนดที่ขัดกันให้ดู ADR/คำตอบที่ยืนยันแล้ว/open questions ห้ามใช้ prototype หรือ research เก่าตัดสินผลิตภัณฑ์แทน
- ก่อนเริ่มเขียนโค้ดจริง ต้องมีรอบคุยและบันทึกข้อตกลงเรื่อง library, coding conventions และ project scaffolding กับเจ้าของโปรเจกต์ก่อน
- อย่าเพิ่มบริการเสียเงิน/paid plan หรือสมมติ provider/library จากเอกสาร research เดิมโดยไม่มีการยืนยัน

## สถานะการเผยแพร่

Repo นี้เป็นชุดเอกสารและ prototype สำหรับเตรียมพัฒนา ยังไม่พร้อมใช้งานจริงและยังไม่มี production deployment; รายละเอียดงานที่ค้าง/ถัดไปดูได้จาก [STATUS](docs/STATUS.md)
