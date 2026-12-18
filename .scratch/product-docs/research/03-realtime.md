# 03 — ตรวจสอบผู้ให้บริการ realtime multiplayer สำหรับ Memory Boards

- **วันที่ตรวจสอบ:** 2026-12-18 (Asia/Bangkok)
- **สถานะ:** snapshot ณ วันที่ตรวจ — **ราคา โควตา free tier และฟีเจอร์เปลี่ยนได้ ต้อง re-check ตอน implement**
- **วิธีตรวจ:** อ่าน official docs / pricing / changelog / license ของผู้ให้บริการแต่ละรายโดยตรง (แหล่งอ้างอิงท้ายเอกสาร) ไม่ใช้บทความเปรียบเทียบของ vendor รายอื่นเป็นแหล่งข้อเท็จจริง; ข้อใดตรวจจาก official source ไม่ได้จะระบุว่า **"must re-check at implementation"**
- **ขอบเขต:** realtime multiplayer ของ Memory Boards บน Next.js/Vercel serverless + Neon Postgres (Owner/Editor แก้บอร์ดเดียวกันพร้อมกัน, presence, cursor/selection, merge/conflict ระดับ object, undo/redo แยกผู้ใช้, Viewer ดูสดแบบอ่านอย่างเดียว, reconnect, **ไม่มี offline editing**) — semantics ละเอียดเป็นของ ticket 14

---

## 1. สรุปคำแนะนำ (TL;DR)

1. **ผู้สมัครหลัก (recommended candidate): Liveblocks (Sync — Storage + Presence + Yjs ถ้าต้องการ)** — ตรงกับ requirement มากที่สุดโดยไม่ต้องสร้าง realtime server เอง: มี conflict-free data types ระดับ key (`LiveObject`/`LiveMap`/`LiveList`/`LiveText`), presence/cursor, **per-user undo/redo ในตัว** (`useUndo`/`useRedo`/`useHistory`), version history, และ authenticate จาก Next.js route handler ได้โดยตรง (เหมาะกับ Vercel serverless). ต้นทุนเริ่มต้น: Free ใช้ได้กับ pilot แต่มี Liveblocks watermark + เพดาน 10 simultaneous connections/room + 3,000 collaboration minutes/เดือน; Pro **$30/เดือน** (ตรวจ 2026-12-18)
2. **ทางเลือกอันดับสอง: Cloudflare Durable Objects + PartyServer (หรือ y-partyserver + Yjs)** — ถูกที่สุด (Workers Free/Paid ขั้นต่ำ $5/เดือน) และเก็บ state ในบัญชี Cloudflare ของเราเอง (มี R2 อยู่แล้ว) แต่เราต้องเขียน layer การ merge เอง (หรือใช้ Yjs CRDT + `Y.UndoManager` สำหรับ undo แยกผู้ใช้) และต้อง sync state ลง Neon เอง — ** hosted PartyKit ปิดให้บริการแล้ว (23 ต.ค. 2026)** เหลือ PartyServer/partysocket/y-partyserver เท่านั้น
3. **Ably** — โครงสร้างพื้นฐานแข็งแรง (12 regions, 750+ PoPs, SLA 99.999% ตั้งแต่ Business) และมี LiveObjects (LiveMap/LiveCounter, LWW ต่อ key) + Spaces (cursors, avatar stack, component locking) แต่ **ไม่มี per-user undo/redo ในตัว**, ไม่มี room abstraction แบบ Storage ครบชุด, และคิดราคาตาม MAU (Free 500 MAU)
4. **Supabase Realtime** — เป็นเพียง transport (Broadcast/Presence/Postgres Changes) ไม่มี conflict resolution หรือ state persistence ให้; authorization ผูกกับ RLS ของ Postgres ในโปรเจกต์ Supabase + JWT ของ Supabase Auth ทำให้เข้ากับ Neon ยาก (ต้องมี Supabase project แยก + auth ซ้อน) — **ไม่แนะนำให้เป็นผู้สมัครหลัก**
5. **Self-host Yjs + Hocuspocus บน Vercel** — Vercel Functions **รองรับ WebSockets แล้ว** (docs อัปเดต 2026-12-16) แต่ connection ถูกตัดเมื่อถึง max duration ของ function (Hobby 300s / Pro 800s, 1800s beta), ผูกกับ instance เดียว ต้องมี Redis pub/sub + DB persistence เอง → **ทำได้ในทางเทคนิค แต่ operational burden สูง ไม่แนะนำให้รันบน Vercel**; ถ้าจะใช้ Yjs ควร deploy บน Cloudflare Workers (Hocuspocus v4 รองรับ) หรือ PartyServer บน DO
6. **สิ่งที่ต้องตัดสินใจต่อใน ticket 14:** server-authoritative command vs CRDT, กติกา merge ต่อ field/object และการแจ้งผู้ใช้เมื่อถูก overwrite (ห้าม overwrite เงียบ), delete vs edit, ขอบเขต/อายุ undo stack (Liveblocks เก็บใน memory จนออกจากหน้า), พฤติกรรมตอน offline (ห้ามแก้ต่อ — Liveblocks โดย default queue change ตอน offline จึงต้องปิด editing เอง), การ persist ลง Neon และ revision/snapshot, การ sync สิทธิ์/ถอดสิทธิ์ระหว่างเปิดบอร์ด

---

## 2. ตารางเปรียบเทียบหลัก

### 2.1 ราคา / Free tier / โควตา (ตรวจ 2026-12-18)

| หัวข้อ | Liveblocks | Ably | Cloudflare Durable Objects | Supabase Realtime | Yjs + Hocuspocus (self-host) |
|---|---|---|---|---|---|
| โมเดลราคา | ราคาแบบ credits ต่อเดือน + metered | MAU (จำนวนผู้ใช้ต่อเดือน) | ตาม compute duration + requests + storage ของ Workers/DO | ตาม plan + peak connections + messages | ต้นทุน infra เอง (และค่า ops) |
| Free tier | $0: 3,000 collab minutes/เดือน, 200 comments, 3M storage updates, 1 GB realtime data stored, 512 MB file storage, 10 projects, 3 seats, **10 simultaneous connections/room**, 500 monthly active rooms, 3,000 anonymous connections/เดือน, storage/room 10 MB, version history 24 ชม. (ต้องแสดง Liveblocks branding; ถึงเพดานแล้วฟีเจอร์นั้นหยุดจนรอบถัดไป) | $0: **500 MAU**, 500 concurrent connections, 500 concurrent channels, 6M messages/เดือน, 250k messages/ชม., 500 msg/s, max message 64 KiB, presence 200 members/channel, channels/connection 200, token requests 60k/ชม. (เกินขีด: message limit → จำกัด 1,600 msg/ชม. ถึงต้นเดือนถัดไป; connections/channels ส่วนเกินถูก reject) | Workers Free + DO (SQLite backend เท่านั้น): 100k requests/วัน, 13,000 GB-s duration/วัน, 5M row reads/วัน, 100k row writes/วัน, 5 GB storage รวม, 100 DO classes | Free: **200 concurrent peak connections**, 2M messages/เดือน, 100 msg/s, 100 channels/connection, broadcast payload 256 KB, replay 72 ชม. (≤100 ข้อความ/request), presence 20 msg/s + 5 calls/client/30s; โปรเจกต์ Free ถูก pause หลังไม่มีการใช้งาน DB 1 สัปดาห์, 2 active projects | ไม่มี free tier ของตัวบริการ — จ่ายค่า compute/Redis/DB เอง (เช่น Vercel Pro + Redis + Neon) |
| แผนเสียเงินถัดไป | **Pro $30/เดือน** ($25/เดือน เมื่อจ่ายรายปี): $30 credits, $0.002/collab minute, $1/1M storage updates, $0.15/GB-เดือน, 10 connections/room, 1,000 active rooms, version history 30 วัน, เอา branding ออกได้; Team เริ่ม $600/เดือน (50 connections/room, 90 วัน, SSO) | **Pro $29/เดือน** (หน้า pricing แสดงแบบ billed annually, 1K MAUs) — $0.05/MAU เกิน; Business $349/เดือน (1K MAUs, SLA 99.999%, regional constraints); Enterprise custom | Workers Paid ขั้นต่ำ **$5/เดือน**: 1M requests/เดือน + $0.15/M; 400k GB-s/เดือน + $12.50/M GB-s; SQLite: 25B row reads/เดือน, 50M row writes/เดือน, 5 GB-เดือน + $0.20/GB-เดือน (SQLite storage billing เริ่มคิดตาม changelog 2026-01-07 — **must re-check อัตราปัจจุบัน**) | **Pro $25/เดือน**: 500 concurrent (เกิน +$10/1,000), 5M messages/เดือน (เกิน +$2.50/M), 3 MB payload | ขึ้นกับ infra ที่เลือก |

> หมายเหตุ: ตัวเลข Pro ของ Ably แสดงบนหน้า pricing ว่า "Billed annually" — ราคาแบบรายเดือนอาจต่าง → **must re-check at implementation**; อัตรา Liveblocks/Ably/Cloudflare/Supabase เป็น USD ไม่รวม tax

### 2.2 สถาปัตยกรรม / auth / state / persistence

| หัวข้อ | Liveblocks | Ably | Cloudflare Durable Objects | Supabase Realtime | Yjs + Hocuspocus |
|---|---|---|---|---|---|
| รูปแบบบริการ | Managed realtime infrastructure (Sync/Storage/Presence/Yjs) บน Cloudflare edge | Managed pub/sub + LiveObjects + Spaces | Serverless stateful actor (เขียนเอง) บน Cloudflare | Managed WebSocket service (Broadcast/Presence/Postgres Changes) | Open-source CRDT + WebSocket server (เรารันเอง) |
| Rooms / channels | Room (มี Storage + Presence + metadata ต่อ room) | Channel (ไม่มี room object สำเร็จรูป; ใช้ชื่อ channel เป็นห้อง) | 1 Durable Object = 1 room (ออกแบบเอง) | Channel (topic) | Room/document ของ Hocuspocus |
| Connection/room | Free/Pro 10, Team 50, Enterprise 100 | 500 concurrent connections ทั้งบัญชี (Free); presence 200/channel | ไม่มีเพดานต่อ room โดยตรง (soft 1,000 req/s ต่อ DO; single-threaded) | 200 concurrent (Free) | ขึ้นกับ server/infra ที่รัน |
| Auth / authorization | **ID token (JWT)** สร้างฝั่ง server ด้วย `liveblocks.identifyUser` + secret key; permission ที่ room: `defaultAccesses`, `groupsAccesses`, `usersAccesses` (`*:read`, `*:write`); หรือ access token ถ้าจัดการสิทธิ์เอง | **Token authentication**: JWT หรือ Ably Token ออกโดย server เราพร้อม capabilities ต่อ channel (least privilege, revocable); ห้ามใช้ API key ฝั่ง client | ไม่มีในตัว — ต้อง verify JWT/session (เช่น Better Auth) ที่ Worker ก่อน route เข้า DO (แนะนำ validate ที่ Worker เพื่อไม่ให้เสีย billing กับ request ที่ไม่ผ่าน) | Realtime Authorization = RLS policies บน `realtime.messages` + Supabase Auth JWT; private channel ต้องตั้ง `private: true`; policy ถูก cache ตลอด connection (ถอดสิทธิ์แล้วยังรับข้อความต่อจนกว่า JWT หมดอายุ/ส่ง JWT ใหม่) | เราเขียน `onAuthenticate` hook เอง (ตรวจ token/session) — ยืดหยุ่นสุด |
| State ระหว่างแก้ | **Storage** (LiveObject/LiveMap/LiveList/LiveText/LiveFile) เก็บถาวรใน room (Cloudflare DO, encrypted at rest) | **LiveObjects**: `LiveMap` (key-value) + `LiveCounter` บน channel; เก็บถาวร 24 ชม.–90 วัน (default 90 วัน; aggregate ≤ 6.5 MB/channel, operation ≤ 64 KiB) | SQLite storage ใน DO (strongly consistent, อยู่กับ DO) | ไม่มี state store — Broadcast เป็น message ผ่าน WebSocket; เก็บได้เฉพาะ `realtime.messages` เพื่อ replay 72 ชม. (เมื่อส่งด้วย `persist`) | Y.Doc (CRDT) + persistence extension (DB/SQLite/S3) ที่เราตั้งเอง |
| Persistence / history | Storage persist จนลบ room; **version history** (24 ชม. Free / 30 วัน Pro / 90 วัน Team); webhook + REST API; server-side editing (`mutateStorage`) | LiveObjects retention 24 ชม.–90 วัน; message history ตาม plan (Free default TTL 24 ชม., max 30 วัน); ไม่มี version history | ต้องออกแบบเองทั้งหมด (เก็บ patch/snapshot ใน SQLite ของ DO และ sync ลง Neon) | `realtime.messages` เก็บ 72 ชม. + Postgres Changes จาก DB ของ Supabase; ไม่มี snapshot/version history | ต้องต่อ persistence extension เอง (Database → Neon/Postgres, S3 ฯลฯ); ไม่มี version history ในตัว |
| ที่เก็บ state | Storage + presence อยู่บน Cloudflare edge (DO); metadata (rooms, comments ฯลฯ) บน AWS default `us-east-1`; enterprise เลือก region lock (`us-east-1`/`eu-central-1`, Cloudflare EU/FedRAMP) | Ably global edge (12 regions, 750+ PoPs ผ่าน AWS CloudFront) | เก็บใน data center ของ DO นั้น ๆ (สร้างใกล้ request แรก หรือระบุ `locationHint` เช่น `apac`, `apac-se`; ย้าย location อัตโนมัติยังเป็น "planned"); มี jurisdiction `eu`/`us`/`fedramp` | Postgres ของ Supabase project (เลือก region ตอนสร้าง) | แล้วแต่ infra ที่เรา deploy |

### 2.3 Latency / SLA / license / Vercel / merge-undo / lock-in

| หัวข้อ | Liveblocks | Ably | Cloudflare Durable Objects | Supabase Realtime | Yjs + Hocuspocus |
|---|---|---|---|---|---|
| Latency / regions | WebSocket edge network บน Cloudflare (~300 cities; vendor ระบุ ~50ms ถึง 95% ของประชากรโลก); connection engine จัดการ reconnect ให้ | 12 regions, 750+ PoPs; message delivery ภายใน region **6.5ms**; message survivability 8x9s | DO อยู่ location เดียว; client ทุกคนต่อเข้า DO นั้น (ค่า latency = RTT ถึง DO; เลือก `locationHint` ใกล้ผู้ใช้ได้; ผู้ใช้ไทย → `apac`/`apac-se`) | Global distributed; ต้องเลือก region ของ project | ขึ้นกับ host ที่เลือก |
| SLA / uptime | Pricing FAQ ระบุ "99.99% uptime" (เป็นคำกล่าวอ้างของผู้ให้บริการ); ตาราง plan ระบุ Support SLA เฉพาะ Enterprise; Free/Pro ไม่มี SLA | **Free/Pro = 99.999% uptime SLO**; **Business/Enterprise = 99.999% uptime SLA (มี rebate)**; Pro support <1 business day | Workers SLA ที่เผยแพร่เป็น **Enterprise Subscription SLA** (99.99% SLO) — ไม่ครอบคลุม self-serve Free/Paid → **must re-check** | ไม่มี uptime SLA ใน Free/Pro/Team; SLA เฉพาะ Enterprise | ไม่มี SLA (เราเป็นเจ้าของ) |
| License | SDKs: Apache-2.0 (บางส่วน AGPL-3.0-or-later ตาม `llms.txt`); ตัวบริการ proprietary; self-host Sync เป็น add-on เฉพาะ Enterprise | `ably-js` Apache-2.0; ตัวบริการ proprietary | Workers runtime/DO เป็น proprietary service; `partyserver`/`partysocket`/`y-partyserver` อยู่ใน repo `cloudflare/partykit` (ISC) | `supabase/realtime` Apache-2.0 (self-host ได้ แต่ต้องมี Supabase Postgres) | **Yjs MIT, Hocuspocus MIT** — open source ล้วน |
| ความเข้ากับ Vercel serverless | ดีมาก: client ต่อ WebSocket ตรงไป Liveblocks; Next.js มีแค่ route ออก ID token (`@liveblocks/node`) | ดีมาก: client ต่อ Ably ตรง; Next.js route ออก token/JWT | ดีในฐานะแยก service: Next.js route ออก token; client ต่อ Worker (`partysocket`) ตรง; deploy Worker แยกด้วย `wrangler` | ดีในฐานะ transport: Next.js route ออก token ได้; client ต่อ Supabase ตรง | **ไม่แนะนำบน Vercel:** WebSockets ใช้ได้แล้วแต่ connection ถูกตัดที่ max duration (300s/800s/1800s beta), pinned ต่อ instance, ต้องมี Redis pub/sub + DB เอง; deploy บน Cloudflare Workers (Hocuspocus v4 รองรับ) หรือ PartyServer ดีกว่า |
| Merge/conflict ระดับ object | **มีในตัว**: LiveObject/LiveMap LWW **ต่อ key** (server เป็นผู้เรียงลำดับ); LiveList insert เก็บทั้งคู่, set LWW ต่อตำแหน่ง; LiveText merges ข้อความ; JSON value เป็น leaf แบบ replace ทั้งก้อน | **มีบางส่วน**: LiveMap LWW ต่อ key, batch operations atomic, composability (nested LiveMap/LiveCounter); ต้องออกแบบ schema เอง (เช่น object ต่อ key + field ต่อ key) | **ไม่มีในตัว** — ต้องเขียนเอง หรือใช้ Yjs (`y-partyserver`): Y.Map LWW ต่อ key, Y.Array/Y.Text merge | **ไม่มี** — เป็น messaging เท่านั้น ต้องเขียน server-authoritative/CRDT เอง | **มี (CRDT)**: Yjs merge อัตโนมัติ (Y.Map/Y.Array/Y.Text), awareness สำหรับ cursor/presence |
| Per-user undo/redo | **มีในตัว**: `useUndo`/`useRedo`/`useCanUndo`/`useCanRedo`; stack แยกต่อผู้ใช้ เก็บใน memory จนออกจากหน้า; `useHistory().pause()/resume()` รวม drag เป็น 1 ขั้น; undo เป็นการ replay inverse (ไม่ rebase → อาจทับค่าที่คนอื่นแก้ทีหลังได้) | **ไม่มีในตัว** — ต้องสร้าง command log/undo stack เอง | **ไม่มีในตัว** — ใช้ `Y.UndoManager` + `trackedOrigins` (track เฉพาะ transaction ของตัวเอง) หรือสร้างเอง | **ไม่มีในตัว** | **มี**: `Y.UndoManager(scope, { trackedOrigins })` — undo/redo เฉพาะ change ที่มี origin ของผู้ใช้; `stopCapturing()` คุม granularity |
| Operational burden | ต่ำ (managed) | ต่ำ–กลาง (managed; ต้องออกแบบ schema/permissions เอง) | กลาง–สูง (เขียน server, auth, persistence, sync ลง Neon เอง; deploy แยกจาก Vercel) | กลาง (มี Supabase project แยก + auth/RLS ซ้อนกับ Neon) | สูง (ดูแล server, Redis, DB, deploy, monitoring, scaling เอง) |
| Lock-in | **สูง** — Storage data model (`LiveObject`/`LiveList` ฯลฯ) ผูกกับ SDK; ย้ายออกต้อง export/rewrite mutation (แม้มี Yjs mode ให้เลือกใช้เป็นทางออกได้) | กลาง — channel + LiveObjects API; ข้อมูลเป็น JSON map ธรรมดา ย้ายค่อนข้างตรง | กลาง–ต่ำ — state อยู่ใน SQLite ของเราเอง; runtime ผูก Workers/DO | กลาง — messaging ธรรมดา เปลี่ยนเจ้าได้ง่าย | **ต่ำสุด** — open standard (Yjs) + OSS |

---

## 3. รายละเอียดรายผู้ให้บริการ

### 3.1 Liveblocks — ผู้สมัครหลัก

**ข้อเท็จจริงจาก official docs (2026-12-18):**

- **Free plan:** 3,000 realtime collaboration minutes/เดือน (นับเฉพาะเมื่อมี 2+ คน/agent ใน room; solo = $0), 200 comments, 3M realtime data storage updates, 1 GB realtime data stored (cumulative), 512 MB file storage, 10 projects, 3 dashboard seats, **10 simultaneous connections ต่อ room**, 500 monthly active rooms, 3,000 anonymous connections/เดือน, storage/room สูงสุด 10 MB, max upload 50 MB, version history 24 ชม., event log 24 ชม. — ถึงเพดานแล้วฟีเจอร์นั้นหยุดจนรอบบิลถัดไป; ต้องแสดง Liveblocks branding
- **Pro $30/เดือน** (หรือ $25/เดือน จ่ายรายปี): $30 credits ต่อเดือน; metered rates: collab minutes $0.002/นาที (→ 15,000 นาที/เดือนถ้าใช้เต็ม credits), storage row updates $1/1M, realtime data stored $0.15/GB-เดือน; 10 connections/room, 1,000 active rooms, version history 30 วัน, เอา branding ออกได้, 3 seats
- **Team / Enterprise:** 50/100 connections ต่อ room; Team เริ่ม $600/เดือน, 90 วัน version history, SSO, SOC 2 (annual billing); Enterprise มี multi-region (US/EU), self-host Sync add-on, Support SLA
- **Auth:** ID token (JWT) จาก server ด้วย secret key (`liveblocks.identifyUser`) หรือ access token; permission กำหนดที่ room (`defaultAccesses`/`groupsAccesses`/`usersAccesses` ด้วย `*:read`/`*:write`) — Liveblocks เป็น source of truth ของสิทธิ์ห้อง; อัปเดต permission ได้ผ่าน server API
- **Conflict resolution:** server เรียงลำดับ change ต่อ room (single point of application); `LiveObject`/`LiveMap` = last-writer-wins **ต่อ key**; `LiveList.insert/push` เก็บทั้งคู่, `set` LWW ต่อตำแหน่ง, `move` เป็นการเขียน position ใหม่ (สองคนย้ายพร้อมกันอาจได้ลำดับที่ไม่ตรงความตั้งใจ); `LiveText` merge ข้อความ; **JSON value เป็น opaque leaf** — แก้ทีละ field ไม่ได้ (ต้องใช้ Live structure)
- **Undo/redo:** stack ต่อผู้ใช้ เก็บใน memory จนออกจากหน้า; `useHistory` pause/resume/disable; **undo = replay inverse ไม่ rebase** → ถ้าคนอื่นแก้ค่าเดียวกันหลังจากเรา undo อาจทับค่าใหม่ของเขา (ต้องออกแบบ UX แจ้ง/ยืนยัน)
- **Persistence:** Storage persist จนลบ room; version history snapshots (24 ชม./30 วัน/90 วัน ตาม plan); REST + webhook; server-side `mutateStorage` (ใช้ sync snapshot ลง Neon ได้)
- **Yjs:** `@liveblocks/yjs` ต่อ room เข้ากับ `Y.Doc` (shared types + awareness) — Liveblocks persist และ sync ให้
- **Where:** WebSocket edge network บน Cloudflare, connection engine จัดการ offline/reconnect ให้; Storage data อยู่บน Cloudflare DO (encrypted at rest); metadata บน AWS default `us-east-1`; region lock Enterprise
- **Uptime:** pricing FAQ ระบุ "99.99% uptime" (คำกล่าวอ้าง vendor); Support SLA เฉพาะ Enterprise

**ประเมินสำหรับ Our Roots (ความเห็นของ research ไม่ใช่ข้อความ vendor):**
- ตรง requirement: per-object merge (ออกแบบ `LiveMap<objectId, LiveObject<{...fields}>>`), presence/cursor, per-user undo/redo, Viewer read-only (room permission `*:read`), reconnect
- ข้อจำกัดที่ต้องรู้: Free/Pro **10 concurrent connections/room** (พอสำหรับครอบครัว แต่ถ้าเปิดบอร์ดให้ดูพร้อมกันมากกว่า 10 คนต้อง Team ขึ้นไป); storage 10 MB/room (200 objects ที่เก็บเฉพาะ field + media ID ไม่ใช่ binary → เหลือเฟือ); undo stack หายเมื่อออกจากหน้า; Free ต้องแสดง branding
- ข้อควรระวัง: Liveblocks โดย default **queue change ที่ทำตอน offline แล้วส่งเมื่อ reconnect** — ผลิตภัณฑ์เราห้าม offline editing จึงต้องบังคับ disabled/read-only เมื่อ offline (ใช้ connection status) และไม่เก็บ pending mutation
- **ต้นทุน pilot:** ใช้ Free ได้ถ้า < 3,000 collab minutes/เดือนและยอม branding; production ที่ไม่แสดง branding = $30/เดือน

### 3.2 Ably

**ข้อเท็จจริงจาก official docs (2026-12-18):**

- **Pricing:** Free 500 MAU ($0), Pro $29/เดือน (1K MAUs, billed annually ตามที่แสดงบนหน้า pricing), Business $349/เดือน (1K MAUs), Enterprise custom; MAU = คนที่ใช้ app ผ่าน Ably ในเดือนนั้น (นับตาม `clientId`; server ไม่นับ); เกิน MAU $0.05/MAU; ทุกแพ็กเกจมี Fair Usage Policy
- **Free limits:** 500 concurrent connections, 500 concurrent channels, 6M messages/เดือน, 250k messages/ชม., 500 msg/s, max message 64 KiB, presence 200 members/channel, 200 channels/connection, 60,000 token requests/ชม., 50 conn/s ใหม่; เกินแล้วมี degradation (ไม่ตัดบัญชีทันที)
- **ผลิตภัณฑ์:** Pub/Sub, **LiveObjects** (`LiveMap`, `LiveCounter`, composability, batch operations atomic, durable storage 24 ชม.–90 วัน default 90 วัน, aggregate 6.5 MB/channel, operation ≤ 64 KiB), **Spaces** (avatar stack, member locations, live cursors, **component locking**), Chat, LiveSync
- **Conflict:** LiveMap — concurrent updates ต่อ key = **last-write-wins** (ด้วย timeserial); operations ทั้งหมด commutative/converge; ไม่มี per-user undo/redo หรือ version history
- **Auth:** token authentication (JWT หรือ Ably Token) ออกโดย server พร้อม capabilities ต่อ channel; API key ใช้ฝั่ง server เท่านั้น
- **Regions/latency:** 12 regions, 750+ PoPs (AWS CloudFront); ภายใน region 6.5 ms; **regional constraints (EU/US/AUS) มีเฉพาะ Business ขึ้นไป**
- **SLA:** Free/Pro = 99.999% uptime SLO; Business/Enterprise = 99.999% uptime SLA (มี rebate); Pro support <1 business day
- **License:** SDK (ably-js) Apache-2.0; บริการ proprietary

**ประเมิน:** เหมาะถ้าต้องการ transport ที่มี SLA แข็งและมี presence/cursor/locking สำเร็จรูป (Spaces) แต่ต้องสร้าง layer ข้อมูลบอร์ด/merge/undo เองบน LiveObjects หรือส่ง command ไป server-authoritative; MAU 500 ใน Free อาจเป็นเพดานถ้ามี Viewer จำนวนมาก (ทุกคนที่เชื่อมต่อนับ MAU) — สำหรับครอบครัว 300 คน/ครอบครัว ยังอยู่ใต้ 500 แต่หลายครอบครัวรวมกันจะชนเร็ว → Pro $29/เดือน

### 3.3 Cloudflare Durable Objects (+ สถานะ PartyKit / PartyServer / PartySocket)

**ข้อเท็จจริงจาก official docs (2026-12-18):**

- **สถานะ PartyKit:** **hosted PartyKit ปิดให้บริการแล้ว** — ประกาศ 9 ต.ค. 2026: หยุดรับโปรเจกต์ใหม่ 9 ต.ค., หยุด deploy 16 ต.ค., **ปิดแพลตฟอร์มและลบ room data 23 ต.ค. 2026**; `npx partykit deploy` ไปยังบัญชี Cloudflare เองก็หยุดพร้อมกัน
- **สิ่งที่ยังมีต่อใน repo `cloudflare/partykit` (ISC):** `partyserver` (server framework บน DO — rooms, `onConnect`/`onMessage`, hibernation, broadcasting, deploy ด้วย `wrangler` เข้าบัญชี Cloudflare ของเราเอง), `partysocket` (client ยังใช้ต่อได้), `y-partyserver` (Yjs บน DO); Cloudflare Agents SDK สร้างบน PartyServer
- **DO pricing (Free):** SQLite-backed DO เท่านั้น: 100,000 requests/วัน, 13,000 GB-s duration/วัน, 5M row reads/วัน, 100,000 row writes/วัน, 5 GB storage รวม (ทั้งบัญชี), 100 DO classes; เกินแล้ว operation อาจ fail; รีเซ็ต 00:00 UTC
- **DO pricing (Paid เริ่ม $5/เดือน):** 1M requests/เดือน + $0.15/M; 400k GB-s/เดือน + $12.50/M GB-s; row reads 25B/เดือนแรก, row writes 50M/เดือนแรก; storage 5 GB-เดือน + $0.20/GB-เดือน; SQLite storage billing เริ่มคิดตาม changelog เป้าหมาย 7 ม.ค. 2026 → **must re-check**
- **เทคนิค:** DO เป็น single-threaded actor ต่อ id; soft limit ~1,000 req/s ต่อ DO; CPU 30s/request (ตั้งได้ถึง 5 นาที); storage ต่อ DO 10 GB (Paid) / 1 GB (Free); WebSocket message รับได้ ≤ 32 MiB; **Hibernation WebSocket API** (แนะนำ) — DO หลับได้โดย client ยังเชื่อมต่อและไม่คิด duration ขณะหลับ; เก็บ per-connection state ด้วย `serializeAttachment` (≤16 KB)
- **Location:** DO ถูกสร้างใกล้ data center ของ request แรก และ **ไม่ย้าย location หลังสร้าง** (location hints: `apac`, `apac-ne`, `apac-se`, ฯลฯ; hints เป็น best-effort); jurisdiction `eu`/`us`/`fedramp`; client ทุกคนถูก forward ไปยัง DO ที่อยู่ที่เดียว → latency ขึ้นกับตำแหน่งที่ตั้งของ DO
- **Auth:** ไม่มีในตัว — ตรวจ token/session ที่ Worker ก่อนส่งเข้า DO (docs แนะนำ validate ที่ Worker เพื่อลด billing จาก request ที่ไม่ผ่าน)
- **SLA:** Workers SLA ที่เผยแพร่คือ Enterprise Subscription SLA (99.99% SLO) — **ไม่ครอบคลุม self-serve Free/Paid** ตามเอกสาร (must re-check)
- **Realtime/merge:** ไม่มี conflict resolution, undo/redo, presence หรือ persistence ให้ในตัว — ต้องออกแบบเอง หรือใช้ Yjs (`y-partyserver`) + `Y.UndoManager` (undo แยกผู้ใช้ด้วย `trackedOrigins`) + awareness protocol

**ประเมิน:** ต้นทุนต่ำที่สุดและ state เป็นของเราเอง (มี Cloudflare account อยู่แล้วจาก R2) — เหมาะเป็นทางเลือกที่สองถ้าทีมยอมลงแรงสร้าง realtime layer เอง; ข้อแลกเปลี่ยนคือ operational burden (เขียน server, auth, persistence, sync ลง Neon, monitoring, hibernation correctness) และความรับผิดชอบด้าน availability อยู่ที่เรา; deployment แยกจาก Vercel

### 3.4 Supabase Realtime

**ข้อเท็จจริงจาก official docs (2026-12-18):**

- **ฟีเจอร์:** Broadcast (ส่งข้อความผ่าน WebSocket/REST/จาก DB triggers; รองรับ `persist` + `replay` 72 ชม., limit 100 ข้อความ/request), Presence, Postgres Changes (ฟัง WAL ของตารางใน Supabase Postgres)
- **Free limits:** 200 concurrent peak connections, 2M messages/เดือน, 100 msg/s, 100 channel joins/s, 100 channels/connection, broadcast payload 256 KB, presence 20 msg/s, 5 presence calls/client/30s, presence key ≤ 1,024 bytes, replay 72 ชม.
- **Pro:** $25/เดือน: 500 concurrent connections (เกิน $10/1,000), 5M messages/เดือน (เกิน $2.50/M), payload 3 MB
- **Auth:** Realtime Authorization ผ่าน RLS policies บน `realtime.messages` (select/insert ตาม `extension` = broadcast/presence) + JWT ของ Supabase Auth; policy ถูก cache ตลอดอายุ connection; ถ้าถอดสิทธิ์ระหว่างเชื่อมต่อ ผู้ใช้ยังรับข้อความต่อจนกว่า JWT หมดอายุหรือส่ง JWT ใหม่
- **Persistence:** ไม่มี state store ของห้อง; `realtime.messages` เก็บ 72 ชม. (daily partitions) + Postgres Changes; ไม่มี conflict resolution, undo/redo, version history
- **License:** `supabase/realtime` Apache-2.0; self-host ได้
- **SLA:** uptime SLA เฉพาะ Enterprise
- **Free plan:** โปรเจกต์ Free ถูก pause หลังไม่มีการใช้งาน 1 สัปดาห์; 2 active projects

**ประเมินกับ Neon:** Realtime Authorization ผูกกับ RLS ใน Postgres ของ Supabase project และ JWT ของ Supabase Auth — เมื่อ DB หลักคือ Neon จึงต้องมี **Supabase project แยกต่างหาก** เพื่อถือ `realtime.messages` + RLS + auth ซ้อนกับ Better Auth/Neon (หรือใช้ public channel ซึ่งไม่ปลอดภัย) และเสี่ยงโปรเจกต์ Free ถูก pause; ถ้าจะใช้จริงต้องจ่าย Pro $25/เดือนเพื่อเหตุผลนี้เป็นหลัก — **ยังไม่คุ้มเมื่อเทียบกับทางเลือกอื่น**; ไม่มี conflict resolution/undo ให้ จึงต้องสร้าง server-authoritative layer เองทั้งหมด

### 3.5 Self-host: Yjs + Hocuspocus (และทางเลือก deploy)

**ข้อเท็จจริงจาก official docs (2026-12-18):**

- **Yjs:** MIT; CRDT (Y.Map/Y.Array/Y.Text), awareness protocol สำหรับ presence/cursor; `Y.UndoManager` — selective undo/redo ตาม `scope` และ `trackedOrigins` (track เฉพาะ transaction ของตัวเอง → per-user undo ได้), `stopCapturing()`, events `stack-item-added/popped/updated`; เป็น in-memory stack (หายเมื่อ reload ตามที่เราออกแบบ)
- **Hocuspocus:** MIT (repo `ueberdosis/hocuspocus`, ยัง active); เป็น WebSocket backend สำหรับ Yjs; **รันบน Node.js, Bun, Deno และ Cloudflare Workers (ตั้งแต่ v4)**; scaling ด้วย Redis extension (`@hocuspocus/extension-redis` — pub/sub ระหว่าง instance, ไม่ persist), persistence ด้วย Database/SQLite/S3 extension; มี `onAuthenticate` hook
- **Vercel Functions WebSockets (docs อัปเดต 2026-12-16):** Vercel Functions รองรับ WebSocket บนทุก plan (ต้องใช้ Fluid compute); Next.js ใช้ `upgradeWebSocket()` จาก `@vercel/functions` (≥3.10.0); **connection ถูกปิดเมื่อ function ถึง max duration** (Hobby 300s, Pro/Enterprise 800s, 1800s beta); 1 connection ผูกกับ 1 instance; client ในห้องเดียวกันอาจกระจายคนละ instance → ต้องมี external store/pub-sub (เช่น Redis) เอง; หลัง deploy connection เดิมค้างอยู่บน deployment เก่าจนปิด
- **ทางเลือก deploy ที่เหมาะกว่า:** Cloudflare Workers (Hocuspocus v4 รองรับ) หรือ DO + `y-partyserver` หรือ container/VPS (Fly/Railway ฯลฯ — ต้องจ่ายและดูแลเพิ่ม)

**ประเมิน:** เป็นทางเลือกที่ lock-in ต่ำสุดและควบคุม semantics ได้ 100% แต่ **ไม่แนะนำให้รัน Yjs/Hocuspocus บน Vercel Functions** เพราะ connection ถูกตัดเป็นรอบ ๆ ตาม max duration (reconnect churn + risk ต่อ presence/awareness และ drag), ต้องมี Redis + persistence + auth + monitoring เอง; ถ้าต้องการ Yjs ควรใช้ `y-partyserver` บน DO (ใช้บัญชี Cloudflare เดียวกับ R2) หรือ deploy Hocuspocus บน Workers/กล่องแยก

---

## 4. ผลต่อ requirement ของ Memory Boards และช่องว่างที่ต้องปิดใน ticket 14

| Requirement | Liveblocks | Ably (LiveObjects+Spaces) | Cloudflare DO / y-partyserver | Supabase Realtime | Yjs+Hocuspocus |
|---|---|---|---|---|---|
| Owner/Editor แก้พร้อมกัน | ✅ Storage + presence | ✅ (ต้องประกอบเอง) | ✅ (เขียนเอง/Yjs) | ✅ (เขียนเอง) | ✅ |
| Per-object merge | ✅ LiveMap keyed by objectId + LiveObject fields (LWW ต่อ key) | ✅ LiveMap keyed by objectId + field keys (LWW) | ✅ ถ้าใช้ Yjs; ต้องออกแบบเองถ้าไม่ใช้ | ❌ ไม่มีในตัว | ✅ Yjs |
| Presence / cursor / selection | ✅ Presence (`useMyPresence`) | ✅ Spaces (cursors, locations, avatar) | ✅ ต้องเขียนเอง (หรือ Yjs awareness) | ✅ Presence | ✅ Yjs awareness |
| Per-user undo/redo | ✅ `useUndo`/`useRedo` (in-memory, replay inverse) | ❌ ต้องสร้างเอง | ✅ `Y.UndoManager` (Yjs) / ต้องสร้างเอง | ❌ ต้องสร้างเอง | ✅ `Y.UndoManager` |
| Viewer live read-only | ✅ room permission `*:read` | ✅ capability `subscribe` อย่างเดียว | ✅ ตรวจที่ Worker (ไม่ให้ publish) | ✅ RLS select อย่างเดียว (ผูก Supabase DB) | ✅ ตรวจใน `onAuthenticate` |
| Reconnect | ✅ connection engine จัดการ | ✅ connection recovery + resync | ✅ ต้องเขียน reconnect/resync เอง (หรือ Yjs provider) | ✅ auto-reconnect + replay 72 ชม. | ✅ provider reconnect (แต่บน Vercel โดนตัดตาม duration) |
| ไม่มี offline editing | ⚠️ ต้องปิด editing เอง (SDK queue offline change โดย default) | ⚠️ ต้องปิดเอง (client retry/queue) | ✅ คุมเองได้ | ✅ คุมเองได้ | ✅ คุมเองได้ |

**ข้อเท็จจริงที่ต้องย้ำสำหรับ ticket 14 (จาก conflict-resolution docs ของ Liveblocks — เป็นตัวอย่าง semantics ที่ต้องตัดสิน):**
- LiveObject/LiveMap = LWW ต่อ key → ถ้าสองคนแก้ field เดียวกัน (`x`/`rotation`/ข้อความ) คนที่ถึง server ทีหลังชนะ และ **อีกฝั่งหายเงียบ** → ต้องมี UX แจ้ง/ยืนยัน (ข้อกำหนด "ห้าม overwrite เงียบ")
- JSON value ถูก replace ทั้งก้อน → ต้องออกแบบ object เป็น Live structure (field ต่อ key) ไม่ใช่ JSON blob
- LiveList `move` ไม่ได้เก็บ "เจตนา" → สองคนย้ายพร้อมกันอาจได้ลำดับที่ไม่ต้องการ; ต้องพิจารณา zIndex/layer handling
- Undo ของ Liveblocks replay inverse โดยไม่ rebase → undo อาจทับค่าที่คนอื่นแก้ภายหลัง → ต้องกำหนดกติกา (เช่น เตือน, no-op ถ้า target เปลี่ยน, หรือจำกัด undo เฉพาะ object ที่ยังเป็นของเรา)
- Undo stack อยู่ใน memory จนออกจากหน้า → ต้องกำหนดว่าหลัง reload/ออกจากห้องไม่มี undo (น่าจะยอมรับได้) และ redo stack ถูกล้างเมื่อมี action ใหม่

---

## 5. ค่าใช้จ่ายประมาณการที่ scale ของ Our Roots (ไม่ใช่ข้อเสนอราคา — ต้อง re-check)

สมมติฐาน: ครอบครัวละ ~300 สมาชิก, pilot 1–5 ครอบครัว, ผู้ใช้ active < 500 MAU, บอร์ดละ 200 objects, ผู้แก้พร้อมกัน 2–5 คน/บอร์ด, ใช้งาน collaborative เป็นช่วง ๆ (ไม่ใช่ทั้งวัน)

| ตัวเลือก | Pilot / ต้นทุนเริ่มต้น | ต้นทุนเมื่อโตขึ้น | หมายเหตุ |
|---|---|---|---|
| Liveblocks | Free (ถ้า < 3,000 collab min/เดือน และยอม branding) | **$30/เดือน** (Pro: 15,000 collab min จาก credits, เอา branding ออก, 1,000 active rooms) | ถ้าเกิน 10 connections/room ต้อง Team ($600/เดือน) — สำหรับครอบครัวไม่น่าถึง |
| Ably | Free (≤500 MAU, 500 concurrent connections) | **$29/เดือน** (Pro 1K MAUs, ตามที่แสดงบนหน้า pricing) | MAU นับทุก Viewer ที่เชื่อมต่อ; หลายครอบครัวรวมกันอาจเกิน 500 เร็ว |
| Cloudflare DO | Free (100k req/วัน, 13k GB-s/วัน, 100k row writes/วัน, 5 GB) | **$5/เดือน** (Workers Paid ขั้นต่ำ) + ตาม usage | ค่าแรงพัฒนา/ดูแลสูงกว่าที่เห็นในบิล; ต้องมี Redis? ไม่จำเป็นถ้าใช้ DO เดียวต่อห้อง |
| Supabase Realtime | Free (200 conn, 2M msg/เดือน) แต่ต้องมี Supabase project แยก + ความเสี่ยง pause | **$25/เดือน** (Pro) | ยังต้องเขียน merge/undo เอง + auth ซ้อน |
| Yjs + Hocuspocus บน Vercel | Vercel Pro + Redis + เวลาDev | ตามจริง + ops | ไม่แนะนำบน Vercel Functions (max duration); ควรย้ายไป Workers/DO/กล่องแยก |

> หมายเหตุ: ตัวเลข duration ของ DO: DO ที่ active ตลอด 24 ชม. 1 ตัว = 86,400 s × 128 MB / 1 GB = 10,800 GB-s/วัน (ต่ำกว่า 13,000 GB-s/วันของ Free) แต่เมื่อรวม request/row writes และหลายห้องพร้อมกันอาจเกิน — ประมาณการจริงต้องวัดตอน implement

---

## 6. ความเสี่ยงและข้อควรระวัง

1. **ราคา/โควตา/ฟีเจอร์เปลี่ยนได้** — snapshot นี้ตรวจ 2026-12-18; ก่อน implement ต้องตรวจ pricing/limits ซ้ำทุกเจ้า (โดยเฉพาะ Liveblocks Pro/Ably Pro annual billing, DO SQLite storage billing, Supabase free pause)
2. **Liveblocks Free/Pro จำกัด 10 concurrent connections ต่อ room** — ถ้าต้องการให้ Viewer หลายคนดูบอร์ดเดียวกันพร้อมกันเกิน 10 ต้องอัปเกรด Team (ราคาโดดจาก $30 → $600/เดือน) → ต้องประเมินว่ามีกรณีนี้จริงหรือไม่ (เช่น งานรวมญาติ)
3. **Liveblocks watermark บน Free** — ต้องตัดสินใจยอมรับช่วง pilot หรือจ่าย Pro
4. **Undo semantics ของ Liveblocks ไม่ rebase** — อาจทับงานคนอื่น; ต้องออกแบบ UX/กติกาใน ticket 14
5. **Offline queue ของ Liveblocks** — ขัดกับข้อกำหนด "ไม่มี offline editing" ถ้าไม่ปิด editing ตอน offline
6. **Data residency/PDPA** — Liveblocks ใช้ Cloudflare edge + AWS default `us-east-1`; Ably global; Cloudflare DO เลือก jurisdiction ได้; ข้อมูลครอบครัวเป็นข้อมูลส่วนบุคคลตาม PDPA → ต้องประเมิน cross-border/DPA ก่อนใช้จริง (ไม่ใช่คำแนะนำทางกฎหมาย)
7. **Lock-in** — Liveblocks สูงสุด; ลดความเสี่ยงโดยให้ **Neon เป็น source of truth** ของบอร์ด (snapshot/version) และใช้ realtime provider เป็น working layer ที่ sync กลับได้; เก็บ schema บอร์ดแบบ neutral (objectId + fields) ไม่ผูกกับ SDK type ใน DB
8. **Vercel WebSockets ยังใหม่และมีข้อจำกัด** — ถ้าเลือก self-host ต้องยอมรับ connection ถูกตัดที่ 300s/800s และออกแบบ reconnect/Redis เพิ่ม
9. **Supabase Free pause** — โปรเจกต์ Free pause หลังไม่มีการใช้งาน DB 1 สัปดาห์; realtime-only project อาจโดน pause (must re-check ว่า realtime connection นับ activity หรือไม่)
10. **PartyKit hosted ปิดแล้ว** — ห้ามออกแบบอิง `*.partykit.dev` หรือ `partykit deploy`; ใช้ PartyServer/partysocket/y-partyserver บนบัญชี Cloudflare เราเองเท่านั้น

---

## 7. สิ่งที่ต้องตัดสินใจใน ticket 14 (semantics) และสิ่งที่ต้อง re-check ตอน implement

**ticket 14 ต้องตัดสิน:**
- สถาปัตยกรรม state: ใช้ managed CRDT/room (Liveblocks Storage/Yjs) เป็น working state vs server-authoritative command log ที่ persist ลง Neon ทุกคำสั่ง; จุด sync กับ Neon (debounce, room empty, webhook) และ revision/snapshot สำหรับโหลดบอร์ดครั้งแรก/recovery
- Merge ต่อ field/object: field ใด LWW, field ใดต้องรวม/ตรวจ version, กติกาเมื่อแก้ object เดียวกันคนละ field, สร้าง object พร้อมกัน (idempotency), ลบ vs แก้, และการแจ้งผู้ใช้เมื่อค่าถูก overwrite (ห้ามเงียบ)
- Undo/redo: ขอบเขต (เฉพาะ command ของตน), อายุ (ในหน้าเท่านั้น?), กรณี target ถูกแก้/ลบโดยคนอื่น, redo stack, การรวม drag เป็น 1 ขั้น
- Presence/awareness: ใครเห็นใคร, cursor/selection, สี/ชื่อ, การแสดง Viewer, การ throttle, ไม่ค้างหลังออก
- สิทธิ์: การออก token/permission, Viewer read-only, การเปลี่ยน role/ถอดสมาชิกระหว่างเปิดบอร์ด (ต้อง revoke/อัปเดต permission และบังคับ reconnect), token TTL
- Network/offline: สถานะ offline/reconnecting/saving/saved/error, บล็อกการแก้เมื่อ offline, reconnect/resync (ดึง state ล่าสุด + replay/patch), idempotency/ordering
- การเลือกผู้ให้บริการจริง (ดู recommendation) + ADR + test scenarios (multi-client, latency, reconnect, version ชน, undo ขณะคนอื่นแก้)

**must re-check at implementation (ไม่สามารถยืนยันจาก official source ณ 2026-12-18):**
- ราคา/โควตาปัจจุบันของทุกเจ้า (รวมค่าเงิน/ภาษี/annual vs monthly ของ Ably Pro)
- Cloudflare DO: อัตรา SQLite storage billing ปัจจุบันหลัง ม.ค. 2026; SLA ของ self-serve Workers Paid; latency จริงจากไทยไป `apac-se`
- Liveblocks: SLA/uptime จริงตามสัญญา (ไม่ใช่ FAQ), พฤติกรรม offline queue และวิธีปิดให้สอดคล้อง "ไม่มี offline editing", ราคา Team ถ้าต้องเกิน 10 connections/room
- Supabase: realtime traffic นับเป็น activity กัน project pause หรือไม่, การใช้ custom JWT/third-party auth กับ RLS ของ Realtime, region latency
- Ably: ราคา Pro แบบ monthly, LiveObjects quota/retention ใน Free จริง, ผลของ Fair Usage Policy ต่อรูปแบบการใช้งานของเรา
- Hocuspocus บน Vercel: ความเสถียรของ WebSocket + `upgradeWebSocket` กับ Next.js version ปัจจุบัน และค่าใช้จ่ายจริงของ provisioned memory
- PDPA/DPA: ข้อตกลงการประมวลผลข้อมูลและที่ตั้งข้อมูลของผู้ให้บริการที่เลือก

---

## 8. แหล่งอ้างอิง (official เท่านั้น; เข้าถึง 2026-12-18)

**Liveblocks**
- Pricing: https://liveblocks.io/pricing
- Authentication (ID token / permissions): https://liveblocks.io/docs/authentication
- Data storage (ที่เก็บข้อมูล, region, deletion): https://liveblocks.io/docs/platform/data-storage
- Storage + per-user undo/redo: https://liveblocks.io/docs/products/sync/storage
- Conflict resolution: https://liveblocks.io/docs/guides/how-conflict-resolution-works-in-liveblocks-sync
- Yjs integration: https://liveblocks.io/docs/products/sync/text-editing/yjs
- WebSocket infrastructure: https://liveblocks.io/docs/platform/websocket-infrastructure
- Technical limits: https://liveblocks.io/docs/platform/technical-limits
- License (llms.txt): https://liveblocks.io/llms.txt ; repo: https://github.com/liveblocks/liveblocks

**Ably**
- Pricing: https://ably.com/pricing
- Limits: https://ably.com/docs/platform/pricing/limits
- Free package / degradation: https://ably.com/docs/platform/pricing/free
- Authentication: https://ably.com/docs/auth
- Spaces: https://ably.com/docs/spaces
- LiveObjects overview: https://ably.com/docs/liveobjects
- LiveObjects objects (LWW/timeserial): https://ably.com/docs/liveobjects/concepts/objects
- LiveObjects storage/retention: https://ably.com/docs/liveobjects/storage
- License: https://github.com/ably/ably-js

**Cloudflare Durable Objects / PartyKit / PartyServer**
- DO Pricing: https://developers.cloudflare.com/durable-objects/platform/pricing/
- DO Limits: https://developers.cloudflare.com/durable-objects/platform/limits/
- DO Data location (location hints / jurisdiction): https://developers.cloudflare.com/durable-objects/reference/data-location/
- DO WebSockets & Hibernation API: https://developers.cloudflare.com/durable-objects/best-practices/websockets/
- DO Lifecycle: https://developers.cloudflare.com/durable-objects/concepts/durable-object-lifecycle/
- Workers SLA (Enterprise Subscription SLA): https://www.cloudflare.com/workers-service-level-agreement
- PartyKit shutdown announcement: https://blog.partykit.io/posts/hosted-platform-shutdown/
- PartyKit migration to PartyServer: https://docs.partykit.io/guides/migrate-to-partyserver/
- PartyKit repo (ISC): https://github.com/cloudflare/partykit

**Supabase Realtime**
- Pricing: https://supabase.com/pricing
- Realtime overview: https://supabase.com/docs/guides/realtime
- Realtime limits: https://supabase.com/docs/guides/realtime/limits
- Realtime Authorization: https://supabase.com/docs/guides/realtime/authorization
- Broadcast (replay/persist): https://supabase.com/docs/guides/realtime/broadcast
- Realtime repo (Apache-2.0): https://github.com/supabase/realtime

**Yjs / Hocuspocus / Vercel**
- Y.UndoManager: https://docs.yjs.dev/api/undo-manager
- Yjs license (MIT): https://github.com/yjs/yjs/blob/main/LICENSE
- Hocuspocus introduction: https://tiptap.dev/docs/hocuspocus/introduction
- Hocuspocus Redis extension (scaling): https://tiptap.dev/docs/hocuspocus/server/extensions/redis
- Hocuspocus repo (MIT): https://github.com/ueberdosis/hocuspocus
- Vercel Functions Limits (duration 300s/800s/1800s): https://vercel.com/docs/functions/limitations
- Vercel WebSockets (available on all plans; connection closes at max duration; per-instance): https://vercel.com/docs/functions/websockets
