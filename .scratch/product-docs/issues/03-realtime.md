# 03 — ตรวจสอบผู้ให้บริการ realtime multiplayer สำหรับบอร์ด

Type: research
Status: resolved
Blocked by: none
Created: 2026-12-17

## Question

เปรียบเทียบผู้ให้บริการ/สถาปัตยกรรม realtime สำหรับ Memory Boards ที่ต้องรองรับ online multiplayer: Owner/Editor แก้บอร์ดเดียวกันพร้อมกัน, presence, cursor/selection, merge/conflict ระดับ object, undo/redo แยกผู้ใช้, Viewer ดูสดแบบอ่านอย่างเดียว, reconnect, ไม่มี offline editing — บน Next.js/Vercel serverless + Neon Postgres

อย่างน้อยให้ประเมิน:
- Liveblocks
- Ably
- Cloudflare Durable Objects (รวมถึงสถานะ PartyKit/PartySocket ถ้ายังมี)
- Supabase Realtime (ในฐานะบริการแยกจาก Neon)
- ทางเลือก self-host เช่น Yjs + Hocuspocus/PartySocket บนโครงสร้างที่ deploy กับ Vercel ได้หรือไม่

สำหรับแต่ละตัว: free tier/โควตา/ราคา, จำนวน rooms/connections/messages, auth/authorization, persistence/history, storage ของ state, latency/region, SLA/uptime, license, operational burden, ข้อจำกัดกับ Vercel serverless, ความยากในการทำ per-object merge + per-user undo/redo, และความเสี่ยง lock-in

== โหมด: AFK ==
ทำโดย subagent เท่านั้น: ตรวจ official docs/pricing ปัจจุบัน บันทึกผลที่ `.scratch/product-docs/research/03-realtime.md` แล้วเติม `## Answer` + ตั้ง `Status: resolved` โดยไม่แตะ `map.md` หรือ ticket อื่น

## Answer

รายละเอียดเต็มอยู่ที่ [`../research/03-realtime.md`](../research/03-realtime.md) (ตรวจ official docs/pricing เมื่อ **2026-12-18** — ราคา/โควตา/ฟีเจอร์ต้อง re-check ตอน implement)

- **ผู้สมัครหลัก: Liveblocks (Sync Storage + Presence + Yjs ถ้าต้องการ)** — ตรง requirement ที่สุดโดยไม่ต้องสร้าง realtime server เอง: conflict-free data types ระดับ key (`LiveObject`/`LiveMap`/`LiveList`/`LiveText`), presence/cursor, **per-user undo/redo ในตัว** (`useUndo`/`useRedo`), version history, auth ด้วย ID token จาก Next.js route handler ได้ตรง ๆ
- **Liveblocks ราคา/โควตา:** Free $0 (3,000 collab minutes/เดือน, **10 simultaneous connections/room**, 500 active rooms, storage/room 10 MB, history 24 ชม., ต้องมี branding); Pro **$30/เดือน** ($25 แบบรายปี, 10 connections/room, 1,000 active rooms, history 30 วัน); Team เริ่ม $600/เดือน (50 connections/room) — เหมาะกับ pilot แต่เพดาน 10 connections/room ต้องจับตา
- **ทางเลือกอันดับสอง: Cloudflare Durable Objects + PartyServer (หรือ y-partyserver + Yjs)** — ถูกที่สุด (Workers Paid ขั้นต่ำ **$5/เดือน**; Free tier เฉพาะ DO แบบ SQLite) และ state อยู่ในบัญชี Cloudflare ของเราเอง (มี R2 อยู่แล้ว) แต่ต้องเขียน merge/auth/persistence/sync ลง Neon เอง (หรือใช้ Yjs CRDT + `Y.UndoManager`) — **hosted PartyKit ปิดบริการแล้ว (23 ต.ค. 2026)** เหลือ PartyServer/partysocket/y-partyserver (ISC) ใน repo `cloudflare/partykit`
- **Ably** — infra แข็งแรง (12 regions, 750+ PoPs, SLA 99.999% ตั้งแต่ Business, Pro $29/เดือนแบบ billed annually, Free 500 MAU) มี LiveObjects (LiveMap LWW ต่อ key) + Spaces (cursor/locking) แต่ **ไม่มี per-user undo/redo ในตัว** และคิดราคาตาม MAU → เหมาะถ้าต้องการ infra ระดับสูง/หลาย transport แต่ต้องสร้าง undo stack เอง
- **Supabase Realtime** — เป็น messaging (Broadcast/Presence/Postgres Changes) เท่านั้น ไม่มี conflict resolution/persistence/undo; authorization ผูกกับ RLS + Supabase Auth JWT → ต้องมี Supabase project + auth ซ้อนกับ Neon → **ไม่แนะนำเป็นผู้สมัครหลัก**
- **Self-host Yjs + Hocuspocus บน Vercel** — Vercel Functions รองรับ WebSockets แล้ว (docs อัปเดต 2026-12-16) แต่ connection ถูกตัดที่ max duration (Hobby 300s / Pro 800s / 1800s beta), ผูกกับ instance เดียว, ต้องมี Redis pub/sub + DB เอง → **ทำได้เชิงเทคนิค แต่ไม่แนะนำบน Vercel**; ถ้าใช้ Yjs ควร deploy บน Cloudflare Workers/DO
- **Vercel fit:** Liveblocks, Ably, DO/PartyServer ใช้ pattern เดียวกันคือ client ต่อ WebSocket ตรงไปผู้ให้บริการ แล้วให้ Next.js route handler ออก token/ID token — เข้ากับ Vercel serverless + Neon ได้ดี
- **Operational burden / lock-in:** Liveblocks ต่ำสุดแต่ lock-in สูง (data model ผูก SDK; มี Yjs mode เป็นทางออก); DO กลาง–สูงแต่ lock-in ต่ำ–กลาง; Ably กลาง–ต่ำ lock-in กลาง; Yjs/Hocuspocus lock-in ต่ำสุดแต่ ops สูงสุด; **SLA:** Free/Pro ของ Liveblocks/Ably/Cloudflare/Supabase ไม่มี uptime SLA (Ably มี SLO, Cloudflare SLA เฉพาะ Enterprise)
- **สิ่งที่ต้องตัดสินใจต่อใน ticket 14:** server-authoritative command vs CRDT; กติกา merge ต่อ field/object และ UX แจ้งเมื่อถูก overwrite (ห้าม overwrite เงียบ); delete vs edit; ขอบเขต/อายุ undo stack (Liveblocks เก็บใน memory จนออกจากหน้า และ replay inverse ไม่ rebase); **ห้าม offline editing** (Liveblocks queue change ตอน offline โดย default ต้องปิด editing เอง); การ persist/snapshot ลง Neon และ revision model; การถอดสิทธิ์ระหว่างเปิดบอร์ด
- **ต้อง re-check ตอน implement:** ราคา/โควตาทุกเจ้า, อัตรา SQLite storage billing ของ Cloudflare DO, ราคา Pro ของ Ably (แสดงแบบ billed annually), SLA ของ Cloudflare Workers/DO, และรายละเอียด API/limit ของ Liveblocks ณ เวลานั้น
