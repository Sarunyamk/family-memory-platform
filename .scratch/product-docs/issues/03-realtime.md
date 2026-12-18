# 03 — ตรวจสอบผู้ให้บริการ realtime multiplayer สำหรับบอร์ด

Type: research
Status: open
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

<!-- เติมเมื่อ resolved -->
