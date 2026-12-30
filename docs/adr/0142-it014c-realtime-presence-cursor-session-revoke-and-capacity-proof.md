# ADR-0142 — IT-014C increment 2 Presence cursor, immediate session revoke, auth-expiry alarm proof + 10-account capacity/UI QA

วันที่: 2026-12-30
สถานะ: implemented + verified + committed 2026-12-30 (code `ad4ac70`); docs commit แยก topic
เกี่ยวข้อง: [ADR-0019](0019-board-object-edit-reservation-and-safe-undo.md), [ADR-0020](0020-server-authoritative-board-commands.md), [ADR-0035](0035-tech-stack-libraries-conventions-and-scaffold.md), [ADR-0139](0139-it014a-realtime-room-foundation.md), [ADR-0140](0140-it014b-active-edit-sessions-and-undo-redo.md), [ADR-0141](0141-it014c-realtime-client-sync-presence-and-revoke.md), [board-realtime-contract-draft.md](../board-realtime-contract-draft.md), [work-plan.md](../work-plan.md) ขั้น 2

## บริบท / ขอบเขต

- ต่อจาก IT-014C increment 1 (`e4413ad`/`d0f98df`) เก็บงาน hardening/UX/หลักฐานที่เหลือของ realtime ก่อนไปงาน command query/durable outbox:
  - **Presence cursor:** ส่งตำแหน่ง pointer แบบ normalize 0..1 ต่อ stage ผ่าน WS presence + แสดง remote cursor (ชื่อผู้ใช้) บนแผ่นบอร์ดของหน้าอื่น; throttle ฝั่ง client 100ms, server rate limit เดิม 10/วินาที/connection; ไม่เก็บ history/audit, ล้างเมื่อ pointerleave/หลุด
  - **Immediate sign-out/session revoke:** hook Better Auth `POST /api/auth/sign-out` (revoke ตาม `sessionId`), `/api/auth/revoke-session` + `/api/auth/revoke-sessions` (revoke ตาม actor) ให้ปิด room socket + ปล่อย edit session ทันทีหลัง auth สำเร็จ
  - **Auth-expiry alarm proof:** ทดสอบ DO alarm ปิด socket เมื่อ ticket หมดอายุ (4001 `auth_expired`) + release edit session ที่ผูกอยู่ โดยออก ticket อายุ 16 วินาทีด้วย secret เดิมสำหรับ smoke (ไม่แก้ production logic)
  - **10 distinct accounts capacity smoke:** 1 บอร์ด 200 objects, owner + 9 temp viewers = 10 บัญชี/10 connections, ตรวจ presence 10 actor ids, event fanout เรียงลำดับ
  - **UI QA:** mobile 390×844 + reduced-motion ของ realtime status/remote cursor + axe (`main`) 0 violations + no overflow/no page errors
- **ยังไม่ทำ (IT-014C increment 3 / งานต่อ):** command query endpoint `GET .../commands/{commandId}` + durable command result/outbox/reconciliation, presence avatar, DO Hibernation eviction proof, production Worker deploy/proof, free-tier billing/limits measurement, full e2e/integration/Firefox/Safari/device/real screen reader/perf; create/delete/layer undo (ค้าง IT-014B), image crop/replace-media UI, M4 Card Shuffle/mood triggers

## การตัดสินใจ / Implementation

### 1. Domain + Worker

- `src/domain/schemas/board-realtime.ts` (+test): `boardRoomPresenceCursorSchema` (`{x,y}` strict, 0..1) + `BoardRoomPresenceCursor` type; `boardRoomPresenceViewSchema` เพิ่ม `cursor: cursorSchema.nullable()` (required); `boardRoomClientPresenceMessageSchema` รับ `selectionObjectId?: uuid|null` และ `cursor?: {x,y}|null` (optional อย่างน้อยหนึ่ง field)
- `workers/board-room/src/board-room-worker.ts`:
  - `SocketAttachment` เพิ่ม `cursor`; `readSocketAttachment` normalize `cursor ?? null` เพื่อรองรับ attachment เดิมที่ค้างอยู่ก่อน deploy (ค่า `cursor` ไม่มี → null)
  - `isPresenceCursor` ตรวจ object มีเฉพาะ `x`/`y` เป็น number 0..1; presence message ตรวจ selection/cursor + ต้องมีอย่างน้อยหนึ่ง field; อัปเดตเฉพาะ field ที่ส่งมา, คงค่าอื่น, นับ rate limit เดิม, broadcast `presence` พร้อม `cursor`
  - `presenceFromAttachment` ส่ง `cursor`; `presence_snapshot`/`presence`/`presence_left` ใช้กลไกเดิม; ไม่มี schema/ตารางใหม่
  - Worker dev `family-memory-realtime-dev` อัปเดตโค้ด (helper upload ถูกลบ; worker เดิมไม่แตะ)

### 2. Next server — session revoke hooks

- `src/server/realtime/revoke-board-room-access.ts`: เพิ่ม `revokeBoardRoomConnectionsForSession({db,userId,sessionId,reason})` — หา board ของทุก family ที่ user เป็นสมาชิก แล้วเรียก internal `/revoke` ด้วย `sessionId` (best-effort)
- `src/app/api/auth/[...all]/route.ts` (POST): ตรวจ pathname `sign-out` / `revoke-session` / `revoke-sessions` → ดึง `getCurrentUserSessionFromHeaders` ก่อนส่งต่อ `handleAuthRequest`; ถ้า response ok → เรียก `revokeBoardRoomConnectionsForSession` (`reason: "signed_out"`) หรือ `revokeBoardRoomConnectionsForUser` (`reason: "sessions_revoked"`) แบบ best-effort; GET คงเดิม
- ไม่แตะ auth flow/คุกกี้/response body; ถ้า pre-session lookup ล้มเหลวไม่ блок sign-out

### 3. Client — presence cursor + remote cursor UI

- `src/features/boards/hooks/use-board-realtime.ts`: controller เพิ่ม `updatePresenceCursor(cursor|null)`; เก็บ `desiredSelectionRef`/`desiredCursorRef`; ส่ง presence payload `{selectionObjectId, cursor}`; selection เปลี่ยน → ส่งทันที, cursor เปลี่ยน → trailing throttle 100ms (≤10/s ตาม server limit); กันส่งซ้ำด้วย key `selection|x,y`; reset sent key เมื่อ ready/close; `use-board-detail.ts` ส่งต่อ controller (`useMemo` เพิ่ม `updatePresenceCursor`)
- `board-detail-workspace.tsx`: pointermove บน stage คำนวณ `{x,y}` normalize จาก bounding rect (clamp 0..1) → `updatePresenceCursor`; pointerleave → `null`; กรอง `remoteCursors` จาก `realtime.presences` (cid ≠ connection ตัวเอง และมี cursor) ส่งเข้า `BoardDetailStage`
- `board-detail-stage.tsx`: รับ `remoteCursors`, `onStagePointerMove`, `onStagePointerLeave`; แสดง `.our-board-remote-cursors` (`aria-hidden="true"`) โดยแต่ละ `.our-board-remote-cursor` วางที่ `left/top` เป็น `%` + dot + label ชื่อผู้ใช้; pointer-events none
- `globals.css`: `.our-board-remote-cursors`, `.our-board-remote-cursor*` (absolute, z-index 30, label pill `--primary`, max-width 10rem ellipsis; ไม่มี animation; reduced-motion จึง static)
- Status bar/inspector เดิมจาก increment 1 ยังทำงานร่วมกัน (online names dedupe, active edits count)

## หลักฐาน

- Unit: **456 passed / 47 skipped** (144 passed / 14 skipped files; presence cursor schema assertions เพิ่มใน test เดิม) — `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test`, `pnpm build` ผ่าน; ไม่มี dependency/schema/migration Neon ใหม่
- Worker dev `family-memory-realtime-dev`: อัปเดตโค้ด presence cursor; helper upload ถูกลบ; worker เดิมไม่แตะ
- Targeted smoke `smoke-it014c-realtime-sync-presence-revoke.mjs` (production build + dev DB `foundation_dev` + deployed dev Worker; owner + temp viewer; 2 boards; log `smoke-it014c-run5.log`) — **15 checks ผ่าน, EXIT=0** (12 checks เดิมจาก increment 1 + 3 ใหม่):
  - **DO alarm / auth expiry:** mint ticket อายุ 16s ด้วย `ROOM_TICKET_SECRET` เดิม → เปิด WS + acquire edit session ผูก `connectionId = cid` → รอ alarm → socket ปิด **4001 `auth_expired`**, viewer ได้ `edit_session_changed` released `releaseReason:"auth_expired"`, `/state.activeEditSummary` ว่าง
  - **Presence cursor:** owner ขยับ pointer เหนือ stage → monitor WS ได้ `presence.cursor` ในช่วง 0..1 (วัดได้ x≈0.49, y≈0.48) → viewer หน้า UI แสดง `.our-board-remote-cursor` label owner (`left: 48.75%`) → ขยับ pointer ออก stage → marker หาย
  - **Sign-out revoke:** viewer เปิด raw WS + เรียก `POST /api/auth/sign-out` ผ่านหน้าเว็บ → WS ปิด **4001 `signed_out`**; `POST .../realtime-token` หลัง sign-out ได้ 401; viewer UI แสดง `.our-board-overlay-error`; owner online list ลบ viewer
  - (checks เดิม: presence snapshot/join/selection/rate limit 21 errors+recover, auth refresh/invalid 4001 auth_rejected, disconnect release+re-acquire, archive close 4001+unarchive, two-page live sync step move/rename/edit lock notice, role change revoke 4001 roles_changed + UI reconnect; cleanup DB 0)
- Capacity smoke `smoke-it014c-capacity-10accounts.mjs` (production build + dev DB + deployed dev Worker; owner + 9 temp viewers = **10 distinct accounts**; 1 board; 200 seeded text objects; log `smoke-it014c-capacity-10accounts-run2.log`) — **PASS**:
  - `/state` 200 objects = 160,411 bytes / 5,213ms (dev DB latency) — **10 distinct accounts / 10 WS connections** ready ใน 138ms; ทุก socket เห็น 10 `actorUserId` ผ่าน snapshot+presence; presence fanout 10 บัญชี 117ms; event fanout 10 events ถึงทั้ง 10 sockets เรียง seq 1–10 ใน 724ms; cleanup 0
  - หมายเหตุ: smoke เคลียร์ `auth_rate_limit` ระหว่าง synthetic login แต่ละบัญชี (dev-only workaround เพราะ login rate limit 5/15นาที/IP)
- UI QA smoke `smoke-it014c-ui-qa.mjs` (production build + dev DB + deployed dev Worker; owner mobile 390×844 + owner reduced-motion + temp viewer desktop; log `smoke-it014c-ui-qa-run2.log`) — **7 checks ผ่าน**:
  - mobile 390: realtime status connected แสดงชื่อ peer, `scrollWidth - innerWidth = 0`, status box อยู่ใน viewport (x=14 width=362), axe `main` 0 violations (ก่อน/หลัง remote cursor), remote cursor ของ viewer แสดงบนมือถือโดยไม่ล้นจอ, ไม่มี page error
  - reduced motion: remote cursor แสดง, `animationName:"none"`, `transitionDuration:"1e-05s"` (global reduced override), axe `main` 0 violations; viewer desktop axe 0
  - screenshots `boards-smoke-it014c-qa/01-mobile-realtime.png`, `02-mobile-realtime-cursor.png`, `03-reduced-realtime.png`
- Cleanup ตรวจแล้ว: `fixtureBoards:0, familyBoards:0, viewerUsers:0, orphanUploads:0, rateLimit:0, orphanBoardObjects:0`; temp users `it014c_%`/`tmp_board_ui_%` = 0

## ข้อจำกัด / ต่อไป

- **Command query/durable outbox ยังไม่ทำ (increment 3):** ยังไม่มี `GET .../commands/{commandId}`/durable command result store/outbox reconciliation; event publish ยัง best-effort หลัง commit; production Worker deploy/proof, presence avatar, DO Hibernation eviction proof, Free-tier capacity/billing measurement ยังเปิด
- **Auth expiry:** proof ใช้ ticket อายุ 16s (mint ด้วย secret เดิม) ไม่ได้รอ ticket ปกติ 60s/รอบ refresh 30s จริง; DO alarm ทำงานตามคาด (4001 `auth_expired` + release session) แต่ยังไม่ได้พิสูจน์ Hibernation eviction/restart ระหว่างถือ session
- **Sign-out/session revoke:** hook `sign-out`, `revoke-session`, `revoke-sessions`; smoke ทดสอบเฉพาะ sign-out (ไม่ทดสอบ revoke-session(s)/password change/account lockout; ส่วนหลังพึ่ง ticket refresh ล้ม + alarm ≤60s); pre-session lookup อาจเพิ่ม latency เล็กน้อยเฉพาะ sign-out/revoke; ถ้า Worker ล่ม/internal revoke ล้ม จะปล่อยตาม TTL ≤60s
- **Presence cursor:** ส่งเฉพาะ pointer ภายใน stage เป็น normalized 0..1 (ไม่ส่งตำแหน่งนอกจอ/ไม่เก็บ history/audit), throttle 100ms ฝั่ง client + rate limit server 10/s; cursor อาจกระโดด/ดีเลย์เล็กน้อย; ไม่มี avatar/สีรายคน; หลายแท็บของบัญชีเดียวกันเห็นหลาย cursor (label ชื่อซ้ำ); marker เป็น `aria-hidden` (ไม่ประกาศให้ screen reader)
- **Capacity smoke:** 10 distinct accounts จริงแต่เป็น dev Worker/dev DB, seed 200 objects ด้วย SQL, เคลียร์ login rate limit ระหว่าง login, วัดเฉพาะ fanout/เวลาในห้องเดียว; ไม่ใช่ production/free-tier/GDPR/perf proof
- **UI QA:** axe เฉพาะ `main`, mobile 390 + reduced desktop, ไม่ได้รัน Firefox/Safari/200% zoom/real device/screen reader/perf; ไม่ได้ทดสอบ cursor บน touch (touch ไม่มี hover)
- **ค้างเดิม:** create/delete/layer undo (IT-014B), image crop/replace-media UI, M4 Card Shuffle/mood triggers, production/proof migrations/Worker deploy
