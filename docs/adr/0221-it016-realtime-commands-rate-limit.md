# ADR-0221 — IT-016 increment 18: Realtime commands rate-limit bucket

วันที่: 2027-01-02
สถานะ: implemented + verified + committed 2027-01-02 (code `443b9fa`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0156](0156-it016-mutation-and-media-access-rate-limits.md), [ADR-0141](0141-it014c-realtime-client-sync-presence-and-revoke.md), [ADR-0142](0142-it014c-realtime-presence-cursor-session-revoke-and-capacity-proof.md), [board-realtime-contract-draft.md](../board-realtime-contract-draft.md), [work-plan.md](../work-plan.md) IT-016

## บริบท / ขอบเขต

- ADR-0156 (IT-016 increment 5) ระบุ bucket ที่ยังไม่ทำรวม **realtime commands 30/วินาที/connection (burst 60)**; Worker/DO มีเพียง presence fixed-window **10/วินาที/connection** (ADR-0141) — ข้อความอื่น (`ping`/`auth`/malformed/unknown/oversized) ไม่มี rate limit ต่อ connection นอกเหนือจาก transport limits
- รอบนี้เป็น **IT-016 increment 18**: เพิ่ม per-connection token bucket **30 ข้อความ/วินาที burst 60** ใน Worker Durable Object (`BoardRoom.webSocketMessage`) ครอบทุก inbound WS message หลังมี socket attachment (รวม ping/auth/presence/malformed/unknown/oversized); เก็บ token ใน socket attachment; เกิน → ส่ง `{type:"error", code:"RATE_LIMITED"}` และทิ้งข้อความนั้นโดยไม่ปิด connection
- presence 10/วินาที ยังเป็น sub-limit ที่เข้มกว่าต่อจาก general bucket — legitimate drag/cursor 10/sec/connection ไม่ชน 30/sec; burst 60 รองรับ reconnect/initial burst
- **ไม่มี schema/migration/dependency/Next API/UI change**; เปลี่ยน Worker + app domain constants mirror + tests เท่านั้น
- **ไม่อยู่ในรอบนี้:** capsule/OD reads (Phase 7 deferred), reauth endpoint/recovery flow specifics, style unsafe-inline, log sink/retention/alerting (Ops/IT-019), production HTTPS, deploy Worker dev/production/free-tier proof, realtime browser/capacity smoke

## การตัดสินใจ / Implementation

1. **Constants mirror:** `BOARD_ROOM_COMMAND_RATE_LIMIT_PER_SECOND = 30`, `BOARD_ROOM_COMMAND_RATE_LIMIT_BURST = 60` เพิ่มทั้ง `workers/board-room/src/board-room-worker.ts` และ `src/domain/constants/board-realtime.ts`; worker tests ตรวจค่าเท่ากับ app constants (provisional D5e)
2. **Token bucket helper (`board-room-worker.ts`):**
   - `resolveCommandRateBucket(attachment, nowMs)`: อ่าน `commandTokens`/`commandTokensUpdatedAt` จาก attachment; ถ้าไม่มี (legacy attachment ก่อน deploy) เริ่มที่ burst เต็ม 60 และ `updatedAt = nowMs`
   - `consumeCommandRateToken(bucket, nowMs)`: refill `min(60, tokens + elapsedMs * 30 / 1000)`; ถ้า `< 1` → `{allowed:false, bucket}` (ไม่แก้ bucket/ไม่เขียน attachment); ถ้าผ่าน → `{allowed:true, bucket:{tokens: refilled - 1, updatedAt: nowMs}}`
3. **Socket attachment:** `SocketAttachment` เพิ่ม optional `commandTokens?: number` / `commandTokensUpdatedAt?: number`; `isSocketAttachment` รับ absent (legacy) หรือ finite `0..60` / finite updatedAt; ตอน upgrade ตั้ง `commandTokens=60`, `commandTokensUpdatedAt=connectedAt`
4. **`webSocketMessage` order:**
   - อ่าน attachment ก่อน (ไม่มี → `UNAUTHENTICATED`) → `consumeCommandRateToken`; ไม่ผ่าน → `RATE_LIMITED` return (ไม่ decode/parse; ไม่ปิด socket)
   - ผ่าน → เขียน `countedAttachment` (token ที่หักแล้ว) ทันที → ตรวจขนาด/JSON/ping/presence/auth ตามเดิม; presence/auth ใช้ `countedAttachment` เป็นฐานเพื่อไม่ให้เขียนทับ token
   - presence ยังเรียก `handlePresenceMessage` ที่ตรวจ 10/วินาที/connection เดิม (ถ้าโดน presence limit จะไม่ broadcast แต่ token general ถูกหักไปแล้ว)
   - `ping`/auth/malformed/unknown/oversized นับใน general bucket เช่นกัน (ping flood ถูกจำกัด)
5. **Tests (`workers/board-room/src/board-room-worker.test.ts`):**
   - alignment: constants 30/60 ตรง app mirror
   - pure helper: refill 30/วินาที, burst cap 60, fractional token boundary (1033ms reject / 1034ms allow), legacy attachment fallback
   - `BoardRoom` fake DO context + fake socket: 60 pings ผ่าน (60 pong, token เหลือ 0), ตัวที่ 61 ได้ `RATE_LIMITED` โดยไม่มี pong เพิ่ม, ผ่านไป 1 วินาที → 30 pings ผ่านแล้วตัวที่ 31 ถูก `RATE_LIMITED`

## หลักฐาน

- Targeted worker test: `board-room-worker.test.ts` **10 passed** (+2 จาก 8)
- Checks: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test` **757 passed / 75 skipped** (+2), `pnpm build` ผ่าน
- ยังไม่ได้ deploy Worker dev/production (ไม่มี wrangler ในเครื่อง/ไม่ deploy โดยไม่อนุมัติ) — Worker ถูกทดสอบผ่าน fake DO context (`BoardRoom.webSocketMessage`) + pure helper; **ยังไม่รัน** realtime browser/capacity smoke, DO Hibernation persistence ของ attachment token fields, production/free-tier proof

## ข้อจำกัด / ต่อไป

- Bucket นับทุก inbound WS message หลังมี attachment (ping/auth/presence/malformed/oversized) — ไม่ใช่เฉพาะ presence; presence 10/sec ยังคุมแยก; rejected message ไม่เขียน attachment (ลด write amplification) แต่ server ยังตอบ error ต่อ rejected message; เกิน limit ไม่ปิด connection (client ทำต่อได้หลังรอ)
- Token bucket per connection เก็บใน socket attachment (อยู่รอด hibernation ตาม runtime) — legacy attachments ไม่มี fields จะเริ่มที่ burst เต็ม; ไม่มี distributed limit ข้าม connection/บัญชี (1 connection = 1 bucket ตาม contract)
- `resolveCommandRateBucket` clamp tokens 0..60; floating-point refill อาจมีเศษทศนิยม; ไม่มีการบันทึก metric/log ต่อ rate limit (Ops/IT-019)
- ยังไม่ทำ capsule/OD reads bucket (Phase 7), reauth/recovery flow specifics (reauth endpoint ยังไม่มี), style unsafe-inline, log sink/alerting Ops, production HTTPS/full suites; งาน IT-017 tree PDF/Ops, IT-018 action mapping/Ops ยังค้าง
