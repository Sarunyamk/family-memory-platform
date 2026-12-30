# Tech Stack ที่เลือกและใช้งาน — Our Roots

อัปเดต: 2026-12-28 — สรุป stack ที่ติดตั้ง/ใช้งานจริงใน repo; รายละเอียด decision ดู [ADR-0035](adr/0035-tech-stack-libraries-conventions-and-scaffold.md), [ADR-0046](adr/0046-v1-freeze-and-phase0-gate.md) และ [requirements](requirements.md); สถานะงาน/หลักฐานที่ยังเปิดดู [STATUS](STATUS.md) · [PROGRESS](PROGRESS.md) · [work-plan](work-plan.md)

> **สถานะ:** Phase 0 v1 frozen (2026-12-23) + Phase 1 scaffold เสร็จ (local checks + CI); dependency ถูก pin ใน `package.json`/`pnpm-lock.yaml`; runtime/production/device/free-tier proofs บางส่วนยังเปิดตาม Phase 6

## 1. Stack ที่ใช้จริง

| ชั้น | เทคโนโลยี/เวอร์ชันที่ pin | สถานะ/ข้อจำกัด |
| --- | --- | --- |
| ภาษา/Framework | TypeScript `6.0.3` strict, Next.js `16.5.3` (App Router, full-stack single app), React `19.3.1` | ใช้งานจริงใน repo |
| Runtime/package manager | Node.js ≥24 (ทดสอบ `v24.21.0`), pnpm `12.25.1` | CI/local ใช้ |
| Hosting (ตั้งเป้า) | Vercel Hobby (Node runtime) | **ยังไม่ deploy**; function duration/body limit/quotas เป็น Phase 6 proof |
| Database/ORM | Neon Postgres + Prisma `7.10.1` (`@prisma/client`, `@prisma/adapter-neon`, `@neondatabase/serverless`) | ใช้ Neon branch/local dev (ไม่ใช้ Docker); physical schema ใน `prisma/schema.prisma` + 11 migrations (dev DB แล้ว; production/proof ยังไม่ deploy) |
| Auth/session | Better Auth `1.7.31` + ตาราง invite/activation/recovery ของเราเอง | login/invite/session/rate-limit/recovery core implemented; internal placeholder email `@local.invalid` (ADR-0044); English-only passphrase ASCII 8–128 (ADR-0058); recovery redeem API/UI + account management UI ยังไม่ทำ |
| UI/Design | Tailwind CSS `4.3.5` + `@base-ui/react` `1.9.0` + Motion `15.0.3` + React Hook Form `7.94.0` + `@hookform/resolvers` `7.0.25` + Zod `4.6.7` + TanStack Query `5.108.9` + Zustand `5.1.1` | tokens/primitives/real pages implemented; motion backlog §15 ยังมีงานค้าง (M6 required, ADR-0128); Boards Motion M4 (drag/release spring + Like bloom + Card Shuffle/mood triggers) implemented + committed 2026-12-30 (code `7574771`) (ADR-0151; no new dependency); **WebGL/Three.js + sound อนุมัติหลักการ 2026-12-28 ภายใต้ guardrails (ฟรี/lazy/fallback/reduced/perf/อนุมัติต่อชิ้น) — ยังไม่เพิ่ม dependency** |
| Tree/Board | `@xyflow/react` `13.1.0` + `elkjs` `0.12.2` (ยังไม่ใช้ server ELK; layout เป็น pure TS); `react-konva` `19.3.2` + `konva` `10.14.0` (รอ Boards) | `elkjs` license EPL-2.0 OR GPL-3.0-or-later ต้อง review ก่อนใช้จริง; tree ใช้ React Flow แล้ว; M6.1 Living Tree branching/photo leaves planned (ADR-0128); Boards UI (canvas/editor/payload form) ใช้ DOM/React เดิมไม่ใช้ canvas library — IT-013E Board image crop % form + replace-media UI implemented + verified + committed 2026-12-30 (code `7988761`, ADR-0147) ไม่เพิ่ม dependency |
| Media/Storage | Cloudflare R2 (private, SigV4 adapter เขียนเอง) + Sharp `0.35.6` + `heic-convert` `2.1.0` + `ffmpeg-static` `5.3.0` + `@ffprobe-installer/ffprobe` `2.1.2` | pipeline/limits/upload/duplicate/profile verification + real R2/CORS proof แล้ว; HEIC/iPhone/Android/device/production proof ยังเปิด |
| Realtime (ตั้งเป้า) | Cloudflare Durable Objects + WebSocket (`ws` dev dep `8.23.4` สำหรับ tests/tools) | logical contract freeze; **IT-014A room foundation implemented + verified + committed 2026-12-30 (code `7364f65`) — dev Worker `family-memory-realtime-dev` (Worker + SQLite DO, signed-ticket WS handshake, state/token APIs, event buffer 500/10min, post-commit events; no new dependency); IT-014B active edit sessions (DO `edit_sessions` lease 30s/renew 10s, REST enforcement, auto-release) + per-page undo/redo implemented + verified + committed 2026-12-30 (code `d70566e`) ([ADR-0140](adr/0140-it014b-active-edit-sessions-and-undo-redo.md)); IT-014C increment 1 (WS client sync/presence/auth refresh/revoke/disconnect release/rate limit + capacity smoke) implemented + verified + committed 2026-12-30 (code `e4413ad`) ([ADR-0141](adr/0141-it014c-realtime-client-sync-presence-and-revoke.md)); IT-014C increment 2 (presence cursor + remote cursor UI, immediate sign-out/session revoke, auth-expiry alarm proof + 10 distinct accounts capacity/UI QA) implemented + verified + committed 2026-12-30 (code `ad4ac70`) ([ADR-0142](adr/0142-it014c-realtime-presence-cursor-session-revoke-and-capacity-proof.md)); IT-014C increment 3 (command result lookup + durable `board_room_outbox` ordered reconcile, migration dev DB) implemented + verified + committed 2026-12-30 (code `039c1cc`) ([ADR-0143](adr/0143-it014c-command-result-lookup-and-durable-outbox.md)); IT-014C increment 4 (transactional outbox + maintenance flush endpoint) implemented + verified + committed 2026-12-30 (code `33544f5`) ([ADR-0144](adr/0144-it014c-transactional-outbox-and-maintenance-flush.md)); IT-014C increment 5 (outbox stale cleanup + presence initials avatars + revoke-sessions proof) implemented + verified + committed 2026-12-30 (code `3a8b761`) ([ADR-0145](adr/0145-it014c-outbox-stale-cleanup-presence-initials-and-revoke-sessions-proof.md)); IT-014C increment 6 (Worker cron trigger + outbox status metrics + profile-photo avatars + revoke-session/password-change hooks) implemented + verified + committed 2026-12-30 (code `cee2063`) ([ADR-0146](adr/0146-it014c-worker-cron-outbox-status-profile-avatars-password-change.md)); IT-014B increment 2 (object create/delete/layer undo + page-scoped per-board history; restore via K1 DELETE idempotency snapshot) implemented + verified + committed 2026-12-30 (code `0834030`) ([ADR-0148](adr/0148-it014b-object-create-delete-layer-undo-and-page-scoped-history.md); no new dependency); IT-014B increment 3 (sheet placement undo/redo + unified per-board LIFO history; canvas per-sheet controls + overlay) implemented + verified + committed 2026-12-30 (code `b4b5477`) ([ADR-0149](adr/0149-it014b-sheet-placement-undo-and-unified-history.md); no new dependency); IT-014B increment 4 (sheet resize handle + size undo/redo coverage) implemented + verified + committed 2026-12-30 (code `a6a5b13`) ([ADR-0150](adr/0150-it014b-sheet-resize-handle-and-size-undo.md); no new dependency); IT-014C increment 7/production (ROOM_APP_URL+cron จริง, alert/metrics exporter, profile-photo upload UI+CSP, DO Hibernation proof, production Worker deploy, free-tier proof) ยังไม่ทำ** ([ADR-0139](adr/0139-it014a-realtime-room-foundation.md)) |
| Background jobs (ตั้งเป้า) | Vercel Schedules + `waitUntil` | ยังไม่ implement (Phase 6 IT-019/021) |
| Testing/quality | Vitest `5.1.2`, Playwright `1.66.1`, `@axe-core/playwright` `4.14.1`, ESLint `9.39.5` + `eslint-config-next` `16.5.3`, Prettier `3.10.3`, GitHub Actions | unit/integration/targeted browser smokes มีแล้ว; full suites/CI gates/device/perf ยังเป็น Phase 6 |
| Prototype เดิม | HTML/CSS/JS static + `localStorage` (mock) | ไม่ใช่ production stack; เก็บเป็น reference + tests เดิม |

## 2. บัญชี ผู้ถือคีย์ และขอบเขตบริการฟรี

- **Project Owner (ผู้ใช้) ถือบัญชี/คีย์ทั้งหมดแต่เพียงผู้เดียว** (ADR-0043); agent เตรียม runbook/โค้ดที่อ่านจาก env เท่านั้น; ห้าม commit `.env`/secret
- **Cloudflare:** R2 private bucket + Durable Objects (เมื่อเริ่ม realtime); ผูกบัตรได้เฉพาะตามเงื่อนไข 1A/ไม่ถูกเรียกเก็บ และต้องมี guard/แจ้งเตือน; **ห้ามเปิด paid plan/auto-upgrade**
- **MCP:** เชื่อม Vercel/Cloudflare/Neon ผ่าน environment นี้แล้ว (ใช้เมื่อได้รับคำสั่ง/อนุมัติ); production resources/deploy ยังไม่ทำ
- **งบ 0 บาท:** ถ้า free tier ไม่พอ requirement ต้องรายงานข้อจำกัดและกลับมาคุยก่อนลด scope/จ่ายเงิน; OQ-11 capacity/GB ยังเป็น OPEN-02 ใน [open-questions](open-questions.md)

## 3. ข้อที่ยังต้องพิสูจน์/ปิด (ไม่ใช่ blocker ของ Phase 0 gate)

- Production/proof migrations + env validation, R2 CORS/key rotation/bucket policy ops
- HEIC/HEIF + MP4 H.264/AAC จริงจาก iPhone/Android/device หลายเครื่อง; decoded bounds/quality/resource
- Cloudflare DO free quota + 10 editors/บอร์ด + viewers + reconnect/revocation/capacity proof (Phase 4/6)
- Vercel Hobby/Neon free-tier limits, function duration/body, Schedules jitter, backup 1+1/DB 2 weekly snapshots + restore drill (ADR-0045)
- ELK/axe/FFmpeg license review final; dependency security review (FFmpeg `ffmpeg-static` เป็น GPLv3 binary สำหรับ private family server — ต้อง review ก่อนแจกจ่าย)
- Full e2e/integration/axe/security/performance/accessibility/device suites (IT-020)

## 4. เอกสารที่เกี่ยวข้อง

- [ADR-0035](adr/0035-tech-stack-libraries-conventions-and-scaffold.md) · [ADR-0046](adr/0046-v1-freeze-and-phase0-gate.md) · [ADR-0044](adr/0044-better-auth-internal-email-placeholder.md) · [ADR-0045](adr/0045-backup-policy-media-one-plus-one-db-two-weekly.md)
- [coding-conventions](coding-conventions.md) · [shared-code-registry](shared-code-registry.md) · [architecture-data-model-draft](architecture-data-model-draft.md) · [api-contract](api-contract.md)
- [proof-evidence-log](proof-evidence-log.md) (หลักฐาน chronological) · [test-plan-draft](test-plan-draft.md) · [ops-go-live-draft](ops-go-live-draft.md)

