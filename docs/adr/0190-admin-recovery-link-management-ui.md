# ADR-0190 — Admin recovery link management UI on `/admin/accounts`

วันที่: 2026-12-31
สถานะ: implemented + verified + committed 2026-12-31 (code `5c6d8ff`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0182](0182-admin-accounts-and-invitations-ui.md), [ADR-0189](0189-recovery-link-and-redeem-backend.md), [spec draft](../../.scratch/recovery-redeem/spec.md), [work-plan.md](../work-plan.md) Phase 2

## บริบท / ขอบเขต

- ต่อจาก ADR-0189 (backend recovery link + code) — **increment 2 (admin UI)** ให้ Super Admin ออก/ดู/เพิกถอน/ออกใหม่ recovery link ผ่านหน้า `/admin/accounts` ได้โดยใช้ API เดิมทั้งหมด (ไม่มี backend/API/schema/migration/dependency/Worker change)
- **ไม่อยู่ในรอบนี้:** public redeem UI `/recovery?token=...` (increment 3), user-held recovery codes 10 รหัส (D1 พักไว้), GET list API/pagination (>100 รายการ), recovery request inbox ของ Owner, email/SMS/LINE
- **D1–D8 confirmed:** admin-issued recovery link + code; target ต้อง active + มีรหัสผ่าน; single active link ต่อ user (ออกใหม่ auto-revoke ของเดิม); issued notice แสดง secret ครั้งเดียวใน memory state

## การตัดสินใจ / Implementation

### 1. Types / loader / page

- `src/features/admin/types.ts`: เพิ่ม `AdminRecoveryStatus = "pending" | "expired" | "used" | "revoked"`, `AdminRecoveryView { recoveryId, userId, username, status, expiresAt, createdAt }`, `IssuedRecoveryData { recoveryId, userId, username, linkToken, activationCode, expiresAt }`
- `src/features/admin/server/load-admin-accounts-page-data.ts`: query `recoveryToken.findMany({ orderBy: [{ createdAt: "desc" }, { id: "asc" }], take: 100, select: id, userId, user.username, consumedAt, revokedAt, expiresAt, createdAt })` — **ไม่ select/ไม่คืน `tokenHash`/`codeHash`/plaintext**; คำนวณสถานะที่ server (`used` ถ้า consumedAt; `revoked` ถ้า revokedAt; `expired` ถ้า now ≥ expiresAt; ไม่งั้น `pending`) แบบเดียวกับ `resolveInvitationStatus`; return `recoveries` ใน `AdminAccountsPageData`
- `src/app/admin/accounts/page.tsx`: ส่ง `initialRecoveries={data.recoveries}` ให้ `AdminAccountsExplorer` (loader เดิม; ไม่มี GET API ใหม่)

### 2. Request helpers / content / link builder

- `utils/request-issue-admin-recovery.ts`, `utils/request-reissue-admin-recovery.ts`: ใช้ shared `sendJsonEnvelope` (POST, `Idempotency-Key`, CSRF, ไม่มี body) → คาด `IssuedRecoveryData` (201 JSON envelope)
- `utils/request-revoke-admin-recovery.ts`: POST + `Idempotency-Key` + CSRF; `204` → `{ ok: true, data: null, requestId: "no-content" }`; สถานะอื่นอ่าน error envelope
- `utils/build-recovery-href.ts`: `/recovery?token=${encodeURIComponent(linkToken)}`
- `constants/recovery-content.ts`: `ADMIN_RECOVERY_STATUS_META` (รอใช้/หมดอายุ/ใช้แล้ว/ถูกเพิกถอน + badge tone), `ADMIN_RECOVERY_CONTENT` (หัว/คำอธิบาย list, issue confirm/success/error, revoke/reissue confirm/success/error, working labels), `ISSUED_RECOVERY_CONTENT` (once note, link/code/expiry labels, dismiss)

### 3. Explorer state (`useAdminAccountsExplorer`)

- เพิ่ม `initialRecoveries`, state `recoveries`, `issuedRecovery` (secret อยู่ใน memory เท่านั้น; set null เมื่อ dismiss)
- `issueRecovery(userId)`: เรียก API; สำเร็จ → `setIssuedRecovery(data)` + prepend `AdminRecoveryView` pending (createdAt = เวลาที่ออก, expiresAt จาก API, username/userId จาก response) และ mark recovery เดิมของ user ที่ยัง pending เป็น `revoked` (backend auto-revoke ใน transaction เดียวกัน)
- `revokeRecovery(recoveryId)`: สำเร็จ → เปลี่ยน status ของ row นั้นเป็น `revoked`
- `reissueRecovery(recoveryId)`: สำเร็จ → mark row เดิม `revoked` + prepend row ใหม่ `pending` + `setIssuedRecovery(new data)`
- `dismissIssuedRecovery()`: เคลียร์ secret จาก state/DOM
- `AdminAccountsExplorer` แสดง `IssuedRecoveryNotice` (เมื่อมี `issuedRecovery`) ต่อจาก `IssuedInvitationNotice` และวาง `AdminRecoveryList` ต่อจาก `AdminInvitationList`; ส่ง `onIssueRecovery` ผ่าน `AdminUserList` → `AdminUserCard`

### 4. Components / keyboard / a11y

- `IssuedRecoveryNotice` (`"use client"`): Card border-warning, heading "ลิงก์กู้คืนถูกออกแล้ว", once note, แสดง username, ลิงก์ `/recovery?token=...` (`code break-all`), รหัส 6 หลัก (`code`), วันหมดอายุ Bangkok (`formatBangkokDateTime`), ปุ่ม "ซ่อนข้อมูลลิงก์กู้คืน"
- `AdminRecoveryList` + `AdminRecoveryCard`: Card + `EmptyState`; card แสดง username, badge status, `สร้างเมื่อ`/`หมดอายุ`; pending → ปุ่ม `เพิกถอนลิงก์` (danger) + `ออกลิงก์กู้คืนใหม่` (secondary); expired/revoked → `ออกลิงก์กู้คืนใหม่`; used → ไม่มี action; inline `alertdialog` ใช้ shared `useInlineConfirmDialog` (focus `ไม่ดำเนินการ`, Tab trap, Escape/focus restore trigger; triggerRef ต่อปุ่มที่กด), working/success/error labels; `STATE_CONFLICT`/`REVISION_CONFLICT` → conflict notice "ข้อมูลถูกแก้ไขจากที่อื่น" + ปุ่ม "โหลดข้อมูลล่าสุด" (`window.location.reload()`); error อื่น → alert
- `AdminUserCard` / `useAdminUserActions`: เพิ่ม action `"recovery"` ใน confirm dialog เดิม (dialog title/description/working/action label แยกตาม action; ไม่มี `if (` ใน `.tsx`) + ปุ่ม `ออกรหัสกู้คืน` แสดงเฉพาะ `isActive && user.hasCredential`; สำเร็จ → card success "ออกรหัสกู้คืนให้ … แล้ว" + issued notice ด้านบน; error → `ออกรหัสกู้คืนไม่สำเร็จ` alert
- ไม่มี raw hex/`if (`/`switch (` ใน `.tsx`; ใช้ tokens/components เดิม (`Card`, `Button`, `Badge`, `EmptyState`, `formatBangkokDateTime`) — feature-local ไม่มี shared code ใหม่

### 5. Tests

- `admin-accounts-explorer.test.tsx`: ปรับ props (`initialRecoveries`) + fixture users (เพิ่ม active user ที่มี credential) + assertions ปุ่ม `ออกรหัสกู้คืน`, list recovery (รอใช้/ใช้แล้ว, ปุ่ม revoke/reissue ฝั่ง pending เท่านั้น), `IssuedRecoveryNotice` แสดง `/recovery?token=...` + รหัส + once note + dismiss (รวม 3 tests ในไฟล์; เพิ่ม 1 test จากเดิม)
- Unit รวม **624 passed / 57 skipped** (+1 test จาก 623/57)

## หลักฐาน

- Checks: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test` **624 passed / 57 skipped**, `pnpm build` ผ่าน; `src/app/globals.test.ts` ผ่าน
- Targeted UI smoke `smoke-admin-recovery-ui.mjs` (production build `next start` + dev DB `foundation_dev`; temp SA + active target + inactive target + pending no-credential user; log `smoke-admin-recovery-ui-run3.log`) — **PASS run3**:
  - **11 full-page axe states 0 violations**: admin recovery default desktop, issue alertdialog, issued notice, pending list after reload, revoked card, reissued cards, conflict notice, expired card, mobile 390, mobile 390 dialog, 200% zoom 640×450
  - eligibility: active target card มีปุ่ม `ออกรหัสกู้คืน`; pending user ไม่มี credential และ inactive target ไม่มีปุ่ม
  - keyboard: focus trigger → Enter เปิด alertdialog focus `ไม่ดำเนินการ` → Tab `ยืนยันออกรหัสกู้คืน` → Shift+Tab → Escape ปิด + focus กลับ trigger (DB ยังไม่มี token); เปิดอีกครั้ง Enter → Tab confirm → Enter → issued notice "ลิงก์กู้คืนถูกออกแล้ว" แสดง `/recovery?token=...` + รหัส 6 หลัก + username; DB row `tokenHash = sha256("recovery-token:" + token)` ตรง, ยัง pending; card success + list pending badge `รอใช้` + ปุ่ม revoke/reissue
  - dismiss "ซ่อนข้อมูลลิงก์กู้คืน" → link/code หายจาก DOM; reload → secret ไม่กลับมา; pending list ยังแสดง
  - revoke: focus `เพิกถอนลิงก์` → Enter alertdialog focus `ไม่ดำเนินการ` → Tab `ยืนยันเพิกถอนลิงก์` → Escape ปิด + focus กลับ trigger (DB ยังไม่ revoke) → เปิดอีกครั้ง Tab confirm Enter → card `ถูกเพิกถอน` + status `เพิกถอนลิงก์กู้คืนแล้ว` + DB `revokedAt` set
  - reissue: `ออกลิงก์กู้คืนใหม่` → alertdialog focus `ไม่ดำเนินการ` → Escape restore → เปิดอีกครั้ง Tab confirm Enter → issued notice secret ใหม่ (ต่างจากเดิม) + card success `ออกลิงก์กู้คืนใหม่แล้ว`; DB 2 rows: ใหม่ pending + hash ตรง, เดิม revoked
  - conflict: expire token ใหม่ใน DB แล้วกด revoke บน UI ที่ยัง stale pending → alertdialog confirm → 409 → conflict notice `ข้อมูลถูกแก้ไขจากที่อื่น` → axe ผ่าน → กด `โหลดข้อมูลล่าสุด` → reload → card `หมดอายุ` (ไม่มีปุ่ม revoke, มีปุ่ม reissue)
  - mobile 390: overflow 0 ทั้งหน้าและ alertdialog; 200% zoom (640×450) overflow 0; page errors 0
  - cleanup: leftoverUsers 0, leftoverTokens 0, rateLimit 0; cleanup checker 0 ทุกตัว (`existingMedia` 1); audit rows append-only remain
- ประวัติ run1–2 เป็นการแก้ locator ของ smoke (filter `hasText: "หมดอายุ"` ชน label `dt` ในทุกการ์ด / `hasNotText: "ถูกเพิกถอน"` ชน user card) → run3 ผ่าน; ไม่พบ defect ใน UI

## ข้อจำกัด / ต่อไป

- **ยังไม่มี public `/recovery?token=...` UI (increment 3)** — admin ออก link/code ได้แล้วแต่หน้าสำหรับผู้ใช้ตั้งรหัสใหม่ยังเป็น help card เดิม; จะทำเป็น UI increment ถัดไป
- admin recovery list ใช้ server loader limit 100 (ไม่มี pagination/search/GET API) — ถ้ามีมากกว่า 100 ต้องเพิ่ม GET API แยก (backend approval); ไม่มี realtime refresh เมื่อ SA คนอื่นเปลี่ยน (Reload/conflict reload เท่านั้น)
- `createdAt` ของ row ที่เพิ่งออกใน UI ใช้เวลาฝั่ง client (API issue response ไม่มี createdAt) — หลัง reload ใช้ค่าจาก DB จริง; `status` ของ row ที่แสดงคำนวณที่ loader (ไม่ auto-expire ระหว่างเปิดหน้า) — จะอัปเดตเมื่อ reload/action
- ยังไม่ทดสอบ Firefox/Safari/device/real screen reader/perf/full suites; smoke เป็น desktop+mobile 390+200% zoom equivalent
- Regression `smoke-admin-accounts-ui.mjs` (log `smoke-admin-accounts-ui-regression-0190.log`) ผ่าน: **14 full-page axe states 0 violations**, create/suspend/activate/last-SA/role/invite/revoke/reissue เดิมทำงานครบ, 200% zoom/mobile 390 overflow 0, pageErrors 0, cleanup clean
- งานค้างเดิม: user-held 10 recovery codes (D1), owner recovery inbox (D8), storage cap (OQ-11/12), IT-011 2C (OPEN-01/02), IT-016 ส่วนที่เหลือ, IT-014C increment 7/deploy/production proofs
