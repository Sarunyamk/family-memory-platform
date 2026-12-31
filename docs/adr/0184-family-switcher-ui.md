# ADR-0184 — Family switcher UI in app shell

วันที่: 2026-12-31
สถานะ: implemented + verified + committed 2026-12-31 (code `504fc33`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0183](0183-family-owner-invitation-ui.md), [ADR-0171](0171-account-family-settings-ui.md), [work-plan.md](../work-plan.md) Phase 2

## บริบท / ขอบเขต

- ปิด Foundation management UI ส่วนที่เหลือ (ไม่ต้องรอ product decision): **family switcher** สำหรับผู้ใช้ที่อยู่หลายครอบครัว เดิม app shell แสดงเพียง `FamilyChip` ชื่อครอบครัวเดียว (จาก `viewer.families[0]` หรือ shellFamily ของหน้า) ไม่มีทางสลับครอบครัวจาก shell โดยตรง
- รอบนี้เพิ่มตัวเลือกสลับครอบครัวใน app shell (mobile header + desktop rail) เมื่อผู้ใช้มีมากกว่า 1 ครอบครัว โดยใช้ **URL context** เป็นแหล่งความจริง (ไม่มี backend/API/schema/migration/dependency/Worker change และไม่เก็บ active family ฝั่ง server/cookie/localStorage)
- **ไม่อยู่ในรอบนี้:** persistent active-family preference ข้ามหน้า `/`/`/account`, family creation UI, owner invitation/admin UI (ทำแล้ว ADR-0182/0183), storage cap/request UI (OQ-11/12), recovery-code redeem UI

## การตัดสินใจ / Implementation

### 1. Navigation helper (`src/features/families/utils/resolve-family-switch-href.ts` + test)

- รับ `{ pathname, targetFamilyId }` → คืน URL ปลายทาง:
  - ถ้า pathname เริ่ม `/families/[id]/[section]` และ `section` อยู่ในรายการที่สลับได้ (`members`, `tree`, `life-books`, `boards`, `memories`, `media`, `groups`, `quotas`, `settings`, `audit`, `access`, `invitations`) → `/families/{targetFamilyId}/{section}` (คง section เดิม)
  - path ซ้อนใต้ section (เช่น `/families/old/groups/{groupId}`, `/members/{memberId}`) → คง top-level section ของ target (`/groups`, `/members`)
  - path นอก `/families/...` (`/`, `/account`, `/admin/accounts`) หรือ section ไม่รู้จัก → `/families/{targetFamilyId}/members`
- encode targetFamilyId ด้วย `encodeURIComponent`

### 2. `FamilySwitcher` client leaf (`src/components/app-shell/family-switcher.tsx` + test)

- `"use client"` leaf ใช้ `usePathname()` + `useRouter()`; เมื่อ `<select>` เปลี่ยน → `router.push(resolveFamilySwitchHref(...))`
- Native `<select>` พร้อม `<label className="sr-only">สลับครอบครัว</label>` และ `useId()`; `value` = family id ปัจจุบัน; options = ชื่อครอบครัว; `min-h-12` + `focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus`; `max-w-40` ใน header, `w-full` ใน rail
- `variant="rail"`: แสดง role label ปัจจุบันใต้ select (`text-meta text-muted`) ตาม `familyRoleLabel`; `variant="header"`: ไม่แสดง role label ประหยัดพื้นที่
- family id/name/role label ต่อครอบครัวมาจาก `viewer.families` ที่ server ส่งอยู่แล้ว; ไม่มี API ใหม่

### 3. App shell integration

- `src/components/app-shell/app-shell.tsx`: เพิ่ม props `familyOptions?: readonly FamilySwitcherOption[]`, `currentFamilyId?: string`; ส่งต่อไป `Header`/`DesktopRail`
- `header.tsx` / `desktop-rail.tsx`: ถ้ามี `familyName` → ถ้า `familyOptions.length > 1 && currentFamilyId` แสดง `FamilySwitcher`, ไม่งั้นคง `FamilyChip` เดิม (0/1 ครอบครัวไม่เปลี่ยนพฤติกรรม)
- `src/features/families/components/family-app-shell.tsx`: สร้าง `familyOptions` จาก `viewer.families.map({id,name})`; ถ้า `family` ปัจจุบัน (เช่น superadmin non-member shellFamily) ไม่อยู่ใน viewer.families ให้นำ prepend เพื่อให้ select มีค่าปัจจุบันเสมอ; ส่ง `currentFamilyId={family?.id}`
- ทุกหน้าที่ยังใช้ nav/family shell ผ่าน `FamilyAppShell` ได้ switcher อัตโนมัติ (members/tree/life-books/boards/memories/media/groups/quotas/settings/audit/access/invitations/home/account)

### 4. Tests

- ใหม่ `resolve-family-switch-href.test.ts` (+2): keep switchable section, nested path keeps top-level section, non-family/unknown → members
- ใหม่ `family-switcher.test.tsx` (+2 SSR mock `next/navigation`): rail variant render label/select/options/role label; header variant omits role label
- Unit รวม **610 passed / 50 skipped** (+4 tests จาก 606)

## หลักฐาน

- Checks: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test` (610 passed/50 skipped), `pnpm build` ผ่าน; ไม่มี dependency/schema/migration/Worker change
- Targeted browser smoke `smoke-family-switcher-ui.mjs` (production build `next start` + dev DB `foundation_dev`; temp user + 2 families: A `family_owner` created ก่อน, B `family_viewer` created หลัง + seeded group A; log `smoke-family-switcher-ui-run1.log`) — **PASS run1**:
  - **6 full-page axe states 0 violations**: desktop home, desktop switched members, desktop groups section, settings no-access desktop, mobile 390, 200% zoom (640×450)
  - home: desktop rail `<select>` label "สลับครอบครัว" options = [A, B], current = A, role label "เจ้าของครอบครัว"; switch → `/families/B/members`, rail current B, nav link สมาชิกชี้ `/families/B/members`, role label "ผู้ชม"
  - B `/groups` → switch A → `/families/A/groups` (คง section), current role owner; A group detail (`/groups/{id}`) → switch B → `/families/B/groups` (fallback top-level section)
  - `/account` (current A) → switch B → `/families/B/members`
  - `/families/A/settings` (owner) → switch B → `/families/B/settings` แสดง no-access EmptyState เดิม "ไม่มีสิทธิ์แก้ไขการตั้งค่าครอบครัว" (page รองรับเอง; ไม่ error)
  - mobile 390: header `<select>` visible ทำงาน → B members; overflow 0
  - 360px narrow overflow 0; 200% zoom 640×450 header select visible ทำงาน + overflow 0; page errors 0
  - cleanup temp user/families/members/membership/group/idempotency + `auth_rate_limit` → leftoverUsers/Families 0; cleanup checker 0 ทุกตัว (`existingMedia` 1); audit rows append-only คงใน dev DB

## ข้อจำกัด / ต่อไป

- เป็น URL-context switcher เท่านั้น ไม่มี persistent active family (cookie/localStorage/server); หน้า `/` และ `/account` ใช้ `viewer.families[0]` เป็น family ใน shell เสมอ; การสลับจาก `/` หรือ `/account` จะไปที่ `/families/{target}/members`
- สลับจาก dynamic detail page (member/group/board detail) จะลงที่ top-level list ของ section นั้นในครอบครัวเป้าหมาย ไม่รักษา record id ข้ามครอบครัว (ตั้งใจ)
- หน้า manager-only (settings/audit/access/invitations) ถ้าผู้ใช้ไม่มีสิทธิ์ในครอบครัวเป้าหมายจะเห็น no-access state ตามหน้าเดิม ไม่ redirect กลับ
- Select แสดงเฉพาะชื่อครอบครัว (role label แสดงใต้ select เฉพาะ desktop rail; mobile header ไม่แสดง role) — ถ้าต้องการ role/per-family meta เพิ่มเติมต้องออกแบบเพิ่ม; ไม่มี search สำหรับหลายครอบครัวจำนวนมาก
- smoke ครอบ 2 ครอบครัว + role ต่างกัน; ยังไม่ทดสอบ >2 ครอบครัว, superadmin non-member shellFamily fallback ร่วมกับ memberships อื่น, Firefox/Safari/device/real screen reader/perf, manual keyboard-only flow เต็มหน้า, full e2e/integration/security suites
- งานที่เหลือ: session management/recovery-code redeem UI, storage cap/request UI (OQ-11/12), IT-011 Slice 2C, IT-016 ส่วนที่เหลือ, IT-014C increment 7/deploy/production proofs, full suites
