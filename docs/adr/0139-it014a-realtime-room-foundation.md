# ADR-0139 — IT-014A Board realtime room foundation (Cloudflare Worker + Durable Object, state/token, event buffer)

วันที่: 2026-12-30
สถานะ: implemented + verified + committed 2026-12-30 (code `7364f65`); docs commit แยก topic
เกี่ยวข้อง: [ADR-0019](0019-board-object-edit-reservation-and-safe-undo.md), [ADR-0020](0020-server-authoritative-board-commands.md), [ADR-0035](0035-tech-stack-libraries-conventions-and-scaffold.md), [ADR-0135](0135-it013a-board-core-api-and-assumptions.md), [ADR-0136](0136-it013b-board-objects-reactions-and-media-references.md), [ADR-0137](0137-it013c-boards-canvas-ui-and-media-selection.md), [ADR-0138](0138-it013d-board-editor-and-m4-first-slice.md), [board-realtime-contract-draft.md](../board-realtime-contract-draft.md), [board-collaboration.md](../board-collaboration.md), [work-plan.md](../work-plan.md) ขั้น 2

## บริบท / ขอบเขต

- ต่อจาก IT-013D (`3233a38`/`adf0abc`) ตามแผน IT-014A/B/C ผู้ใช้สั่งเดินหน้า IT-014A เป็น increment แรก: **Cloudflare Durable Objects + WebSocket foundation** บน stack ที่ยืนยันแล้ว (ADR-0035: DO + WebSocket, เขียน room/auth/sync/presence เอง) โดยไม่เพิ่ม dependency/runtime package หรือบริการเสียเงิน
- **อยู่ในรอบนี้ (IT-014A):**
  - Cloudflare Worker + SQLite-backed Durable Object `BoardRoom` (dev worker แยก `family-memory-realtime-dev`; หนึ่ง room ต่อหนึ่ง `boardId`)
  - Room meta `epoch` + `sequence` ต่อบอร์ด, event envelope `{boardId, sequence, boardRevision, eventType, emittedAt, payload}`, event buffer เก็บล่าสุดไม่เกิน **500 events หรือ 10 นาที** (แล้วแต่ถึงก่อน), cursor `epoch:sequence`
  - WebSocket handshake ด้วย **short-lived signed ticket** (HMAC-SHA256, TTL 60 วินาที) ส่งผ่าน `Sec-WebSocket-Protocol` (`our-roots.board-room.v1` + `v1.<payload>.<sig>`) — **ไม่ใส่ ticket ใน URL**; Worker ตรวจ signature/expiry/boardId/familyId ก่อน route ไป DO
  - Handshake `ready` message `{boardId, actorId, cid, cursor, epoch, sequence, replayed[]}`; replay เฉพาะ event ที่ sequence > cursor และยังอยู่ใน buffer แบบต่อเนื่อง; ถ้า cursor ขาด/ผิด epoch/อนาคต/ถูก prune → HTTP 409 `SNAPSHOT_EXPIRED` (missing cursor → 400 `VALIDATION_FAILED`); ไม่มี anonymous
  - Broadcast `{type:"event", event}` ไปทุก connection ในห้องเมื่อมี event ใหม่; รองรับ WebSocket Hibernation handlers (`acceptWebSocket`, `webSocketMessage` ping/pong + error, `webSocketClose`, `webSocketError`)
  - Next API `GET /api/families/{familyId}/boards/{boardId}/state` → committed snapshot `{stateCursor, snapshotVersion, board, objects[], reactions[], activeEditSummary[]}` (ยังไม่มี draft/presence/active edit ในรอบนี้), `POST .../realtime-token` → `{ticket, expiresAt, protocol, wsUrl}` หลังตรวจ session + active family membership + board มีอยู่จริง
  - Internal Worker endpoints สำหรับ server-to-server (Bearer internal secret, constant-time hash compare): `GET /internal/boards/{boardId}/cursor`, `POST /internal/boards/{boardId}/events` (validate event type allowlist, `boardRevision`, payload ≤64KB)
  - Event emission หลัง commit จาก board/object/reaction routes ที่มีอยู่: `board_updated`, `sheet_layout_updated`, `board_archived`, `board_unarchived`, `board_deleted`, `object_created`, `object_updated`, `object_deleted`, `reaction_changed` — เฉพาะ mutation ใหม่ (ข้าม idempotent replay)
  - Env ใหม่แบบ optional (blank = unset): `REALTIME_WORKER_URL`, `REALTIME_TICKET_SECRET`, `REALTIME_INTERNAL_SECRET` ผ่าน Zod (`src/server/env.ts`) + `.env.example`
  - Tests: unit (worker constants/cursor/ticket verify, Node ticket signing, config, realtime schemas, env) + targeted browser/WS smoke กับ dev Worker จริง + production build/dev DB
- **ไม่อยู่ในรอบนี้ / IT-014B–C:**
  - Active edit sessions (`edit-session` acquire/renew/release), server-authoritative realtime commands/Undo/Redo, command result/idempotency store ใน DO/Neon, editor UI ผูก WS/realtime update
  - Presence/cursor/selection events, periodic auth re-check, revoke/membership-removal close connections, per-connection rate limit/coalesce, client reconnect UX, multi-client capacity proof 10 editors+viewers/200 objects
  - Durable outbox/transactional event publication (ดูข้อจำกัด)
  - Production Worker deployment/proof + monitoring/retention/backup (Phase 6/IT-014C); `family-memory-proof-room` เดิมไม่ถูกแตะ
  - Image crop/replace-media UI, M4 Card Shuffle/mood triggers (ยังตามแผน/IT-014)

## การตัดสินใจ / Implementation

### 1. Worker + Durable Object (`workers/board-room/src/board-room-worker.ts`)

- **ไม่มี dependency ใหม่ใน repo:** Worker เป็น TypeScript ESM ไฟล์เดียว (importless) ใช้ Web APIs (WebCrypto, TextEncoder, WebSocketPair, DO SQLite/Hibernation) — compile ด้วย `tsc` ที่มีอยู่ + minify ด้วย Terser ที่มีใน `next/dist/compiled` เฉพาะตอน deploy (`dist` ไม่ commit); repo typecheck/lint ครอบ worker ผ่าน tsconfig/eslint เดิม
- **Routing:** Worker ตรวจ `/health`, `/ws`, `/internal/boards/{boardId}/{cursor|events}`; internal routes ต้องมี `Authorization: Bearer <ROOM_INTERNAL_SECRET>` (เทียบด้วย SHA-256 hash + byte loop), `/ws` ตรวจ `Upgrade: websocket`, UUID query `boardId/familyId`, subprotocol + ticket แล้วแนบ verified headers (`x-room-board-id/actor-id/session-id/ticket-id/auth-exp`) และส่ง **original upgrade request** ต่อไปยัง DO stub (`idFromName(boardId)`) — สำคัญ: ต้องส่ง request ที่ยังมี `Upgrade` header ไม่งั้น DO WebSocketPair proxy จะเกิด 1101
- **DO `BoardRoom` (SQLite):** `meta(key,value)` + `events(sequence PK, board_revision, event_type, payload_json, emitted_at, emitted_at_ms)`; `blockConcurrencyWhile` สร้าง schema/`epoch` (random UUID)/`sequence=0` ครั้งเดียว; `appendEvent` เพิ่ม sequence แบบ synchronous ใน DO, prune ตาม TTL 10 นาที และ 500 events ล่าสุด แล้ว broadcast; `readReplay` ตรวจ epoch/sequence และความต่อเนื่องของ row (ถ้าจำนวนไม่ครบหรือ gap → `SNAPSHOT_EXPIRED`)
- **WebSocket:** `ctx.acceptWebSocket(server)` + response 101 พร้อม `Sec-WebSocket-Protocol: our-roots.board-room.v1`; ส่ง `ready` ทันทีหลัง accept; `webSocketMessage` รองรับ `{type:"ping"}` → `{type:"pong"}` และตอบ `error` (`MALFORMED_REQUEST`/`UNKNOWN_MESSAGE_TYPE`/`INPUT_TOO_LARGE`) โดยไม่เปิดช่องให้ client เขียน state; ยังไม่มี client commands/presence ในรอบนี้
- **Dev deployment:** Worker `family-memory-realtime-dev` (SQLite DO `BoardRoom`, binding `BOARD_ROOM`, migration tag ปัจจุบัน `v3`, observability logs enabled/ traces off, subdomain enabled), secrets `ROOM_TICKET_SECRET`/`ROOM_INTERNAL_SECRET` ตั้งบน Worker; helper Worker ชั่วคราวที่ใช้ส่งไฟล์ถูกสร้างและลบแล้ว; ไม่เปลี่ยน paid plan และไม่แตะ `family-memory-proof-room` / worker เดิม

### 2. Shared domain + env

- `src/domain/constants/board-realtime.ts`: `BOARD_ROOM_PROTOCOL = "our-roots.board-room.v1"`, `BOARD_ROOM_TICKET_VERSION/PREFIX = v1`, `BOARD_ROOM_TICKET_TTL_SECONDS = 60`, `BOARD_ROOM_EVENT_BUFFER_LIMIT = 500`, `BOARD_ROOM_EVENT_BUFFER_TTL_MS = 600000`, `BOARD_ROOM_MAX_EVENT_PAYLOAD_BYTES = 65536`, `BOARD_ROOM_EVENT_TYPES` (ของเดิมตาม contract + `board_updated`/`sheet_layout_updated` ที่เพิ่มสำหรับ metadata/sheet เพื่อให้ canvas อัปเดตได้); ค่าเหล่านี้เป็น **v1 candidate** รอ capacity proof (IT-014C)
- `src/domain/schemas/board-realtime.ts` (+ test): Zod schema ของ ticket payload (strict UUID fields, `sessionId` UUID, `iat/exp`, `v:1`), cursor, event envelope/type, `ready`/`event`/`pong`/`error` server messages, cursor data, token view, `BoardStateView`/`BoardActiveEditSummaryView` types
- `src/domain/constants/api-errors.ts`: เพิ่ม `SNAPSHOT_EXPIRED` + ข้อความไทยกลาง (Worker mirror ข้อความไว้ในไฟล์เดียวกับ error messages อื่น; constants ถูกคุมให้ตรงกับ domain ด้วย unit test)
- `src/server/env.ts` (+ test): `REALTIME_WORKER_URL` (HTTP(S) URL), `REALTIME_TICKET_SECRET`/`REALTIME_INTERNAL_SECRET` (≥32 chars) เป็น optional แบบ blank→undefined เพื่อไม่ให้ env เดิม/test เดิมพัง; `.env.example` เพิ่มตัวอย่าง; local `.env` (gitignored) ตั้งค่า dev worker/secrets สำหรับเครื่องนี้

### 3. Next server helpers และ API routes

- `src/server/realtime/board-room-config.ts` (+ test): `parseBoardRoomConfig`/`getBoardRoomConfig`/`requireBoardRoomConfig` (missing config → `SERVICE_UNAVAILABLE` สำหรับ route ที่ต้องใช้; helper publish าจะ skip)
- `src/server/realtime/sign-board-room-ticket.ts` (+ test): `signBoardRoomTicket` — HMAC-SHA256 (`node:crypto`) เหนือ `v1.<payloadBase64Url>`, payload ตาม Zod schema, `jti` UUID, TTL 60s (deterministic เมื่อกำหนด now/jti)
- `src/server/realtime/issue-board-realtime-token.ts`: สร้าง `{ticket, expiresAt, protocol, wsUrl}` โดยแปลง `https→wss`/`http→ws`, `wsUrl` มีแค่ `familyId`/`boardId` (ไม่มี ticket)
- `src/server/realtime/request-board-room-cursor.ts`: เรียก internal cursor (Bearer secret, timeout 5s, `readApiEnvelope` + Zod) — error/รูปผิด → `SERVICE_UNAVAILABLE`
- `src/server/realtime/publish-board-room-event.ts` + `notify-board-room-event.ts`: เรียก internal events (timeout 3s) หลัง mutation commit; `notify...` หา `boardRevision` ปัจจุบันถ้าไม่ระบุ (fallback 0), ข้ามเมื่อ env ไม่ตั้ง, ไม่ throw หลัง DB commit สำเร็จ (log แบบไม่มี payload/secret ถ้า publish ล้มเหลว)
- `src/server/realtime/load-board-state.ts`: ตรวจ UUID, **อ่าน room cursor ก่อนอ่าน DB snapshot** (`getBoard`) เพื่อไม่ให้ snapshot เก่ากว่า cursor (ถ้ามี event เกิดระหว่างนั้นจะถูก replay; อาจซ้ำได้แต่ไม่ขาด), map `{stateCursor, snapshotVersion: "snap:<epoch>:<seq>:<boardRevision>", board: BoardListView (ไม่มี objects ซ้ำ), objects, reactions (non-sticker), activeEditSummary: []}`
- Routes:
  - `src/app/api/families/[familyId]/boards/[boardId]/state/route.ts` (GET, `requireCurrentUserSession`, `runApiRoute`, `force-dynamic`)
  - `src/app/api/families/[familyId]/boards/[boardId]/realtime-token/route.ts` (POST, `guardMutationOrigin` + `requireCurrentUserSession` + `requireActiveFamilyMembership` + `loadBoardOrThrow`; archived ยังออก token ได้เพราะอ่านได้)
  - Event hooks ใน routes เดิม (เฉพาะ mutation ใหม่ ไม่ emit บน idempotent replay): board `PATCH`→`board_updated`, `DELETE`→`board_deleted` (ใช้ `expectedBoardRevision` เป็น boardRevision), `sheet-layout PUT`→`sheet_layout_updated`, `archive`/`unarchive`→`board_archived`/`board_unarchived`, `objects POST`→`object_created`, `objects PATCH/DELETE`→`object_updated`/`object_deleted`, `layer PUT`→`object_updated`, `replace-media POST`→`object_updated`, `reaction PUT/DELETE`→`reaction_changed`; board create ไม่ emit (ยังไม่มี room ก่อนสร้าง)
  - Payload convention: object events `{ object: BoardObjectView }` (ยกเว้น delete `{ objectId }`), reaction `{ objectId, reactions }`, board/sheet/lifecycle `{ board: BoardView }`, board delete `{ boardId }`

### 4. Security / privacy / limits

- Ticket อยู่ใน WebSocket subprotocol (ไม่ใน URL/query/log) อายุ 60 วินาที; Worker ตรวจ HMAC/exp/boardId/familyId; ไม่มี anonymous; internal endpoints ใช้ secret แยกและเทียบแบบ constant-time; error envelope ไม่เผยรายละเอียดภายใน (401/400/409/413)
- Committed state เท่านั้นใน state endpoint/event (ไม่มี draft/unsaved/presence history — snapshot มี `activeEditSummary: []`); event buffer อยู่ใน DO SQLite ชั่วคราวไม่เกิน 500 events/10 นาที และไม่มี event จาก client โดยตรง
- Snapshot/event payload ยังไม่กรองตามสิทธิ์ราย field เพราะทุก object ของบอร์ดเป็น Family-wide ตาม ADR-0017 (visible ต่อ active members ทุกคน); สิทธิ์ถูกตรวจที่ state/token endpoints และ Worker ticket binding; การ revoke กลางทาง/recheck รายคาบยังเป็น IT-014C

## หลักฐาน

- Unit: **446 passed / 47 skipped** (141 passed / 14 skipped files) — เพิ่ม 15 tests: `workers/board-room/src/board-room-worker.test.ts` (constants align กับ domain, cursor round-trip/invalid, ticket verify valid/expired/wrong-board/wrong-secret/tampered/malformed ผ่าน Node-signed ticket), `src/server/realtime/sign-board-room-ticket.test.ts` (deterministic + UUID validation), `src/server/realtime/board-room-config.test.ts`, `src/domain/schemas/board-realtime.test.ts`, `src/server/env.test.ts` (+realtime env blank/valid/short-secret/no-echo/invalid scheme)
- `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test`, `pnpm build` ผ่าน (production build; ไม่มี migration/schema/dependency/runtime package ใหม่)
- Dev Worker: `family-memory-realtime-dev.sarunya46mk.workers.dev` — `/health` 200 `{service:"our-roots-board-room", protocol, version:1}`; DO namespace SQLite (`BoardRoom`, binding `BOARD_ROOM`), secrets ตั้งครบ (`ROOM_TICKET_SECRET`, `ROOM_INTERNAL_SECRET`), observability logs enabled/traces off; helper upload worker ถูกลบแล้ว; worker เดิม (`family-memory-proof-room`, `design-system-studio-and-playground`) ไม่ถูกแก้
- Targeted smoke `smoke-it014a-realtime-foundation.mjs` (production build + dev DB `foundation_dev` + deployed dev Worker + existing owner) — **29 checks ผ่าน, EXIT=0**:
  - `GET /state` → `{stateCursor: <epoch>:0, snapshotVersion: snap:<epoch>:0:1, board, objects:[], reactions:[], activeEditSummary:[]}` ไม่มี key presence/draft; `POST /realtime-token` → ticket `v1.*` (payload boardId/familyId/userId/sessionId ถูกต้อง, TTL 60s), `wsUrl` เป็น `wss://.../ws?...` โดยไม่มี ticket
  - WS handshake `ready` (boardId/actorId/cid/cursor ตรงกับ snapshot), ping→pong; สร้างวัตถุข้อความผ่าน REST → event `object_created` seq 1; idempotent create replay (key เดิม) → ไม่มี event ซ้ำ (นับ event คงที่หลัง 600ms); PATCH transform → `object_updated` seq 2; Like → `reaction_changed` seq 3; unlike → `reaction_changed` seq 4; layer front → `object_updated` seq 5; sheet-layout → `sheet_layout_updated` seq 6; rename board → `board_updated` seq 7 (boardRevision 2); archive → `board_archived` seq 8 (state/token ยังอ่านได้); unarchive → `board_unarchived` seq 9; state หลัง mutation แสดง sheet x=120, object transform x=300/layer, reactions likeCount 0, activeEditSummary []
  - delete object → `object_deleted` seq 10 (204); reconnect ด้วย fresh ticket + cursor เดิม (`epoch:0`) → `ready.replayed` 10 events เรียง sequence 1–10 ชนิดตรงตามลำดับ ไม่มี gap/duplicate; delete board → `board_deleted` seq 11 (boardRevision 4) ถึงทั้ง socket เดิมและ replay socket; หลังลบ state/token = 404
  - Rejections: stale epoch / future sequence → 409 `SNAPSHOT_EXPIRED`; missing cursor → 400 `VALIDATION_FAILED`; invalid/expired/wrong-board ticket และ wrong protocol → 401 `UNAUTHENTICATED`; Next state/token ไม่มี session → 401; unknown board → 404
  - Buffer bound: emit 505 events เข้าห้อง synthetic (internal API) → connect cursor `epoch:5` ได้ replayed 500 events (seq 6–505); cursor `epoch:4` และ `epoch:0` → 409 `SNAPSHOT_EXPIRED`; internal endpoint ไม่มี secret → 401; event type ผิด → 400; payload 70KB → 413 `INPUT_TOO_LARGE`
  - Cleanup: fixture boards `IT014A-SMOKE-%` = 0, boards ใน family = 0, `auth_rate_limit` = 0; ไม่มี temp user/media; no page errors
- **ยังไม่ได้รัน:** full e2e/integration suites, browser UI consumption ของ realtime (ยังไม่ผูก UI ใน IT-014A), multi-client 10 editors+viewers/200 objects capacity proof (IT-014C), Hibernation eviction/DO restart durability, long TTL (10 นาที) expiry แบบรอเวลา, per-connection rate limits, production/proof Worker deploy

## ข้อจำกัด / ต่อไป

- โค้ด committed แยก topic แล้ว (`7364f65`); เอกสาร/ADR-0139 commit แยก + push ตาม workflow; increment ถัดไปคือ IT-014B (active edit sessions/commands/undo-redo) ต้องรออนุมัติก่อนเริ่ม
- **Best-effort event publication:** route อัปเดต DB ก่อนแล้วจึงเรียก Worker พร้อม timeout 3s; ถ้า Worker ล่ม/ช้า mutation ยังสำเร็จแต่ client ที่เชื่อมอยู่อาจข้าม event จนกว่า reconnect/snapshot ใหม่ — ต้องทำ durable outbox/reconciliation และนิยาม transaction boundary ใน IT-014B/C; snapshot อ่าน cursor ก่อน DB จึงอาจมี event ซ้ำใน replayed (client ต้อง apply แบบ idempotent ตาม sequence/revision)
- **ยังไม่มี active edit sessions/commands/undo/presence/revoke/periodic re-auth/rate-limit/presence cleanup:** ticket TTL 60s ควบคุมเฉพาะตอน handshake; หลังเชื่อมต่อแล้ว Worker ยังไม่ตรวจ session/membership ซ้ำและยังไม่มี internal revoke/close endpoint (แผน IT-014C); ยังไม่มี client reconnect/UX
- **ไม่มีการผูก UI:** Board editor ยังใช้ REST + 409 เดิม; `/state`/realtime-token/WS ยังไม่มี consumer ใน UI (IT-014B/C)
- **Deployment ยังไม่มี script/config ใน repo:** สร้าง/อัปเดต dev Worker ผ่าน Cloudflare API/MCP ด้วย compiled artifact ชั่วคราว (ไม่เพิ่ม dependency `wrangler`/`cf` โดยไม่ขออนุมัติ); ก่อน production ต้องเพิ่ม deployment configuration หรือขั้นตอน CI ที่ตรวจสอบได้ (Phase 6/IT-014C)
- **Protocol constants/schema duplication:** Worker self-contained จึง mirror constants/messages บางส่วน; unit test คุมค่าคงที่ให้ตรง domain แล้ว แต่ error message ยัง mirror ด้วยมือ — ควรมี build step ที่ import domain กลางเมื่อเพิ่ม tooling
- ค่า ticket TTL 60s, buffer 500/10 นาที, payload 64KB, sequence/epoch เป็น v1 candidate ยังไม่ผ่าน free-tier capacity proof (OPEN-06/IT-014C); ยังไม่มี presence/draft (ตามแผน), image crop/replace-media UI, M4 Card Shuffle/mood triggers
- ยังไม่รัน full e2e/integration/full-page axe/device/Firefox/Safari/real screen reader/perf/production-proof deploy
