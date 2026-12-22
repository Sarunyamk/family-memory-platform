# Tech Stack / Library / Coding Conventions Discussion Agenda — บันทึกผลรอบคุย

อัปเดต 2026-12-22 — **รอบคุยกับผู้ใช้เสร็จสิ้น 2026-12-22** ตามคำสั่งผู้ใช้ 2026-12-18/22; ผลยืนยันบันทึกใน [ADR-0035](../../docs/adr/0035-tech-stack-libraries-conventions-and-scaffold.md), [tech-stack](../../docs/tech-stack.md) และ [coding-conventions](../../docs/coding-conventions.md). **ยังไม่เริ่ม install/scaffold/สร้าง resource/เขียนโค้ด และยังไม่ผ่าน Phase 0 gate** — ต้องปิด proof/OQ-13/sign-off ตาม [phase0-exit-checklist.md](phase0-exit-checklist.md)

## 1. เป้าหมายรอบคุย

- เลือก stack/framework/library/database/storage/realtime/testing/CI ที่ใช้งานฟรีหรือมีต้นทุนตั้งต้น 0 บาท ตามที่ผู้ใช้กำหนด (ห้ามซื้อ/สมัคร paid plan เอง)
- กำหนด coding conventions, project structure, scaffold/setup และวิธีรัน/ทดสอบ/deploy
- บันทึกผลใน ADR/เอกสาร setup และอัปเดต README (Tech Stack/Prerequisites/Installation/Configuration/Running/Build/Testing) ก่อนเริ่ม Phase 1 — ดำเนินการแล้วในรอบนี้

## 2. ผลการตัดสินใจ — ยืนยัน 2026-12-22

ผู้ใช้ตอบเป็นรหัสตัวเลือก; ส่งสองชุดโดยชุดหลังเปลี่ยนเฉพาะข้อ 5 จาก 5A (Docker) เป็น **5B (Neon branch)** จึงยึดชุดล่าสุด: **`1A 2A 3A 4A 5B 6A 7A 8A 9A 10A`**

| ข้อ | หัวข้อ | ผลยืนยัน | หมายเหตุ/เงื่อนไข |
| --- | --- | --- | --- |
| 1 | บัตร/บัญชี Cloudflare | **1A** ผูกบัตรได้ถ้าไม่ถูกเรียกเก็บ | guard/แจ้งเตือน; ไม่เปิด paid plan/อัปเกรดเอง |
| 2 | Hosting Next.js | **2A** Vercel Hobby | ต้องมี/สมัครบัญชี Vercel ฟรี; ใช้คู่ Cloudflare + Neon |
| 3 | Database/ORM | **3A** Prisma 7 + Neon | pin 7.x/ตรวจ adapter/version ก่อน install |
| 4 | Auth/session library | **4A** Better Auth + ตาราง invite/activation/recovery ของเราเอง | ต้องผ่าน OQ-13 compatibility proof; ถ้าไม่ผ่านกลับมาคุย |
| 5 | Local/dev DB บน Windows | **5B** Neon branch (cloud) | ผ่าน MCP/connection string; ไม่ต้อง Docker; ต้องออนไลน์/แยก branch/env |
| 6 | Realtime บอร์ด | **6A** Cloudflare Durable Objects + WebSocket (server-authoritative) | ต้องเขียน room/auth/sync/presence เอง + พิสูจน์ free quota/10 editors + viewers/revoke |
| 7 | UI/state/testing bundle | **7A** รับ baseline ครบ | Tailwind 4 + shadcn/ui (Base UI) + Motion + RHF/Zod + TanStack Query + Zustand + React Flow/ELK + react-konva/Konva; pnpm + Vitest + Playwright + axe + GitHub Actions + ESLint/Prettier; โค้ด/comment/identifier อังกฤษ docs/UI ไทย; ตรวจ license ELK/axe |
| 8 | โครงสร้างโค้ด | **8A** Feature-first + shared | `src/app`, `src/features/<feature>`, `src/components`, `src/domain`, `src/server`, `src/lib`, `prisma/` |
| 9 | Media processing | **9A** Sharp + FFmpeg/ffprobe | ต้องพิสูจน์ HEIC/HEIF, decoded bounds, FFmpeg บน free-tier/Windows, license ของ FFmpeg build; ไม่ transcode วิดีโอใหญ่ |
| 10 | Background jobs/scheduler | **10A** Vercel Schedules + `waitUntil` | public beta; ตรวจ quota/jitter 15 นาที Hobby; job idempotent/checkpoint/lease; endpoint ภายในไม่ public (RF-10) |

คำตอบเพิ่มเติมก่อนหน้า (ยืนยันแล้ว): TypeScript + Next.js เป็นทั้ง client และ server (single app); Windows-only development; GitHub มีอยู่แล้ว; Cloudflare/Neon จะเชื่อม MCP ให้ agent สร้าง DB เมื่อผู้ใช้อนุญาต; คุณภาพชุดมาตรฐานเต็ม — strict types, lint/format, unit/integration/E2E, CI, แยก component เพื่อ reuse, ไม่เขียนซ้ำ, single source of truth; **ผู้ใช้ถือบัญชี/คีย์เอง** agent เตรียม checklist + โค้ดที่อ่านจาก env

## 3. ข้อมูลตั้งต้น/ข้อจำกัดที่ยืนยันแล้ว

| เรื่อง | ข้อมูล |
| --- | --- |
| งบ/บริการ | ใช้ฟรี งบ 0 บาท; no paid library/service; ต้องพิสูจน์ free-tier fit (OQ-11) |
| ผู้ใช้/ขนาด | บัญชีประมาณ 30, ใช้งานจริงคาด ~12, รองรับ ≥10 editors บอร์ดเดียว, 1 Family ใหญ่ + อาจ 3 กลุ่มย่อย |
| รูปแบบผลิตภัณฑ์ | เว็บแอปครอบครัวภาษาไทย, mobile browser (iPhone/Android), ไม่ผูกอีเมล/LINE ในการ login, local invite/passphrase/session |
| Media | ภาพนิ่ง JPEG/PNG/WebP/HEIF-HEIC input ≤20MB → web primary ≤2048px/≤2MB; วิดีโอ MP4 H.264/AAC ≤100MB/≤10 นาที; ต้องประมวลผลจริงและพิสูจน์ free tier |
| ข้อกำหนด/contract | ยังไม่ freeze D1–D4/RF-01–10/D5/D6; ต้องบันทึก assumption/decision ก่อน code |
| Research ที่มี | [core stack](research/01-core-stack.md), [auth/email](research/02-auth-email.md), [realtime](research/03-realtime.md), [R2/media](research/04-r2-media.md), [LINE/cron](research/05-line-cron.md), [ops/backup](research/06-ops-backup.md), [mobile media](research/23-mobile-media-input.md) — ใช้ประกอบ ไม่ผูกมัด |

## 4. หัวข้อคำถามที่ใช้ในรอบคุย (บันทึกไว้เป็นประวัติ)

### A. Stack หลักและโครงสร้างโปรเจกต์
- ภาษา/framework/UI approach (SSR/SPA/hybrid), routing, package manager, monorepo vs single app, Node/runtime version
- Database/ORM/migration/seed, local dev DB, hosting/deploy target + free-tier ข้อจำกัดจริง
- Project scaffold/folder structure, env management, scripts (`dev/build/test/lint/typecheck`), README/setup docs

### B. Auth/Session/Security
- Auth/session library/mechanism ที่รองรับ invite/passphrase/session/remember-device/revocation/recovery/reauth ตาม ADR-0009 (OQ-13), CSRF/CSP/cookie/rate-limit mechanism
- Secret management, password hashing/blocklist, secure headers; ไม่มี email/LINE auth

### C. Media/Storage/Jobs
- Object storage provider/policy (R2 หรือทางเลือกอื่น), upload method, signing/short-lived URL vs proxy, image pipeline (HEIC/JPEG/PNG/WebP quality/alpha/orientation/GPS strip), video validation (MP4 H.264/AAC) และข้อจำกัดฟรี
- Background jobs/processing/cleanup/retention/capsule scheduling/backup mechanism บน free tier (ไม่มี paid worker/cron)
- Storage accounting/reservation/cleanup reconciliation และ deletion ledger implementation

### D. Realtime/Collaboration
- Transport (WebSocket/SSE/managed service), provider/free-tier, ordering/catch-up/reconnect/replay buffer/presence ephemeral strategy
- Active edit session/lease/persistence/queue approach และ multi-client test tooling

### E. Testing/CI/CD/Quality
- Unit/integration/contract/E2E/browser automation/a11y/load testing tools ที่ใช้ฟรี; CI provider/นาทีฟรี; test data strategy
- Performance measurement tools/device lab ตาม test-plan; coding style/lint/format/hooks/review conventions; documentation conventions (ADR/commit/PR)

### F. Provider/Free-tier Fit (OQ-11/OQ-13)
- ตรวจ allowance/limit/egress/backup capacity จากแหล่งจริงก่อน pin; ระบุทางเลือกและความเสี่ยงหากเกิน free tier
- ยืนยันผู้ถือบัญชี/วิธีตั้ง secret/เจ้าของ ops และข้อตกลง no paid upgrade อัตโนมัติ

## 5. เกณฑ์ประเมินตัวเลือก (ใช้ประกอบการตัดสิน)

- ผ่าน requirement: 10 editors/บอร์ด, media pipeline/formats/limits, auth local invite/no-email, Thai text/search/collation, mobile browser
- ต้นทุน 0 บาทจริงตาม free tier + วิธีรับมือเมื่อใกล้ limit โดยไม่ตัดข้อมูลผู้ใช้
- ความซับซ้อน/ความเสี่ยง ops, security posture, license, ชุมชน/เอกสาร, ความสามารถ migrate/export ข้อมูลออก
- ความเหมาะสมกับผู้ดูแล/ผู้พัฒนาจริงและเวลาบำรุงรักษา; หลีกเลี่ยง vendor lock-in ถ้าทำได้

## 6. สิ่งที่ต้องพิสูจน์/ติดตามหลังรอบคุย

- OQ-13: Better Auth + ตารางของเรารองรับ no-email credential/passphrase ไทย/Unicode/session/remember-device/revoke/recovery codes/rate-limit/invite flow หรือไม่ — ถ้าไม่ผ่านกลับมาคุยผู้ใช้ก่อนเปลี่ยนแนวทาง
- Free-tier/capacity: Cloudflare DO (100k req/วัน, row writes/reads, storage, 10 editors + viewers, reconnect/revoke), Cloudflare R2 (allowance/egress/เงื่อนไขบัตร), Vercel Hobby (300s/body 4.5MB/Schedules beta), Neon branch (quota/compute/egress), GitHub Actions
- Sharp HEIC/HEIF + FFmpeg MP4 H.264/AAC/poster/resource bounds บน free-tier/Windows; license ของ FFmpeg build; ELK/axe license review
- Dependency versions/peer compatibility/registry/license audit จริงก่อน pin (research เป็น snapshot 2026-12-18)
- Schema/field/index/migration S1–S11; API contract D1–D4/RF-01–10/D5/D6; Ops20/QA21 และ Phase 0 checklist ทั้งหมดยังไม่ผ่าน
- **ไม่มี runtime/security/device/multi-client/performance/restore-drill evidence ใด ๆ ในรอบนี้**

## 7. รูปแบบการบันทึกผลหลังคุย

- ตาราง decision: `วันที่ | หัวข้อ | ตัวเลือกที่เลือก/ไม่เลือก | เหตุผล/หลักฐาน | ผู้ยืนยัน | เอกสาร/ADR ที่อัปเดต` — บันทึกแล้วใน ADR-0035/§2 และเอกสาร setup
- อัปเดต README, `docs/roadmap.md`, `docs/STATUS.md`, ADR, docs setup/runbook และ dependency lockfile (lockfile จะมีเมื่อ scaffold จริง)
- **ยังไม่เริ่ม install/scaffold/code จนกว่าผลรอบคุยจะถูกบันทึก (บันทึกแล้ว) และตรวจ Phase 0 gate/sign-off/proof ผ่าน**
