# Our Roots — แพลตฟอร์มความทรงจำและผังครอบครัว

**Our Roots** (`family-memory-platform`) เป็นเว็บแอปสำหรับครอบครัวขนาดใหญ่หลายรุ่น ใช้บันทึกความสัมพันธ์ในครอบครัว ความทรงจำ รูปภาพ และวิดีโอ ให้ญาติทุกรุ่นดูและร่วมกันรักษาเรื่องราวของครอบครัวได้ โดยไม่ผูกบัญชีกับอีเมลหรือ LINE

> **สถานะโปรเจกต์:** อยู่ระหว่าง **Phase 0 — วางแผนและจัดทำข้อกำหนด** ยังไม่มีระบบ production และยังไม่เริ่มเขียนโค้ดจริง; เอกสาร contract หลายส่วนยังเป็นร่าง/รอ freeze; prototype ปัจจุบันเป็น mock เท่านั้น

## Project Overview

**ปัญหา:** เรื่องราวและความสัมพันธ์ของครอบครัวใหญ่หลายรุ่นมักกระจัดกระจายอยู่ตามแชต โทรศัพท์ และความจำของแต่ละคน ทำให้คนรุ่นหลังค้นหา/สานต่อประวัติครอบครัวได้ยาก และแอปทั่วไปมักบังคับสมัครผ่านอีเมล/LINE หรือมีค่าใช้จ่ายรายเดือน

**แนวทางของ Our Roots:**
- รวมผังครอบครัว โปรไฟล์สมาชิก และความทรงจำไว้ในพื้นที่เดียวของครอบครัว
- ให้สมาชิกทุกคนรวมผู้สูงอายุ/ผู้ใช้ทั่วไปสร้างและร่วมเพิ่มเนื้อหาได้ โดยมีสิทธิ์และ consent ที่ชัดเจน
- ใช้บัญชีที่ผู้ดูแลออกให้ (invite + passphrase + session) ไม่ต้องมีอีเมล/LINE
- ตั้งเป้าใช้งานฟรีในระดับบริการตั้งต้น (งบ 0 บาท) และออกแบบสำหรับครอบครัวใหญ่ 1 ตระกูล/กลุ่มย่อย โดยรองรับผู้แก้บอร์ดพร้อมกัน 10 คนในบอร์ดเดียว
- วางแผนทั้งเว็บและมือถือผ่านเบราว์เซอร์; ยังไม่เลือก technology stack หรือ provider ในขั้นเอกสาร

**สถานะปัจจุบัน:**
- Phase 0.2 — กำลังปิดข้อกำหนด/สัญญา API (ticket ภายใน repo: 19 API contract เป็นงานหลัก; Ops20 และ QA21 ยังเปิด)
- ยังไม่เลือก library/framework/provider และยังไม่เริ่ม setup หรือ implementation — ต้องมีรอบคุยและบันทึกข้อตกลงเรื่อง library, coding conventions และ scaffolding กับเจ้าของโปรเจกต์ก่อนเขียนโค้ด
- Prototype ปัจจุบันเป็น HTML/CSS/JavaScript mock ที่เก็บข้อมูลใน `localStorage` ของเบราว์เซอร์ ใช้ดูแนวทาง UI เท่านั้น ไม่ใช่ระบบจริง

## Features

สถานะ: **planned/ออกแบบในเอกสาร** ทั้งหมด ยังไม่มี implementation จริง

| หมวด | ความสามารถที่วางแผน |
| --- | --- |
| ผังครอบครัว | Member Profile แบบเรียบง่าย, ความสัมพันธ์พ่อแม่–ลูก/คู่, sibling order, generation override, tree root ระดับ Family/Group, แสดงผังหลายรุ่น |
| Life Book | หน้ารวมโปรไฟล์สมาชิก + Memories ที่แท็กอัตโนมัติ เรียงตาม Event Date และกรองตามสิทธิ์ |
| Memory Boards | กระดานความทรงจำประจำ Family, ธีม 3 แบบ, วัตถุ 5 ชนิด (รูป/ข้อความ/โน้ต/แท็กสมาชิก/สติ๊กเกอร์), reaction, archive/delete, Undo/Redo และการแก้ร่วมกันแบบ realtime |
| Memories | เรื่องเล่าแบบอัลบั้มหรือภาพเป็นฉาก, รูป/วิดีโอ, หมวด 3 ธีม/2 รูปแบบ, ผู้ชม Family หรือกลุ่มย่อย, publish/unpublish/archive/delete, Like, self-untag และ consent |
| Media | อัปโหลดตาม context, รองรับภาพนิ่ง JPEG/PNG/WebP/HEIF-HEIC และวิดีโอ MP4 H.264/AAC ตามข้อจำกัด, processing/readiness, คลังที่กรองสิทธิ์ปัจจุบัน, reuse, hide/unhide, consent hold |
| On This Day (เว็บ) | ย้อนดูความทรงจำในวัน/เดือนเดียวกันตาม timezone ของ Family พร้อมซ่อนเฉพาะตัว; LINE อยู่นอก scope รุ่นแรก |
| Time Capsule | เก็บข้อความ/รูป/วิดีโอส่งถึงผู้รับในอนาคต, ผู้รับต้องเป็น User ใน Family, ล็อกหลังถึงกำหนด, แจ้งเตือนบนเว็บและ acknowledgement ต่อผู้รับ |
| บัญชี/Session | Invite รายคน + activation code + passphrase, จำเครื่อง/ไม่จำเครื่อง, recovery codes, ระงับ/เปิดใช้บัญชี, หลาย Family ผ่าน creation grant |
| สิทธิ์/ความเป็นส่วนตัว | Roles 7 แบบตาม scope, capability override/deny เฉพาะงานบริหาร, consent, export/ลบ/ซ่อน/แก้ข้อมูล, blind restore, retention/audit |

รายละเอียดข้อกำหนด: [Requirements](docs/requirements.md) · [Glossary](GLOSSARY.md) · [ADRs](docs/adr/)

## Tech Stack

> **ยังไม่กำหนด / ยังไม่เลือก** — repo นี้อยู่ในขั้นเอกสารและ prototype จึงยังไม่มี production code, framework, database หรือ hosting decision

| ชั้น | สถานะปัจจุบัน |
| --- | --- |
| ภาษา/Framework ฝั่งระบบจริง | ยังไม่ยืนยัน — ต้องคุยในรอบ library/coding conventions ก่อน Phase 1 |
| Database | ยังไม่มี — prototype ใช้ `localStorage` ของเบราว์เซอร์เท่านั้น |
| Auth/Media/Realtime/Hosting | ยังไม่เลือก; research เดิมใน `.scratch/product-docs/research/` เป็นข้อมูลประกอบ ไม่ใช่การตัดสินใจ |
| Prototype | HTML + CSS + JavaScript (Vanilla) แบบ static ไม่มี build step |

แนวทางที่วางไว้ใน [Roadmap](docs/roadmap.md) เป็นเพียงขอบเขต Phase ไม่ใช่การยืนยัน stack; รายการที่ต้องตัดสินก่อนเริ่มโค้ดอยู่ใน [open questions](docs/open-questions.md) และ [STATUS](docs/STATUS.md)

## Prerequisites

**สำหรับอ่าน/พัฒนาเอกสารรอบนี้:**
- Git
- Text editor หรือ Markdown viewer ใดก็ได้ (ไม่บังคับ)

**สำหรับลอง Prototype:**
- เบราว์เซอร์รุ่นใหม่ (Chrome, Edge, Firefox หรือ Safari) รองรับ JavaScript และ `localStorage`
- Node.js (ถ้าต้องการรัน prototype tests) — ใช้ `node --test` ที่มีในตัว ไม่ต้องติดตั้ง dependency เพิ่ม

**สำหรับตัวระบบจริงในอนาคต:**
- ยังไม่กำหนด version ของ Node.js, package manager, database หรือ environment variables — จะระบุใน README/เอกสาร setup เมื่อตัดสิน stack ใน Phase 1

## Installation

**Clone repository:**
```bash
git clone https://github.com/Sarunyamk/family-memory-platform.git
cd family-memory-platform
```

**ติดตั้ง dependencies:**
- ปัจจุบัน **ไม่มี** `package.json`/dependency ของตัวระบบจริง จึงไม่ต้องรัน `npm install` หรือคำสั่งติดตั้งใด ๆ
- Prototype และ tests ใช้ไฟล์ static/Node built-in เท่านั้น เปิดใช้ได้ทันทีหลัง clone

> หมายเหตุ: ข้อความนี้จะอัปเดตเมื่อเริ่ม Phase 1 (setup project จริง)

## Configuration

- **Environment variables / secrets:** ยังไม่มีรายการ `.env` หรือค่าที่ต้องตั้งสำหรับรอบเอกสาร; repo ตั้ง `.gitignore` ให้ไม่ commit `.env`, `.env.*` และ `node_modules/` โดยมีไว้เผื่อการตั้งค่าในอนาคต
- **Database:** ยังไม่มี database จริงให้ตั้งค่า; prototype เก็บข้อมูลใน `localStorage` ของเบราว์เซอร์เครื่องนั้น
- **External APIs:** ยังไม่มีการเชื่อมต่อ API ภายนอก; provider/credential ทั้งหมดจะตัดสินหลังรอบ library/ops และต้องไม่ commit secret ลง repo
- **Prototype:** ไม่ต้องตั้งค่าใด ๆ; ถ้าต้องการรีเซ็ตข้อมูล mock ให้ล้าง site data/localStorage ของเบราว์เซอร์ใน origin ที่เปิด (ระบบไม่ auto reset ข้อมูลผู้ใช้)

## Running the Project

**ตัวระบบจริง:** ยังไม่มีคำสั่ง run เพราะยังไม่เริ่ม implementation; จะเพิ่ม scripts/คำสั่ง development ใน Phase 1

**Prototype (mock ที่มีอยู่):**
- เปิดไฟล์ [`prototype/index.html`](prototype/index.html) ด้วยเบราว์เซอร์โดยตรง (ใช้ hash route เช่น `prototype/index.html#/boards`) หรือเสิร์ฟโฟลเดอร์ repo/prototype ด้วย static file server ที่มีอยู่
- Prototype ไม่มี backend, auth จริง หรือ realtime multi-client; ข้อมูลเก็บใน `localStorage` ของเบราว์เซอร์
- วิธีลองและข้อจำกัดโดยละเอียด: [prototype/README.md](prototype/README.md)

**รัน Prototype tests (ไม่ต้องติดตั้ง dependency):**
```bash
node --test prototype/tests/board-space.test.cjs
```

## Project Structure

| Path | หน้าที่ |
| --- | --- |
| `docs/` | ข้อกำหนดปัจจุบัน, ADRs, สัญญา API ร่าง, แผน ops/QA และเอกสารประกอบ |
| `docs/adr/` | Architecture/Product Decision Records (ADR-0001–0034) |
| `docs/agents/` | กฎการทำงานของ agent, workflow, domain docs และ issue tracker |
| `docs/INDEX.md` | ดัชนีเอกสารทั้งหมดและลำดับการอ่าน |
| `prototype/` | HTML/CSS/JavaScript mock และ tests ของ prototype |
| `prototype/tests/` | ชุดทดสอบ mock (Node built-in test runner) |
| `.scratch/product-docs/` | tickets, research, review, handoff, freeze/sign-off artifacts ภายใน (ไม่ใช่ canonical ทั้งหมด) |
| `asset/` | ไฟล์ภาพประกอบเดิมของเอกสาร/prototype |
| `README.md` | หน้าแรกของโปรเจกต์สำหรับผู้เข้ามาดู repo |
| `AGENTS.md` | กฎการทำงานของ coding agent ใน repo นี้ |
| `GLOSSARY.md` | คำศัพท์โดเมนกลาง |
| `Our_Roots_SRS.md` | SRS baseline เดิม (มีข้อความที่ถูกแทนที่แล้ว; ไม่ใช่ข้อกำหนดล่าสุดเพียงลำพัง) |
| `.gitignore` | กฎไม่ commit dependencies, build output, env และไฟล์ชั่วคราว |

## Build & Deployment

- **Build ของตัวระบบจริง:** ยังไม่มี pipeline/build script และยังไม่เลือก stack — จะเพิ่มใน Phase 1/6 ตาม [Roadmap](docs/roadmap.md)
- **Deployment:** ยังไม่มีการ deploy ขึ้น server ใด; ยังไม่มี production URL หรือขั้นตอน release
- **Prototype:** เป็น static files ไม่ต้อง build/deploy — เปิดดูในเครื่องได้ทันที
- **Ops/Go-live:** แผน backup/restore, monitoring, incident, staging/production และ go-live checklist อยู่ใน ticket 20/Ops (ยังเปิด) และ [STATUS](docs/STATUS.md)

## Git Workflow

**ปัจจุบัน (ช่วงเอกสาร):**
- Branch หลัก: `main`; remote: `origin` → `https://github.com/Sarunyamk/family-memory-platform.git`
- ทำงานเป็น commit ย่อยบน `main` และ push ขึ้น `origin/main` ตามที่เจ้าของโปรเจกต์อนุญาต
- Commit message ที่ใช้อยู่ใน repo: `docs: ...` (อธิบายสิ่งที่เปลี่ยนแบบสั้นชัด); แนะนำ conventional prefixes ในอนาคต เช่น `feat:`, `fix:`, `test:`, `chore:`
- ก่อน commit: ตรวจ `git status`, ตรวจลิงก์/ตาราง/ whitespace (`git diff --check`) และอัปเดต `docs/STATUS.md`/ticket ตาม workflow
- ห้าม commit secret, `.env`, ไฟล์ build หรือ dependency โดยไม่ตั้งใจ

**Pull Request / Branch (อนาคต):**
- ยังไม่มี branch protection หรือข้อตกลง PR flow เป็นทางการ; เมื่อเริ่ม implementation แนะนำใช้ branch ตามงาน เช่น `feat/<scope>`, `fix/<scope>`, `docs/<scope>` และเปิด PR พร้อมสรุปการทดสอบ/เอกสารอัปเดต
- รายละเอียด workflow ของ agent/ผู้ร่วมพัฒนา: [docs/agents/workflow.md](docs/agents/workflow.md), [AGENTS.md](AGENTS.md)

## Testing

- **Prototype tests (มีอยู่):** `node --test prototype/tests/board-space.test.cjs` — ชุดทดสอบ mock รุ่นก่อนหน้า (ผลล่าสุดที่บันทึกไว้ 15/15) ตรวจ model ของบอร์ดใน VM แยก ไม่ใช่ acceptance ของระบบจริง; ดู [prototype/tests/README.md](prototype/tests/README.md) และ [prototype/README.md](prototype/README.md)
- **Prototype syntax check:** `node --check <file.js>` สำหรับไฟล์ JavaScript ของ prototype (ดูรายละเอียดใน prototype README)
- **ตัวระบบจริง:** ยังไม่มี unit/integration/E2E/security/a11y/performance tests เพราะยังไม่เริ่ม implementation; แผนทดสอบและเกณฑ์ตรวจรับอยู่ใน [ticket 21 (.scratch)](.scratch/product-docs/issues/21-testing-accessibility-performance.md) และ [trace matrix ร่าง](docs/api-trace-matrix.md)
- ทุก scenario ในเอกสารเป็น **Planned** จนกว่าจะมี implementation และผลรันจริง

## System Architecture

**สถานะ:** ยังไม่มี architecture/schema ที่ implement จริง — ภาพรวมด้านล่างเป็นขอบเขตเชิงแนวคิดจากเอกสาร requirements/ADRs/contracts ที่ต้อง freeze ก่อนเขียนโค้ด

- **Prototype ปัจจุบัน:** static client (HTML/CSS/JS) + `localStorage`; ไม่มี backend, database, auth หรือ realtime server
- **ระบบที่วางแผน (conceptual):**
  - Web client สำหรับ Member/Family/Boards/Memories/Should features
  - Application/API layer ที่ตรวจ session, roles, consent, ownership, quota และ revision ทุกคำสั่ง (ดู [API contract ร่าง](docs/api-contract.md) และ [action map](docs/api-action-map.md))
  - Data/storage layer สำหรับข้อมูลครอบครัวและไฟล์สื่อ พร้อม retention/cleanup/backup (ยังไม่เลือก database/storage/provider)
  - Auth/session layer แบบ local invite + passphrase + session (ดู [authentication](docs/authentication.md), [ADR-0009](docs/adr/0009-local-invite-login-and-device-sessions.md))
  - Realtime collaboration สำหรับ Board (transport/provider ยังไม่เลือก; logical contract ที่ [board-realtime-contract-draft.md](docs/board-realtime-contract-draft.md))
  - Ops layer: backup/restore, monitoring, cleanup jobs (ยังเป็น Planned; ดู ticket 20 และ [STATUS](docs/STATUS.md))
- **ข้อมูล/ความสัมพันธ์:** concepts หลักอยู่ใน [requirements](docs/requirements.md), [permissions](docs/permissions.md), [GLOSSARY](GLOSSARY.md) และ ADRs; ER Diagram/architecture data model ยังไม่จัดทำจนกว่า stack/architecture จะ freeze

## API Documentation

- **API ของระบบจริง:** ยังไม่มี backend/API ที่ implement และยังไม่มี Swagger/OpenAPI endpoint ให้เปิดใช้
- **สัญญา API ร่าง (สำหรับ review/freeze):**
  - [api-contract.md](docs/api-contract.md) — หลักการกลาง guards/error/revision/idempotency
  - [api-action-map.md](docs/api-action-map.md) — route/action map ร่าง
  - [api-action-contract.md](docs/api-action-contract.md) + [api-action-contract-modules.md](docs/api-action-contract-modules.md) — รายละเอียดต่อ action
  - [api-cross-cutting-contract.md](docs/api-cross-cutting-contract.md), [api-routing-conventions.md](docs/api-routing-conventions.md), [api-field-conventions.md](docs/api-field-conventions.md), [api-parameter-register.md](docs/api-parameter-register.md)
  - [api-freeze-checklist.md (.scratch)](.scratch/product-docs/api-freeze-checklist.md) และ [api-signoff-sheet.md (.scratch)](.scratch/product-docs/api-signoff-sheet.md) — สิ่งที่ยังต้องตัดสิน/ลงนามก่อน freeze
- **Swagger/OpenAPI ทางการ:** จะเพิ่มเมื่อเริ่ม implementation/contract freeze; ปัจจุบันให้ใช้เอกสารร่างข้างต้น

## Troubleshooting

**Prototype:**
- เปิดแล้วไม่พบบอร์ด: ต้องใช้ hash route เช่น `prototype/index.html#/boards` และเปิดผ่านเบราว์เซอร์ที่มี JavaScript เปิดอยู่
- ข้อมูล mock ไม่ตรง/ต้องการเริ่มใหม่: ล้าง site data หรือ `localStorage` ของ origin ที่เปิด (ระบบไม่ auto reset ข้อมูลผู้ใช้)
- `node --test prototype/tests/board-space.test.cjs` รันไม่ได้: ตรวจว่าได้ติดตั้ง Node.js และรันจาก repository root
- รูปภาพ/ฟีเจอร์บางส่วนใน prototype เป็นตัวอย่าง mock ไม่ใช่ media pipeline/realtime จริง — ดู [prototype limitations](prototype/README.md)

**เอกสาร:**
- หากเอกสารขัดกัน ให้ยึด [requirements](docs/requirements.md) + ADR/คำตอบที่ยืนยันแล้ว + [open questions](docs/open-questions.md); prototype/research ไม่ใช่ข้อกำหนดสุดท้าย
- ลิงก์เอกสารภายในใช้ relative path; หากย้ายไฟล์ต้องอัปเดตลิงก์และตรวจ `git diff --check`

**ระบบจริง:** ยังไม่มีระบบให้ troubleshoot เพราะยังไม่เริ่ม implementation

## Maintainers

- **Project owner / repository owner:** Sarunyamk (GitHub: [@Sarunyamk](https://github.com/Sarunyamk))
- **Documentation/planning assistant:** OpenCode (AI coding agent ที่ช่วยร่างและตรวจเอกสารตาม workflow ใน repo นี้)
- การเปลี่ยนแปลงสำคัญควรอัปเดต ticket/ADR/STATUS และผ่านการยืนยันจากเจ้าของโปรเจกต์ตามขอบเขตงาน; ยังไม่มีทีม maintainer หลายคนหรือช่องทางติดต่ออย่างเป็นทางการอื่น

## Related Documents

| เอกสาร | ลิงก์ |
| --- | --- |
| ดัชนีเอกสารทั้งหมด | [docs/INDEX.md](docs/INDEX.md) |
| SRS baseline เดิม | [Our_Roots_SRS.md](Our_Roots_SRS.md) |
| Requirements ปัจจุบัน | [docs/requirements.md](docs/requirements.md) |
| Open questions | [docs/open-questions.md](docs/open-questions.md) |
| STATUS (งานล่าสุด/จุดเริ่มต่อ) | [docs/STATUS.md](docs/STATUS.md) |
| Roadmap | [docs/roadmap.md](docs/roadmap.md) |
| Glossary | [GLOSSARY.md](GLOSSARY.md) |
| ADRs | [docs/adr/](docs/adr/) |
| Agent workflow / domain / issue tracker | [docs/agents/workflow.md](docs/agents/workflow.md), [docs/agents/domain.md](docs/agents/domain.md), [docs/agents/issue-tracker.md](docs/agents/issue-tracker.md) |
| Prototype + limitations | [prototype/README.md](prototype/README.md) |
| API freeze checklist / sign-off | [.scratch/product-docs/api-freeze-checklist.md](.scratch/product-docs/api-freeze-checklist.md), [.scratch/product-docs/api-signoff-sheet.md](.scratch/product-docs/api-signoff-sheet.md) |
| Research notes (ข้อมูลประกอบ ไม่ใช่ decision) | [.scratch/product-docs/research/](.scratch/product-docs/research/) |
| Phase 0.3 drafts | [Architecture/data model](docs/architecture-data-model-draft.md), [UX flows](docs/ux-flows-draft.md), [Test plan](docs/test-plan-draft.md), [Ops/go-live plan](docs/ops-go-live-draft.md), [Implementation task breakdown](docs/implementation-tasks-draft.md), [FR/AC→Task→Test trace](docs/fr-ac-task-test-trace-draft.md) |
| ER Diagram / Architecture data model | **ร่าง:** [architecture-data-model-draft.md](docs/architecture-data-model-draft.md) (logical ER diagram §2.1 + entities/invariants; ยังไม่ freeze schema/DB) |
| Swagger / OpenAPI | **ยังไม่มี** — รอ implementation/contract freeze |
| Wayfinder map | [.scratch/product-docs/map.md](.scratch/product-docs/map.md) |
| Pre-code plan | [.scratch/product-docs/pre-code-plan.md](.scratch/product-docs/pre-code-plan.md) |
