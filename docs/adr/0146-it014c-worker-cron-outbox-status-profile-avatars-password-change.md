# ADR-0146 — IT-014C increment 6 Worker cron, outbox status metrics, profile-photo avatars, revoke-session/password-change hooks

วันที่: 2026-12-30
สถานะ: implemented + verified + committed 2026-12-30 (code `cee2063`); docs commit แยก topic
เกี่ยวข้อง: [ADR-0019](0019-board-object-edit-reservation-and-safe-undo.md), [ADR-0020](0020-server-authoritative-board-commands.md), [ADR-0035](0035-tech-stack-libraries-conventions-and-scaffold.md), [ADR-0141](0141-it014c-realtime-client-sync-presence-and-revoke.md), [ADR-0142](0142-it014c-realtime-presence-cursor-session-revoke-and-capacity-proof.md), [ADR-0144](0144-it014c-transactional-outbox-and-maintenance-flush.md), [ADR-0145](0145-it014c-outbox-stale-cleanup-presence-initials-and-revoke-sessions-proof.md), [work-plan.md](../work-plan.md) ขั้น 2

## บริบท / ขอบเขต

- ต่อจาก IT-014C increment 5 (`3a8b761`/`23dfb07`) เก็บงาน Ops/Realtime ที่ยังทำได้บน free tier/dev โดยไม่ต้องใช้ production env:
  - **Worker Cron Trigger:** Worker `BoardRoom` มี `scheduled` handler เรียก Next maintenance endpoint เมื่อตั้ง `ROOM_APP_URL` (optional) + ใช้ `ROOM_INTERNAL_SECRET` เดิม; ตั้ง cron schedule `*/5 * * * *` บน dev Worker ผ่าน Cloudflare API; dev ยังไม่ตั้ง `ROOM_APP_URL` (Cloudflare เข้า localhost ไม่ได้) จึงเป็น no-op จนกว่าจะตั้ง production URL
  - **Outbox status metrics:** `GET /api/internal/realtime/outbox/status` (internal Bearer constant-time) คืน `{pendingRows, pendingBoards, leasedRows, staleRows, oldestCreatedAt}` ไม่มี payload/secret; แชร์ helper auth กับ flush endpoint
  - **Profile-photo avatars:** ใช้ Better Auth `User.image` ที่มีอยู่ → `boardActorAvatarUrl` validate (http(s) ไม่มี whitespace/quote หรือ `data:image/png;base64,...`, ≤1024 chars) → ticket `avatarUrl` → Worker presence `actorAvatarUrl` → UI `PresenceAvatar` (รูปเป็น background layer ทับ initials fallback; ไม่มี `<img>`/next-image cost) ใน online chips + remote cursor; ยังไม่มี UI จัดการรูปโปรไฟล์บัญชี (อนาคต)
  - **Auth hooks:** เพิ่ม `/change-password` → ปิด room sockets ด้วย 4001 `password_changed` (และ `/revoke-session` ราย session ใช้ `sessions_revoked` เดิม); smoke ครอบ revoke-sessions, revoke-session (single token), change-password (revokeOtherSessions) — ครบ 3 checks
- **ไม่อยู่ในรอบนี้ / ค้างต่อ:**
  - ตั้ง `ROOM_APP_URL` บน production Worker + public HTTPS Next app ที่ Cloudflare เรียกได้ (Vercel deployment/protection), production Worker deploy/proof, Free-tier capacity/billing measurement
  - External alert/metrics exporter (status endpoint + structured logs พร้อม scrape; ยังไม่มี dashboard/alert rule), retention 7 วันยังเป็น candidate รอ Ops decision
  - DO Hibernation eviction proof (ยัง trigger eviction ไม่ได้บน dev), full e2e/integration/Firefox/Safari/device/real screen reader/perf
  - UI อัปโหลด/เปลี่ยนรูปโปรไฟล์บัญชี + CSP allowlist รูป (IT-016), IT-014B create/delete/layer undo + history persistence, image crop/replace-media UI, M4 Card Shuffle/mood triggers, proof/staging/production migration deploy

## การตัดสินใจ / Implementation

### 1. Worker cron (`workers/board-room/src/board-room-worker.ts` + test)

- `BoardRoomWorkerEnv` เพิ่ม `ROOM_APP_URL?: string`
- `runScheduledOutboxFlush(env, fetchFn = fetch)` (export เพื่อ unit test): ถ้าไม่มี `ROOM_APP_URL` หรือ `ROOM_INTERNAL_SECRET` → `{attempted:false, ok:false, status:0}` (no-op); ถ้ามี → `POST ${appUrl tanpa trailing slash}/api/internal/realtime/outbox/flush` headers `accept: application/json`, `authorization: Bearer ${ROOM_INTERNAL_SECRET}`; สำเร็จ/ไม่สำเร็จ → `{attempted:true, ok: response.ok, status}`; network error → `{attempted:true, ok:false, status:0}` โดยไม่ log secret/payload
- default export เพิ่ม `scheduled(_controller, env, ctx)`: `ctx.waitUntil(runScheduledOutboxFlush(env).then(result => { if (result.attempted) console.info("[board-room] scheduled outbox flush", result); }))`
- Dev deploy: Worker `family-memory-realtime-dev` อัปเดตโค้ด (helper upload ถูกลบ; worker เดิมไม่แตะ) + ตั้ง cron schedule ผ่าน Cloudflare API `PUT /accounts/{id}/workers/scripts/family-memory-realtime-dev/schedules` body `[{ "cron": "*/5 * * * *" }]`; ตรวจ GET schedules เห็น 1 รายการ; metadata upload `triggers` ไม่ถูกใช้ (API schedules แยก) — dev ไม่มี `ROOM_APP_URL` จึง no-op; production ต้องตั้ง var นี้

### 2. Outbox status metrics + internal auth reuse

- `src/server/realtime/internal-bearer.ts` (ใหม่): `internalBearerMatches(authorization, expectedSecret)` — SHA-256 hash + `timingSafeEqual`; ใช้ทั้ง flush/status routes (ลบ helper ซ้ำใน flush route)
- `src/server/realtime/board-room-outbox.ts`: `getBoardRoomOutboxStatus(db)` นับ `pendingRows` (all), `pendingBoards` (distinct boardId), `leasedRows` (`leaseUntil > now`), `staleRows` (`createdAt < now-7d`), `oldestCreatedAt` (ISO หรือ null); query count อย่างเดียว ไม่มี payload
- Route ใหม่ `src/app/api/internal/realtime/outbox/status/route.ts` (GET): config ไม่ตั้ง → 503; Bearer ผิด/ไม่มี → 401; สำเร็จ → 200 `{pendingRows, pendingBoards, leasedRows, staleRows, oldestCreatedAt}` ผ่าน `runApiRoute`/`apiJsonResponse`; `force-dynamic`
- Route `.../outbox/flush` ใช้ helper auth เดียวกัน; semantics เดิม

### 3. Profile-photo avatars (Better Auth `User.image`)

- Domain `src/domain/schemas/board-realtime.ts` (+test): `boardRoomAvatarUrlSchema` (max 1024; `https?://` ไม่มี whitespace/`"`/`'`/`)` หรือ `data:image/png;base64,...`), `BoardRoomAvatarUrl`; ticket payload +`avatarUrl: nullable`; presence view +`actorAvatarUrl: nullable`
- Server: `src/server/boards/board-actor-avatar-url.ts` (ใหม่) `boardActorAvatarUrl(image)` validate ด้วย schema → URL หรือ null; `sign-board-room-ticket.ts` (+`avatarUrl?`), `issue-board-realtime-token.ts` (+`avatarUrl?`), `realtime-token` route ส่ง `actor.image`
- Worker: ticket payload/validity +`avatarUrl` (null หรือ `isAvatarUrl`); top `/ws` ส่ง `x-room-avatar-url` (encodeURIComponent); DO `/ws` decode/validate → `SocketAttachment.avatarUrl` (legacy normalize `avatarUrl ?? null`); presence payload `actorAvatarUrl`; `{type:"auth"}` refresh อัปเดต `avatarUrl` จาก ticket ใหม่
- Client/UI: `src/features/boards/components/presence-avatar.tsx` (ใหม่) — `<span class="our-board-presence-avatar" aria-hidden>` มี fallback initials (`presenceInitials`) + ถ้ามี `avatarUrl` แสดง `<span class="our-board-presence-avatar-image" style={{ backgroundImage: url("...") }} />` (ไม่ใช้ `<img>` จึงไม่มี next/no-img-element warning/optimization cost; รูปโหลดไม่ขึ้น fallback initials ยังเห็น); ใช้ใน `BoardRealtimeStatus` online chips (dedupe ต่อชื่อ เลือก avatarUrl ที่มีถ้ามี) และ `BoardDetailStage` remote cursor (`.our-board-remote-cursor-avatar`); `board-detail-workspace` ส่ง `actorAvatarUrl` ของ presence; `globals.css` เพิ่ม position relative/overflow hidden/fallback/image background cover
- Privacy/security: รับเฉพาะ http(s) หรือ PNG data URL, ≤1024 chars; ไม่ proxy/เก็บรูป; browser โหลดตรงจาก URL ของ user (ต้องมี CSP/นโยบายรูปใน IT-016 ต่อไป); ยังไม่มี UI เปลี่ยนรูปโปรไฟล์ (ใช้ค่าที่มีใน `auth_user.image` เท่านั้น)

### 4. Auth hooks

- `src/app/api/auth/[...all]/route.ts`: เพิ่ม `isPasswordChange = pathname === "/api/auth/change-password"` ใน pre-session lookup; หลัง response ok → `revokeBoardRoomConnectionsForUser({db,userId,reason:"password_changed"})` (best-effort); `/sign-out`→`signed_out`, `/revoke-session`/`/revoke-sessions`→`sessions_revoked` เดิม
- หมายเหตุ: revoke-session ราย session/change-password ปิด socket ทุกตัวของ actor ใน room (ไม่แยก connection ต่อ session) — client ที่ยังมี session ใช้งานได้จะ reconnect เอง; session ที่ถูก revoke จะได้ 401 ตอนขอ token ใหม่

## หลักฐาน

- Unit: **459 passed / 47 skipped** (145 passed / 14 skipped files; +1 worker test `runScheduledOutboxFlush` skip/OK/bearer/network error; domain presence avatar assertions เพิ่มใน test เดิม) — `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test`, `pnpm build` ผ่าน
- Worker dev: `family-memory-realtime-dev` อัปเดตโค้ด (avatarUrl + scheduled); GET schedules → `[{cron:"*/5 * * * *"}]`; helper upload ถูกลบ; worker เดิมไม่แตะ; ไม่มี migration/dependency ใหม่
- Targeted smoke `smoke-it014c-command-query-outbox.mjs` (production build + dev DB + dev Worker; log `smoke-it014c-command-query-outbox-run9.log`) — **12 checks ผ่าน** (11 เดิม + status metrics):
  - GET outbox status ไม่มี auth → 401, Bearer ผิด → 401, ถูกต้อง → 200 `{pendingRows:2, staleRows:1, pendingBoards:1, leasedRows:0, oldestCreatedAt}` ก่อน flush; flush ต่อ → `{published:1, discardedStale:1, pendingRows:0}`; rollback constraint + reaction + expired 404 + command lookup checks เดิมผ่าน; cleanup 0
- UI QA smoke `smoke-it014c-ui-qa.mjs` (production build + dev DB + dev Worker; temp viewer `auth_user.image` = 1x1 PNG data URL; log `smoke-it014c-ui-qa-run4.log`) — **7 checks ผ่าน**: mobile 390 status/chips + remote cursor + `.our-board-presence-avatar-image` backgroundImage เป็น `data:image/png;base64,...` ทั้ง chip และ remote cursor avatar, overflow 0, axe `main` 0 ก่อน/หลัง cursor; reduced static+axe 0; viewer desktop axe 0; no page errors; screenshots `boards-smoke-it014c-qa/01–03`
- Auth smoke `smoke-it014c-auth-revoke-paths.mjs` (production build + dev DB + dev Worker; log `smoke-it014c-auth-revoke-run2.log`) — **3 checks ผ่าน**:
  1. `revoke-sessions` → WS 4001 `sessions_revoked`, token 401
  2. `revoke-session` ราย session (token ของ session ที่สองจาก `GET /api/auth/list-sessions`) → WS 4001 `sessions_revoked`, token ที่ถูก revoke 401, session เดิม `/state` ยัง 200
  3. `change-password` (`revokeOtherSessions:true`) → WS ของ session อื่น 4001 `password_changed`, token session อื่น 401; cleanup 0
- Regression main smoke `smoke-it014c-realtime-sync-presence-revoke.mjs` (log `smoke-it014c-regression-inc6.log`; ปรับ temp helper short-ticket ให้มี `avatarUrl:null`) — **15 checks ผ่าน**
- Cleanup หลังรัน: `fixtureBoards:0, familyBoards:0, viewerUsers:0, orphanUploads:0, existingMedia:1, rateLimit:0, orphanBoardObjects:0`; `board_room_outbox:0`, `idempotency_record.boardId` 0, temp users 0, test constraints 0
- **ยังไม่รัน:** full e2e/integration, production Worker deploy + `ROOM_APP_URL` จริง, Cloudflare Cron ยิงเข้า production app จริง, alert/metrics exporter, DO Hibernation eviction, Free-tier capacity/billing, Firefox/Safari/device/real screen reader/perf, UI upload รูปโปรไฟล์บัญชี

## ข้อจำกัด / ต่อไป

- **Cron ยังไม่ถึง production:** dev Worker มี schedule `*/5 * * * *` แต่ไม่มี `ROOM_APP_URL` จึง skip; production ต้อง deploy Worker + ตั้ง `ROOM_APP_URL` เป็น HTTPS URL ของแอปที่ Cloudflare เรียกได้ (ระวัง Vercel deployment protection) และตรวจ cron execution logs; ค่า 5 นาทีเป็น candidate รอ Ops/OPEN-06
- **Metrics/alert:** มี endpoint status + structured log counts (`pendingRows/boards/stale/leased/oldest`) แต่ยังไม่มี exporter/dashboard/alert rule; retention 7 วัน candidate รอ Ops20 decision (OPEN-02/06)
- **Profile-photo avatars:** ใช้ `auth_user.image` เท่านั้น ยังไม่มี UI/upload/แก้รูปโปรไฟล์; browser โหลด URL ตรง (ต้องคำนึงถึง CSP/IT-016 + privacy ของ third-party host); รูปเสียจะเห็น initials fallback; data URL รองรับเฉพาะ PNG; presence ticket/attachment โตขึ้นเล็กน้อย (≤1024 chars)
- **Auth hooks:** revoke-session/change-password ปิด socket ทุกตัวของ actor (กว่า scope จริงเล็กน้อย) — current session ที่ยัง valid จะ reconnect; ทดสอบ change-password เฉพาะกรณี `revokeOtherSessions:true`; password change ที่ไม่ตั้ง flag ยังไม่ทดสอบ
- **DO Hibernation eviction** ยังพิสูจน์ไม่ได้บน dev (ไม่มี API บังคับ evict); production Worker/proof + Free-tier billing/capacity ยังค้าง; ค้างเดิม IT-014B undo, image crop UI, M4, full e2e/device/a11y/perf, proof/staging/production migration deploy
