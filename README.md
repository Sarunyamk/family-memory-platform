# Our Roots — แพลตฟอร์มความทรงจำและผังครอบครัว

**Our Roots** (`family-memory-platform`) เป็นเว็บแอปสำหรับครอบครัวขนาดใหญ่หลายรุ่น ใช้บันทึกความสัมพันธ์ในครอบครัว ความทรงจำ รูปภาพ และวิดีโอ ให้ญาติทุกรุ่นดูและร่วมกันรักษาเรื่องราวของครอบครัว โดยไม่ผูกบัญชีกับอีเมลหรือ LINE และตั้งเป้าใช้งานบนบริการฟรี (งบ 0 บาท)

> **สถานะล่าสุด (2026-12-31):** Phase 0 (ข้อกำหนด/สัญญา v1 frozen; เอกสาร reconciled 2026-12-28, ลิงก์เสีย 0) และ Phase 1 (scaffold/CI) ✅; Phase 2/3/5 อยู่ระหว่างทำและยังไม่ผ่าน gate; **Phase 4 (Boards/Realtime) กำลังทำ:** IT-013A Board core committed (`a9e2432`), IT-013B objects/reactions/MediaReference committed (`39dbb25`), IT-013C freeform family canvas UI + sheet placement + media selection committed (`26f1336`), **IT-013D Board editor/objects UI + Motion M4 first slice implemented + verified + committed 2026-12-30 (code `3233a38`; ADR-0138; unit 431 passed/47 skipped + targeted smoke ผ่าน)**; **IT-014A Board realtime room foundation (Cloudflare Worker + SQLite DO, state/token APIs, signed-ticket WS handshake, event buffer) implemented + verified + committed 2026-12-30 (code `7364f65` — ADR-0139; unit 446 passed/47 skipped + targeted smoke 29 checks ผ่าน; dev Worker `family-memory-realtime-dev`)**; **IT-014B active edit sessions (DO `edit_sessions`, lease 30s/renew 10s, REST enforcement, auto-release) + per-page undo/redo (transform/payload/lock + keyboard + conflict skip) implemented + verified + committed 2026-12-30 (code `d70566e` — ADR-0140; unit 452 passed/47 skipped + targeted smoke 21 checks ผ่าน)**; **IT-014C increment 1 (realtime client WS sync, presence, revoke/auth refresh, disconnect release, rate limit, capacity smoke) implemented + verified 2026-12-30 (committed `e4413ad` — ADR-0141; unit 456 passed/47 skipped + targeted smoke 12 checks + capacity smoke PASS + IT-014B regression 21 checks ผ่าน)**; **IT-014C increment 2 (presence cursor + remote cursor UI, immediate sign-out/session revoke, auth-expiry alarm proof, 10-account capacity smoke, mobile/reduced/axe QA) implemented + verified + committed 2026-12-30 (code `ad4ac70` — ADR-0142; unit 456 passed/47 skipped + targeted smoke 15 checks + 10-account capacity PASS + UI QA 7 checks ผ่าน)**; **IT-014C increment 3 (command result lookup `GET .../commands/{commandId}` + board-scoped commandId + durable `board_room_outbox`, migration) implemented + verified + committed 2026-12-30 (code `039c1cc` — ADR-0143; unit 456 passed/47 skipped + targeted smoke 8 checks + main regression 15 checks ผ่าน)**; **IT-014C increment 4 (transactional outbox + maintenance flush endpoint + rollback/reaction proof) implemented + verified + committed 2026-12-30 (code `33544f5` — ADR-0144; unit 456 passed/47 skipped + targeted smoke 11 checks + main regression 15 checks ผ่าน)**; **IT-014C increment 5 (outbox stale cleanup 7 วัน + presence initials avatars + revoke-sessions proof) implemented + verified + committed 2026-12-30 (code `3a8b761` — ADR-0145; unit 458 passed/47 skipped + command smoke 11 checks + auth smoke 1 check + UI QA 7 checks ผ่าน)**; **IT-014C increment 6 (Worker cron trigger + outbox status metrics + profile-photo avatars + revoke-session/password-change hooks) implemented + verified + committed 2026-12-30 (code `cee2063` — ADR-0146; unit 459 passed/47 skipped + command smoke 12 checks + auth smoke 3 checks + UI QA 7 checks + main regression 15 checks ผ่าน)**; **IT-013E Board image crop % form + replace-media UI implemented + verified + committed 2026-12-30 (code `7988761`) (ADR-0147; unit 463 passed/47 skipped + targeted smoke PASS: crop % form save/undo/redo/validation/reset + replace-media picker reset crop/close + undo conflict-skip; axe main 0; cleanup DB 0)**; **IT-014B increment 2 object create/delete/layer undo + page-scoped per-board history implemented + verified + committed 2026-12-30 (code `0834030`) (ADR-0148; unit 469 passed/47 skipped + targeted smoke PASS: create undo/redo + layer undo/redo + delete restore same id/credit/reactions + conflict skip + per-board history across switch/reset on reload; cleanup DB 0)**; **IT-014B increment 3 sheet placement undo/redo + unified per-board LIFO history implemented + verified + committed 2026-12-30 (code `b4b5477`) (ADR-0149; unit 470 passed/47 skipped + targeted smoke PASS: canvas per-sheet undo/redo + overlay sheet undo/redo + unified LIFO + 409 conflict skip + reload + reset on refresh; cleanup DB 0)**; **IT-014B increment 4 sheet resize handle + size undo/redo coverage implemented + verified + committed 2026-12-30 (code `a6a5b13`) (ADR-0150; unit 473 passed/47 skipped + targeted smoke PASS: resize drag/keyboard + undo/redo full sheet snapshot + 409 shrink block + error panel + reload; cleanup DB 0)**; **Motion M4 Boards Card Shuffle + mood triggers implemented + verified + committed 2026-12-30 (code `7574771`) (ADR-0151; unit 475 passed/47 skipped + targeted smoke PASS: shuffle one-shot + object deal-in + reduced mobile static/no overflow; cleanup DB 0)**; **IT-016 increment 1 security headers + CSP implemented + verified + committed 2026-12-30 (code `013e047`) (ADR-0152; unit 478 passed/47 skipped + targeted smoke PASS: headers หน้า/API/401 + worker ws origin + overlay realtime/signed R2 image without CSP violations; cleanup DB 0)**; **IT-016 increment 2 per-request CSP nonce + strict-dynamic implemented + verified + committed 2026-12-30 (code `fbf34fd`) (ADR-0153; unit 480 passed/47 skipped + targeted smoke PASS: nonce ต่อ request + strict-dynamic, all scripts nonce /login /recovery 404, browser realtime/image zero CSP violations; cleanup DB 0)**; **IT-016 increment 3 CSRF double-submit + session cookie policy implemented + verified + committed 2026-12-31 (code `b7086a0`); docs commit แยก topic (ADR-0154; unit 494 passed/47 skipped + targeted smoke PASS: or_csrf cookie + X-CSRF-Token required on mutations incl. login/invite/boards/realtime-token/object create, INVALID_CSRF_TOKEN/INVALID_ORIGIN, session cookie flags, cleanup DB 0)**; **IT-016 increment 4 login rate-limit alignment implemented + verified + committed 2026-12-31 (code `09b8b4e`); docs commit แยก topic (ADR-0155; unit 501 passed/50 skipped + targeted smoke PASS: per-account lockout 5 failed → 429 RATE_LIMITED + Retry-After, success clears counter, per-IP 30/15m cap, cleanup DB 0)**; **IT-016 increment 5 mutation + media access rate limits implemented + verified + committed 2026-12-31 (code `82e7902`); docs commit แยก topic (ADR-0156; unit 512 passed/50 skipped + targeted smoke PASS: per-user mutation 120/min → 429 + Retry-After, GET unaffected, media access 300/min + 30/10s buckets separate/200, cleanup DB 0)**; **IT-016 increment 6 structured server logging + central redaction implemented + verified + committed 2026-12-31 (code `d56f735`); docs commit แยก topic (ADR-0157; unit 520 passed/50 skipped + targeted smoke PASS: JSON outbox log without secrets/DB URL/legacy prefix, 401 generic unlogged, cleanup DB 0)**; **IT-016 increment 7 upload initiate hourly limit + concurrent cap implemented + verified + committed 2026-12-31 (code `4a5da29`); docs commit แยก topic (ADR-0158; unit 525 passed/50 skipped + targeted smoke PASS: upload active cap 3 → 429 Retry-After 30, cancel frees slot, 20 rows/hour → 429 Retry-After 2357, reservation restored, cleanup DB 0)**; **Boards full-page axe audit + AccountAvatar label fix (ADR-0159): 0 violations 9 states desktop/mobile/reduced, decorative SVG avatar, unit 526 passed/50 skipped + audit smoke PASS**; **Remaining pages full-page axe audit (ADR-0160): 0 violations 21 states desktop/mobile, PassphraseField toggle label fix, unit 527 passed/50 skipped + audit smoke PASS**; **Board overlay Escape closes add form first (ADR-0161; unit 530 passed/50 skipped + targeted smoke PASS, cleanup DB 0)**; **Inline delete confirm alertdialog Escape/focus/Tab trap (ADR-0162; unit 530 passed/50 skipped + targeted smoke PASS, cleanup DB 0)**; **IT-016 increment 8 CSP report-uri collector (ADR-0163; unit 540 passed/50 skipped + targeted smoke PASS: report-uri header, legacy/reporting reports logged redacted, wrong-type/oversize/rate-limit dropped silently, cleanup DB 0)**; **IT-016 increment 9 CSP Reporting API endpoint declaration (ADR-0164; unit 541 passed/50 skipped + targeted smoke PASS: `report-to csp-endpoint` + `Reporting-Endpoints` header, synthetic reports+json logged, cleanup DB 0)**; **IT-016 increment 10 per-request API access logging (ADR-0165; unit 547 passed/50 skipped + targeted smoke PASS: `api.request` JSON with normalized route/duration/outcome, no query/cookie/CSRF, cleanup DB 0)**; **Quality re-check หลัง focus/Escape + invite/error/archived states axe (ADR-0166; 41 states 0 violations: Boards 17 + states 24; regression keyboard smokes PASS; cleanup DB 0; no code change)**; **IT-016 increment 11 auth catch-all access logging (ADR-0167; unit 550 passed/50 skipped + targeted smoke PASS: auth routes logged via runApiRoute, shared requestId with error envelope, reset-password path token redacted, no secrets, cleanup DB 0)**; **Quality keyboard-only flow + 200% zoom reflow audit (ADR-0168; keyboard flow 13 tab stops/21 focus checks PASS, 200% zoom 18 states overflow 0 + axe 4 states 0 violations, cleanup DB 0, no code change)**; **IT-016 increment 12 access-log actorId via request context (ADR-0169; unit 555 passed/50 skipped + targeted smoke PASS: actorId for authenticated API/auth logs, absent for anonymous/login, AsyncLocalStorage isolation, no secrets, cleanup DB 0)**; **Account change-password UI (`/account`) (ADR-0170; unit 560 passed/50 skipped + targeted smoke PASS: 6 full-page axe states 0 violations incl 200% zoom/mobile 390, validation/wrong-current/success, other session revoked, old login 401/new login 200, overflow 0, no secrets, cleanup DB 0)**; **Account family settings UI (`/families/[familyId]/settings`) (ADR-0171; unit 565 passed/50 skipped + targeted smoke PASS: 7 full-page axe states 0 violations incl conflict/200% zoom/mobile 390/viewer no-access, save/validation/conflict reload, overflow 0, cleanup DB 0)**; **Family audit viewer UI (`/families/[familyId]/audit`) (ADR-0172; unit 570 passed/50 skipped + targeted smoke PASS: 9 full-page axe states 0 violations incl filter/empty/error/200% zoom/mobile 390/viewer no-access, cursor load more 20→21, changeSummary details, cleanup DB 0)**; ยังเหลือ IT-014C increment 7/production (ROOM_APP_URL+cron จริง, alert/metrics exporter, profile-photo upload UI+CSP, DO Hibernation proof, production Worker deploy, free-tier proof); ขั้นก่อนหน้า 1C.0–1C.3 committed; Phase 6–7 ยังไม่เริ่ม. ดู [STATUS](docs/STATUS.md) · [PROGRESS](docs/PROGRESS.md) · [work-plan](docs/work-plan.md) · [roadmap](docs/roadmap.md)

## Project Overview

- รวมผังครอบครัว โปรไฟล์สมาชิก Life Book และความทรงจำไว้ในพื้นที่เดียวของครอบครัว
- สมาชิกทุกคนรวม Viewer สร้าง/ร่วมเพิ่มเนื้อหาได้ภายใต้สิทธิ์ consent ownership และ quota ที่ตรวจที่ server
- บัญชีแบบ invite + passphrase + session จำเครื่อง ไม่มี public sign-up/email/LINE; รองรับหลาย Family และกลุ่มย่อย
- เป้าหมาย pilot: ประมาณ 30 บัญชี/12 คนใช้งานจริง, รองรับ 10 editors พร้อมกันในบอร์ดเดียว, ผัง 300–1,000 คน 10 รุ่น
- งบ 0 บาท: Vercel Hobby + Neon Free/Prisma + Cloudflare R2/Durable Objects + GitHub Actions; ไม่มี paid plan/auto-upgrade (รายละเอียด/ข้อจำกัดใน [tech-stack](docs/tech-stack.md))

## Features (สถานะตามจริง)

| หมวด | สถานะปัจจุบัน |
| --- | --- |
| Foundation | ✅ schema/auth/invite/family/groups/roles/capability/audit/idempotency/media upload pipeline/quota-storage APIs + **IT-016 increment 1 security headers + CSP implemented + verified + committed 2026-12-30 (code `013e047`) ([ADR-0152](docs/adr/0152-it016-security-headers-and-csp.md)); IT-016 increment 2 per-request CSP nonce + strict-dynamic implemented + verified + committed 2026-12-30 (code `fbf34fd`) ([ADR-0153](docs/adr/0153-it016-csp-nonce-and-strict-dynamic.md)); **IT-016 increment 3 CSRF double-submit + session cookie policy implemented + verified + committed 2026-12-31 (code `b7086a0`); docs commit แยก topic ([ADR-0154](docs/adr/0154-it016-csrf-double-submit-and-cookie-policy.md)); **IT-016 increment 4 login rate-limit alignment implemented + verified + committed 2026-12-31 (code `09b8b4e`); docs commit แยก topic ([ADR-0155](docs/adr/0155-it016-login-rate-limit-alignment.md)); **IT-016 increment 5 mutation + media access rate limits implemented + verified + committed 2026-12-31 (code `82e7902`); docs commit แยก topic ([ADR-0156](adr/0156-it016-mutation-and-media-access-rate-limits.md))**; ยังขาด UI บริหารจัดการ (account/admin/invite/family/groups/roles/capability/quota/audit), recovery redeem, IT-016 ส่วนที่เหลือ (CSP report-only/img allowlist/style unsafe-inline/other rate-limit buckets (export/realtime/capsule/OD/reauth)/API access log done; remaining page log + log sink ops) และ runtime proofs |
| Members / Profile / Life Book | ✅ Member CRUD/relationships/generation/helpers/custodian/sibling order/delete-restore, profile images + media library, real tree UI (family/group/fold/search/list/temp view), Life Book base + **M6.7 open-book experience committed 2026-12-28 (ADR-0129)**; **1C.0 birth month required + day optional committed 2026-12-28 (ADR-0130, `d813b47`/`09e9c05`)**; **1C.1 Life Book Shelf + full-screen CSS 3D book + Member `lifeBookColor` implemented + committed 2026-12-28 (ADR-0131/0132, code `98971ab`/`e087461`)**: dark shelf 2 ชั้นชิดขอบ, desktop controls+drag, tablet/mobile gesture-only live leaf, Member color picker+hex+preview+auto text tone; ยังขาด IT-011 Slice 2C consent/cleanup/audience, polish บางส่วน และ device/perf proof; **ก่อน Boards (ADR-0130/0128):** M6.1/M6.2 Living Tree relationship branches + growth/decorative motion (implemented + committed 2026-12-29 (`3261ebc`), ADR-0133 — กิ่งไม้พ่อแม่/คู่ครอง/อดีตคู่ + ใบ/หัวใจ/หัวใจแตก, legend 3 แบบ, ระยะห่างกว้างขึ้น; committed 2026-12-29 (`3261ebc`)) | — รอบ 3 (2026-12-29): เอาดิม edges ออก (ทุกกิ่ง opacity เต็ม; selected เน้นเส้นหนาขึ้น), จัดกลุ่มลูกใต้ anchor พ่อแม่ (อรุณ/เพ็ญใต้สมปอง+มาลี), multi-partner กระจายซ้าย-ขวา (mink กลาง chaw/chawwwww); unit 349 passed/47 skipped; smoke v2 อัปเดตผ่าน (screenshots v6-tree-fixes-*)
| Memories | ✅ backend + UI Slices 1–6D (draft/scenes/tags/audience/publish/lifecycle/Like/delete/player) + IT-011 2C-3a duplicate uploads + targeted closure smokes + Motion M2/M3 committed (ADR-0111–0125); ยังไม่ปิด: full suites/device/perf, video upload/player, persistent real-R2 `upload_new`, IT-011 2C consent hold/cleanup |
| Memory Boards & Realtime | 🔄 กำลังทำ: IT-013A Board core committed (`a9e2432`), IT-013B objects/reactions/MediaReference committed (`39dbb25`), IT-013C freeform family canvas UI + sheet placement + media selection committed (`26f1336`, ADR-0137); **IT-013D Board editor/objects UI + Motion M4 first slice implemented + verified + committed 2026-12-30 (code `3233a38`; ADR-0138 — pointer/step move-resize-rotate + release spring, add 5 object types, payload/lock/layer/delete, Like/Dislike bloom, 409 conflict reload, viewer/archived rules, mobile/reduced, axe 0; unit 431 passed/47 skipped + targeted smoke ผ่าน)**; **IT-014A Board realtime room foundation implemented + verified + committed 2026-12-30 (code `7364f65` — ADR-0139; Worker+SQLite DO dev Worker `family-memory-realtime-dev`, signed-ticket WS handshake TTL 60s via subprotocol, `GET .../state` + `POST .../realtime-token`, event buffer 500/10min + replay, post-commit events, unit 446 passed/47 skipped + targeted smoke 29 checks ผ่าน)**; **IT-014B active edit sessions + per-page undo/redo implemented + verified + committed 2026-12-30 (code `d70566e` — ADR-0140; DO `edit_sessions` lease 30s/renew 10s, `/edit-session` route + object mutation enforcement 422/409, auto-release + archive/delete release-all, `/state.activeEditSummary`, editor session lifecycle + transform/payload/lock undo-redo + Ctrl/Cmd+Z + conflict skip, unit 452 passed/47 skipped + targeted smoke 21 checks ผ่าน)**; **IT-014C increment 1 implemented + verified 2026-12-30 (committed `e4413ad` — ADR-0141; WS client sync/replay/presence/auth refresh 30s/rate limit 10/s/revoke/disconnect release, `BoardRealtimeStatus` + inspector editing notice, capacity smoke 200 objects/10 sockets, unit 456 passed/47 skipped)**; **IT-014C increment 2 implemented + verified + committed 2026-12-30 (code `ad4ac70` — ADR-0142; presence cursor + remote cursor UI, immediate sign-out/session revoke, alarm expiry proof, 10 distinct accounts/200 objects capacity PASS, mobile 390/reduced/axe QA; unit 456 passed/47 skipped)**; **IT-014C increment 3 implemented + verified + committed 2026-12-30 (code `039c1cc` — ADR-0143; command result lookup K1 24h actor/board scoped + durable `board_room_outbox` ordered reconcile, migration dev DB, smoke 8 checks + regression 15 checks, unit 456 passed/47 skipped)**; **IT-014C increment 4 implemented + verified + committed 2026-12-30 (code `33544f5` — ADR-0144; transactional outbox in mutation transactions + maintenance flush endpoint, rollback/reaction proof, smoke 11 checks + regression 15 checks, unit 456 passed/47 skipped)**; **IT-014C increment 5 implemented + verified + committed 2026-12-30 (code `3a8b761` — ADR-0145; outbox stale cleanup + presence initials avatars + revoke-sessions proof, command 11/auth 1/UI QA 7 checks, unit 458 passed/47 skipped)**; **IT-014C increment 6 implemented + verified + committed 2026-12-30 (code `cee2063` — ADR-0146; Worker cron helper/schedule + outbox status metrics + profile-photo avatars + revoke-session/change-password hooks, command 12/auth 3/UI QA 7/main 15 checks, unit 459 passed/47 skipped)**; **IT-013E Board image crop % form + replace-media UI implemented + verified + committed 2026-12-30 (code `7988761`, ADR-0147; crop % form save/undo/redo/validation/reset + replace-media picker reset crop/close, unit 463 passed/47 skipped + targeted smoke PASS, axe main 0, cleanup DB 0)**; **IT-014B increment 2 object create/delete/layer undo + page-scoped per-board history implemented + verified + committed 2026-12-30 (code `0834030`) (ADR-0148; create undo/redo + layer undo/redo + delete restore same id/credit/reactions + conflict skip + per-board history across switch/reset on reload, unit 469 passed/47 skipped + targeted smoke PASS, cleanup DB 0)**; **IT-014B increment 3 sheet placement undo/redo + unified per-board LIFO history implemented + verified + committed 2026-12-30 (code `b4b5477`) (ADR-0149; canvas per-sheet undo/redo + overlay sheet undo/redo + unified LIFO + 409 conflict skip + reset on refresh, unit 470 passed/47 skipped + targeted smoke PASS, cleanup DB 0)**; **IT-014B increment 4 sheet resize handle + size undo/redo coverage implemented + verified + committed 2026-12-30 (code `a6a5b13`) (ADR-0150; resize drag/keyboard + undo/redo full sheet snapshot + 409 shrink block, unit 473 passed/47 skipped + targeted smoke PASS, cleanup DB 0)**; **Motion M4 Boards Card Shuffle + mood triggers implemented + verified + committed 2026-12-30 (code `7574771`) (ADR-0151; shuffle one-shot + object deal-in + reduced mobile static/no overflow, unit 475 passed/47 skipped + targeted smoke PASS, cleanup DB 0)**; ยังเหลือ IT-014C increment 7/production (ROOM_APP_URL+cron จริง, alert/metrics exporter, profile-photo upload UI+CSP, DO Hibernation proof, production Worker deploy, free-tier proof), full device/perf/proof deploy |
| Motion | ✅ ADR-0094–0134 (M1 Tree motion, M2 mascot/micro-delight, M3 Memories/Life Book physical & scroll, M5.1 token adoption, M5.2 feedback/repeat-direction audit, **M6.7 Life Book open-book committed**, **1C.1 M6.8 shelf/book/color committed**, **1C.2 M6.1/M6.2 Living Tree relationship branches committed `3261ebc`**); **1C.3 M6.3/M6.4 triggers + M6.6 state wiring/polish implemented + committed 2026-12-29 (ADR-0134 — code `dda8d59`):** birthday/welcome back/first-memory sprout/last-page Life Book/anniversary/old-photo/remembrance/new-member sprout + state audit + shelf empty mascot; **IT-013D M4 first slice (drag/resize/rotate + release spring + board Like heart bloom) implemented + verified + committed 2026-12-30 (code `3233a38`, ADR-0138)**; **M4 Boards Card Shuffle + mood triggers implemented + verified + committed 2026-12-30 (code `7574771`) (ADR-0151)**; **ยังค้าง:** M6.5/Phase 7 WebGL/sound guardrails, M5 device/visual/perf QA (Phase 6) |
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
- Prisma schema: [`prisma/schema.prisma`](prisma/schema.prisma); migrations ปัจจุบัน: `20261223000000_init_core`, `20261224000000_it010_media_foundation`, `20261224010000_it012_quotas_storage`, `20261224020000_it008_members_tree`, `20261224030000_it009_tree_root_scope_unique`, `20261225030000_it011_media_input_sha256`, `20261225040000_it015_memories_foundation`, `20261225050000_it015_memory_scenes`, `20261225060000_it015_memory_tags`, `20261226000000_it015_published_editions`, `20261226010000_it015_memory_likes`, `20261228000000_it008_member_birth_month_day` (apply dev DB แล้ว; production/proof ยังไม่ deploy)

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

- หน้า/route ปัจจุบัน: `/`, `/login`, `/invite`, `/recovery`, `/account`, `/families/[familyId]/tree`, `/families/[familyId]/members` (+`/new`, `/members/[memberId]` (+`/edit`, `/relationships`)), `/families/[familyId]/life-books`, `/families/[familyId]/memories` (+`/new`, `/[memoryId]`), `/families/[familyId]/media`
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

