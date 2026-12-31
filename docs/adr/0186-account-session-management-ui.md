# ADR-0186 — Account session management UI on `/account`

วันที่: 2026-12-31
สถานะ: implemented + verified + committed 2026-12-31 (code `9e5e5f3`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0185](0185-account-session-management-api.md), [ADR-0170](0170-account-change-password-ui.md), [ADR-0184](0184-family-switcher-ui.md), [api-action-contract.md](../api-action-contract.md) §3, [work-plan.md](../work-plan.md) Phase 2

## บริบท / ขอบเขต

- ต่อจาก ADR-0185 (backend API `GET /api/me/sessions`, `DELETE /api/me/sessions/{sessionId}`) — Phase 2 Foundation ยังขาด UI ให้ผู้ใช้ดูรายการเซสชันของตนและออกจากเซสชันอื่นผ่านหน้า `/account`
- รอบนี้เป็น **UI increment** ใช้ API เดิมจาก ADR-0185 ทั้งหมด (GET list บน mount/retry, DELETE revoke) — **ไม่มี** backend/API/schema/migration/dependency/Worker change
- **ไม่อยู่ในรอบนี้:** recovery-code redeem (`POST /api/auth/recovery/redeem` ยังไม่มี), storage cap (OQ-11/12), revoke-all-others button (ผู้ใช้เปลี่ยนรหัสผ่านเพื่อ revoke เครื่องอื่นทั้งหมด หรือออกจากเซสชันอื่นทีละรายการ), device/IP labels (API/contract ไม่มีฟิลด์เหล่านี้), pagination (จำนวนเซสชันต่อบัญชีน้อยและ API ไม่มี cursor)

## การตัดสินใจ / Implementation

### 1. Feature-local files (`src/features/account-sessions/`)

- `types.ts`: `AccountSessionView` (`id, createdAt, expiresAt, lastUsedAt, rememberDevice, current`) + `AccountSessionListData` (`{ sessions }`) ตรงกับ projection ของ API
- `constants/account-sessions-content.ts`: ข้อความไทยทั้งหมด (หัวการ์ด คำอธิบาย loading/error/empty badges/ป้ายวันที่ note เซสชันปัจจุบัน confirm dialog success/not-found/expired/error)
- `utils/request-account-sessions.ts`: ใช้ shared `getJsonEnvelope<AccountSessionListData>("/api/me/sessions")` (no-store)
- `utils/request-revoke-account-session.ts`: `DELETE /api/me/sessions/{sessionId}` ด้วย `withCsrfHeader` (K0 ไม่มี `Idempotency-Key`); `204` → `{ ok: true, data: null, requestId: "no-content" }`; สถานะอื่นอ่าน error envelope
- `hooks/use-account-sessions.ts`:
  - initial state loading, เรียก `GET /api/me/sessions` ครั้งแรกใน `useEffect` (set state ใน promise callback ตาม ESLint react-hooks rule), guard ด้วย request sequence กัน stale response/unmount
  - `load()` สำหรับปุ่ม retry ใน load-error state
  - `revoke(sessionId)`: เรียก DELETE; สำเร็จ → ตัดรายการออก + notice `ออกจากเซสชันแล้ว`; `NOT_FOUND_OR_NO_ACCESS` → ตัดรายการออก + notice `ไม่พบเซสชันนี้ อาจถูกออกจากระบบไปแล้ว` (ไม่โชว์ error alert); `UNAUTHENTICATED` → `เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่อีกครั้ง`; error อื่น → `formatApiErrorNotice` ใน alert `ออกจากเซสชันไม่สำเร็จ`
- `hooks/use-account-session-revoke.ts`: state confirm/pending + shared `useInlineConfirmDialog` (focus ปุ่มยกเลิกเมื่อเปิด, Tab trap, Escape ปิดเมื่อไม่ busy, focus กลับ trigger เมื่อปิด)
- `components/account-session-item.tsx`:
  - `<article>` ต่อเซสชัน: heading `เซสชันปัจจุบัน` / `เซสชันอื่น`; badges `อุปกรณ์นี้` (primary, current), `จำอุปกรณ์` (accent) / `ไม่จำอุปกรณ์` (neutral)
  - `<dl>` แสดง `เข้าสู่ระบบเมื่อ`, `ใช้งานล่าสุด` (`—` เมื่อ null), `หมดอายุ` ผ่าน shared `formatBangkokDateTime`
  - current session: แสดง note ให้ใช้ปุ่มออกจากระบบในข้อมูลบัญชีด้านบน (ไม่มีปุ่ม revoke); non-current: ปุ่ม `ออกจากเซสชันนี้` + inline `alertdialog` (shared pattern ของ groups/quotas/access) ปุ่ม `ยืนยันออกจากเซสชัน` (danger) + `ยกเลิก` (secondary, ref focus เริ่มต้น) โดยใช้ `useId`-style id จาก session id
- `components/account-sessions-card.tsx`: `Card` (`CardTitle as="h2"` = `เซสชันที่เข้าสู่ระบบ`) + description; loading `role="status"`; load-error `role="alert"` + ปุ่ม `ลองใหม่อีกครั้ง`; notice `role="status"`; revoke-error `role="alert"`; empty state `EmptyState`; `ul[aria-label="รายการเซสชันที่เข้าสู่ระบบ"]` ของ `AccountSessionItem`
- `components/account-sessions-card.test.tsx` (+3 SSR tests): การ์ดแสดงหัว/คำอธิบาย/loading status; item current แสดง badge อุปกรณ์นี้/ไม่จำอุปกรณ์/ป้ายวันที่/note และไม่มีปุ่ม revoke; item อื่นแสดง `เซสชันอื่น`/`จำอุปกรณ์`/ปุ่ม `ออกจากเซสชันนี้`/ค่า `—` และไม่มี alertdialog ใน SSR แรก

### 2. Integration กับหน้า `/account`

- `src/features/families/components/account-page-view.tsx`: import `AccountSessionsCard` และวางต่อจาก `<ChangePasswordCard />` ก่อนส่วนครอบครัว (การ์ดความปลอดภัยต่อเนื่องกัน) — ผู้ใช้ทุกคนที่ login เห็นการ์ดนี้ (เฉพาะเซสชันของตนเอง; ไม่มีสิทธิ์ข้ามผู้ใช้)
- ไม่เพิ่ม route ใหม่ (ใช้ `/account` เดิม) และไม่แก้ shared component/hook ใด ๆ

## หลักฐาน

- Checks: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test` **617 passed / 52 skipped** (+3 SSR tests จาก 614/52), `pnpm build` ผ่าน; `src/app/globals.test.ts` (design tokens/no hex/no `if(`/`switch(` ใน `.tsx`) ผ่าน
- Targeted UI smoke `smoke-account-sessions-ui.mjs` (production build `next start` + dev DB `foundation_dev`; temp user เดียว 4 browser contexts สร้าง/ลบ session จริง; log `smoke-account-sessions-ui-run4.log`) — **PASS run4**:
  - **9 full-page axe states 0 violations**: single current session desktop, two sessions desktop, revoke dialog desktop, after revoke desktop, not-found fallback desktop, load-error state desktop, mobile 390, mobile 390 dialog, 200% zoom (640×450)
  - single current session: `เซสชันปัจจุบัน` + badges `อุปกรณ์นี้`/`ไม่จำอุปกรณ์`, ป้ายวันที่ Bangkok-formatted (ปี 2026, ไม่ใช่ ISO ดิบ), note ปุ่มออกจากระบบ, ไม่มีปุ่ม revoke; ไม่มี overflow
  - login context B (remember device) → reload หน้า A เห็น 2 เซสชัน: เซสชันอื่น `จำอุปกรณ์` + ปุ่ม `ออกจากเซสชันนี้`
  - keyboard: focus trigger → Enter เปิด alertdialog → focus อยู่ที่ `ยกเลิก` → Tab ไป `ยืนยันออกจากเซสชัน` → Tab กลับ `ยกเลิก` → Shift+Tab ไป confirm → Escape ปิด + focus กลับ trigger; DB session ยังอยู่ (Escape ไม่ revoke)
  - confirm revoke: 204 → notice `ออกจากเซสชันแล้ว`, รายการเหลือ 1, DB `auth_session` + `auth_session_policy` ของ B ถูกลบ; context B เปิด `/account` ถูก redirect ไป `/login`
  - 404 fallback: login context C → reload A เห็น 2; ลบ session C โดยตรงใน DB ก่อนยืนยัน → confirm ได้ 404 → รายการ C ถูกตัดออก + notice `ไม่พบเซสชันนี้ อาจถูกออกจากระบบไปแล้ว` และไม่มี alert `ออกจากเซสชันไม่สำเร็จ`
  - load-error state: route intercept `GET /api/me/sessions` เป็น 500 envelope → แสดง `โหลดรายการเซสชันไม่สำเร็จ` + ข้อความ error + ปุ่ม `ลองใหม่อีกครั้ง`; unroute + กด retry → โหลดรายการกลับมา
  - mobile 390: overflow 0 ทั้งหน้ารวมรายการและตอนเปิด alertdialog; 200% zoom 640×450 overflow 0
  - page errors 0; cleanup: leftoverUsers 0, orphanSessions 0, orphanPolicy 0, rateLimit 0; cleanup checker 0 ทุกตัว (`existingMedia` 1); audit rows append-only remain
- Regression หน้า `/account` เดิม (`smoke-change-password-ui.mjs`): 6 full-page axe/functional states ผ่านหมด (0 violations incl 200% zoom/mobile 390, เปลี่ยนรหัสผ่านสำเร็จ, cleanup clean); script หยุดที่ assertion สุดท้ายเรื่องไฟล์ access log (`server-changepw-access.log`) ซึ่งเป็นไฟล์ hard-coded ของ smoke เดิม ไม่ใช่ log ของ server instance นี้ — ไม่ใช่ regression ของ UI

## ข้อจำกัด / ต่อไป

- ยังไม่มี device/IP/user-agent labels (API/contract ไม่มีข้อมูลนี้) — แสดงเวลาและ `rememberDevice` เท่านั้น
- ไม่มีปุ่ม revoke สำหรับเซสชันปัจจุบันในการ์ดนี้ (แนะนำใช้ปุ่มออกจากระบบในข้อมูลบัญชีด้านบน); backend ลบ session ปัจจุบันได้แต่ UI ไม่เสนอ
- หลัง revoke สำเร็จรายการถูกลบออก; focus ไม่ได้ถูกย้ายไปยัง heading/รายการถัดไปอย่างชัดเจน (เหมือน pattern การลบแถวอื่น ๆ ใน repo) — keyboard audit ครอบคลุมเฉพาะ dialog เปิด/ปิด/ยกเลิก
- 401 `UNAUTHENTICATED` ระหว่าง revoke (session หมดอายุ) และ network error ระหว่าง revoke มีข้อความรองรับใน hook แต่ไม่ได้ exercise ใน browser smoke (smoke ครอบคลุม load-error 500 + 404 not-found + revoke สำเร็จ + cancel/Escape)
- ไม่มี unit test ของ hook state transitions (มี SSR render tests 3 tests + smoke ครอบคลุม flow จริง); ยังไม่รัน full e2e/integration/security suites, Firefox/Safari/device/real screen reader/perf
- งานค้าง Phase 2 ที่เหลือ: recovery-code redeem endpoint/UI, storage cap (OQ-11/12); IT-011 Slice 2C ยังติด OPEN-01/02, IT-014C increment 7/deploy, IT-016 ส่วนที่เหลือ
