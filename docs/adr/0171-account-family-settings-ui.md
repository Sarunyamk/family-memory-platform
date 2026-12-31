# ADR-0171 — Account family settings UI (Phase 2)

วันที่: 2026-12-31
สถานะ: implemented + verified + committed 2026-12-31 (code `5a5f3ac`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0004](0004-core-domain-model.md), [ADR-0009](0009-local-invite-login-and-device-sessions.md), [ADR-0170](0170-account-change-password-ui.md), [work-plan.md](../work-plan.md) Phase 2

## บริบท / ขอบเขต

- Phase 2 ยังขาด UI/flow บริหารจัดการครอบครัว (`family switcher/settings (ชื่อ/timezone)`) ทั้งที่ backend พร้อมแล้ว: `GET/PATCH /api/families/[familyId]` — `updateFamilyInputSchema` (name 1–100 หลัง trim, timezone IANA 1–64, `expectedRevision` required), `requireFamilyManager` (family_owner หรือ platform_super_admin), `expectedRevision` → 409 `REVISION_CONFLICT`, audit `family_settings_change`, `settingsRevision` เพิ่มเมื่อแก้สำเร็จ
- รอบนี้เป็น real feature UI increment: เพิ่มหน้า `/families/[familyId]/settings` + ลิงก์จาก family card ใน `/account` สำหรับผู้จัดการ; **ไม่แก้ backend API/schema/migration/dependency/Worker** (เปลี่ยนเฉพาะการดึงค่าคงที่ชื่อ/เขตเวลาเป็น shared domain constants)

## การตัดสินใจ / Implementation

### 1. Domain constants (ไม่เปลี่ยน behavior)

- ใหม่ `src/domain/constants/families.ts`: `DEFAULT_FAMILY_TIMEZONE = "Asia/Bangkok"`, `FAMILY_NAME_MAX_LENGTH = 100`, `FAMILY_TIMEZONE_MAX_LENGTH = 64`
- `src/domain/schemas/family.ts` ใช้ค่าคงที่ชื่อ/เขตเวลาแทนเลข literal (validation เดิมทุกประการ)

### 2. หน้า `/families/[familyId]/settings` (Server Component)

- ใหม่ `src/app/families/[familyId]/settings/page.tsx` (`force-dynamic`): `loadFamilyPageContext` → ต้องเป็นสมาชิก/superadmin และ login; `canManageFamilySettings({ roles: context.family.roles, platformRole: context.family.platformRole })` (ใหม่ `utils/can-manage-family-settings.ts` + test: `family_owner` หรือ `platform_super_admin`)
- ผู้จัดการเห็น `FamilySettingsForm` (initial name/timezone/settingsRevision จาก `context.family`); ผู้ที่ไม่ใช่ผู้จัดการเห็น `EmptyState` "ไม่มีสิทธิ์แก้ไขการตั้งค่าครอบครัว" + ลิงก์กลับ `/account` (ไม่ leak ข้อมูลเพิ่ม; เป็นสมาชิกอยู่แล้ว)
- `FamilyAppShell activeNav={null}` + ปุ่มกลับ `/account`; header แสดงชื่อครอบครัวปัจจุบัน (หลังบันทึก `router.refresh()` อัปเดต description/shell)

### 3. ฟอร์ม + client validation + conflict flow

- `src/features/families/constants/family-settings-content.ts` — copy ไทย, label "ชื่อและเขตเวลาครอบครัว" (แยกจาก h1 "ตั้งค่าครอบครัว" กัน duplicate heading names), validation messages, timezone suggestions datalist 8 รายการ
- `src/features/families/schemas/family-settings-schema.ts` (+test): `name` trim + 1–100, `timezone` trim + 1–64 + `isValidTimeZone` (IANA) — ตรงกับ server constraints; ข้อความ error ไทย
- `src/features/families/types.ts` (`FamilySettingsUpdateResult`) + `utils/request-update-family.ts` — `sendJsonEnvelope` PATCH `/api/families/{id}` body `{name,timezone,expectedRevision}` + `Idempotency-Key` (CSRF ผ่าน helper เดิม)
- `src/features/families/hooks/use-family-settings-form.ts`: react-hook-form + zodResolver; submit disabled เมื่อไม่ dirty/กำลังบันทึก/conflict; สำเร็จ → อัปเดต `settingsRevision` จาก response, `reset({name,timezone})` เป็น baseline ใหม่, role=status "บันทึกการตั้งค่าครอบครัวแล้ว", `router.refresh()`; conflict (409 `REVISION_CONFLICT`) → แสดง `FamilySettingsConflictNotice` (role=alert) + ปุ่ม "โหลดข้อมูลล่าสุด" (`window.location.reload()`); error อื่น → `formatApiErrorNotice` ใน role=alert; ปุ่ม "รีเซ็ต" คืน baseline
- `src/features/families/components/family-settings-form.tsx` (`"use client"` leaf) + `family-settings-conflict-notice.tsx`: `TextField` ชื่อ + เขตเวลา (`list="family-settings-timezone-options"` + `<datalist>`), ปุ่ม submit/reset, notices
- `src/features/families/components/family-card.tsx`: เพิ่ม prop `canManageSettings` แสดงลิงก์ "ตั้งค่าครอบครัว" เฉพาะผู้จัดการ; `account-page-view.tsx` คำนวณด้วย `canManageFamilySettings` จาก roles/platformRole ของ viewer

## หลักฐาน

- Unit: **565 passed / 50 skipped** (181 passed / 14 skipped files; +5 tests: `can-manage-family-settings.test.ts` 2, `family-settings-schema.test.ts` 2, `family-settings-form.test.tsx` 1) — `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test`, `pnpm build` ผ่าน; ไม่มี dependency/schema/migration/Worker change
- Targeted browser smoke `smoke-family-settings-ui.mjs` (production build `next start` + dev DB `foundation_dev`; temp family + temp owner `family_owner` + temp viewer `family_viewer`, password hash คัดลอกจาก owner fixture; log `smoke-family-settings-ui-run3.log`) — **PASS**:
  - owner `/account` family card แสดงลิงก์ "ตั้งค่าครอบครัว" → navigate ไป `/families/{id}/settings`; field initial values ถูกต้อง, ปุ่ม submit/reset disabled เมื่อไม่ dirty, datalist ≥5 options
  - empty name + `Mars/Olympus` → client validation errors "กรุณากรอกชื่อครอบครัว" / "เขตเวลาไม่ถูกต้อง กรุณาใช้รหัส IANA เช่น Asia/Bangkok" ตาม copy; reset คืนค่า initial
  - บันทึกชื่อ/เขตเวลาใหม่ (`Asia/Tokyo`) → role=status, DB `name/timezone/settingsRevision=2`, หน้า description อัปเดตผ่าน `router.refresh()`
  - external `UPDATE family` bump revision → submit ชื่อค้าง → 409 conflict notice "ข้อมูลครอบครัวถูกแก้ไขจากที่อื่น"; กด "โหลดข้อมูลล่าสุด" → หน้าแสดงค่าล่าสุด (externalName / Asia/Singapore) และ submit disabled
  - **7 full-page axe states 0 violations**: owner default, validation errors, saved, revision conflict, 200% zoom equivalent (640×450), mobile 390×844, viewer no-access
  - 200% zoom overflow 0; mobile 390 overflow 0; page errors 0
  - viewer `/account` ไม่มีลิงก์ "ตั้งค่าครอบครัว"; เข้า URL ตรงเห็น EmptyState "ไม่มีสิทธิ์แก้ไขการตั้งค่าครอบครัว" + ลิงก์กลับ `/account`, ไม่มีฟอร์ม
  - cleanup temp users/sessions/policy/account/membership/temp family/idempotency/auth_rate_limit; cleanup checker 0 ทุกตัว (`existingMedia` 1); หมายเหตุ: `audit_event` `family_settings_change` ของ temp family เป็น append-only จึงคงอยู่ใน dev DB (ไม่ลบ)
  - run1/run2: smoke selector ไปโดน hidden nav span และ duplicate heading h1/h2 → แก้ selector + ตั้งชื่อการ์ด "ชื่อและเขตเวลาครอบครัว"; run3 ผ่าน
- **ยังไม่รัน:** full e2e/integration/security suites, Firefox/Safari/device/real screen reader/perf, manual keyboard-only flow ของฟอร์มตั้งค่า, UI path ของ platform super admin (helper unit ผ่าน), viewer PATCH error UI (API 403 integration เดิมมี), family switcher UI

## ข้อจำกัด / ต่อไป

- เขตเวลาใช้ text input + datalist suggestions (ไม่ใช่ select รายการ IANA ทั้งหมด) — client/server validate ด้วย `Intl.DateTimeFormat`; ผู้ใช้ต้องพิมพ์ IANA ให้ถูกต้อง (มี suggestion/help)
- "โหลดข้อมูลล่าสุด" ใช้ full page reload เพื่อรับ snapshot/`settingsRevision` ล่าสุด (unsaved values หายตามคาด) ไม่ใช่ partial refresh
- ไม่มี unsaved-changes warning เมื่อออกจากหน้า; dirty state ใช้แค่ disable/reset/submit
- ถ้าสิทธิ์ผู้จัดการถูกถอดระหว่างเปิดฟอร์ม PATCH จะได้ error notice (403) ไม่ auto-redirect; reload จะเห็น no-access state
- `router.refresh()` อัปเดต server-rendered header/description/shell; smoke ตรวจ description; ไม่ได้ทดสอบทุกพื้นที่ที่แสดงชื่อครอบครัว
- superadmin ที่ไม่ได้เป็นสมาชิกไม่เห็น family ใน `/account` (viewer families มาจาก membership) แต่เข้า URL settings ตรงได้ผ่าน `getFamilyContext`; ยังไม่มี family switcher UI
- ยังไม่มี family admin features อื่น (groups/roles/capability/quota/audit) — Phase 2 ยังเปิด; manual screen reader/Firefox/Safari/device/perf/full e2e/integration/security ยังค้าง Phase 6 QA
- งาน IT-016 / IT-014C increment 7 / IT-011 2C / deploy ยังค้างตามเดิม
