# Tech Stack ที่ยืนยัน — Our Roots

> **สถานะ 2026-12-23:** Phase 0 gate ผ่าน + v1 frozen — [ADR-0046](adr/0046-v1-freeze-and-phase0-gate.md); หลักฐาน EV-001–EV-021 ผ่านในระดับ Phase 0; runtime gates ที่เหลืออยู่ใน Phase 2–6; **ยังไม่ scaffold/code ใน repo**. ข้อความ “ยังไม่พิสูจน์/ยังไม่ pin” ด้านล่างเป็นสถานะก่อน freeze.

สถานะ: **แนวทางที่ผู้ใช้ยืนยัน 2026-12-22** จากรอบ techstack/library/coding conventions/scaffold ตาม [ADR-0035](adr/0035-tech-stack-libraries-conventions-and-scaffold.md) — **ยังไม่ติดตั้ง dependency, ยังไม่มี `package.json`/source code, ยังไม่สร้าง DB/bucket/worker และยังไม่ผ่าน Phase 0 gate**; ต้องพิสูจน์ compatibility/free-tier/security ตาม §5 ก่อน freeze/implement

## 1. สรุป stack

| ชั้น | แนวทางที่ยืนยัน | สถานะ/ข้อจำกัด |
| --- | --- | --- |
| ภาษา/Framework | TypeScript strict + Next.js (App Router) full-stack single app — client และ server ในแอปเดียว | ยังไม่ scaffold; ตรวจ version/peer ที่ compatible ก่อน pin |
| Runtime/package manager | Node.js LTS (research 2026-12-18 ใช้ Node 26 เป็นข้อมูลตั้งต้น) + pnpm | ตรวจ version จริงบน Windows ก่อน install; ยังไม่มี lockfile |
| Hosting (web/API) | Vercel Hobby (Node runtime; ต้องมี/สมัครบัญชี Vercel ฟรี) | ตรวจ function duration/body limit/โควตา Hobby; ยังไม่ deploy |
| Database | Neon Postgres | ใช้ Neon branch สำหรับ local/dev/test ตามข้อ 5B; ต้องมีบัญชี/connection string ผ่าน MCP หรือ env เมื่อผู้ใช้อนุญาต |
| ORM/migration | Prisma 7 (pin 7.x + Neon adapter) | schema S1–S11 ยังไม่ freeze; ยังไม่ migrate/seed |
| Local/dev DB | Neon branch ผ่าน MCP/connection string — **ไม่ต้องใช้ Docker** | ต้องออนไลน์และใช้โควตาบัญชี; แยก branch/env จาก production; ข้อมูลสังเคราะห์ |
| Object storage | Cloudflare R2 (private bucket) | ต้องตรวจ free allowance/egress/เงื่อนไขบัตร; card ผูกได้ถ้าไม่ถูกเรียกเก็บ + guard/แจ้งเตือน; ไม่มี paid plan |
| Media processing | Sharp (รูป/HEIC-HEIF หาก build รองรับ) + FFmpeg/ffprobe (ตรวจ MP4 H.264/AAC/ระยะเวลา + poster ตามจำเป็น) | **แนวทางเร็วสุดที่เลือก 2026-12-23:** `ffmpeg-static@5.3.0` (FFmpeg 6.1.1, binary GPLv3) + `@ffprobe-installer/ffprobe@2.1.2` สำหรับ v1 ที่ใช้ในครอบครัว/เซิร์ฟเวอร์ส่วนตัว (ไม่แจกจ่าย binary/แอปสาธารณะ; ถ้าจะแจกจ่ายภายนอกต้อง review/เปลี่ยนเป็น LGPL ก่อน); ยังไม่ transcode วิดีโอใหญ่; ต้องทดสอบ decoded bounds/HEIC/ไฟล์จริง/Vercel |
| Auth/session | Better Auth บน DB เดียวกัน + ตาราง invitation/activation/recovery/reauth ของเราเอง | ต้องผ่าน OQ-13 compatibility proof; ไม่ใช้ email/LINE/social; ถ้าไม่ผ่านกลับมาคุยผู้ใช้ |
| Realtime บอร์ด | Cloudflare Durable Objects + WebSocket (server-authoritative; เขียน room/auth/sync/presence เอง) | ต้องพิสูจน์ free quota (100k req/วัน, row writes/reads, storage), 10 editors + viewers, reconnect/revoke; ยังไม่เลือก Liveblocks/Ably |
| Background jobs | Vercel Schedules (public beta) + `waitUntil` | ต้องตรวจโควตา/jitter 15 นาที/Hobby limits; job ต้อง idempotent/checkpoint/lease; endpoint ภายในไม่ public (RF-10) |
| UI/design primitives | React 19 + Tailwind CSS 4 + shadcn/ui (Base UI) + Motion | ยังไม่ install/สร้าง component; ตรวจ Base UI peer compatibility |
| Forms/validation/state | React Hook Form + Zod + TanStack Query + Zustand | Zod เป็น validation/domain schema SSOT; Zustand เฉพาะ local/editor state |
| Tree/Board libraries | React Flow (`@xyflow/react`) + ELK (`elkjs`) สำหรับผัง; `react-konva` + `konva` สำหรับบอร์ด | `elkjs` เป็น EPL-2.0 OR GPL-3.0-or-later ต้องยืนยัน license ก่อนใช้จริง; ตรวจ API v13/peer |
| Testing/quality | Vitest + Playwright + `@axe-core/playwright` + ESLint + Prettier + GitHub Actions | ยังไม่มี test suites จริง; `axe-core` MPL-2.0; CI matrix/coverage/perf tools ยังต้อง freeze |
| Language ในโค้ด/เอกสาร | โค้ด identifiers/comments/docstrings อังกฤษ; UI/docs ภาษาไทย | รายละเอียดที่ [coding-conventions.md](coding-conventions.md) |
| Prototype เดิม | HTML/CSS/JS static + `localStorage` (mock) | ไม่ใช่ stack ของ production; คงไว้เป็นตัวอย่าง UI และ tests เดิม 15 รายการ |

## 2. บัญชี ผู้ถือคีย์ และขอบเขตบัตร/MCP

- **ผู้ใช้เป็นเจ้าของบัญชีและคีย์ทั้งหมด:** GitHub มีอยู่แล้ว; ต้องเตรียม/สมัคร Vercel, Cloudflare และ Neon ตาม checklist; agentเตรียมขั้นตอน/README และเขียนโค้ดที่อ่านค่าจาก env เท่านั้น
- **Cloudflare:** ผูกบัตรได้ถ้าไม่ถูกเรียกเก็บ (1A); ต้องตั้ง guard/แจ้งเตือนและไม่เปิด paid plan/อัปเกรดอัตโนมัติ; R2/Workers อาจต้องสมัคร subscription ก่อนใช้ ต้องตรวจเงื่อนไขจริงกับบัญชีตอน setup
- **MCP:** ผู้ใช้จะให้ agent ต่อ MCP เพื่อสร้าง DB/resource ของ Cloudflare/Neon เมื่อถึงขั้น setup; **ยังไม่เชื่อม MCP และยังไม่สร้าง resource ใด ๆ ในรอบเอกสารนี้**; ก่อนสร้างต้องมี checklist/scope และรายงานผล
- **Secret:** ห้าม commit `.env`, API key, token หรือ connection string; ใช้ env/secret ของ environment และ log ที่ redact แล้ว; ห้ามเก็บ secret ใน client bundle
- **ไม่มีบริการเสียเงิน:** ไม่สมัคร paid plan/ไม่ผูก billing เกินเงื่อนไข 0 บาท; หาก free tier ไม่พอต่อ requirement ต้องรายงานข้อจำกัดและกลับมาคุยก่อนลด scope/จ่ายเงิน

## 3. Version baseline จาก research (snapshot 2026-12-18 — ยังไม่ pin)

ตัวเลขต่อไปนี้เป็นข้อมูลตั้งต้นจาก [research core stack](../.scratch/product-docs/research/01-core-stack.md) และเอกสาร research ที่เกี่ยวข้อง **ไม่ใช่ version ที่ freeze**; ต้องตรวจ npm registry/peer dependencies/Windows compatibility และ license อีกครั้งก่อน install ใน Phase 1

| กลุ่ม | Candidate baseline |
| --- | --- |
| Runtime/package | Node.js 26.15.1 (LTS ที่ research ตรวจ), pnpm 12.29.0 |
| Framework/UI | Next.js 16.5.3, React/react-dom 19.3.1, TypeScript 6.0.3 (research note มีทางเลือก TS 7 แบบ side-by-side — ต้องตรวจตอน scaffold), Tailwind CSS 4.3.5, shadcn CLI 4.24.1 + `@base-ui/react` 1.9.0, Motion 15.0.3 |
| Forms/state/tree/board | React Hook Form 7.93.0, `@hookform/resolvers` 7.0.22, Zod 4.6.7, TanStack Query 5.108.8, Zustand 5.1.0, `@xyflow/react` 13.1.0, `elkjs` 0.12.2, `react-konva` 19.3.2, `konva` 10.14.0 |
| Data/ORM | Prisma + `@prisma/client` 7.10.1, `@prisma/adapter-neon` 7.10.1 (+ `@neondatabase/serverless` 1.2.2), `@prisma/adapter-pg` + `pg` เป็นทางเลือก TCP (ยังไม่ตัดสิน adapter สุดท้าย) |
| Testing/tooling | Vitest 5.1.2 + Vite 8.4.4 + `@vitejs/plugin-react` 6.3.1, jsdom 31.3.0, Testing Library (React 16.3.3), Playwright 1.66.1, `@axe-core/playwright` 4.14.1, ESLint 10.17.0 + `eslint-config-next` 16.5.3 |

> หมายเหตุ license: `elkjs` เป็น EPL-2.0 OR GPL-3.0-or-later และ `axe-core`/`@axe-core/playwright` เป็น MPL-2.0 (weak/file-level copyleft; ใช้เป็น dependency โดยไม่แก้ไฟล์) — ต้องยืนยันก่อนใช้งานจริง. **FFmpeg v1 (2026-12-23):** ผู้ใช้ต้องการทำออกมาให้เร็วที่สุดตาม requirement; agent จึงเลือก `ffmpeg-static@5.3.0` (FFmpeg 6.1.1, binary GPLv3 จาก gyan.dev) + `@ffprobe-installer/ffprobe@2.1.2` (binary 2023-02-13 GPLv3) สำหรับใช้งานภายในครอบครัวบนเซิร์ฟเวอร์ของผู้ใช้เอง (ไม่แจกจ่าย binary/แอปให้บุคคลภายนอก) — ติดตั้งผ่าน npm และทดสอบแล้วใน EV-019; โปรดเก็บ notice/source link ตาม GPLv3 และกลับมาทบทวนก่อนแจกจ่ายสาธารณะหรือเปลี่ยนเป็น LGPL build (BtbN 9.1 ยังไม่ได้ทดสอบ). ไม่ใช้ paid library/paid provider โดยอัตโนมัติ

## 4. แนวทาง scaffold/setup ที่จะทำใน Phase 1 (ยังไม่เริ่ม)

- เริ่มจาก [coding-conventions.md](coding-conventions.md): Feature-first + shared, `src/app`, `src/features/<feature>`, `src/components`, `src/domain`, `src/server`, `src/lib`, `prisma/`
- ยังไม่มี `package.json`, `tsconfig.json`, `pnpm-lock.yaml`, Prisma schema หรือ source code; จะสร้างใน IT-001 เป็นต้นไป **หลัง Phase 0 gate ผ่านและผู้ใช้ยืนยันให้เริ่ม**
- กำหนด scripts ที่คาดว่าจะใช้ใน scaffold: `dev`, `build`, `start`, `lint`, `format:check`, `typecheck`, `test`, `test:e2e` — ชื่อ/คำสั่งจริงจะบันทึกใน README เมื่อ scaffold
- ตั้งค่า env/secret ผ่าน checklist แยก environment (local/dev, staging, production); เริ่มจาก Neon branch สำหรับ dev/test และ Cloudflare/Neon resources เมื่อผู้ใช้อนุญาต MCP
- Windows เป็นเครื่องพัฒนาเป้าหมาย: ใช้ pnpm/Node scripts ที่ cross-platform (ไม่พึ่ง bash-only syntax)

## 5. ข้อที่ยังต้องพิสูจน์/ปิดก่อน freeze หรือ implement

รายการด้านล่างคือสิ่งที่ต้องมีหลักฐานก่อนถือว่าผ่าน; แผน/วิธีทดสอบ/เกณฑ์ผ่าน/evidence template อยู่ใน [phase0-proof-plan-draft.md](phase0-proof-plan-draft.md) (PROOF-01–07 — ยังเป็นแผน ไม่มีผลรัน/บัญชี/resource/MCP). Desk check เอกสารทางการ 2026-12-22 อยู่ที่ [desk-check-official-2026-12-22.md](desk-check-official-2026-12-22.md) (ไม่ใช่ผลรัน/บัญชีจริง). หลักฐานที่เริ่มบันทึก (EV-001/EV-002 บางส่วน) อยู่ที่ [proof-evidence-log.md](proof-evidence-log.md).

- [ ] ตรวจ npm registry/peer dependencies/Windows install ของทุก package และ pin version/lockfile จริง (Phase 1/IT-001)
- [ ] OQ-13: Better Auth + custom tables รองรับ local invite/activation/passphrase ไทย/Unicode/session 30d/remember/revocation/recovery codes/rate limits ตาม ADR-0009 หรือไม่ — ถ้าไม่ผ่านกลับมาคุย
- [ ] Cloudflare DO free quota + 10 editors/บอร์ด + viewers + reconnect/revocation/snapshot catch-up (Ops20/QA21)
- [ ] Cloudflare R2 allowance/egress/private access/billing-card guard (OQ-11)
- [ ] Vercel Hobby function duration/body limit/Schedules beta jitter/quota (Ops20/QA21)
- [ ] Neon branch quota/compute/egress/local online workflow (OQ-11)
- [ ] Sharp HEIC/HEIF decode + FFmpeg MP4 validation/poster/resource bounds บน free-tier + Windows; ตรวจ license ของ FFmpeg build; decoded bounds/quality
- [ ] ELK/axe/FFmpeg license review และ dependency security review
- [ ] Schema/field/index/migration S1–S11 และ API contract D1–D4/RF-01–10/D5/D6 ยังไม่ freeze
- [ ] Ops20/QA21 plans/sign-offs และหลักฐาน runtime/security/device/multi-client/performance/backup/restore ทั้งหมดยัง Planned

## 6. เอกสารที่เกี่ยวข้อง

- [ADR-0035](adr/0035-tech-stack-libraries-conventions-and-scaffold.md) — ผลยืนยันและเงื่อนไข
- [Coding conventions & scaffold](coding-conventions.md)
- [Architecture/data model draft](architecture-data-model-draft.md) · [API contract draft](api-contract.md) · [API parameter register](api-parameter-register.md) · [Test plan draft](test-plan-draft.md) · [Ops/go-live draft](ops-go-live-draft.md)
- [Research inputs](../.scratch/product-docs/research/) — ข้อมูลประกอบ snapshot, ไม่ใช่ผล install/test
