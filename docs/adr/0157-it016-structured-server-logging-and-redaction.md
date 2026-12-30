# ADR-0157 — IT-016 increment 6 Structured server logging + central redaction

วันที่: 2026-12-31
สถานะ: implemented + verified + committed 2026-12-31 (code `d56f735`); docs commit แยก topic
เกี่ยวข้อง: [ADR-0156](0156-it016-mutation-and-media-access-rate-limits.md), [ADR-0155](0155-it016-login-rate-limit-alignment.md), [ADR-0154](0154-it016-csrf-double-submit-and-cookie-policy.md), [ADR-0007](0007-privacy-consent-retention-export-deletion.md), [api-cross-cutting-contract.md](../api-cross-cutting-contract.md) §2.1, [work-plan.md](../work-plan.md) IT-016

## บริบท / ขอบเขต

- IT-016 increment 3 (ADR-0154) ตรวจ log/audit redaction เดิมแล้วพบว่า `redactAuditChangeSummary` ครอบ audit changeSummary และ `console.*` ใน Next server มีเฉพาะ id/reason/counts แต่ยังเป็น unstructured text และไม่มี central redaction/subscriber
- รอบนี้เป็น **IT-016 increment 6** เพิ่ม structured JSON server logger + central redaction ใน Next server และย้าย log ที่มีอยู่ทั้งหมดไปใช้ พร้อม log unknown API error ผ่าน logger แบบ redact:
  - `src/server/observability/server-logger.ts`: `logServerInfo/Warn/Error(event, context?)`, `buildServerLogEntry`, `redactLogContext` — single-line JSON ที่มี `timestamp` ISO, `level`, `event` + safe context
  - Redaction: ตัด key ที่เป็นความลับ/PII ตามชื่อ recursive (`passphrase|password|secret|token|hash|recoverycode|activationcode|signedurl|downloadtoken|cookie|sessionid|authorization|bearer|credential|csrf|signature|apikey`), `Bearer ...` → `[REDACTED]`, URL `https?://...?...` → query ถูกแทน `?[REDACTED]`, string >500 ตัวอักษรตัด, `Error` เก็บเฉพาะ `name`/`code` (ไม่เก็บ message/stack), `Date` → ISO, `BigInt` → string, circular → `[CIRCULAR]`, depth >6 → `[TRUNCATED]`, undefined ไม่ส่ง
  - ย้าย `console.*` 13 จุดใน 4 ไฟล์ (`board-edit-session.ts`, `board-room-outbox.ts`, `notify-board-room-event.ts`, `revoke-board-room-access.ts`) เป็น event names `realtime.*` ผ่าน logger; `runApiRoute` log unknown error เป็น `api.unhandled_error` (`requestId`, `errorType` เท่านั้น) แล้วตอบ 500 generic เดิม; `ApiError` 4xx/5xx ที่รู้จักไม่ log
  - Coverage test `src/server/observability/server-logging-coverage.test.ts` สแกน `src/server/**/*.ts` (non-test) ห้ามมี `console.` ยกเว้น `server-logger.ts` และยืนยัน `run-api-route.ts` ใช้ `logServerError("api.unhandled_error")`
- **ไม่อยู่ในรอบนี้ / ค้างต่อ:**
  - Access log middleware ต่อ request (`requestId`, `actorId`, `route`, `method`, `outcome`, `latency`) ทุก route (ยังไม่มี; ผูก Ops/IT-019)
  - Log sink/retention/alerting/log drain บน Vercel, metrics exporter (Ops/IT-019)
  - Structured logger สำหรับ Cloudflare Worker (`workers/board-room/src/board-room-worker.ts` ยังมี `console.info("[board-room] scheduled outbox flush", result)` แยก bundle)
  - CSP report-only/external image host allowlist, `style-src` unsafe-inline, production HTTPS verification, full security/e2e/integration suites
  - Rate-limit buckets อื่น: upload initiate/complete concurrency, export create, realtime commands, capsule/OD reads, reauth/recovery flows

## การตัดสินใจ / Implementation

### 1. Logger + redaction (`src/server/observability/server-logger.ts` + test)

- `redactLogContext(context)` recursive sanitize; คง boolean/number/null/string ที่ปลอดภัย; object/array ตรวจ circular; forbidden keys ถูก omit; Error ยุบเป็น `{name, code?}`; fixed fields ถูกวางทับ context เสมอใน `buildServerLogEntry` (`{...safeContext, timestamp, level, event}`) เพื่อกัน context spoof `level`/`event`/`timestamp`
- `logServerInfo` → `console.info(entry)`, `logServerWarn` → `console.warn`, `logServerError` → `console.error` (single-line JSON string)
- Tests 4 เคส: recursive key redaction + safe metadata, string/URL/Bearer/Error/circular/long/deep sanitize, fixed fields cannot be overridden, info/warn/error ใช้ console channel ตรงกัน

### 2. API error boundary (`src/server/http/run-api-route.ts` + test)

- catch `ApiError` → error envelope เหมือนเดิม (ไม่ log)
- catch unknown → `logServerError("api.unhandled_error", { requestId, errorType: error instanceof Error ? error.name : typeof error })` แล้ว `internalErrorResponse(requestId)` (generic 500; ไม่มี message/stack/body)
- Tests 2 เคส: ApiError mapped ไม่ log; unknown error → 500 generic + console.error JSON มี `event: "api.unhandled_error"`, `requestId`, `errorType` และไม่มีข้อความ error/secret ใน output

### 3. Migrate existing logs (13 calls ใน 4 ไฟล์)

- `src/server/boards/board-edit-session.ts`: `realtime.edit_session_release_failed`, `realtime.edit_session_cancel_all_failed` (boardId/objectId/reason)
- `src/server/realtime/board-room-outbox.ts`: `realtime.outbox_enqueue_failed`, `realtime.outbox_claim_failed`, `realtime.outbox_stale_cleanup_failed`, `realtime.outbox_maintenance_flush` (info; boardsChecked/published/failedBoards/pendingRows/discardedStale)
- `src/server/realtime/notify-board-room-event.ts`: `realtime.room_event_enqueue_failed`, `realtime.room_event_publish_deferred`
- `src/server/realtime/revoke-board-room-access.ts`: `realtime.room_revoke_failed`, `realtime.room_revoke_unavailable`, `realtime.family_room_revoke_failed`, `realtime.session_room_revoke_failed`, `realtime.user_room_revoke_failed`
- ผลลัพธ์: context เดิมมีเฉพาะ id/reason/aggregate counts (ไม่เคยมี token/password/URL); logger เพิ่ม central safety net ให้ log ใหม่ในอนาคต

### 4. Coverage

- `src/server/observability/server-logging-coverage.test.ts`: ห้าม `console.` ใน `src/server/**/*.ts` (non-test) ยกเว้น logger; ตรวจ `run-api-route.ts` มี `logServerError` + `api.unhandled_error`
- Worker (`workers/**`) อยู่นอก scope ของ Next server logger (bundle/runtime แยก)

## หลักฐาน

- Unit: **520 passed / 50 skipped** (165 passed / 14 skipped files; +8 tests: server-logger 4, run-api-route 2, logging coverage 2) — `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test`, `pnpm build` ผ่าน; ไม่มี dependency/schema/migration/Worker change
- Targeted smoke `smoke-it016-inc6-structured-logging.mjs` (production build `next start` + dev DB `foundation_dev` + dev Worker env; server stdout redirected ไป `server-inc6.log`; log `smoke-it016-inc6-run1.log`) — **PASS**:
  - `POST /api/internal/realtime/outbox/flush` พร้อม internal Bearer secret → 200 `ok:true`; server stdout มี JSON line `{"boardsChecked":0,"published":0,"failedBoards":0,"pendingRows":0,"discardedStale":0,"timestamp":"...","level":"info","event":"realtime.outbox_maintenance_flush"}` (single-line JSON, fixed fields อยู่ท้าย)
  - ตรวจ server log ทั้งไฟล์: ไม่มี `internalSecret`, `ticketSecret`, database URL (`postgres://`), และไม่มี legacy `[realtime]` prefix
  - `POST /api/internal/realtime/outbox/flush` ไม่มี auth → 401 `UNAUTHENTICATED` generic และไม่มี structured error log เพิ่ม
  - ไม่มี DB mutation; cleanup checker ยังเป็น 0 ทุกตัว (rateLimit 0, fixtures 0, existingMedia 1)
- **ยังไม่รัน:** full e2e/integration/security suites, Vercel log drain/alerting/metrics, worker structured logging, access-log middleware ทุก route, Firefox/Safari/device/axe/perf

## ข้อจำกัด / ต่อไป

- **Redaction ตาม key/pattern:** key ปลอดภัยแต่ value อาจมีข้อความลับที่ไม่ได้เข้า pattern (เช่น ข้อความ error ดิบใน custom string) — ผู้เรียกต้องส่งเฉพาะ metadata/id/reason/counts; logger ไม่เคยรับ request body/ไฟล์; Error object ถูกยุบเป็น name/code เท่านั้น
- **ยังไม่มี access log ต่อ request:** `runApiRoute` log เฉพาะ unknown error; ยังไม่มี log `requestId/actorId/route/method/outcome/latency` ของทุก request (ไม่รู้ actorId ใน `runApiRoute` โดยไม่เปลี่ยน signature ทุก route) — เป็นงาน Ops/IT-019 ต่อ
- **Worker log:** `workers/board-room/src/board-room-worker.ts` ยังใช้ `console.info("[board-room] ...")` แยก runtime; ยังไม่ใช้ logger/redaction นี้
- **Log sink:** เขียน JSON ผ่าน `console.info/warn/error` ไป stdout/stderr; ยังไม่ตั้ง Vercel log drain/retention/alert/PII review; retention/access ตาม ADR-0007/Ops20 ยังเป็นงาน Ops
- **Audit redaction แยก:** `redactAuditChangeSummary` (audit) กับ `redactLogContext` (log) มี pattern คล้ายกันแต่แยกโมดูล; รวมเป็น shared helper ได้ในอนาคตถ้าต้องการ
- **ยังไม่ทำ:** rate-limit buckets อื่น (upload initiate/complete concurrency, export create, realtime commands, capsule/OD reads, reauth/recovery), CSP report-only/external image host allowlist, `style-src` unsafe-inline, production HTTPS verification, full suites
