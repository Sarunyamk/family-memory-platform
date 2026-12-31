# ADR-0183 — Family owner invitation UI (`/families/[familyId]/invitations`) + shared invitation notice

วันที่: 2026-12-31
สถานะ: implemented + verified + committed 2026-12-31 (code `df739dd`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0182](0182-admin-accounts-and-invitations-ui.md), [ADR-0181](0181-family-owner-transfer-ui.md), [api-action-contract.md](../api-action-contract.md) (owner invites), [authentication.md](../authentication.md), [work-plan.md](../work-plan.md) Phase 2

## บริบท / ขอบเขต

- ปิด Foundation invitations flow ฝั่ง Family Owner: หน้าใหม่ `/families/[familyId]/invitations` สำหรับ `family_owner`/Platform Super Admin (`requireFamilyManager`) ใช้ API เดิมทั้งหมด:
  - `POST /api/families/[familyId]/invitations` body `{ username, memberId?, roles }` → `{ invitationId, expiresAt, linkToken, activationCode }` (secret แสดงครั้งเดียว; K2 + Idempotency-Key/CSRF; server ตรวจ username ตรงตัว active+มี credential, ไม่เป็นสมาชิกอยู่แล้ว, ไม่มี pending ซ้ำ, member linkable)
  - `POST /api/families/[familyId]/invitations/[id]/revoke` → 204
  - `POST /api/families/[familyId]/invitations/[id]/reissue` → 201 secret ใหม่ (mark old revoked)
- **ไม่แก้ backend API/schema/migration/dependency/Worker**; loader อ่าน metadata คำเชิญของครอบครัว (limit 100; ไม่มี `tokenHash`/`activationCodeHash`) + สมาชิกที่ยังไม่ผูกบัญชี (`ownerUserId=null`, `deletedAt=null`) จาก DB ตรง เพราะยังไม่มี GET family invitations API
- **Shared promotion (ลด duplication กับ admin UI):**
  - `src/components/invitations/issued-invitation-notice.tsx` — shared client component แสดง link/activation code/expiry + note แสดงครั้งเดียว + dismiss (ย้ายจาก `features/admin/components/`)
  - `src/lib/constants/invitations.ts` — `InvitationDisplayStatus`, `INVITATION_STATUS_META`, `ISSUED_INVITATION_CONTENT`
  - `src/lib/invitations/issued-invitation-data.ts`, `resolve-invitation-status.ts` (+test ย้ายจาก admin), `build-issued-invite-url.ts`
  - `src/lib/format/format-bangkok-date-time.ts`
  - อัปเดต admin UI/loader/test ให้ใช้ shared ทั้งหมด; ลบไฟล์ซ้ำใน admin (ไม่เปลี่ยนพฤติกรรม admin; regression smoke ผ่าน)
- **ไม่อยู่ในรอบนี้:** family switcher, storage cap/request UI, admin read API pagination/search, recovery-code redeem UI, reauth enforcement (backend ปัจจุบันไม่มี)

## การตัดสินใจ / Implementation

### 1. Route + entry link + loader

- ใหม่ `src/app/families/[familyId]/invitations/page.tsx` (`force-dynamic`): `loadFamilyPageContext` → `loadFamilyInvitationsPageData` → `FamilyAppShell` + header + `FamilyInvitationsExplorer`; `canAccess:false` → `EmptyState` "ไม่มีสิทธิ์จัดการคำเชิญในครอบครัวนี้"
- `src/features/families/constants/family-content.ts`: เพิ่ม `familyInvitationsLinkLabel = "คำเชิญในครอบครัว"`; `FamilyCard` แสดงลิงก์ `/families/{id}/invitations` เฉพาะ manager (`canManage`) ควบคู่ settings/access/audit; อัปเดต `family-card.test.tsx`
- `src/features/invitations/server/load-family-invitations-page-data.ts`:
  - `requireFamilyManager(db, actor, familyId)`; catch `ACTION_FORBIDDEN`/`NOT_FOUND_OR_NO_ACCESS` → `{ canAccess:false }`
  - invitations: `db.invitation.findMany({ where:{familyId}, orderBy:[createdAt desc, id asc], take:100 })` เลือกเฉพาะ metadata + targetUser username + member nickname + roles/status/expiresAt/createdAt (ไม่เลือก hash); แปลง pending เลย expiry → `expired` ด้วย shared `resolveInvitationStatus`
  - members: `db.member.findMany({ where:{familyId, deletedAt:null, ownerUserId:null}, orderBy:[nickname asc, id asc] })` → `{ memberId, nickname }`

### 2. Feature (`src/features/invitations/**`)

- types/content ไทย (`FAMILY_INVITATIONS_CONTENT`): form/list/validation/status actions/conflict
- schema `schemas/owner-invitation-form-schema.ts` (+test): username trim 3–30 `[a-zA-Z0-9_.]`, roles `family_editor`/`family_viewer` ≥1
- request helpers: `request-issue-owner-invitation.ts`, `request-revoke-family-invitation.ts` (204 → ok), `request-reissue-family-invitation.ts` (K2 + Idempotency-Key + CSRF)
- hooks:
  - `use-family-invitations-explorer.ts`: state invitations + `issued` in memory; `issueInvitation` prepend pending view + set issued; `revokeInvitation` mark revoked; `reissueInvitation` mark old revoked + prepend new pending + set issued ใหม่; `dismissIssued`
  - `use-owner-invitation-form.ts`: controlled username/memberId/roles, schema validation, API error message, reset หลังสำเร็จ
  - `use-family-invitation-actions.ts`: inline confirm `revoke`/`reissue` ผ่าน shared `useInlineConfirmDialog` (refs ส่งจาก component; focus "ไม่ดำเนินการ", Tab, Escape + focus restore), success/error/conflict banners
- components:
  - `FamilyInvitationsExplorer`: shared `IssuedInvitationNotice` (เมื่อมี issued), `OwnerInvitationForm`, `FamilyInvitationList`
  - `OwnerInvitationForm`: note "ระบบไม่มีรายชื่อหรือการค้นหาผู้ใช้ ต้องระบุ username ให้ตรงกับบัญชีจริง"; `#family-invite-username`, `#family-invite-member` (เฉพาะสมาชิกที่ยังไม่ผูก; ถ้าไม่มีแสดง note), checkbox roles `#family-invite-role-family_editor`/`#family-invite-role-family_viewer`, validation errors, submit button
  - `FamilyInvitationList` + `FamilyInvitationCard`: target username, status badge (shared meta), roles, member nickname/ไม่ผูก, expiry (Bangkok), actions: pending → เพิกถอนได้ + ออกใหม่ได้; expired/revoked → ออกใหม่ได้; accepted/declined → ไม่มี action; alertdialogs; success/conflict/error banners
- ทุก `.tsx` ไม่มี `if (`/`switch (`; Server Components First; `"use client"` เฉพาะ leaf

### 3. Tests

- ใหม่ `schemas/owner-invitation-form-schema.test.ts` (+2), `components/family-invitations-explorer.test.tsx` (+1 SSR)
- ย้าย test ของ invitation status resolver ไป `src/lib/invitations/resolve-invitation-status.test.ts` (2 tests เท่าเดิม); อัปเดต admin test import shared notice; อัปเดต `family-card.test.tsx`
- Unit รวม **606 passed / 50 skipped** (+3 tests จาก 603)

## หลักฐาน

- Checks: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test` (606 passed/50 skipped), `pnpm build` ผ่าน; ไม่มี dependency/schema/migration/Worker change
- Targeted browser smoke `smoke-family-invitations-ui.mjs` (production build `next start` + dev DB `foundation_dev`; temp family + owner/viewer + unlinked Member 2 คน (linked member ถูก exclude) + target existing user มี credential; log `smoke-family-invitations-ui-run1.log`) — **PASS run1**:
  - **10 full-page axe states 0 violations**: default desktop, username validation, issued notice, duplicate pending error, revoke confirm dialog, revoked, reissued notice, 200% zoom (640×450), mobile 390, non-manager no-access desktop
  - owner: `/account` FamilyCard แสดงลิงก์ "คำเชิญในครอบครัว" → หน้าใหม่มี note no-directory; member select มีเฉพาะ `สมชายทดสอบ` (ไม่รวม member ที่ผูกบัญชีแล้ว); validation username ว่าง/roles ว่าง; username ไม่มีจริง → error generic "ออกคำเชิญไม่สำเร็จ" + "ไม่พบรายการหรือคุณไม่มีสิทธิ์เข้าถึง"
  - ออกคำเชิญด้วย username จริง + member + roles editor+viewer → issued notice แสดง link `/invite?token=...` + code 6 หลัก; DB pending ตรง target/family/member/roles และ hashes ≠ raw secret; dismiss + reload → ไม่มี token/code ใน DOM; card pending แสดง target/member/roles/รอตอบรับ
  - ยื่นซ้ำขณะ pending → error "มีคำเชิญที่รอตอบรับอยู่แล้วสำหรับผู้ใช้นี้"
  - เพิกถอนผ่าน alertdialog (focus "ไม่ดำเนินการ" → Tab "ยืนยันเพิกถอนคำเชิญ" → Escape ปิด + focus กลับ "เพิกถอนคำเชิญ" → เปิดใหม่+ยืนยัน) → card ถูกเพิกถอน + DB revoked
  - ออกคำเชิญใหม่ผ่าน alertdialog → issued notice ใหม่ token ต่างจากเดิม + DB 2 แถว (old revoked, new pending) + hash ใหม่ ≠ raw
  - non-manager viewer: `/account` ไม่มีลิงก์; `/invitations` → no-access EmptyState ไม่มีฟอร์ม
  - 200% zoom + mobile 390 overflow 0; page errors 0; cleanup temp users/family/members/invitations/membership/idempotency + `auth_rate_limit` → leftoverUsers/Families/Invitations 0; cleanup checker 0 ทุกตัว (`existingMedia` 1); audit rows append-only คงใน dev DB
- **Regression smoke admin:** `smoke-admin-accounts-ui.mjs` รันซ้ำหลัง shared refactor — **PASS** (14 full-page axe states 0 violations, cleanup 0/0/0, existingMedia 1)

## ข้อจำกัด / ต่อไป

- ไม่มี GET family invitations API: loader อ่าน DB ตรงจำกัด 100 invitations ล่าสุด, ไม่มี pagination/search/filter; member picker แสดงเฉพาะสมาชิกที่ยังไม่ผูกบัญชี (`ownerUserId=null`) — กรณี member ผูกกับ target อยู่เดิม (ไม่คาดใน flow ปกติ) จะไม่แสดงใน select; server ยังตรวจ linkable
- ต้องระบุ username ตรงตัว ไม่มี directory/search ตามข้อกำหนด privacy; username ผิด/ไม่มีสิทธิ์ได้ generic 404 (smoke ครอบ); secret แสดงครั้งเดียวใน state หน้า ไม่มีปุ่ม copy; reload/dismiss แล้วหาย; expiry แสดงเวลา Asia/Bangkok
- ยังไม่ smoke public `/invite` redeem ด้วยลิงก์ที่ออกใหม่ (server integration tests เดิมครอบ inspect/redeem), accepted/declined states ใน UI, superadmin non-member UI path; reauth ไม่ได้ enforce ที่ backend ปัจจุบัน
- ยังไม่รัน manual keyboard-only flow เต็มหน้า, screen reader, Firefox/Safari/device/perf, full e2e/integration/security suites
- งานที่เหลือ: family switcher, storage cap/request UI (OQ-11/12), IT-011 Slice 2C, IT-016 ส่วนที่เหลือ, IT-014C increment 7/deploy/production proofs
