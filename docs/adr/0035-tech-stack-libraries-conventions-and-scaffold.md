# Tech stack, libraries, coding conventions และ scaffold ที่ผู้ใช้ยืนยัน

วันที่: 2026-12-22; สถานะ: ผู้ใช้ยืนยันในรอบ techstack/library/coding conventions/scaffold (2026-12-22) — **บันทึกผลแล้ว แต่ยังไม่ใช่หลักฐาน install/build/runtime/free-tier fit และ Phase 0 ยังไม่ผ่าน**

## บริบท

ผู้ใช้กำหนดให้คุยเรื่อง library/framework/auth/media/realtime/storage/testing/CI, coding conventions และ project scaffolding/setup แยกหลังเอกสารพร้อม ก่อนเริ่ม Phase 1 ตาม [workflow](../agents/workflow.md) และ [STATUS](../STATUS.md)

รอบคุย 2026-12-22 ได้คำตอบเป็นรหัสตัวเลือก (แบบเลือกคำตอบ); ผู้ใช้ส่งสองชุดโดยชุดหลังเปลี่ยนเฉพาะข้อ 5 จาก 5A (Docker) เป็น **5B (Neon branch)** จึงยึด **ชุดล่าสุด: `1A 2A 3A 4A 5B 6A 7A 8A 9A 10A`** เป็นผลยืนยัน (ถ้าผู้ใช้แก้ภายหลังให้บันทึกใหม่ใน ADR/เอกสารที่เกี่ยวข้อง)

| ข้อ | หัวข้อ | ผลที่ยืนยัน |
| --- | --- | --- |
| 1 | บัญชี/บัตร Cloudflare | **1A** ผูกบัตร Cloudflare ได้ถ้าไม่ถูกเรียกเก็บ (มี guard/แจ้งเตือน; ไม่เปิด paid plan/ไม่สมัครอัปเกรดเอง) |
| 2 | Hosting Next.js | **2A** Vercel Hobby (Next.js Node runtime; ต้องมี/สมัครบัญชี Vercel ฟรี) |
| 3 | Database/ORM | **3A** Neon Postgres + Prisma 7 (pin 7.x; ตรวจ version/adapter ก่อน install) |
| 4 | Auth/session library | **4A** Better Auth + ตาราง invite/activation/recovery ของเราเอง (ต้องผ่าน OQ-13 compatibility proof) |
| 5 | Local/dev DB บน Windows | **5B** Neon branch (cloud) ผ่าน MCP/connection string — ไม่ใช้ Docker เป็นข้อกำหนด; ต้องออนไลน์และแยก branch/env |
| 6 | Realtime บอร์ด | **6A** Cloudflare Durable Objects + WebSocket (server-authoritative; เขียน room/auth/sync/presence เอง; พิสูจน์ free quota) |
| 7 | UI/state/testing bundle | **7A** รับ baseline ครบตาม [tech-stack](../tech-stack.md) และ [coding-conventions](../coding-conventions.md) |
| 8 | โครงสร้างโค้ด | **8A** Feature-first + shared (`src/app`, `src/features/<feature>`, `src/components`, `src/domain`, `src/server`, `src/lib`, `prisma/`) |
| 9 | Media processing | **9A** Sharp + FFmpeg/ffprobe (รูป HEIC/HEIF หาก build รองรับ; ตรวจวิดีโอ MP4 H.264/AAC + poster ตามจำเป็น; ไม่ transcode วิดีโอใหญ่; พิสูจน์ free-tier/Windows/license) |
| 10 | Background jobs/scheduler | **10A** Vercel Schedules + `waitUntil` (public beta; ต้องยืนยันโควตา/jitter และออกแบบ job ให้ idempotent/checkpoint/lease) |

คำตอบยืนยันเพิ่มเติมก่อนหน้า: ใช้ **TypeScript + Next.js เป็นทั้ง client และ server (single app)**; เครื่องพัฒนา **Windows อย่างเดียว**; GitHub มีอยู่แล้ว; Cloudflare และ Neon จะให้ agent ต่อ MCP สร้าง DB เมื่อถึงขั้น setup หลังผู้ใช้อนุญาต; คุณภาพแบบชุดมาตรฐานเต็ม — strict types, lint/format, unit/integration/E2E, CI, แยก component เพื่อ reuse, ไม่เขียนโค้ดซ้ำ และ single source of truth; **ผู้ใช้ถือบัญชี/คีย์เอง** ส่วน agent เตรียม checklist และโค้ดที่อ่านจาก env

## ข้อตัดสินใจ

1. **Application stack:** TypeScript strict + Next.js (App Router) full-stack single app ทำหน้าที่ทั้ง client และ server; ใช้ pnpm และ Node.js LTS ที่ตรวจสอบ ณ ตอน scaffold (research 2026-12-18 ใช้ Node 26 เป็นข้อเสนอตั้งต้น ไม่ใช่ pinned version)
2. **Hosting และบริการ:** Vercel Hobby สำหรับ Next.js (Node runtime); Cloudflare R2 สำหรับ private object storage และ Cloudflare Durable Objects + WebSocket สำหรับ realtime บอร์ด; Neon Postgres สำหรับฐานข้อมูล; Vercel Schedules + `waitUntil` สำหรับงานตามเวลา/background; GitHub เป็น repo/CI เดิม
3. **บัญชี/งบ:** ผู้ใช้เป็นเจ้าของบัญชีและคีย์ทั้งหมด; agent เตรียม checklist/ขั้นตอนและโค้ดที่อ่านค่าจาก env ไม่เก็บ secret ใน repo/log; การสร้าง resource ผ่าน MCP (Cloudflare/Neon) ทำเมื่อผู้ใช้อนุญาตและยังไม่เกิดขึ้นในรอบนี้; อนุญาตให้ผูกบัตร Cloudflare ได้ถ้าไม่ถูกเรียกเก็บ โดยต้องมี guard/แจ้งเตือนและไม่เปิด paid plan/อัปเกรดอัตโนมัติ
4. **Database/ORM:** Neon Postgres + Prisma 7 (pin 7.x หลังตรวจ registry/peer dependencies); local/dev/test ใช้ Neon branch (5B) โดยแยก branch/env และใช้ข้อมูลสังเคราะห์; ไม่กำหนดให้ติดตั้ง Docker; schema/field/type/index/migration ยังไม่ freeze (S1–S11 ใน [architecture draft](../architecture-data-model-draft.md))
5. **Auth:** Better Auth ทำงานบน DB เดียวกัน + ตารางโดเมนของเราเองสำหรับ invitation/activation/recovery/reauth/lockout ตาม [ADR-0009](0009-local-invite-login-and-device-sessions.md) และ [authentication spec](../authentication.md); ต้องพิสูจน์ OQ-13 (no-email credential, passphrase ไทย/Unicode, session/remember-device, revoke, recovery codes, rate-limit, custom invite flow) ก่อน freeze/implement; ถ้าไม่ผ่านต้องกลับมาคุยทางเลือกกับผู้ใช้ก่อนเปลี่ยนแนวทาง
6. **Realtime:** Cloudflare Durable Objects + WebSocket โดย server เป็นผู้ยืนยันคำสั่ง/สถานะที่บันทึก (ตาม [ADR-0020](0020-server-authoritative-board-commands.md) และ [logical contract](../board-realtime-contract-draft.md)); ไม่เลือก Liveblocks หรือ Ably; ต้องพิสูจน์ free-tier capacity (รวม 10 editors + viewers), การปิด connection/ถอนสิทธิ์ทันที, reconnect/snapshot/catch-up และ lease/timeout/rate ก่อน freeze รายละเอียด
7. **UI/state/testing:** Tailwind CSS 4 + shadcn/ui (Base UI) + Motion + React Hook Form/Zod + TanStack Query + Zustand + React Flow/ELK + react-konva/Konva; pnpm; Vitest + Playwright + `@axe-core/playwright` + GitHub Actions; ESLint + Prettier; **โค้ด/คอมเมนต์/docstring/identifier ภาษาอังกฤษ, docs/UI ภาษาไทย**; ใช้ dependency ฟรี/permissive เป็นหลัก — `elkjs` (EPL-2.0 OR GPL-3.0-or-later) และ `axe-core`/`@axe-core/playwright` (MPL-2.0) เป็น weak copyleft ต้องยืนยัน license ก่อนใช้จริง; ทุกเวอร์ชันจะตรวจ registry/compatibility แล้ว pin ตอน scaffold (research เป็น snapshot)
8. **Media:** Sharp สำหรับรูป (รวม HEIC/HEIF หาก build รองรับ) ทำ web main ตาม ADR-0032 (≤2048px/≤2MB); FFmpeg/ffprobe สำหรับตรวจ container/video/audio codec/ระยะเวลา MP4 H.264/AAC และทำ poster ตามจำเป็น; ไม่ transcode/trim/rename วิดีโอใหญ่หรือไฟล์ผิดรูปแบบ; ต้องพิสูจน์ decoded bounds/HEIC/FFmpeg บน free-tier/Windows และตรวจ license ของ FFmpeg build ก่อนรับรอง; ถ้าพิสูจน์ไม่ได้ให้รายงานข้อจำกัดก่อนลด scope
9. **Jobs:** ใช้ Vercel Schedules (public beta; ตรวจโควตา/jitter 15 นาที/ขีดจำกัด Hobby) + `waitUntil`; endpoint ภายในต้อง auth/secret, ป้องกัน overlap/duplicate, idempotent/checkpoint/lease และไม่ exposed เป็น public API (RF-10); ยังต้องพิสูจน์ความพร้อมกับ Ops20
10. **โครงสร้างและ conventions:** ใช้โครงสร้าง Feature-first + shared และกฎใน [coding-conventions.md](../coding-conventions.md); การจัดการ component/validation/state/auth/audit/media/testing/Git/Windows ต้องเป็นไปตามเอกสารนั้นและ ADRs ที่เกี่ยวข้อง

## เหตุผล

- ตรงกับข้อจำกัดที่ยืนยันแล้ว: งบ 0 บาท/no paid plan, บัญชี local invite/passphrase/session โดยไม่มี email/LINE, 10 editors ต่อบอร์ด, media pipeline ตาม ADR-0032, Windows-only dev
- ใช้ทิศทาง research และระบบนิเวศ TypeScript/Next.js/Prisma/Neon/Cloudflare ที่มีอยู่เดิม ลดความซับซ้อนของทีมเล็ก แต่ยังคง single source of truth และการ reuse component ตามที่ผู้ใช้กำหนด
- Cloudflare DO + WebSocket ตรงกับความต้องการ server-authoritative และการตัด connection/ถอนสิทธิ์มากกว่าบริการ managed realtime ที่มีเพดาน 10 connections/room; Vercel Hobby เหมาะกับ Next.js full-stack กว่า Workers Free ที่ CPU 10ms/request
- แยกข้อที่ยืนยันแล้วออกจาก proof/decision ที่ยังเปิด เพื่อไม่ให้เอกสารตีความการเลือกเทคโนโลยีเป็นผลผ่าน runtime/free-tier หรือ freeze contract ก่อนเวลา

## ผลตามมาและการบันทึก

- canonical stack: [docs/tech-stack.md](../tech-stack.md); coding/scaffold rules: [docs/coding-conventions.md](../coding-conventions.md)
- [README](../../README.md) อัปเดตส่วน Tech Stack/Prerequisites/Installation/Configuration/Running/Project Structure/Build & Deployment/Testing/System Architecture
- [STATUS](../STATUS.md), [roadmap](../roadmap.md), [phase0 exit checklist](../../.scratch/product-docs/phase0-exit-checklist.md), [techstack discussion agenda](../../.scratch/product-docs/techstack-discussion-agenda.md), test/ops/architecture/API drafts ถูก sync สถานะให้ตรงกัน
- **ยังไม่เริ่ม scaffold/install/สร้าง DB หรือ deploy**; Phase 1 จะเริ่มได้หลัง Phase 0 gate ผ่านและปิด sign-off/proof ตาม checklist

## ข้อที่ยังไม่ตัดสิน/ต้องพิสูจน์ก่อน freeze หรือ implementation

- Dependency versions/peer compatibility และ install บน Windows/Node LTS/pnpm; registry/license audit จริง (research เป็น snapshot 2026-12-18)
- OQ-13: Better Auth ทำงานกับ no-email local invite/activation/passphrase/session/revoke/recovery/rate-limit และ custom tables ได้หรือไม่; ถ้าไม่ผ่านให้กลับมาคุย
- Free-tier/capacity: Cloudflare DO (100k req/วัน, row writes/reads, storage, 10 editors + viewers, reconnect), R2 (allowance/egress/บัตร), Vercel Hobby (300s, request body 4.5MB, Schedules beta), Neon (branches/compute/storage/egress), GitHub Actions
- Media: Sharp HEIC/HEIF build, FFmpeg codec/poster/resource bounds/Windows+server, license ของ FFmpeg build; decoded bounds/quality
- ELK/axe/FFmpeg license review; security review ของ CSRF/session/rate-limit implementation
- Schema/field/index/migration S1–S11; API contract D1–D4, RF-01–10, D5 technical values/mechanisms, D6 evidence; Ops20/QA21 และ remaining Phase 0 checklist
- **ไม่มี runtime/security/device/multi-client/performance/backup/restore evidence ใด ๆ ในรอบนี้**
