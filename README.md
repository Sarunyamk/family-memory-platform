# Our Roots — แพลตฟอร์มความทรงจำและผังครอบครัว

**Our Roots** (`family-memory-platform`) เป็นเว็บแอปสำหรับครอบครัวขนาดใหญ่หลายรุ่น ใช้บันทึกความสัมพันธ์ในครอบครัว ความทรงจำ รูปภาพ และวิดีโอ ให้ญาติทุกรุ่นดูและร่วมกันรักษาเรื่องราวของครอบครัวได้ โดยไม่ผูกบัญชีกับอีเมลหรือ LINE

> **สถานะโปรเจกต์ (อัปเดต 2026-12-23):** ✅ **Phase 0 gate ผ่าน** — v1 ข้อกำหนด/สัญญา API/โมเดลข้อมูล/ops/QA ถูก freeze ใน [ADR-0046](docs/adr/0046-v1-freeze-and-phase0-gate.md) พร้อมหลักฐาน EV-001–EV-021; **ขั้นถัดไปคือ Phase 1 — Project Setup/scaffold ซึ่งยังไม่เริ่มใน commit นี้** (ยังไม่มี `package.json`/source code ของโปรเจกต์จริง); runtime gates ที่ต้องผ่านก่อนเปิดใช้งานอยู่ใน ADR-0046 §5; prototype เดิมยังเป็น mock เท่านั้น

## Project Overview

**ปัญหา:** เรื่องราวและความสัมพันธ์ของครอบครัวใหญ่หลายรุ่นมักกระจัดกระจายอยู่ตามแชต โทรศัพท์ และความจำของแต่ละคน ทำให้คนรุ่นหลังค้นหา/สานต่อประวัติครอบครัวได้ยาก และแอปทั่วไปมักบังคับสมัครผ่านอีเมล/LINE หรือมีค่าใช้จ่ายรายเดือน

**แนวทางของ Our Roots:**
- รวมผังครอบครัว โปรไฟล์สมาชิก และความทรงจำไว้ในพื้นที่เดียวของครอบครัว
- ให้สมาชิกทุกคนรวมผู้สูงอายุ/ผู้ใช้ทั่วไปสร้างและร่วมเพิ่มเนื้อหาได้ โดยมีสิทธิ์และ consent ที่ชัดเจน
- ใช้บัญชีที่ผู้ดูแลออกให้ (invite + passphrase + session) ไม่ต้องมีอีเมล/LINE
- ตั้งเป้าใช้งานฟรีในระดับบริการตั้งต้น (งบ 0 บาท) และออกแบบสำหรับครอบครัวใหญ่ 1 ตระกูล/กลุ่มย่อย โดยรองรับผู้แก้บอร์ดพร้อมกัน 10 คนในบอร์ดเดียว
- วางแผนทั้งเว็บและมือถือผ่านเบราว์เซอร์; เลือกแนวทาง stack แล้ว (TypeScript + Next.js full-stack, Neon/Prisma, Cloudflare, Vercel) ตาม [ADR-0035](docs/adr/0035-tech-stack-libraries-conventions-and-scaffold.md) แต่ยังไม่ติดตั้ง/implement

**สถานะปัจจุบัน:**
- ✅ Phase 0 — เสร็จ/ผ่าน gate 2026-12-23 → [ADR-0046](docs/adr/0046-v1-freeze-and-phase0-gate.md); ข้อกำหนด/contract/schema/ops/QA v1 frozen; หลักฐาน Phase 0 อยู่ใน [proof-evidence-log](docs/proof-evidence-log.md) (EV-001–EV-021)
- **ขั้นถัดไป:** Phase 1 — Project Setup/scaffold (ยังไม่เริ่ม scaffold/install/เขียนโค้ดใน repo นี้); รอบ techstack/library/coding conventions/scaffold ตกลงแล้ว → [ADR-0035](docs/adr/0035-tech-stack-libraries-conventions-and-scaffold.md), [Tech Stack](docs/tech-stack.md), [Coding Conventions](docs/coding-conventions.md)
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

> **ยืนยันแนวทางแล้ว 2026-12-22** — [ADR-0035](docs/adr/0035-tech-stack-libraries-conventions-and-scaffold.md) · [Tech Stack](docs/tech-stack.md) · [Coding Conventions](docs/coding-conventions.md); v1 frozen + Phase 0 gate ผ่าน 2026-12-23 ([ADR-0046](docs/adr/0046-v1-freeze-and-phase0-gate.md)); **ยังไม่ติดตั้ง dependency/ไม่มี `package.json`/ยังไม่เริ่ม scaffold ใน repo — Phase 1 ถัดไป**

| ชั้น | แนวทางที่ยืนยัน |
| --- | --- |
| ภาษา/Framework | TypeScript strict + Next.js (App Router) full-stack single app — client และ server |
| Hosting/Runtime | Vercel Hobby (Node runtime) + pnpm/Node.js LTS (ตรวจ pin ตอน scaffold) |
| Database/ORM | Neon Postgres + Prisma 7 (local/dev DB = Neon branch ผ่าน MCP/env — ไม่ใช้ Docker) |
| Auth | Better Auth บน DB เดียวกัน + ตาราง invite/activation/recovery ของเราเอง (รอ OQ-13 proof) |
| Storage/Media | Cloudflare R2 (private) + Sharp/FFmpeg/ffprobe (ต้องพิสูจน์ HEIC/free-tier/license) |
| Realtime | Cloudflare Durable Objects + WebSocket (server-authoritative; ต้องพิสูจน์ capacity/revoke) |
| UI/state/testing | React 19 + Tailwind CSS 4 + shadcn/ui (Base UI) + Motion + RHF/Zod + TanStack Query + Zustand + React Flow/ELK + react-konva/Konva; Vitest + Playwright + axe + GitHub Actions; ESLint + Prettier |
| Jobs | Vercel Schedules (public beta) + `waitUntil` |
| Prototype | HTML + CSS + JavaScript (Vanilla) แบบ static + `localStorage` ไม่มี build step (ไม่ใช่ stack production) |

รายละเอียดและข้อที่ยังต้องพิสูจน์: [docs/tech-stack.md](docs/tech-stack.md) §5 · [open questions](docs/open-questions.md) · [STATUS](docs/STATUS.md)

## Prerequisites

**สำหรับอ่าน/พัฒนาเอกสารรอบนี้:**
- Git
- Text editor หรือ Markdown viewer ใดก็ได้ (ไม่บังคับ)

**สำหรับลอง Prototype:**
- เบราว์เซอร์รุ่นใหม่ (Chrome, Edge, Firefox หรือ Safari) รองรับ JavaScript และ `localStorage`
- Node.js (ถ้าต้องการรัน prototype tests) — ใช้ `node --test` ที่มีในตัว ไม่ต้องติดตั้ง dependency เพิ่ม

**สำหรับตัวระบบจริงในอนาคต (ยังไม่เริ่มติดตั้ง):**
- Windows สำหรับพัฒนา (ตามที่ผู้ใช้ยืนยัน) + Git
- Node.js LTS (research baseline: Node 26; ตรวจ pin ตอน scaffold) และ pnpm
- บัญชีที่ผู้ใช้ถือเอง: GitHub (มีแล้ว), Vercel Hobby, Cloudflare, Neon; การเชื่อม MCP/สร้าง resource จะทำเมื่อผู้ใช้อนุญาต
- ไม่ต้องติดตั้ง Docker — dev/test ใช้ Neon branch; ต้องมีอินเทอร์เน็ตและ connection string ใน env
- รายละเอียดเวอร์ชัน/คำสั่ง install จริงจะอัปเดตใน Phase 1 (IT-001) หลัง Phase 0 gate ผ่าน

## Installation

**Clone repository:**
```bash
git clone https://github.com/Sarunyamk/family-memory-platform.git
cd family-memory-platform
```

**ติดตั้ง dependencies:**
- ปัจจุบัน **ไม่มี** `package.json`/`pnpm-lock.yaml`/dependency ของตัวระบบจริง จึงไม่ต้องรัน `pnpm install` หรือคำสั่งติดตั้งใด ๆ
- Prototype และ tests ใช้ไฟล์ static/Node built-in เท่านั้น เปิดใช้ได้ทันทีหลัง clone
- แผน Phase 1: scaffold Next.js/TypeScript strict + pnpm + Tailwind/shadcn (Base UI) ตาม [ADR-0035](docs/adr/0035-tech-stack-libraries-conventions-and-scaffold.md); คำสั่งติดตั้งจริงจะเพิ่มเมื่อ scaffold สำเร็จ

> หมายเหตุ: ข้อความนี้จะอัปเดตเมื่อเริ่ม Phase 1 (setup project จริง)

## Configuration

- **Environment variables / secrets:** ยังไม่มีรายการ env หรือค่าที่ต้องตั้งที่ freeze; repo ตั้ง `.gitignore` ให้ไม่ commit `.env`, `.env.*` และ `node_modules/`; ผู้ใช้ถือบัญชี/คีย์เอง และ agent จะเตรียม checklist + โค้ดที่อ่านค่าจาก env (ห้าม secret ใน repo/client/log)
- **Database:** ยังไม่มี database จริงที่สร้าง/ตั้งค่า; แนวทางที่ยืนยันคือ Neon branch สำหรับ dev/test ผ่าน MCP/connection string เมื่อผู้ใช้อนุญาต (ไม่ใช้ Docker); prototype ยังเก็บข้อมูลใน `localStorage`
- **External APIs:** ยังไม่มีการเชื่อมต่อ API ภายนอกหรือ MCP; Cloudflare R2/Durable Objects, Neon และ Vercel จะตั้งค่าตอน Phase 1 หลังตรวจ checklist/โควตา; ไม่มี paid plan/อัปเกรดอัตโนมัติ
- **Prototype:** ไม่ต้องตั้งค่าใด ๆ; ถ้าต้องการรีเซ็ตข้อมูล mock ให้ล้าง site data/localStorage ของเบราว์เซอร์ใน origin ที่เปิด (ระบบไม่ auto reset ข้อมูลผู้ใช้)

## Running the Project

**ตัวระบบจริง:** ยังไม่มีคำสั่ง run เพราะยังไม่เริ่ม scaffold/implementation; แผน scripts ใน IT-001: `pnpm dev`, `build`, `start`, `lint`, `format:check`, `typecheck`, `test`, `test:e2e` (จะเพิ่มเมื่อ scaffold สำเร็จ)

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
| `docs/adr/` | Architecture/Product Decision Records (ADR-0001–0046) |
| `docs/tech-stack.md` | Stack/บริการ/บัญชี/ข้อที่ต้องพิสูจน์ที่ยืนยันแล้ว (ยังไม่ install) |
| `docs/phase0-proof-plan-draft.md` | แผนพิสูจน์ OQ-11/OQ-12/OQ-13/dependency/media/realtime (PROOF-01–07; ยังไม่มีผลรัน/บัญชี/MCP) |
| `docs/desk-check-official-2026-12-22.md` | ข้อเท็จจริงจากเอกสารทางการสำหรับเตรียม proof (ไม่ใช่ผลรัน/บัญชีจริง) |
| `docs/proof-evidence-log.md` | บันทึกหลักฐาน proof ที่เริ่มเก็บ (EV-001/EV-002 partial; ยังไม่มี install/runtime) |
| `docs/coding-conventions.md` | Coding/scaffold conventions และโครงสร้างเป้าหมาย |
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

**โครงสร้าง source ที่วางแผน (ยังไม่มีจริง — Feature-first + shared ตาม [Coding Conventions](docs/coding-conventions.md)):**

| Path (planned) | หน้าที่ |
| --- | --- |
| `src/app/` | Next.js App Router routes/layouts/route handlers/server actions |
| `src/features/<feature>/` | UI/hooks/schemas/server services ของแต่ละฟีเจอร์ |
| `src/components/` | shared components (รวม `components/ui`) |
| `src/domain/` | Zod schemas/types/enums/constants/invariants (SSOT) |
| `src/server/` | Prisma/authz/audit/jobs/adapters ฝั่ง server |
| `src/lib/` | utilities/config ที่ browser-safe |
| `prisma/` | schema/migrations/seed |
| `e2e/` | Playwright E2E |

## Build & Deployment

- **Build ของตัวระบบจริง:** ยังไม่มี pipeline/build script หรือ `package.json` — แนวทางที่ยืนยัน: Next.js บน Vercel Hobby (Node runtime), CI ด้วย GitHub Actions, Prisma/Neon, Cloudflare R2/DO และ Sharp/FFmpeg; จะสร้างใน Phase 1/IT-001–IT-002 ตาม [Roadmap](docs/roadmap.md)
- **Deployment:** ยังไม่มีการ deploy ขึ้น server ใด; ยังไม่มี production URL หรือขั้นตอน release; Vercel/Cloudflare/Neon resources จะสร้างหลังผู้ใช้อนุญาต MCP/ตั้งค่า env และผ่าน Phase 0 gate
- **Prototype:** เป็น static files ไม่ต้อง build/deploy — เปิดดูในเครื่องได้ทันที
- **Ops/Go-live:** แผน backup/restore, monitoring, incident, staging/production และ go-live checklist อยู่ใน ticket 20/Ops และ [ops-go-live-draft](docs/ops-go-live-draft.md) (ยังเปิด; capacity/free-tier ต้องพิสูจน์) — ดู [STATUS](docs/STATUS.md)

## Git Workflow

**ปัจจุบัน (ช่วงเอกสาร):**
- Branch หลัก: `main`; remote: `origin` → `https://github.com/Sarunyamk/family-memory-platform.git`
- ทำงานเป็น commit ย่อยบน `main` และ push ขึ้น `origin/main` ตามที่เจ้าของโปรเจกต์อนุญาต
- Commit message ที่ใช้อยู่ใน repo: `docs: ...` (อธิบายสิ่งที่เปลี่ยนแบบสั้นชัด); แนะนำ conventional prefixes ในอนาคต เช่น `feat:`, `fix:`, `test:`, `chore:`
- ก่อน commit: ตรวจ `git status`, ตรวจลิงก์/ตาราง/ whitespace (`git diff --check`) และอัปเดต `docs/STATUS.md`/ticket ตาม workflow
- ห้าม commit secret, `.env`, ไฟล์ build หรือ dependency โดยไม่ตั้งใจ

**Pull Request / Branch (อนาคต):**
- ยังไม่มี branch protection หรือข้อตกลง PR flow เป็นทางการ; เมื่อเริ่ม implementation แนะนำใช้ branch ตามงาน เช่น `feat/<scope>`, `fix/<scope>`, `docs/<scope>` และเปิด PR พร้อมสรุปการทดสอบ/เอกสารอัปเดต
- รายละเอียด workflow ของ agent/ผู้ร่วมพัฒนา: [docs/agents/workflow.md](docs/agents/workflow.md), [AGENTS.md](AGENTS.md), [Coding Conventions](docs/coding-conventions.md)

## Testing

- **Prototype tests (มีอยู่):** `node --test prototype/tests/board-space.test.cjs` — ชุดทดสอบ mock รุ่นก่อนหน้า (ผลล่าสุดที่บันทึกไว้ 15/15) ตรวจ model ของบอร์ดใน VM แยก ไม่ใช่ acceptance ของระบบจริง; ดู [prototype/tests/README.md](prototype/tests/README.md) และ [prototype/README.md](prototype/README.md)
- **Prototype syntax check:** `node --check <file.js>` สำหรับไฟล์ JavaScript ของ prototype (ดูรายละเอียดใน prototype README)
- **ตัวระบบจริง (planned):** ยังไม่มี tests/implementation; เครื่องมือที่ยืนยันแนวทางคือ Vitest (unit/integration), Playwright (E2E/device/multi-client), `@axe-core/playwright` (a11y) และ GitHub Actions CI บน Neon test branch; แผน/เกณฑ์อยู่ใน [test-plan-draft](docs/test-plan-draft.md), [ticket 21 (.scratch)](.scratch/product-docs/issues/21-testing-accessibility-performance.md), [trace matrix ร่าง](docs/api-trace-matrix.md)
- ทุก scenario ในเอกสารเป็น **Planned** จนกว่าจะมี implementation และผลรันจริง

## System Architecture

**สถานะ:** ยังไม่มี implementation จริง — stack/บริการยืนยันแนวทางแล้ว (2026-12-22) แต่ schema/API/architecture ยังต้อง review/freeze ก่อนเขียนโค้ด

- **Prototype ปัจจุบัน:** static client (HTML/CSS/JS) + `localStorage`; ไม่มี backend, database, auth หรือ realtime server
- **แนวทางระบบที่จะสร้าง (confirmed direction — ยังไม่ install/implement):**
  - Web client + application/API ใน Next.js (App Router) full-stack single app บน Vercel Hobby; ตรวจ session/roles/consent/ownership/quota/revision ที่ server ทุกคำสั่ง (ดู [API contract ร่าง](docs/api-contract.md) และ [action map](docs/api-action-map.md))
  - Data/storage: Prisma 7 + Neon Postgres; ไฟล์หลัก/สื่อ private บน Cloudflare R2; retention/cleanup/backup ยังเป็น Planned/Ops20
  - Auth/session: Better Auth บน DB เดียวกัน + ตาราง invite/activation/recovery ของเราเอง (ADR-0009; OQ-13 proof pending; ดู [authentication](docs/authentication.md))
  - Realtime บอร์ด: Cloudflare Durable Objects + WebSocket แบบ server-authoritative (logical contract [board-realtime-contract-draft.md](docs/board-realtime-contract-draft.md); capacity/revoke proof pending)
  - Media/Jobs: Sharp + FFmpeg/ffprobe; Vercel Schedules + `waitUntil` (ดู [tech-stack](docs/tech-stack.md))
  - Ops layer: backup/restore, monitoring, cleanup jobs (Planned; ticket 20 และ [ops-go-live-draft](docs/ops-go-live-draft.md))
- **ข้อมูล/ความสัมพันธ์:** concepts หลักอยู่ใน [requirements](docs/requirements.md), [permissions](docs/permissions.md), [GLOSSARY](GLOSSARY.md) และ ADRs; logical ER diagram/entities อยู่ใน [architecture-data-model-draft.md](docs/architecture-data-model-draft.md) (schema/field/index ยังไม่ freeze)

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

**ระบบจริง:** ยังไม่มีระบบให้ troubleshoot เพราะยังไม่เริ่ม scaffold/implementation; ยังไม่มี `package.json`/dependencies ให้ติดตั้ง และยังไม่มีการเชื่อม MCP/Vercel/Cloudflare/Neon — อย่ารัน `pnpm install`/`prisma migrate` คาดหวังผลก่อน Phase 1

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
| ADRs | [docs/adr/](docs/adr/) (รวม [ADR-0035](docs/adr/0035-tech-stack-libraries-conventions-and-scaffold.md)) |
| Tech Stack ที่ยืนยัน (ยังไม่ install) | [docs/tech-stack.md](docs/tech-stack.md) |
| แผนพิสูจน์ Phase 0 ร่าง (ยังไม่มีผลรัน) | [docs/phase0-proof-plan-draft.md](docs/phase0-proof-plan-draft.md) |
| Coding conventions & scaffold | [docs/coding-conventions.md](docs/coding-conventions.md) |
| Agent workflow / domain / issue tracker | [docs/agents/workflow.md](docs/agents/workflow.md), [docs/agents/domain.md](docs/agents/domain.md), [docs/agents/issue-tracker.md](docs/agents/issue-tracker.md) |
| Prototype + limitations | [prototype/README.md](prototype/README.md) |
| API freeze checklist / sign-off | [.scratch/product-docs/api-freeze-checklist.md](.scratch/product-docs/api-freeze-checklist.md), [.scratch/product-docs/api-signoff-sheet.md](.scratch/product-docs/api-signoff-sheet.md) |
| Research notes (ข้อมูลประกอบ ไม่ใช่ decision) | [.scratch/product-docs/research/](.scratch/product-docs/research/) |
| Phase 0.3 drafts | [Architecture/data model](docs/architecture-data-model-draft.md), [UX flows](docs/ux-flows-draft.md), [UI/Theme Direction](docs/ui-theme-direction-draft.md), [Test plan](docs/test-plan-draft.md), [Ops/go-live plan](docs/ops-go-live-draft.md), [Implementation task breakdown](docs/implementation-tasks-draft.md), [FR/AC→Task→Test trace](docs/fr-ac-task-test-trace-draft.md) |
| ER Diagram / Architecture data model | **ร่าง:** [architecture-data-model-draft.md](docs/architecture-data-model-draft.md) (logical ER diagram §2.1 + entities/invariants + ข้อเสนอ schema S1–S11 §5.1; stack/DB direction ยืนยันแล้ว แต่ schema/field/index/Prisma migration ยังไม่ freeze) |
| Swagger / OpenAPI | **ยังไม่มี** — รอ implementation/contract freeze |
| Wayfinder map | [.scratch/product-docs/map.md](.scratch/product-docs/map.md) |
| Pre-code plan | [.scratch/product-docs/pre-code-plan.md](.scratch/product-docs/pre-code-plan.md) |
