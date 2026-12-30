# ADR-0145 — IT-014C increment 5 Outbox stale cleanup, presence initials avatars, revoke-sessions proof

วันที่: 2026-12-30
สถานะ: implemented + verified + committed 2026-12-30 (code `3a8b761`); docs commit แยก topic
เกี่ยวข้อง: [ADR-0019](0019-board-object-edit-reservation-and-safe-undo.md), [ADR-0020](0020-server-authoritative-board-commands.md), [ADR-0035](0035-tech-stack-libraries-conventions-and-scaffold.md), [ADR-0141](0141-it014c-realtime-client-sync-presence-and-revoke.md), [ADR-0142](0142-it014c-realtime-presence-cursor-session-revoke-and-capacity-proof.md), [ADR-0143](0143-it014c-command-result-lookup-and-durable-outbox.md), [ADR-0144](0144-it014c-transactional-outbox-and-maintenance-flush.md), [work-plan.md](../work-plan.md) ขั้น 2

## บริบท / ขอบเขต

- ต่อจาก IT-014C increment 4 (`33544f5`/`823761a`) เก็บงาน Ops/UX/หลักฐานที่ทำได้บน dev โดยไม่แตะ production/cron ภายนอก:
  - **Outbox stale cleanup + metrics fields:** maintenance flush กำจัดแถว outbox ที่ค้างเกิน 7 วันก่อน flush (กัน storage โตจากแถวที่ publish ไม่สำเร็จถาวร) และคืน `discardedStale` เพิ่มจาก `boardsChecked/published/failedBoards/pendingRows`; log สรุปมี `discardedStale` (ไม่มี payload/secret)
  - **Presence initials avatars:** เพิ่ม avatar อักษรย่อจาก `actorDisplayName` (ไม่มีรูปโปรไฟล์/Media เพราะ User ไม่มีภาพโปรไฟล์; ใช้ display name เท่านั้น) ใน online chips ของ `BoardRealtimeStatus` และใน label ของ remote cursor; util `presenceInitials` + unit test (อังกฤษ/ไทย/หลายคำ/ว่าง)
  - **Auth revoke-sessions proof:** smoke ยืนยัน hook `POST /api/auth/revoke-sessions` ปิด room sockets ด้วย 4001 `sessions_revoked` และ token/state ถูกปฏิเสธ 401 (ต่อจาก sign-out ที่ทดสอบแล้วใน increment 2)
- **ไม่อยู่ในรอบนี้ / ค้างต่อ (ops/Phase 6):**
  - ตั้ง scheduler/cron จริงให้เรียก maintenance endpoint (Vercel Cron Hobby อาจจำกัดความถี่/ต้องใช้ secret wiring; หรือ Cloudflare Worker Cron Trigger) + alerting/metrics ปลายทาง + retention policy ให้ผู้ใช้/Ops ยืนยัน (7 วันเป็น candidate)
  - Profile-photo avatars (ต้องมี mapping User↔Member รูปและ signed URL; รอบนี้เป็น initials)
  - DO Hibernation eviction proof, production Worker deploy/proof, Free-tier capacity/billing measurement
  - revoke-session ราย session/password-change smoke (hook ครอบ path แต่ทดสอบ revoke-sessions แล้ว), `confirmActiveEdits`, full e2e/integration/Firefox/Safari/device/real screen reader/perf
  - IT-014B create/delete/layer undo + history reload persistence, image crop/replace-media UI, M4 Card Shuffle/mood triggers, proof/staging/production migration deploy

## การตัดสินใจ / Implementation

### 1. Outbox stale cleanup

- `src/server/realtime/board-room-outbox.ts`:
  - `OUTBOX_STALE_RETENTION_MS = 7 * 24 * 60 * 60 * 1000` (candidate retention; ปรับได้)
  - `flushAllPendingBoardOutbox`: ก่อนเลือก pending boards ทำ `deleteMany` แถวที่ `createdAt < now - 7d` (catch error + log), เก็บ `discardedStale`; หลังจาก flush คืน `{boardsChecked, published, failedBoards, pendingRows, discardedStale}`; `console.info` สรุปมี `discardedStale`
  - route `POST /api/internal/realtime/outbox/flush` คืน field ใหม่ผ่าน envelope เดิม (ไม่เปลี่ยน auth/response envelope)
  - แถวที่เก่าเกิน 7 วันจะไม่ถูก publish และไม่ค้างใน storage; แถวใหม่ยังเรียงลำดับด้วย flush เดิม (lease 30s/ordered batch 50)

### 2. Presence initials avatars

- `src/features/boards/utils/presence-initials.ts` (+test 2): `presenceInitials(displayName)` — 2 คำ → อักษรแรกของ 2 คำ (uppercase), คำเดียว → อักษรแรก, ว่าง → `"?"`; ใช้ `Array.from` รองรับอักขระนอก BMP
- `board-realtime-status.tsx`: online names เป็น `.our-board-presence-chip` + `.our-board-presence-avatar` (อักษรย่อ `aria-hidden`) + ชื่อ; คงข้อความ prefix "ออนไลน์: " และ dedupe ชื่อเดิม
- `board-detail-stage.tsx`: remote cursor label เพิ่ม `.our-board-remote-cursor-avatar` อักษรย่อ + ชื่อ; wrapper ยัง `aria-hidden="true"`
- `globals.css`: `.our-board-realtime-online` (inline-flex wrap gap 4), `.our-board-presence-chip`, `.our-board-presence-avatar`/`.our-board-remote-cursor-avatar` (16px, `--accent`/`--accent-foreground`, ไม่มี animation → reduced static), `.our-board-remote-cursor-label` inline-flex gap 4
- ไม่มี Worker/protocol change (ใช้ `actorDisplayName` ที่มีอยู่), ไม่มี dependency ใหม่

### 3. Revoke-sessions test

- ไม่แก้ route/auth hook (มีอยู่จาก increment 2); เพิ่ม smoke ยืนยัน `POST /api/auth/revoke-sessions` → pre-session lookup + user-scoped room revoke reason `sessions_revoked`

## หลักฐาน

- Unit: **458 passed / 47 skipped** (145 passed / 14 skipped files; +2 tests `presence-initials.test.ts`) — `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test`, `pnpm build` ผ่าน; ไม่มี dependency/migration/Worker change
- Targeted smoke `smoke-it014c-command-query-outbox.mjs` (production build + dev DB + dev Worker; log `smoke-it014c-command-query-outbox-run8.log`) — **11 checks ผ่าน**:
  - Maintenance step แทรก pending 1 แถวสด + 1 แถวเก่า 8 วัน → ไม่มี auth 401/ผิด 401/ถูกต้อง 200 `{published:1, discardedStale:1, pendingRows:0}` + WS ได้เฉพาะ event สด (ไม่มี stale) + outbox rows 0
  - Checks เดิมครบ (command result lookup/replay/409/404/401, outbox ordered reconcile on `/state` seq 3→4, transactional rollback constraint, reaction events, expired 404; cleanup 0)
- Auth smoke `smoke-it014c-auth-revoke-paths.mjs` (production build + dev DB + dev Worker; log `smoke-it014c-auth-revoke-run1.log`) — **1 check ผ่าน**: viewer เปิด WS → `POST /api/auth/revoke-sessions` สำเร็จ → WS ปิด **4001 `sessions_revoked`**, `POST .../realtime-token` 401, `GET /state` 401; cleanup 0
- UI QA smoke `smoke-it014c-ui-qa.mjs` (production build + dev DB + dev Worker; mobile 390 + reduced-motion + desktop viewer; log `smoke-it014c-ui-qa-run3.log`) — **7 checks ผ่าน**: mobile realtime status+peer name/no overflow/remote cursor+axe `main` 0 ก่อน/หลัง cursor (chips/initials ผ่าน axe), reduced-motion cursor static (`animationName:none`, transition `1e-05s`)+axe 0, viewer desktop axe 0, no page errors; screenshots `boards-smoke-it014c-qa/01–03`
- Cleanup หลังรัน: `fixtureBoards:0, familyBoards:0, viewerUsers:0, orphanUploads:0, existingMedia:1, rateLimit:0, orphanBoardObjects:0`; `board_room_outbox:0`, `idempotency_record.boardId` 0, temp users 0, test constraints 0
- **ยังไม่รัน:** full e2e/integration, scheduler/cron จริง, alert/metrics ปลายทาง, DO Hibernation eviction, production Worker deploy/proof, Free-tier capacity/billing, revoke-session ราย session/password-change, Firefox/Safari/device/real screen reader/perf

## ข้อจำกัด / ต่อไป

- **Stale cleanup policy เป็น candidate:** 7 วันอาจต้องปรับตาม Ops20/D1–D4 decision (OPEN-02/OPEN-06); แถวที่ถูก discard จะไม่ถูก publish (event หายถ้า Worker ล่มเกิน 7 วัน); logs/metrics ยังเป็น application log + response counts ไม่มี exporter/alert
- **ยังไม่มี scheduler/cron ใน repo:** maintenance endpoint ต้องถูกเรียกโดย Ops/Vercel Cron/Cloudflare Cron หรือคน; dev ยังไม่ตั้ง secret wiring ของ cron; ถ้าไม่มีใครเรียก แถวค้างจะถูก flush/discard เมื่อมี mutation/`/state`/`realtime-token` ของบอร์ด
- **Presence avatar เป็น initials:** ยังไม่มีรูปโปรไฟล์จริง (User ไม่มี avatar field; ต้องออกแบบ mapping/profile media + signed URL); ชื่อซ้ำกันได้ initials จึงไม่ unique; chip เพิ่มความยาว status บนจอแคบแต่ flex-wrap และ UI QA mobile ผ่าน
- **revoke-session(s)/password-change:** ทดสอบ `revoke-sessions` แล้ว; `revoke-session` ราย session และ password-change flow ยังไม่ได้ทดสอบ end-to-end (hook ครอบ path ตามชื่อ แต่ต้องตรวจ body/route ของ Better Auth จริง)
- **ค้างเดิม:** transactional outbox ครอบเฉพาะ board services ที่ระบุ; `notifyBoardRoomEvent` ยังอยู่สำหรับอนาคต; presence cursor เป็น selection/cursor เท่านั้น; DO Hibernation/production/free-tier proof; IT-014B undo ที่เหลือ; image crop/replace-media UI; M4 Card Shuffle/mood triggers; proof/staging/production migration deploy
