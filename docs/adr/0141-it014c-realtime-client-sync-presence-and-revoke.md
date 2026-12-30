# ADR-0141 — IT-014C (increment 1) Realtime client sync, presence, revoke/auth refresh, disconnect release + capacity smoke

วันที่: 2026-12-30
สถานะ: implemented + verified + committed 2026-12-30 (code `e4413ad`); docs commit แยก topic
เกี่ยวข้อง: [ADR-0019](0019-board-object-edit-reservation-and-safe-undo.md), [ADR-0020](0020-server-authoritative-board-commands.md), [ADR-0035](0035-tech-stack-libraries-conventions-and-scaffold.md), [ADR-0135](0135-it013a-board-core-api-and-assumptions.md), [ADR-0139](0139-it014a-realtime-room-foundation.md), [ADR-0140](0140-it014b-active-edit-sessions-and-undo-redo.md), [board-realtime-contract-draft.md](../board-realtime-contract-draft.md), [board-collaboration.md](../board-collaboration.md), [work-plan.md](../work-plan.md) ขั้น 2

## บริบท / ขอบเขต

- ต่อจาก IT-014B (`d70566e`/`2dec3ae`) ทำ **IT-014C increment 1** ให้ realtime ถูกใช้จริงใน UI และ hardening ห้อง: client sync ผ่าน WS, presence, revoke/role change, periodic auth refresh, WS disconnect release, per-connection presence rate limit, capacity smoke 10 connections/200 objects — ไม่เพิ่ม dependency, ไม่มี Neon schema/migration ใหม่
- **อยู่ในรอบนี้:**
  - WS protocol เพิ่ม `displayName` ใน ticket payload (ใช้แสดงชื่อใน presence), client messages `presence`/`auth`, server messages `presence`/`presence_snapshot`/`presence_left`; presence เก็บเฉพาะใน WebSocket attachment (ไม่ลง SQLite/audit/event buffer), ล้างเมื่อออก/หลุด/ถูกถอน, rate limit 10 updates/วินาที/connection
  - Ticket refresh ผ่าน WS (`{type:"auth", ticket}`) ทุก 30 วินาที + DO alarm ปิด socket ที่ `authExp` หมดอายุ (4001 `auth_expired`) และปล่อย edit sessions ที่ผูกอยู่
  - Connection-bound edit session: `connectionId` (WS `cid`) ใน acquire/renew → `edit_sessions.connection_id`; ปิด/หลุด/ถูกถอน connection → release session ด้วย reason `disconnected`/`connection_error`/revoke reason ทันที (ไม่ต้องรอ TTL 30s)
  - Internal `POST /internal/boards/{boardId}/revoke` (`all`/`actorId`/`sessionId` + reason) ปิด socket (4001) + release sessions + presence_left; Next helpers เรียกหลัง board archive/delete, membership role change/removal, admin account inactive (best-effort)
  - Client: `useBoardDetail` โหลด `/state` (fallback `GET board` เมื่อ realtime env ไม่ตั้ง), `useBoardRealtime` จัดการ token/WS/replay/auth refresh/reconnect/refresh snapshot/presence; pure reducer `applyBoardRoomEvent`; UI `BoardRealtimeStatus` (สถานะเชื่อมต่อ/ชื่อออนไลน์/จำนวน edit) + inspector editing notice จาก `edit_session_changed`
  - Editor: ส่ง `connectionId` ตอน acquire/renew, drop local session เมื่อ connection เปลี่ยน; **pointer gesture acquire เมื่อเริ่มลากจริง (pointermove) เท่านั้น** — click/selection เปล่า ๆ ไม่ acquire
- **ไม่อยู่ในรอบนี้ / IT-014C ที่เหลือ:**
  - `GET .../commands/{commandId}` + durable command result/outbox/reconciliation (ยังพึ่ง REST `Idempotency-Key` เดิม)
  - Presence cursor/ตำแหน่ง UI (รอบนี้ส่ง/แสดงเฉพาะ selection + online list), avatar ใน presence
  - Immediate revoke ทุกกรณี: hook แล้วเฉพาะ board archive/delete, membership PATCH/DELETE, admin inactive; **sign-out/session revoke ราย session** ยังไม่ hook ตรง (พึ่ง ticket refresh ล้มเหลว + DO alarm ปิดภายใน ticket TTL ≤60s); `confirmActiveEdits` ยังไม่บังคับ
  - Production Worker deploy/proof, DO Hibernation eviction + alarm จริง 30s, 10 accounts จริง/Free-tier capacity เต็มรูปแบบ (capacity smoke ใช้ 2 accounts × 5 connections), mobile/touch/reduced/axe ของ UI ใหม่
  - Undo create/delete/layer (ค้างจาก IT-014B), image crop/replace-media UI, M4 Card Shuffle/mood triggers

## การตัดสินใจ / Implementation

### 1. Worker + Durable Object (`workers/board-room/src/board-room-worker.ts`)

- **Ticket payload:** เพิ่ม `displayName` (trimmed 1–120 chars) ใน strict payload + Worker validation; top-level `/ws` ส่ง `x-room-display-name: encodeURIComponent(displayName)` เข้า DO; DO เก็บ `displayName`/`authExp`/`presence*` ใน `SocketAttachment` (serializeAttachment)
- **`edit_sessions.connection_id`:** เพิ่มคอลัมน์ (CREATE TABLE + runtime `ALTER TABLE` เมื่อ `PRAGMA table_info` ไม่พบ สำหรับ room เดิม); acquire รับ `connectionId?` (UUID) ต้องตรง socket ที่ยังเปิดอยู่และ actor ตรงกัน ไม่งั้น 409 `EDIT_SESSION_EXPIRED`; renew รับ `connectionId?` เพื่อ rebind กับ socket ปัจจุบัน; release/verify เหมือนเดิม
- **Disconnect/revoke release:** `releaseSessionsForConnection(cid, reason)` อัปเดต `released_at/release_reason` + emit `edit_session_changed` released ต่อ session; `webSocketClose` → `disconnected`, `webSocketError` → `connection_error`; server-initiated close ใช้ `socket.close(4001, reason)` (reason ≤40 chars) พร้อม broadcast `presence_left {cid}`; ปิด/edit session ที่ผูก connection หลุดไม่ต้องรอ TTL (lazy expiry ยังเป็น fallback)
- **Presence:** เก็บเฉพาะใน socket attachment: `{ actorUserId, actorDisplayName, cid, selectionObjectId, updatedAt }`; หลัง `ready` ส่ง `presence_snapshot` (ทุก socket ปัจจุบัน) แล้ว broadcast `presence` ของ connection ใหม่ไปยัง socket อื่น; client ส่ง `{type:"presence", selectionObjectId}` → ตรวจ UUID/null, rate limit fixed window 1,000ms ต่อ connection (10 ครั้ง; เกิน → `error RATE_LIMITED` โดยไม่ตัด connection), broadcast `presence` ใหม่ให้ทุก socket รวม sender; disconnect/revoke → `presence_left`; ไม่มี SQLite/event/audit
- **Auth refresh + alarm:** client ส่ง `{type:"auth", ticket}` → verify signature/exp/board + ต้องตรง `actorId`/`sessionId` ของ attachment เดิม → อัปเดต `authExp`/`displayName`; ไม่ผ่าน → close 4001 `auth_rejected` + release sessions; DO ตั้ง alarm ที่ `min(authExp)` (ผ่าน `storage.setAlarm`, ปลอดภัยเมื่อไม่มี method) → `alarm()` ปิด socket ที่ `authExp <= now` ด้วย 4001 `auth_expired` + release sessions แล้ว schedule ใหม่/ลบเมื่อไม่มี socket
- **Internal revoke route:** `POST /internal/boards/{boardId}/revoke` (Bearer internal secret, body ≤16KB) `{ actorId?, sessionId?, all?, reason? }` ต้องมีอย่างน้อยหนึ่ง filter; คืน `{closedCount, releasedSessionCount}`; ปิด socket ที่ตรงด้วย 4001 reason + presence_left + release sessions
- **Dev deploy:** Worker `family-memory-realtime-dev` อัปเดตโค้ด (ไม่มี DO migration tag change; ยัง `v4`, `ensureSchema` เพิ่มคอลัมน์ให้ room เดิม), helper upload ชั่วคราวถูกลบ, worker เดิมไม่แตะ; constants ใหม่ `BOARD_ROOM_PRESENCE_RATE_LIMIT_PER_SECOND = 10`, `BOARD_ROOM_PRESENCE_RATE_WINDOW_MS = 1_000`, `BOARD_ROOM_AUTH_RECHECK_INTERVAL_MS = 30_000` (mirror ใน domain + worker alignment test)

### 2. Shared domain

- `src/domain/constants/board-realtime.ts`: constants ข้างต้น
- `src/domain/schemas/board-realtime.ts` (+test): ticket payload +`displayName`; `boardRoomPresenceViewSchema`, `boardRoomPresenceMessageSchema`, `boardRoomPresenceSnapshotMessageSchema`, `boardRoomPresenceLeftMessageSchema`; client message schemas `ping`/`presence`/`auth` + union (`BoardRoomClientMessage`); server message union ขยาย; `BoardRoomPresenceView` type
- `src/domain/schemas/board-edit-session.ts` (+test): `connectionId?` (UUID) ใน acquire/renew inputs

### 3. Next server

- `src/server/boards/board-actor-display-name.ts` (ใหม่): `boardActorDisplayName(actor)` ใช้ร่วม `board-edit-session.ts` + realtime-token route
- `src/server/realtime/sign-board-room-ticket.ts` (+test) / `issue-board-realtime-token.ts`: รับ/ใส่ `displayName`; `realtime-token` route ส่งชื่อ actor
- `src/server/realtime/revoke-board-room-access.ts` (ใหม่): `revokeBoardRoomAccess` (POST internal revoke, timeout 3s, best-effort ไม่ throw), `revokeBoardRoomConnectionsForBoard`, `revokeBoardRoomConnectionsForActorInFamily` (ทุก board ใน family), `revokeBoardRoomConnectionsForUser` (ทุก board ของทุก family ที่ user เป็นสมาชิก)
- Hooks: board `archive` (หลัง emit `board_archived` → close all reason `board_archived`), board `delete` (หลัง emit `board_deleted` → close all reason `board_deleted`), `PATCH /families/{familyId}/memberships/{userId}` (roles → close actor reason `roles_changed`), `DELETE .../memberships/{userId}` (reason `membership_removed`; ยังติด last-family-membership guard), `POST /admin/users/{userId}/status` inactive (reason `account_inactive`)
- `board-edit-session.ts` + `board-edit-session-room.ts` + edit-session route: ส่ง `connectionId?` ต่อถึง Worker (acquire/renew)

### 4. Client sync + presence UI

- `src/features/boards/utils/request-get-board-state.ts` (GET `/state`), `request-board-realtime-token.ts` (POST token)
- `src/features/boards/utils/apply-board-room-event.ts` (+test 3): pure reducer — object_created/updated/deleted (sort + counts), reaction_changed, edit_session_changed (active/released → active edit summary), board_updated/sheet_layout_updated/board_archived/board_unarchived (merge board field คง objects), board_deleted → `deleted`, access_changed/payload ผิด/ไม่รู้จัก → `resync`
- `src/features/boards/hooks/use-board-realtime.ts` (ใหม่):
  - POST token → open `WebSocket(wsUrl + &cursor=..., [protocol, ticket])`; validate ข้อความด้วย Zod; `ready` ตั้ง cid/epoch/cursor/sequence และ apply `replayed` ตาม cursor sequence; live event ต้องเป็น `lastSequence+1` ไม่งั้น `resync`; `SNAPSHOT_EXPIRED`/handshake fail (browser อ่าน status ไม่ได้) → เรียก `refreshSnapshot()` (`/state`) แล้ว reconnect; reconnect backoff 1s→10s; cleanup ปิด socket
  - Auth refresh interval 30s: POST token ใหม่ → ส่ง `{type:"auth", ticket}`; token error 401/403/404/422 → mark `unavailable` + callback access lost (ให้หน้า reload จนแสดง error); SERVICE_UNAVAILABLE → `unavailable` (โหมดไม่มี realtime)
  - Presence: รับ `presence_snapshot`/`presence`/`presence_left`; ส่ง `{type:"presence", selectionObjectId}` ตาม desired selection (ส่งหลัง ready/เมื่อ selection เปลี่ยน)
  - คืน `{ status, connectionId, presences, updatePresenceSelection }`
- `src/features/boards/hooks/use-board-detail.ts`: โหลด `/state` (fallback `GET board` เมื่อ `SERVICE_UNAVAILABLE`), เก็บ `detail`/`activeEdits`/`stateCursor`; realtime event → reducer; `board_deleted` → `onBoardDeleted`; `resync`/`refreshSnapshot` โหลด `/state` ใหม่; `handleAccessLost` reload; คง API เดิม `applyBoardUpdate/applyObjectAdded/applyObjectUpdated/applyObjectDeleted/applyObjectReaction` (อัปเดต refs ด้วย)
- `board-detail-overlay.tsx`: ส่ง `onBoardDeleted` ให้ `useBoardDetail`, ส่ง `activeEdits`/`realtime` ให้ workspace
- `board-detail-workspace.tsx`: `useBoardObjectEditor` รับ `realtimeConnectionId`; effect ส่ง `updatePresenceSelection(selectedObjectId)`; คำนวณ editing actor ของ object ที่เลือกจาก activeEdits (actor อื่น) → ส่ง `editingActorName` ให้ inspector; render `BoardRealtimeStatus`
- `src/features/boards/components/board-realtime-status.tsx` (ใหม่) + `globals.css` (`.our-board-realtime-status*`): จุดสถานะ + ข้อความ (`idle/connecting/connected/reconnecting/unavailable`), รายชื่อผู้ใช้ออนไลน์ (dedupe ชื่อ), จำนวน active edits; `boards-content.ts` เพิ่มข้อความไทย
- `board-object-inspector.tsx`: แสดง note "กำลังถูกแก้ไขโดย {name} อยู่" เมื่อ selected object ถูกถือ session โดย actor อื่น
- `use-board-object-editor.ts`: รับ `realtimeConnectionId`; acquire/renew ส่ง `connectionId`; effect เมื่อ connectionId เปลี่ยน (ไม่ใช่ระหว่าง gesture/pending) → release/forget local session; **beginGesture ไม่ acquire ทันที** — เริ่ม acquire ตอน pointermove แรก (`startGestureAcquire`), click เปล่า/selection ไม่สร้าง session และไม่กิน edit slot (แก้ race click→step ด้วย)
- `request-acquire/renew-board-edit-session.ts`: รับ/ส่ง `connectionId?`

## หลักฐาน

- Unit: **456 passed / 47 skipped** (144 passed / 14 skipped files; +4 tests: presence/client message schemas + reducer 3 tests; worker alignment เพิ่ม 3 constants) — `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test`, `pnpm build` ผ่าน (production build; ไม่มี dependency/schema/migration Neon ใหม่)
- Worker dev `family-memory-realtime-dev`: `/health` 200; `POST /internal/boards/{id}/revoke` 200 `{closedCount:0, releasedSessionCount:0}`; helper upload ถูกลบ; worker เดิมไม่ถูกแตะ
- Targeted smoke `smoke-it014c-realtime-sync-presence-revoke.mjs` (production build + dev DB `foundation_dev` + deployed dev Worker; owner + temp viewer; 2 boards) — **12 checks ผ่าน, EXIT=0** (log `smoke-it014c-run4.log`):
  - WS ready + `presence_snapshot` + join broadcast มี `actorDisplayName`; presence selection broadcast ไป peer ด้วย `cid`/`selectionObjectId`; rate limit ส่ง 30 ครั้ง → **21 RATE_LIMITED** + หลังพ้น window ส่ง presence ได้อีก; `{type:"auth"}` ticket ใหม่ผ่านและ socket ยังทำงาน, ticket ผิด → ปิด **4001 auth_rejected**
  - Connection-bound edit session: acquire ด้วย `connectionId = cid` → viewer ได้ event active; ปิด WS → event released `releaseReason:"disconnected"`, `/state.activeEditSummary` ว่าง และ acquirer เดิม (owner) acquire object เดิมได้ทันทีภายใน TTL
  - Archive: socket ทุกตัวปิด **4001 board_archived**; unarchive สำเร็จ
  - UI 2 หน้าจอ: ทั้งสองเชื่อมต่อและเห็นชื่ออีกฝ่ายใน `BoardRealtimeStatus`; selection ของ owner หน้า UI ถูกส่งเป็น presence ถึง monitor WS; owner กด step move → viewer style.left เปลี่ยน `27.0833% → 29.5833%` โดยไม่ reload; board rename ผ่าน API → viewer `#board-detail-title` อัปเดตจาก `board_updated`; edit session ภายนอกบน object B → viewer inspector แสดง "กำลังถูกแก้ไขโดย {owner} อยู่" + status "กำลังแก้ไข: 1" แล้วหายเมื่อ release; membership role PATCH (`family_viewer→family_editor`) → viewer monitor ปิด **4001 roles_changed**, viewer UI reconnect + presence กลับมา
  - Cleanup: `fixtureBoards:0, familyBoards:0, viewerUsers:0, orphanUploads:0, rateLimit:0, orphanBoardObjects:0`; screenshots `boards-smoke-it014c/01-owner-realtime.png`, `02-viewer-realtime.png`
- Capacity smoke `smoke-it014c-capacity.mjs` (production build + dev DB + deployed dev Worker; owner + temp viewer; 1 board, 200 seeded text objects; log `smoke-it014c-capacity-run2.log`) — **PASS**:
  - `/state` กับ 200 objects = 160,414 bytes, 5,329ms (dev DB latency; ไม่ใช่ตัวเลข production); 10 concurrent WS connections (5 owner + 5 viewer connections) ready ใน 440ms, ทุก socket รู้จัก 10 peers ผ่าน snapshot+join; presence fanout 10 senders→10 sockets ใช้ 113ms; event fanout 10 events เรียงลำดับต่อเนื่อง seq 1–10 ถึงทั้ง 10 sockets ใน 624ms; cleanup 0
- Regression smoke IT-014B (`smoke-it014b-edit-sessions-undo.mjs`, ปรับ assertion conflict ให้รองรับ local skip จาก WS sync) — **21 checks ผ่าน**: drag/undo/redo/step/payload/lock/busy/conflict ยังทำงาน; external edit ทำให้ UI skip 3 รายการทันทีโดยคง x=500 + notice (ไม่ต้องยิง PATCH 409)
- **ยังไม่ได้รัน:** full e2e/integration, mobile/touch/reduced-motion/axe ของ UI realtime ใหม่, DO Hibernation eviction + alarm 30s จริง, 10 accounts จริง/free-tier capacity เต็มรูปแบบ, production Worker deploy

## ข้อจำกัด / ต่อไป

- **Ticket payload เปลี่ยน:** เพิ่ม `displayName`; ticket ที่ออกก่อน deploy (อายุ ≤60s) จะ handshake ไม่ผ่านจน client ขอใหม่ — dev เท่านั้น; production ต้อง deploy Worker+app พร้อมกัน
- **ยังไม่มี command query endpoint/durable outbox:** ผลคำสั่งยังพึ่ง REST `Idempotency-Key` เดิม; event publication ยัง best-effort หลัง commit (Worker ล่ม = event หายจน reconnect/state refresh) — ค้างใน IT-014C ถัดไป; `resync` เมื่อเจอ event ไม่รู้จัก/sequence ขาด/client refresh snapshot
- **Presence จำกัด:** เฉพาะ online + selectionObjectId (ไม่มี cursor/touch/drag preview/avatar); เก็บใน socket attachment เท่านั้น (ไม่มี history/audit); หลายแท็บของบัญชีเดียวเป็นหลาย connection (UI dedupe ชื่อ); active edit count นับ session ไม่ใช่คน; rate limit เป็น fixed window 1s ต่อ connection
- **Auth/revoke:** hook ทันทีเฉพาะ board archive/delete, membership role change/removal, admin inactive; **sign-out/revoke session ไม่ได้เรียก revoke ทันที** — client หยุด refresh → DO alarm ปิดเมื่อ ticket หมดอายุ (≤60s) และ token endpoint ปฏิเสธ; `auth_expired` alarm ยังไม่ได้พิสูจน์ด้วยการรอจริง; `confirmActiveEdits` ยังไม่บังคับ; archive ปิด socket ทุกตัว (client refresh snapshot แล้ว reconnect; archived อ่านได้) — หน้าจออาจกระพริบ reconnect สั้น ๆ
- **Capacity smoke ไม่ใช่ production proof:** ใช้ 2 บัญชีจริง (owner/viewer) × 5 connections = 10 sockets, seed objects ผ่าน SQL, วัดบน dev DB/Worker dev; ยังต้องพิสูจน์ 10 accounts, Hibernation, หน่วยความจำ/ค่าใช้จ่าย Free-tier จริง (Phase 6/IT-014C)
- **Client reconnect:** browser ไม่ expose HTTP status ของ WS handshake ดังนั้น handshake fail/close → refresh `/state` ก่อน reconnect; token error 401/403/404 → unavailable + reload error; SERVICE_UNAVAILABLE (ไม่มี realtime env) → UI ใช้ REST `GET board` เดิมต่อได้ (status unavailable)
- **Editor gesture:** acquire เริ่มที่ pointermove แรก; pointerdown/up เปล่าไม่จองสิทธิ์; ถ้า acquire ล้มเหลว gesture ถูกยกเลิก + notice; undo conflict หลัง WS sync มัก skip ในเครื่องทันที (ไม่ยิง 409) — server 409 ยังเป็น fallback
- **UI ใหม่ยังไม่ผ่าน mobile/reduced/axe:** `BoardRealtimeStatus`/inspector note ยังไม่ได้ตรวจ axe/390px/reduced motion; presence ชื่อผู้ใช้อาจยาวเกินบนจอแคบ (flex wrap)
- ค้างจาก IT-014B: create/delete/layer undo, history reload persistence; ค้างจาก IT-013: image crop/replace-media UI, M4 Card Shuffle/mood triggers; production/proof migrations/Worker deploy
