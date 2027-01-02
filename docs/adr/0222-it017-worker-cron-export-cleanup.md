# ADR-0222 — IT-017 increment 6: Worker cron scheduled export artifact cleanup

วันที่: 2027-01-02
สถานะ: implemented + verified + committed 2027-01-02 (code `34d7660`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0216](0216-it017-export-cleanup-retention-increment-3.md), [ADR-0146](0146-it014c-worker-cron-outbox-status-profile-avatars-password-change.md), [ADR-0214](0214-it017-user-export-backend-increment-1.md), [work-plan.md](../work-plan.md)

## บริบท / ขอบเขต

- IT-017 increment 3 (ADR-0216) ทำ internal cleanup hook `POST /api/internal/exports/cleanup` (Bearer `EXPORT_CLEANUP_SECRET`, ลบ R2 artifact ของ export job `expired`/`failed`, clear refs + audit `export_cleanup`, idempotent) แล้ว แต่ยังไม่มี scheduler/cron เรียก hook — ไฟล์จะค้างจนกว่ามีคนเรียก
- IT-014C increment 6 (ADR-0146) มี Worker cron `scheduled` เรียก `POST /api/internal/realtime/outbox/flush` ผ่าน `ROOM_APP_URL` + `ROOM_INTERNAL_SECRET` (`runScheduledOutboxFlush`)
- รอบนี้เป็น **IT-017 increment 6**: ต่อ Worker `scheduled` เดียวกันให้เรียก export cleanup hook ด้วย Bearer `EXPORT_CLEANUP_SECRET` (optional บน Worker) — ไม่สร้าง scheduler/บริการใหม่ ไม่เพิ่ม dependency/schema/migration/Next code/UI
- **ไม่อยู่ในรอบนี้:** deploy Worker dev/production + ตั้ง secrets จริง (`ROOM_APP_URL`/`ROOM_INTERNAL_SECRET`/`EXPORT_CLEANUP_SECRET`) + ตรวจ cron production จริง (Ops/IT-019), export tree PDF UI, deletion ledger hooks, storage accounting Ops20, production migration

## การตัดสินใจ / Implementation

1. **Env (`BoardRoomWorkerEnv`):** เพิ่ม optional `EXPORT_CLEANUP_SECRET?: string` (ระบุว่าเป็น Worker secret สำหรับ cron); `ROOM_APP_URL` เดิมใช้ร่วมกันทั้งสอง hook — ถ้าไม่มี `ROOM_APP_URL` หรือ secret ที่เกี่ยวข้อง → helper นั้น no-op `{ attempted:false, ok:false, status:0 }` ไม่ยิง fetch
2. **Shared helper (`workers/board-room/src/board-room-worker.ts`):**
   - `callScheduledInternalEndpoint(env, path, bearerSecret, fetchFn)`: ตรวจ `ROOM_APP_URL` + secret (trim) → `POST ${appUrl}/api/internal/exports/cleanup` หรือ path ที่ระบุ พร้อม `accept: application/json` + `authorization: Bearer <secret>`; สำเร็จ/ไม่สำเร็จคืน `{attempted:true, ok, status}`; fetch throw → `{attempted:true, ok:false, status:0}`; ไม่ log secret/body/response body
   - `runScheduledOutboxFlush(env, fetchFn = fetch)` refactor ให้เรียก helper path `/api/internal/realtime/outbox/flush` + `ROOM_INTERNAL_SECRET` (พฤติกรรมเดิม)
   - `runScheduledExportCleanup(env, fetchFn = fetch)` เรียก helper path `/api/internal/exports/cleanup` + `EXPORT_CLEANUP_SECRET`
3. **`boardRoomWorker.scheduled`:** `ctx.waitUntil(Promise.all([runScheduledOutboxFlush(env).then(log if attempted), runScheduledExportCleanup(env).then(log if attempted)]))` — ทั้งสองทำงานแยกกัน (ตัวหนึ่งพังไม่ block อีกตัว); log เฉพาะ attempted result ผ่าน `console.info("[board-room] scheduled ...", result)` ไม่มี secret; cron เดิม (dev `*/5 * * * *` ตาม ADR-0146) ใช้ร่วมกัน
4. **`.env.example`:** ปรับ comment `EXPORT_CLEANUP_SECRET` ว่าใช้ทั้ง Next internal hook และ Worker cron secret
5. **Tests (`board-room-worker.test.ts` +2):**
   - `runScheduledExportCleanup`: ยิง `POST https://app.example/api/internal/exports/cleanup` + `Authorization: Bearer <cleanup secret>`; missing `EXPORT_CLEANUP_SECRET`/`ROOM_APP_URL` → attempted false (ไม่ fetch); fetch throw → attempted true ok false status 0
   - `boardRoomWorker.scheduled`: stub global fetch → เรียกทั้ง `/api/internal/realtime/outbox/flush` (Bearer internal secret) และ `/api/internal/exports/cleanup` (Bearer cleanup secret) และ log 2 ครั้ง

## หลักฐาน

- Checks: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test` **759 passed / 75 skipped** (+2 worker tests; worker file 12 passed), `pnpm build` ผ่าน
- End-to-end smoke `smoke-export-cleanup-scheduler.mjs` **PASS run1** (production build `next start` + dev DB `foundation_dev` + real R2 + `EXPORT_CLEANUP_SECRET` env; transpile actual `board-room-worker.ts` ด้วย TypeScript compiler แล้ว import `runScheduledExportCleanup` เรียก local Next app ด้วย fetch จริง):
  - temp user clone credential hash + login API → create user export ผ่าน API → 202 ready artifact จริง (`fileSize > 0`); SQL ตั้ง `status=expired`, `expiresAt` อดีต
  - `runScheduledExportCleanup({ ROOM_APP_URL: http://localhost:3000, EXPORT_CLEANUP_SECRET })` → `{attempted:true, ok:true, status:200}`; DB `artifactKey=null`, `artifactBytes=null`, status expired; audit `export_cleanup` targetId = 1
  - เรียกซ้ำ → 200 + audit ยัง 1 (idempotent)
  - secret ผิด → `{attempted:true, ok:false, status:401}`
  - ไม่มี secret หรือไม่มี `ROOM_APP_URL` (พร้อม counting fetch) → `{attempted:false, ok:false, status:0}` และ fetch ถูกเรียก 0 ครั้ง
  - server log: `api.request` route `/api/internal/exports/cleanup` 3 รายการ statuses `[200,200,401]`; raw log ไม่มี cleanup secret/wrong secret; cleanup users 0/rateLimit 0

## ข้อจำกัด / ต่อไป

- **ยังไม่ได้ deploy Worker dev/production** — ต้องตั้ง Worker secrets `ROOM_APP_URL`, `ROOM_INTERNAL_SECRET`, `EXPORT_CLEANUP_SECRET` (และ app env `EXPORT_CLEANUP_SECRET`) แล้ว deploy Worker ใหม่; cron เดิม (*/5 บน dev) จะเรียกทั้งสอง endpoint; ยังไม่ได้ยืนยัน cron production จริง/logs
- Worker เรียก cleanup และ outbox flush พร้อมกัน (`Promise.all`); ไม่มี retry/timeout เฉพาะใน helper (fetch ล้มเหลว = attempted ok false; cron รอบถัดไปลองใหม่) — cleanup idempotent; ถ้า endpoint ช้า/ค้างจะขึ้นกับ Worker runtime fetch timeout
- ไม่มี rate limit สำหรับ internal cleanup hook (exempted จาก generic mutation bucket ตาม ADR-0216); endpoint ตอบ 503 ถ้า app ไม่ตั้ง secret; Worker log ไม่มี response body/counts (`{scanned,cleaned,failed}`) — ดูได้จาก app access log/audit
- ถ้า `ROOM_APP_URL` ไม่ตั้ง: ทั้งสอง hook no-op; ถ้า `EXPORT_CLEANUP_SECRET` ไม่ตั้งบน Worker: outbox flush ยังทำงาน แต่ cleanup ข้าม (attempted false)
- ยังไม่ทำ: tree PDF UI, family export list API/pagination, deletion ledger hooks, export artifact storage accounting Ops20, DB export_job retention/purge, production migration/deploy
