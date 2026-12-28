# Our Roots — แพลตฟอร์มความทรงจำและผังครอบครัว

**Our Roots** (`family-memory-platform`) เป็นเว็บแอปสำหรับครอบครัวขนาดใหญ่หลายรุ่น ใช้บันทึกความสัมพันธ์ในครอบครัว ความทรงจำ รูปภาพ และวิดีโอ ให้ญาติทุกรุ่นดูและร่วมกันรักษาเรื่องราวของครอบครัว โดยไม่ผูกบัญชีกับอีเมลหรือ LINE และตั้งเป้าใช้งานบนบริการฟรี (งบ 0 บาท)

> **สถานะล่าสุด (2026-12-28):** Phase 0 (ข้อกำหนด/สัญญา v1 frozen) และ Phase 1 (scaffold/CI) ✅; Phase 2/3/5 อยู่ระหว่างทำและยังไม่ผ่าน gate; Phase 4 (Boards/Realtime) ยังไม่เริ่ม — จะเริ่มหลังปิด Memories + Motion ตามคำสั่งผู้ใช้; Phase 6–7 ยังไม่เริ่ม. งานล่าสุด: Motion M1.3 committed `8610d57` + docs `226a395` (ADR-0106); Motion M1.4 committed `688a8a7` + docs `cad8112` (ADR-0107); Motion M1.5 committed `037b1d4` + docs `4228bb1` (ADR-0108); Motion M1.6 Shared-element Card-to-Book committed `d7769ca` (ADR-0109); Motion M1.7 Outside-branch temporary view polish + canvas reduced-motion audit committed `ca9483b` (ADR-0110); Motion M2.1 Pointer-aware AtteeMascot gaze committed `c417252` (ADR-0111); Motion M2.2 AtteeMascot goodbye wave on sign-out committed `e95a24e` (ADR-0112); Motion M2.3 AtteeMascot `memoryFound` after successful Memory publish committed `9d9a964` (ADR-0113); Motion M2.4 Like heart bloom after confirmed Like/Unlike committed `d373d76` (ADR-0114); Motion M2.5 Verified checkmark rollout committed `26e224f` (ADR-0115); Motion M2.6 MediaImage load-in settle committed `569eaf3` (ADR-0116); Motion M2.7 Notice enter/leave micro-motion committed `a19899f` (ADR-0117); Motion M2.8 Scene player closing card committed `5a8a2a1` (ADR-0118); Motion M2.9 Memory detail scroll reveal committed `a9b6fd3` (ADR-0119); Motion M2.10 Seasonal & time-based mascot variants committed `5327535` (ADR-0120); Motion M2.11 Mascot peek on Memory empty states committed `1bf0088` (ADR-0121); Motion M3.1 Memory scene fan spread & pull-out photo committed `53efa35` (ADR-0122); Motion M3.2 Life Book reader page curl & cover closing committed `fbd6b67` (ADR-0123); Motion M3.3 Living Stories reader ambient & scroll committed `634bf69` (ADR-0124); Motion M3.4 Life Comes Alive card-to-cover handoff committed `41e2c97` (ADR-0125); Motion M5.1 token adoption committed `6015863` (ADR-0126); Motion M5.2 Feedback & repeat-direction QA audit committed `5dc3490` (ADR-0127). ดู [STATUS](docs/STATUS.md) · [PROGRESS](docs/PROGRESS.md) · [work-plan](docs/work-plan.md) · [roadmap](docs/roadmap.md)

## Project Overview

- รวมผังครอบครัว โปรไฟล์สมาชิก Life Book และความทรงจำไว้ในพื้นที่เดียวของครอบครัว
- สมาชิกทุกคนรวม Viewer สร้าง/ร่วมเพิ่มเนื้อหาได้ภายใต้สิทธิ์ consent ownership และ quota ที่ตรวจที่ server
- บัญชีแบบ invite + passphrase + session จำเครื่อง ไม่มี public sign-up/email/LINE; รองรับหลาย Family และกลุ่มย่อย
- เป้าหมาย pilot: ประมาณ 30 บัญชี/12 คนใช้งานจริง, รองรับ 10 editors พร้อมกันในบอร์ดเดียว, ผัง 300–1,000 คน 10 รุ่น
- งบ 0 บาท: Vercel Hobby + Neon Free/Prisma + Cloudflare R2/Durable Objects + GitHub Actions; ไม่มี paid plan/auto-upgrade (รายละเอียด/ข้อจำกัดใน [tech-stack](docs/tech-stack.md))

## Features (สถานะตามจริง)

| หมวด | สถานะปัจจุบัน |
| --- | --- |
| Foundation | ✅ schema/auth/invite/family/groups/roles/capability/audit/idempotency/media upload pipeline/quota-storage APIs; ยังขาด UI บริหารจัดการ (account/admin/invite/family/groups/roles/capability/quota/audit), recovery redeem, security hardening และ runtime proofs |
| Members / Profile / Life Book | ✅ Member CRUD/relationships/generation/helpers/custodian/sibling order/delete-restore, profile images + media library, real tree UI (family/group/fold/search/list/temp view), Life Book base; ยังขาด IT-011 Slice 2C consent/cleanup/audience, polish บางส่วน และ device/perf proof |
| Memories | ✅ backend + UI Slices 1–6D (draft/scenes/tags/audience/publish/lifecycle/Like/delete/player) + IT-011 2C-3a duplicate uploads + targeted closure smokes; ยังไม่ปิด: full suites/device/perf, video upload/player, persistent real-R2 `upload_new`, IT-011 2C consent hold/cleanup, motion M2/M3 |
| Memory Boards & Realtime | ⏳ ยังไม่เริ่ม (IT-013/014 + Motion M4) |
| Motion | ✅ ADR-0094–0127 (photo float, Memory Bloom, Polaroid arrivals, player transition, tree edge highlight/zoom reveal/layout morph/fold exit-enter/camera root-group/edge draw-fade/growing roots+card deal/shared-element Card-to-Book/outside-branch temp view polish+reduced audit, mascot long-idle/gaze/pointer-aware gaze/sign-out goodbye/memoryFound after publish/like heart bloom/verified checkmark rollout/media image settle/notice enter-leave/scene player closing card/memory detail scroll reveal/seasonal & time mascot variants/mascot peek on Memory empty states/scene fan spread & pull-out/life book page curl & cover closing/living stories ambient & scroll/life comes alive card-to-cover handoff/motion token adoption (M5.1)/feedback & repeat-direction audit (M5.2); M1.4 committed `688a8a7`; M1.5 committed `037b1d4`; M1.6 committed `d7769ca`; M1.7 committed `ca9483b`; M2.1 committed `c417252`; M2.2 committed `e95a24e`; M2.3 committed `9d9a964`; M2.4 committed `d373d76`; M2.5 committed `26e224f`; M2.6 committed `569eaf3`; M2.7 committed `a19899f`, ADR-0117; M2.8 committed `5a8a2a1`, ADR-0118; M2.9 committed `a9b6fd3`, ADR-0119; M2.10 committed `5327535`, ADR-0120; M2.11 committed `1bf0088`, ADR-0121; M3.1 committed `53efa35`, ADR-0122; M3.2 committed `fbd6b67`, ADR-0123; M3.3 committed `634bf69`, ADR-0124; M3.4 committed `41e2c97`, ADR-0125; M5.1 committed `6015863`, ADR-0126; M5.2 committed `5dc3490`, ADR-0127); ยังค้าง M4, M5 device/visual QA |
| Export / Privacy / On This Day / Time Capsule | ⏳ ยังไม่เริ่ม (IT-017/018/022/023) |
| Prototype | HTML/CSS/JS mock + localStorage + 15 tests เดิม — ใช้ดูแนวทาง UI เท่านั้น ไม่ใช่ระบบจริง |

รายละเอียดแผน/งานค้างทั้งหมด: [work-plan](docs/work-plan.md) · [open-questions](docs/open-questions.md) · [implementation-tasks-draft](docs/implementation-tasks-draft.md)

## Tech Stack

| ชั้น | แนวทาง |
| --- | --- |
| ภาษา/Framework | TypeScript strict + Next.js 16 (App Router, full-stack single app) + React 19 + Tailwind CSS 4 |
| Database/ORM | Neon Postgres + Prisma 7 (`@prisma/adapter-neon`); local/dev ใช้ Neon branch (ไม่ใช้ Docker) |
| Auth | Better Auth 1.7.31 บน DB เดียวกัน + ตาราง invite/activation/recovery ของเราเอง; passphrase อังกฤษ ASCII 8–128 (ADR-0058) |
| Media/Storage | Cloudflare R2 private + Sharp + `heic-convert` + FFmpeg/ffprobe (`ffmpeg-static`); upload ตรงเข้า R2 ด้วย signed URL |
| Realtime | Cloudflare Durable Objects + WebSocket (ยังไม่ implement; logical contract freeze) |
| UI/State/Testing | Motion + React Hook Form + Zod + TanStack Query + Zustand + React Flow + react-konva/Konva; Vitest + Playwright + `@axe-core/playwright` + GitHub Actions |
| Jobs/Build | Vercel Schedules + `waitUntil` (ยังไม่ implement), pnpm 12 / Node 24, ESLint 9 + Prettier |

รายละเอียด/ข้อพิสูจน์ที่ยังเปิด: [docs/tech-stack.md](docs/tech-stack.md), [ADR-0035](docs/adr/0035-tech-stack-libraries-conventions-and-scaffold.md), [ADR-0046](docs/adr/0046-v1-freeze-and-phase0-gate.md)

## Prerequisites

- Windows/macOS/Linux + Git
- Node.js 24 (ทดสอบ `v24.21.0`) และ pnpm `12.25.1` (ระบุใน `package.json`)
- ไม่ต้องใช้ Docker; ใช้ Neon branch/connection string ผ่าน `.env.local`
- Prototype ดูได้ด้วยเบราว์เซอร์ทั่วไปโดยไม่ต้องติดตั้ง dependency (ถ้ารัน prototype tests ใช้ `node --test`)

## Installation

```bash
git clone https://github.com/Sarunyamk/family-memory-platform.git
cd family-memory-platform
corepack enable
corepack prepare pnpm@12.25.1 --activate
pnpm install
cp .env.example .env.local   # PowerShell: Copy-Item .env.example .env.local
```

- `pnpm-lock.yaml` ถูก commit แล้ว; CI ใช้ `--frozen-lockfile`
- `ffmpeg-static` ดาวน์โหลด binary ตามแพลตฟอร์มตอน install; `prisma`/`sharp` ใช้ build scripts ที่อนุมัติใน `pnpm-workspace.yaml`
- ห้าม commit `.env`/`.env.local` หรือ secret ใด ๆ

## Configuration

- ดูรายการ env ทั้งหมดใน [`.env.example`](.env.example) — `NEXT_PUBLIC_APP_URL`, `DATABASE_URL`, `BETTER_AUTH_SECRET`, `R2_ACCOUNT_ID`, `R2_BUCKET_NAME`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BACKUP_PREFIX`, `BACKUP_ENCRYPTION_KEY_BASE64`, `SYSTEM_STORAGE_CAP_BYTES` (optional), `FFMPEG_PATH`/`FFPROBE_PATH` (optional)
- `src/server/env.ts` ตรวจ env ด้วย Zod ก่อนใช้; `prisma.config.ts` อ่าน `.env.local` → `.env` (env ระบบมี precedence สูงสุด)
- Prisma schema: [`prisma/schema.prisma`](prisma/schema.prisma); migrations ปัจจุบัน: `20261223000000_init_core`, `20261224000000_it010_media_foundation`, `20261224010000_it012_quotas_storage`, `20261224020000_it008_members_tree`, `20261224030000_it009_tree_root_scope_unique`, `20261225030000_it011_media_input_sha256`, `20261225040000_it015_memories_foundation`, `20261225050000_it015_memory_scenes`, `20261225060000_it015_memory_tags`, `20261226000000_it015_published_editions`, `20261226010000_it015_memory_likes` (apply dev DB แล้ว; production/proof ยังไม่ deploy)

```bash
pnpm db:generate     # prisma generate
pnpm db:migrate      # prisma migrate deploy (ต้องมี DATABASE_URL)
pnpm db:seed         # connectivity check (idempotent; ยังไม่ seed ข้อมูลผู้ใช้จริง)
```

## Running the Project

```bash
pnpm dev                          # http://localhost:3000
pnpm build && pnpm start          # production build + start
curl http://localhost:3000/api/health   # { ok: true, service: "family-memory-platform", ... }
```

- หน้า/route ปัจจุบัน: `/`, `/login`, `/invite`, `/recovery`, `/account`, `/families/[familyId]/tree`, `/members`, `/members/new`, `/members/[memberId]` (+`/edit`, `/relationships`), `/memories` (+`/new`, `/[memoryId]`), `/media`
- **Prototype เดิม:** เปิด [`prototype/index.html`](prototype/index.html) (hash route เช่น `#/boards`) — static mock, ไม่มี backend/auth/realtime จริง; ดู [prototype/README.md](prototype/README.md)

## Testing

```bash
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test                  # Vitest unit (integration tests ถูก skip เว้น RUN_DB_TESTS=1)
pnpm test:e2e              # ต้อง build ก่อน + pnpm exec playwright install chromium
pnpm build
```

- **กฎ lightweight (2026-12-25):** ต่อ increment รัน `format:check`, `lint`, `typecheck`, `test`, `build` + targeted browser smoke เท่าที่จำเป็น; ไม่รัน full `test:e2e`/integration/DB suites ทุก increment เว้นผู้ใช้สั่งหรือจำเป็นจริง; ห้ามอ้างว่าผ่านสิ่งที่ไม่ได้รัน
- Integration DB suite (เมื่อจำเป็น): `RUN_DB_TESTS=1 pnpm test:integration` (ใช้ DB ทดสอบแยก; PowerShell `$env:RUN_DB_TESTS="1"; pnpm test:integration`)
- Prototype tests เดิม: `node --test prototype/tests/board-space.test.cjs` (mock รุ่นก่อน; ไม่ใช่ acceptance ระบบจริง)
- แผน/เกณฑ์เต็มอยู่ใน [docs/test-plan-draft.md](docs/test-plan-draft.md) และ [ADR-0046](docs/adr/0046-v1-freeze-and-phase0-gate.md) §5; หลักฐานที่ผ่านแล้ว/ยังเปิดอยู่ใน [PROGRESS](docs/PROGRESS.md)

## Project Structure

| Path | หน้าที่ |
| --- | --- |
| `src/app/` | Next.js App Router pages + `/api/**` routes (auth, families, members, media, memories, tree, quotas, admin) |
| `src/features/` | Feature modules: `auth`, `families`, `home`, `media`, `members`, `memories`, `tree` (types/constants/hooks/server/utils/components) |
| `src/components/` | Shared UI (`ui`, `app-shell`, `mascot`, `motion`, etc.) |
| `src/domain/`, `src/server/`, `src/lib/` | Domain constants/schemas/rules, server services/db/auth/http, shared utilities/styles |
| `prisma/` | Schema + migrations + seed |
| `tests/e2e/` | Playwright tests |
| `docs/` | ข้อกำหนด/สัญญา/ADRs/สถานะ/แผนงาน (ดู [docs/INDEX.md](docs/INDEX.md)) |
| `.scratch/` | Implementation specs/evidence + ประวัติ tickets/research Phase 0 |
| `prototype/` | HTML mock เดิม + tests (ไม่ใช่ production) |
| `asset/` | ภาพประกอบเอกสาร/prototype |

## Build & Deployment

- **Local build:** `pnpm build` (Next.js/Turbopack) + `pnpm start`
- **CI:** GitHub Actions `.github/workflows/ci.yml` — install → lint → typecheck → test → build (ยังไม่มี Playwright/axe job ใน CI)
- **Deployment:** **ยังไม่ deploy Vercel/Neon production/R2 production**; production/proof migrations, env, backup/restore drill และ device proofs เป็น Phase 6 gates ตาม [ADR-0046](docs/adr/0046-v1-freeze-and-phase0-gate.md) §5 และ [work-plan](docs/work-plan.md)

## Git Workflow และเอกสาร

- Branch หลัก `main`; remote `origin` (`https://github.com/Sarunyamk/family-memory-platform.git`)
- **หยุดให้ผู้ใช้ตรวจ/อนุมัติก่อน `git commit` และ `git push` ทุกครั้ง (รวมเอกสาร)** และก่อนเริ่ม increment ถัดไป; commit แยกตาม topic (`feat:`, `fix:`, `docs:`, `test:`, `refactor:`, `chore:`) — ดู [AGENTS.md](AGENTS.md), [docs/agents/workflow.md](docs/agents/workflow.md)
- อัปเดต `STATUS`/`PROGRESS`/`work-plan`/ADR/spec/shared-code-registry ตามผลกระทบทุก increment; รายละเอียดข้อกำหนดอยู่ใน [docs/INDEX.md](docs/INDEX.md)
- Coding conventions: แยกไฟล์ตามหน้าที่, kebab-case, 1 component/ไฟล์ (ตระกูลเดียวกันรวมได้), Server Components First, `'use client'` เฉพาะ leaf, ไม่มี `if (`/`switch (` ใน `.tsx`, ไม่มี raw hex, Thai-first, 48px targets, reduced motion — [docs/coding-conventions.md](docs/coding-conventions.md)

## Maintainers

- **Project Owner:** Sarunyamk (GitHub [@Sarunyamk](https://github.com/Sarunyamk)) — ถือบัญชี/คีย์แต่เพียงผู้เดียวตาม ADR-0043
- **Documentation/planning assistant:** OpenCode (AI coding agent ตาม workflow ใน repo)
- การเปลี่ยนแปลงสำคัญต้องอัปเดต ticket/ADR/STATUS และผ่านการอนุมัติผู้ใช้

## Related Documents

- [docs/INDEX.md](docs/INDEX.md) — ดัชนีเอกสารทั้งหมด
- [docs/STATUS.md](docs/STATUS.md) · [docs/PROGRESS.md](docs/PROGRESS.md) · [docs/work-plan.md](docs/work-plan.md) · [docs/roadmap.md](docs/roadmap.md)
- [docs/requirements.md](docs/requirements.md) · [docs/open-questions.md](docs/open-questions.md) · [docs/adr/](docs/adr/)
- [GLOSSARY.md](GLOSSARY.md) · [Our_Roots_SRS.md](Our_Roots_SRS.md) (baseline ประวัติ) · [AGENTS.md](AGENTS.md)
