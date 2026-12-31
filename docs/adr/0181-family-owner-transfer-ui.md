# ADR-0181 — Family owner transfer UI on `/families/[familyId]/access`

วันที่: 2026-12-31
สถานะ: implemented + verified + committed 2026-12-31 (code `fffd43c`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0180](0180-family-roles-and-capability-overrides-ui.md), [ADR-0179](0179-quota-storage-request-and-approval-ui.md), [api-action-contract.md](../api-action-contract.md) (owners), [api-capability-contract.md](../api-capability-contract.md), [permissions.md](../permissions.md), [work-plan.md](../work-plan.md) Phase 2

## บริบท / ขอบเขต

- ต่อจาก ADR-0180 (roles & capability overrides UI) — เติมส่วนที่เหลือของหน้า `/families/[familyId]/access`: **แต่งตั้ง/ถอด Family Owner** โดยใช้ API เดิมที่มีอยู่:
  - `POST /api/families/[familyId]/owners/[userId]` body `{ expectedAuthorizationRevision }` → 200 `{ userId, roles, authorizationRevision }`, audit `family_owner_add`, K2 + Idempotency-Key
  - `DELETE /api/families/[familyId]/owners/[userId]` body `{ expectedAuthorizationRevision }` → 204 No Content, audit `family_owner_remove`, K2 + Idempotency-Key; server guards: target ต้องเป็นสมาชิก, ต้องเป็น/ไม่เป็น owner ตาม action (`STATE_CONFLICT`), ห้ามถอด owner คนสุดท้าย (`LAST_FAMILY_OWNER`), ตรวจ `expectedAuthorizationRevision` (`REVISION_CONFLICT`)
- **ไม่แก้ backend API/schema/migration/dependency/Worker**; ไม่แก้ loader/หน้า route เดิม
- **ไม่อยู่ในรอบนี้:** admin/SA accounts & invitations UI, family switcher, storage cap/request UI, owner self-transfer flow แบบพิเศษ (ใช้ promote/demote ปกติ), reauth enforcement (backend ปัจจุบันไม่มี)

## การตัดสินใจ / Implementation

### 1. Request helpers + explorer state

- ใหม่ `src/features/access/utils/request-add-family-owner.ts` → `sendJsonEnvelope<UpdateMemberRolesResult>` POST `/owners/{userId}` with `{ expectedAuthorizationRevision }` + Idempotency-Key/CSRF
- ใหม่ `src/features/access/utils/request-remove-family-owner.ts` → `DELETE /owners/{userId}` body `{ expectedAuthorizationRevision }` + Idempotency-Key/CSRF; `204` → `{ ok:true, data:null }` (เหมือน pattern 204 ของ groups/quota)
- `hooks/use-access-explorer.ts`: เพิ่ม `addFamilyOwner(userId, expectedRevision)` → สำเร็จอัปเดต `members[].roles` จาก response + `authorizationRevision`; `removeFamilyOwner(userId, expectedRevision)` → สำเร็จ (204) ลบ `family_owner` ออกจาก roles ของ target และ fallback `family_viewer` ถ้าไม่มี role เหลือ (ตรงกับ server `removeFamilyOwner`) + เพิ่ม `authorizationRevision` ขึ้น 1 (สำเร็จแปลว่า expected ตรงกับ current ก่อนหน้า); ส่งต่อ callback ให้ `AccessExplorer` → `AccessMemberRoleList` → `AccessMemberRoleItem`

### 2. Owner transfer UI (`AccessMemberRoleList` / `AccessMemberRoleItem` / `useOwnerTransferAction`)

- `AccessMemberRoleList`: คำนวณ `ownerCount` จาก members; ส่ง `canRemoveOwner = ownerCount > 1` + `onAddOwner`/`onRemoveOwner` ให้ทุก item
- `AccessMemberRoleItem`:
  - เจ้าของครอบครัว: แสดง note "เจ้าของครอบครัวมีสิทธิ์เต็มและไม่สามารถเปลี่ยน role ผ่านฟอร์มนี้ได้" + ถ้ามี owner มากกว่า 1 คนแสดงปุ่ม "ถอด role เจ้าของครอบครัว" (`variant="danger"`); ถ้าเป็น owner คนสุดท้ายแสดง note "ต้องมีเจ้าของครอบครัวอย่างน้อยหนึ่งคน จึงถอดเจ้าของครอบครัวคนสุดท้ายไม่ได้" และไม่มีปุ่ม (server ยัง guard ซ้ำ)
  - ไม่ใช่เจ้าของ: คง role editor เดิม + เพิ่มปุ่ม "แต่งตั้งเป็นเจ้าของครอบครัว" (`variant="secondary"`)
  - ปุ่มทั้งสองเปิด inline `role="alertdialog"` ผ่าน `use-owner-transfer-action.ts` (shared `useInlineConfirmDialog` โดย refs ส่งจาก component):
    - promote: title "ยืนยันแต่งตั้งเจ้าของครอบครัว", description ระบุ username, focus เริ่ม "ไม่แต่งตั้ง", Tab ไป "ยืนยันแต่งตั้งเจ้าของครอบครัว", Escape ปิด + focus กลับ trigger; ปุ่มยืนยัน `variant="primary"`
    - demote: title "ยืนยันถอดเจ้าของครอบครัว", description ระบุ username, focus เริ่ม "ไม่ถอด", Tab ไป "ยืนยันถอดเจ้าของครอบครัว", Escape ปิด + focus กลับ trigger; ปุ่มยืนยัน `variant="danger"`
  - สำเร็จ: role=status "แต่งตั้ง `<username>` เป็นเจ้าของครอบครัวแล้ว" / "ถอด role เจ้าของครอบครัวของ `<username>` แล้ว"; row เปลี่ยนเป็น owner/non-owner ตาม roles ใหม่ทันที (promote เพิ่ม owner badge + คง role เดิม; demote กลับเป็น role select/Promote button)
  - 409 `REVISION_CONFLICT` → conflict notice "ข้อมูลถูกแก้ไขจากที่อื่น" + ปุ่ม "โหลดข้อมูลล่าสุด" (full reload); error อื่น (เช่น `LAST_FAMILY_OWNER`/`STATE_CONFLICT`) → role=alert title "แต่งตั้ง/ถอดเจ้าของครอบครัวไม่สำเร็จ" + message จาก API (เช่น "ต้องมีเจ้าของครอบครัวอย่างน้อยหนึ่งคน")
  - ทุก `.tsx` ไม่มี `if (`/`switch (`; refs local ใน component เพื่อเลี่ยง ref-access-during-render lint

### 3. Tests

- แก้ `src/features/access/components/access-explorer.test.tsx`:
  - single owner: มี last-owner note + ไม่มีปุ่มถอด owner + มีปุ่ม "แต่งตั้งเป็นเจ้าของครอบครัว"; 
  - ใหม่ +1 test: กรณี 2 owners → ไม่มี last-owner note, ปุ่ม "ถอด role เจ้าของครอบครัว" 2 ปุ่ม, ยังมีปุ่ม promote สำหรับ non-owner
- Unit รวม **597 passed / 50 skipped** (+1 test จาก 596)

## หลักฐาน

- Checks: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test` (597 passed/50 skipped), `pnpm build` ผ่าน; ไม่มี dependency/schema/migration/Worker change
- Targeted browser smoke `smoke-owner-transfer-ui.mjs` (production build `next start` + dev DB `foundation_dev`; temp family + owner/editor/viewer users; log `smoke-owner-transfer-ui-run1.log`) — **PASS run1**:
  - **9 full-page axe states 0 violations**: default single owner desktop, promote confirm dialog desktop, after promote two owners desktop, demote confirm dialog desktop, after demote single owner desktop, promote conflict desktop, last-owner error desktop, 200% zoom (640×450), mobile 390
  - single owner: owner row มี last-owner note + ไม่มีปุ่มถอด; editor/viewer มีปุ่ม promote 2 ปุ่ม
  - promote viewer ผ่าน alertdialog (focus "ไม่แต่งตั้ง" → Tab "ยืนยันแต่งตั้งเจ้าของครอบครัว" → Escape ปิด + focus กลับ promote → เปิดใหม่+ยืนยัน): DB viewer roles `[family_owner, family_viewer]`, family authorizationRevision 2; viewer row เปลี่ยนเป็น owner (ไม่มี role select) + owner row เดิม/แถว viewer มีปุ่มถอด owner, editor ยังมี promote
  - demote viewer ผ่าน alertdialog (focus "ไม่ถอด" → Tab "ยืนยันถอดเจ้าของครอบครัว" → Escape ปิด + focus กลับ "ถอด role เจ้าของครอบครัว" → เปิดใหม่+ยืนยัน): DB viewer roles `[family_viewer]`, revision 3; viewer row กลับเป็น role select (viewer) + promote; owner row กลับเป็น single owner note ไม่มีปุ่มถอด
  - external bump authorizationRevision → promote viewer → 409 conflict notice + DB roles ไม่เปลี่ยน (rev 4) → "โหลดข้อมูลล่าสุด" reload → promote viewer สำเร็จ → DB `[family_owner, family_viewer]`, rev 5
  - last-owner race: จำลองให้ viewer ไม่เป็น owner ใน DB (เหลือ owner เดียว) แต่ UI ยังแสดงปุ่มถอดของ owner เดิม → กดถอด → server `LAST_FAMILY_OWNER` → role=alert "ถอดเจ้าของครอบครัวไม่สำเร็จ" + "ต้องมีเจ้าของครอบครัวอย่างน้อยหนึ่งคน", DB owner เดิมยังเป็น `[family_owner]`
  - 200% zoom + mobile 390: overflow 0, page errors 0; cleanup temp users/family/memberships/idempotency + `auth_rate_limit` → leftoverUsers 0/leftoverFamilies 0; cleanup checker 0 ทุกตัว (`existingMedia` 1); audit rows append-only คงใน dev DB

## ข้อจำกัด / ต่อไป

- ปุ่มถอด owner ซ่อนเมื่อ UI เห็น owner คนเดียว; ถ้าข้อมูลในหน้าตกรุ่น (มีคนอื่นถอด owner ไปแล้ว) server ยังกัน `LAST_FAMILY_OWNER` และ UI แสดง error (smoke ครอบ race นี้แล้ว) — ต้อง reload/ใช้ปุ่มโหลดข้อมูลล่าสุดเอง (error banner ไม่มีปุ่ม reload อัตโนมัติ)
- `removeFamilyOwner` response เป็น 204 ไม่มี `authorizationRevision`; client เพิ่ม revision ขึ้น 1 หลังสำเร็จ (ถูกต้องเมื่อ expected ตรงกับ current ก่อนหน้า; ถ้า stale จะได้ 409 ก่อน) — ไม่ได้ refetch memberships หลัง mutation
- Owner row ยังไม่สามารถแก้ role editor/viewer อื่นพร้อมกันผ่านฟอร์มนี้ (owner มีสิทธิ์เต็มอยู่แล้ว); promote คง role เดิมไว้ (เช่น owner+viewer) ตาม server; demote จะเหลือ role อื่นหรือ fallback viewer
- ยังไม่ได้ smoke Super Admin UI path (owner target/override) และ reauth enforcement (backend ปัจจุบันไม่มี); owner self-demote ทำได้ถ้ามี owner คนอื่น (server guard เท่านั้น)
- ไม่มี filter/pagination เพิ่มเติม; conflict ใช้ full page reload; manual keyboard-only flow เต็มหน้า/screen reader/Firefox/Safari/device/perf/full e2e/integration/security suites ยังไม่ได้รัน
- งานที่เหลือ: admin/SA accounts & invitations UI, family switcher, storage cap/request UI (OQ-11/12), IT-011 Slice 2C, IT-016 ส่วนที่เหลือ, IT-014C increment 7/deploy/production proofs
