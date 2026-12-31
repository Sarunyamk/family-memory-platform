# ADR-0182 — Admin/SA accounts & invitations UI (`/admin/accounts`)

วันที่: 2026-12-31
สถานะ: implemented + verified + committed 2026-12-31 (code `31fa3e8`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0181](0181-family-owner-transfer-ui.md), [ADR-0180](0180-family-roles-and-capability-overrides-ui.md), [api-action-contract.md](../api-action-contract.md) (admin users/invitations/status/platform-role), [authentication.md](../authentication.md), [work-plan.md](../work-plan.md) Phase 2

## บริบท / ขอบเขต

- ต่อจาก Foundation management UI (account/family/groups/quotas/access/owner transfer) — increment นี้ทำ **หน้าจัดการบัญชีและคำเชิญสำหรับ Platform Super Admin** ที่ `/admin/accounts`:
  1. สร้างบัญชีใหม่ (pending user ยังไม่มีรหัสผ่าน) ผ่าน `POST /api/admin/users`
  2. ระงับ/เปิดใช้งานบัญชี ผ่าน `POST /api/admin/users/[userId]/status` (`{ status, expectedRevision }`, K2; server revoke sessions และ guard `LAST_ACTIVE_SUPER_ADMIN`/`LAST_FAMILY_MEMBERSHIP`)
  3. ตั้ง/ถอด platform super admin ผ่าน `PATCH /api/admin/users/[userId]/platform-role` (`{ role, expectedRevision }`, K2; guard last active SA)
  4. ออกคำเชิญให้ผู้ใช้ที่มีอยู่แล้วในครอบครัว พร้อมเลือก role (`family_editor`/`family_viewer`) และผูกโปรไฟล์สมาชิกไม่บังคับ ผ่าน `POST /api/admin/users/[userId]/invitations` (คืน `linkToken` + `activationCode` ครั้งเดียว)
  5. เพิกถอน/ออกคำเชิญใหม่ ผ่าน `POST /api/admin/invitations/[id]/revoke` (204) และ `.../reissue` (201 secret ใหม่)
- **ไม่แก้ backend API/schema/migration/dependency/Worker** — mutation ใช้ API เดิมทั้งหมด; เนื่องจาก repo ยังไม่มี `GET /api/admin/users` หรือ `GET /api/admin/invitations` หน้าเว็บใช้ **server loader อ่าน metadata จาก DB ตรง** (ไม่คืน hash/token/secret; คล้าย loader ของหน้าอื่น) ไม่เพิ่ม API contract ใหม่
- **ไม่อยู่ในรอบนี้:** Family Owner invitation UI (family route `/api/families/[familyId]/invitations` ยังไม่มี UI), family switcher, recovery-code redeem/session management, storage cap, admin audit viewer UI, การลบ user/credential reset, reauth enforcement (backend ปัจจุบันไม่มี)

## การตัดสินใจ / Implementation

### 1. Entry link + route + loader

- `src/features/families/constants/family-content.ts`: เพิ่ม `adminAccountsTitle/Description/LinkLabel`; `AccountPageView` แสดงการ์ด "ผู้ดูแลระบบแพลตฟอร์ม" + ปุ่ม "จัดการบัญชีและคำเชิญ" (`/admin/accounts`) เฉพาะ `viewer.user.platformRole === "platform_super_admin"`
- ใหม่ `src/app/admin/accounts/page.tsx` (`force-dynamic`): `loadViewerPageContext("/admin/accounts")` → `loadAdminAccountsPageData({ actor })` → `FamilyAppShell`; ถ้า `canAccess:false` แสดง `EmptyState` "ไม่มีสิทธิ์เข้าถึงหน้าผู้ดูแลระบบแพลตฟอร์ม"
- `src/features/admin/server/load-admin-accounts-page-data.ts`:
  - ตรวจ `isPlatformSuperAdmin(actor)` ก่อนอ่านข้อมูล
  - users (limit 100, เรียง username): id, username, status, platformRole, accountRevision, `hasCredential` (นับเฉพาะ credential account ที่มี password; ไม่ดึง hash), memberships (family ชื่อ+roles)
  - invitations (limit 100, ใหม่→เก่า): id, familyId/familyName, targetUserId/targetUsername, memberId/memberNickname, roles, status, expiresAt, createdAt; แปลง pending ที่เลย `expiresAt` เป็น `expired` ผ่าน `resolveAdminInvitationStatus`; **ไม่เลือก `tokenHash`/`activationCodeHash`**
  - families: id, name, สมาชิกที่ไม่ถูกลบ (id, nickname, ownerUserId) สำหรับตัวเลือกผูกโปรไฟล์
  - return `{ canAccess:true, actorId, users, invitations, families }`

### 2. Client state + mutation helpers

- types `src/features/admin/types.ts`; content ไทย `constants/admin-accounts-content.ts` (badges สถานะคำเชิญ/ผู้ใช้, validation, confirm copy, issued-once copy)
- request helpers (`utils/`): `request-create-pending-user.ts`, `request-update-user-status.ts`, `request-update-platform-role.ts`, `request-issue-admin-invitation.ts`, `request-revoke-admin-invitation.ts` (204 → ok), `request-reissue-admin-invitation.ts` (sendJsonEnvelope/getJsonEnvelope + CSRF + Idempotency-Key K2)
- `utils/resolve-invitation-status.ts` (+test), `utils/format-admin-date-time.ts` (Asia/Bangkok, `th-TH-u-ca-gregory`), `utils/build-admin-invite-url.ts` (client-only `${origin}/invite?token=...`), `schemas/admin-create-user-schema.ts` (+test; username 3–30 `[a-zA-Z0-9_.]` พร้อมข้อความไทย)
- `hooks/use-admin-accounts-explorer.ts`: state users/invitations/`issued: IssuedInvitationData | null`; actions createPendingUser (เพิ่ม user เรียง username), updateUserStatus (อัปเดต status/accountRevision), updatePlatformRole, issueInvitation (สร้าง invitation view prepend + เก็บ `issued`), revokeInvitation (อัปเดต status revoked), reissueInvitation (mark old revoked + prepend new pending + เก็บ `issued` ใหม่), dismissIssued (ล้าง secret ออกจาก state)
- `hooks/use-admin-create-user-form.ts` (RHF + zodResolver), `hooks/use-admin-user-actions.ts` (inline confirm alertdialog `status`/`platform_role`, expected `accountRevision`, conflict notice reload, error role=alert), `hooks/use-admin-invitation-form.ts` (target active users, family, eligible member กรองด้วย ownerUserId, roles checkbox ≥1, validation, reset หลังสำเร็จ), `hooks/use-admin-invitation-actions.ts` (inline confirm `revoke`/`reissue`)

### 3. UI components (`src/features/admin/components/**`)

- `AdminAccountsExplorer`: issued notice (ถ้ามี), `AdminCreateUserForm`, `AdminUserList`, `AdminInvitationForm`, `AdminInvitationList`
- `AdminCreateUserForm`: `#admin-create-username` + validation + success/error banners; note ว่ายังไม่มีรหัสผ่านจนกว่าจะรับคำเชิญ
- `AdminUserList` + `AdminUserCard`: badge สถานะ (ใช้งานอยู่/ระงับการใช้งาน), platform role (ผู้ดูแลระบบแพลตฟอร์ม/ผู้ใช้ทั่วไป), credential (ตั้งรหัสผ่านแล้ว/ยังไม่ตั้งรหัสผ่าน), memberships หรือ "ยังไม่อยู่ในครอบครัว", account revision; ปุ่ม "ระงับบัญชี"/"เปิดใช้งานบัญชี" และ "ตั้งเป็นผู้ดูแลระบบแพลตฟอร์ม"/"ถอด platform role" ผ่าน alertdialog (focus "ไม่ดำเนินการ", Tab, Escape + focus กลับ trigger); สำเร็จ role=status; 409 conflict notice + reload latest; error อื่น role=alert (เช่น `LAST_ACTIVE_SUPER_ADMIN`, `LAST_FAMILY_MEMBERSHIP`)
- `AdminInvitationForm`: `#admin-invite-target` (เฉพาะ active users), `#admin-invite-family`, `#admin-invite-member` (เมื่อเลือกครอบครัว; แสดงเฉพาะสมาชิกที่ยังไม่ผูกหรือผูกกับ target), checkbox roles `#admin-invite-role-family_editor`/`#admin-invite-role-family_viewer`, hint ≥1 role, validation; สำเร็จแสดง `IssuedInvitationNotice` (role=status/heading "คำเชิญถูกออกแล้ว") พร้อม URL `/invite?token=...`, activation code 6 หลัก, เวลาหมดอายุ, note "แสดงเพียงครั้งเดียว" + ปุ่ม "ซ่อนข้อมูลคำเชิญ"; secret อยู่ใน state หน่วยความจำเท่านั้น ไม่เก็บ URL/localStorage
- `AdminInvitationList` + `AdminInvitationCard`: แสดง target/family/roles/member/expiry + status badge (รอตอบรับ/หมดอายุ/ตอบรับแล้ว/ปฏิเสธแล้ว/ถูกเพิกถอน); ปุ่ม "เพิกถอนคำเชิญ" เฉพาะ pending, "ออกคำเชิญใหม่" สำหรับ pending/expired/revoked ผ่าน alertdialog (focus "ไม่ดำเนินการ", Tab, Escape + focus restore); error/conflict banner; accepted/declined ไม่มี action
- ทุก `.tsx` ไม่มี `if (`/`switch (`; Server Components First; `"use client"` เฉพาะ leaf ที่มี state/event; refs local + trigger refs แยกปุ่ม (status/role, revoke/reissue) เพื่อคืน focus ถูกปุ่ม

### 4. Tests

- ใหม่ `utils/resolve-invitation-status.test.ts` (+2): pending เลย expiresAt → expired; terminal statuses คงเดิม
- ใหม่ `schemas/admin-create-user-schema.test.ts` (+2): username ถูกต้อง/ไม่ถูกต้อง
- ใหม่ `components/admin-accounts-explorer.test.tsx` (+2): explorer แสดง create/user/invitation form/list + badges/actions; `IssuedInvitationNotice` แสดง link/code ครั้งเดียว + dismiss
- Unit รวม **603 passed / 50 skipped** (+6 tests จาก 597)

## หลักฐาน

- Checks: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test` (603 passed/50 skipped), `pnpm build` ผ่าน; ไม่มี dependency/schema/migration/Worker change
- Targeted browser smoke `smoke-admin-accounts-ui.mjs` (production build `next start` + dev DB `foundation_dev`; temp family + SA user (`platform_super_admin`, family_owner) + regular user (ไม่เป็นสมาชิก) + Member row; log `smoke-admin-accounts-ui-run1.log`) — **PASS run1**:
  - **14 full-page axe states 0 violations**: admin default desktop, create-user validation, create-user success, suspend confirm dialog, activate no-family error, last-SA error, invitation form filled, issued notice, revoke confirm dialog, invitation revoked, reissued notice, 200% zoom (640×450), mobile 390, non-SA no-access desktop
  - SA: `/account` แสดงการ์ด+ลิงก์ `/admin/accounts`; หน้า admin แสดง 4 section, users SA/regular; validation สร้างบัญชีว่าง → "กรุณากรอกชื่อเข้าใช้"; สร้าง `adm_<run>` → status + DB user active credential 0 + badge "ยังไม่ตั้งรหัสผ่าน"/"ยังไม่อยู่ในครอบครัว"; สร้างซ้ำ → 409 "ชื่อเข้าใช้นี้ถูกใช้แล้ว"
  - user actions: ระงับผ่าน alertdialog (focus "ไม่ดำเนินการ" → Tab "ยืนยันระงับบัญชี" → Escape ปิด + focus กลับ "ระงับบัญชี" → เปิดใหม่+ยืนยัน) → DB inactive + badge ระงับ; เปิดใช้งานผู้ใช้ไม่มีครอบครัว → error "เปลี่ยนสถานะบัญชีไม่สำเร็จ" + "ผู้ใช้ต้องอยู่ในครอบครัวอย่างน้อยหนึ่งครอบครัว" DB ยัง inactive; ตั้ง platform role ให้ regular → DB `platform_super_admin`; ถอดคืน → DB null; ถอด role ของ SA ตัวเอง (SA เดียว) → error "ต้องมีผู้ดูแลระบบที่ใช้งานอยู่อย่างน้อยหนึ่งคน" DB คงเป็น SA
  - invitations: submit ว่าง → "กรุณาเลือกผู้ใช้เป้าหมาย"; เลือก regular + family + member + roles editor+viewer → issued notice แสดง `/invite?token=...` + code 6 หลัก; DB invitation pending ตรง target/family/member/roles และ `tokenHash`/`activationCodeHash` ไม่เท่ากับ raw secret; ปุ่มซ่อน secret + reload → ไม่มี token/code ใน DOM; เพิกถอนผ่าน alertdialog (focus "ไม่ดำเนินการ" → Tab "ยืนยันเพิกถอนคำเชิญ" → Escape + focus กลับ "เพิกถอนคำเชิญ" → เปิดใหม่+ยืนยัน) → badge ถูกเพิกถอน + DB revoked; ออกคำเชิญใหม่ผ่าน alertdialog → issued notice ใหม่ token ต่างจากเดิม + DB มี 2 แถว (old revoked, new pending) + hash ใหม่ไม่เท่า raw
  - non-SA regular: `/account` ไม่มีลิงก์ `/admin/accounts`; เข้า `/admin/accounts` ตรง → no-access EmptyState ไม่มีฟอร์ม admin
  - 200% zoom + mobile 390 overflow 0; page errors 0; cleanup temp users/family/member/invitations/membership/idempotency + `auth_rate_limit` → leftoverUsers/Families/Invitations 0; cleanup checker 0 ทุกตัว (`existingMedia` 1); audit rows append-only คงใน dev DB

## ข้อจำกัด / ต่อไป

- **ไม่มี GET admin APIs ใน repo:** loader อ่าน DB ตรงแบบ metadata-only จำกัด 100 users / 100 invitations ล่าสุด; ไม่มี pagination/search/filter ใน UI; ถ้ามีมากกว่า 100 รายการจะไม่แสดงส่วนเกิน (ไม่แจ้งเตือน) — ถ้าต้องการ scale ต้องเพิ่ม admin read API/contract แยกและขออนุมัติ
- Secret แสดงใน DOM/state หน้า admin ครั้งเดียวหลังออก/ออกใหม่; ไม่มีปุ่ม copy อัตโนมัติ (เลือก/คัดลอกเอง); กดซ่อนหรือ reload แล้วหาย; ไม่มี expiration countdown; เวลาหมดอายุจัดรูปแบบ Asia/Bangkok
- Smoke ไม่ได้ redeem ลิงก์คำเชิญที่ออกใหม่เข้า public `/invite` flow (server integration tests เดิมครอบ inspect/redeem) และไม่ได้ทดสอบ accepted/declined invitation states ใน UI (แสดง badge/ไม่มีปุ่มตาม logic; seeded fixture ไม่มี)
- Family Owner invitation UI (เชิญด้วย username ตรงตัว) และ family switcher ยังไม่ทำ; reauth ไม่ได้ enforce ที่ backend ปัจจุบัน; ไม่มี user delete/credential reset; admin audit UI ยังไม่ทำ (มี API เดิม)
- 200% zoom/mobile/axe ผ่านเฉพาะ state ที่ smoke ครอบ; manual keyboard-only flow เต็มหน้า, screen reader, Firefox/Safari/device/perf, full e2e/integration/security suites ยังไม่ได้รัน
- งานที่เหลือ: family switcher, owner invitation UI, storage cap/request UI (OQ-11/12), IT-011 Slice 2C, IT-016 ส่วนที่เหลือ, IT-014C increment 7/deploy/production proofs
