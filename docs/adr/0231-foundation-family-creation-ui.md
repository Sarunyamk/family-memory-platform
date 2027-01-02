# ADR-0231 — Foundation management UI: Family creation on `/account`

วันที่: 2027-01-02
สถานะ: implemented + verified + committed 2027-01-02 (code `7a3366b`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0011](0011-single-use-additional-family-creation-grants.md), [ADR-0005](0005-family-groups-audience-and-family-creation.md), [ADR-0184](0184-family-switcher-ui.md), [ADR-0171](0171-family-settings-ui.md), [work-plan.md](../work-plan.md)

## บริบท / ขอบเขต

- Foundation management UI ยังขาด **UI สร้างครอบครัว** (ADR-0184 ระบุ "family creation UI" อยู่ในรายการไม่อยู่ในรอบนั้น) ทั้งที่ API/กติกาพร้อมแล้ว:
  - `POST /api/families` (name, timezone? default Asia/Bangkok; K2 required; active user ที่ไม่มี membership สร้างแรกได้ หรือมี active creation grant)
  - `GET /api/me/family-creation-grants` (รายการ grant ของตน; ใช้ตรวจว่ามีสิทธิ์สร้างเพิ่มหรือไม่)
  - กติกา grant ถูกใช้เมื่อสร้างสำเร็จ; audit `family_create` + `creation_grant_use` โดย backend เดิม
- Increment นี้เป็น **UI-only** บน `/account`: ให้ผู้ใช้ที่มีสิทธิ์เห็นฟอร์มสร้างครอบครัว ใช้ API/ตาราง/service เดิมทั้งหมด — **ไม่มี schema/migration/dependency/API/Worker/backend change**
- ไม่อยู่ในรอบนี้: UI ออก/ถอน creation grant, UI onboarding สร้างครอบครัวแรกแยก, persistent active-family preference

## การตัดสินใจ / Implementation

1. **Server loader (`src/app/account/page.tsx`):** เรียก `listOwnCreationGrants({ db: getPrisma(), actor: session.user })` นับ grant ที่ `status === "unused"` แล้วส่ง `availableCreationGrants` ให้ `AccountPageView` (Server Components First; ไม่มี client fetch เพื่อเช็คสิทธิ์)
2. **Account view (`src/features/families/components/account-page-view.tsx`):** prop `availableCreationGrants?: number` (default 0); แสดง `FamilyCreationCard` เมื่อ `viewer.families.length === 0` (สร้างครอบครัวแรก) หรือ `availableCreationGrants > 0` (มี grant ที่ยังใช้ได้) — ถ้าไม่มีสิทธิ์ไม่แสดงฟอร์ม
3. **Content/schema (`family-creation-content.ts`, `schemas/family-creation-schema.ts` + test):**
   - copy ไทย: title/description (first family vs grant count)/field labels/hints/timezone suggestions/submit/pending/error/forbidden
   - Zod: name trim 1..100, timezone trim valid IANA (`isValidTimeZone`) พร้อม validation copy; default timezone `Asia/Bangkok` (`DEFAULT_FAMILY_TIMEZONE`)
4. **Request/hook (`utils/request-create-family.ts`, `hooks/use-family-creation-form.ts`):**
   - `requestCreateFamily` เรียก `sendJsonEnvelope` POST `/api/families` body `{ name, timezone }` + `Idempotency-Key` UUID (CSRF/same-origin ผ่าน helper เดิม)
   - react-hook-form + zodResolver; error `FAMILY_CREATION_NOT_ALLOWED` → ข้อความเฉพาะ ("ไม่มีสิทธิ์สร้างครอบครัวเพิ่ม..."), error อื่น → `formatApiErrorNotice`
   - สำเร็จ → `router.push('/families/<familyId>/members/new')` (สมมติฐาน UX: พาไปเพิ่มสมาชิกคนแรกของครอบครัวใหม่ทันที; ไม่มี success banner เพราะออกจากหน้า)
5. **Card (`components/family-creation-card.tsx`, `"use client"` leaf + test):**
   - Card + form: TextField ชื่อครอบครัว (`#family-creation-name`, maxLength 100), เขตเวลา (`#family-creation-timezone`, datalist suggestions), error alert `role="alert"`, ปุ่ม "สร้างครอบครัว"/"กำลังสร้างครอบครัว..."
   - แสดงจำนวน grant คงเหลือในคำอธิบาย; ไม่มี raw hex / `if (` / `switch (` ใน TSX
6. **Tests:** schema +2 (trim/valid, empty/invalid timezone), card SSR +2 (first family + grant count), account view +1 (ไม่มี grant ไม่แสดง, มี grant แสดง + จำนวน)

## ไฟล์

- `src/app/account/page.tsx`
- `src/features/families/components/account-page-view.tsx` (+test)
- `src/features/families/components/family-creation-card.tsx` (+test)
- `src/features/families/hooks/use-family-creation-form.ts`
- `src/features/families/schemas/family-creation-schema.ts` (+test)
- `src/features/families/utils/request-create-family.ts`
- `src/features/families/constants/family-creation-content.ts`
- `src/features/families/types.ts` (`CreatedFamilyResult`)
- Docs: ADR-0231, README/STATUS/PROGRESS/work-plan/shared-code-registry/implementation-tasks-draft
- **ไม่มี:** schema/migration/dependency/API/Worker/backend change

## หลักฐาน

- `pnpm format:check` ผ่าน
- `pnpm lint` ผ่าน 0 warnings
- `pnpm typecheck` ผ่าน
- `pnpm test` **775 passed / 79 skipped** (+5 unit)
- `pnpm build` ผ่าน
- Targeted unit (schema + card + account view) **9 passed**
- Browser smoke `smoke-family-creation-ui.mjs` (Playwright Chromium + AxeBuilder, production build + dev DB) — **PASS run4**:
  - fixture: temp user (viewer membership ใน fixture family) + active creation grant 2 ใบ (issued by fixture user)
  - desktop 1280×900: `/account` แสดง heading "สร้างครอบครัวใหม่" + "คุณมีสิทธิ์สร้างครอบครัวเพิ่มได้อีก 2 ครั้ง"; overflow 0; axe 0
  - submit ว่าง → ข้อความ "กรุณากรอกชื่อครอบครัว"; validation state axe 0
  - กรอกชื่อ `ครอบครัวทดสอบสร้าง <id>` + timezone `Asia/Tokyo` → POST `/api/families` **201** → navigate `/families/<id>/members/new` + heading "เพิ่มสมาชิกใหม่"
  - DB: family name/timezone ตรง, membership ของ temp user เป็น `family_owner`, grant 1 ใบ `consumed` + `consumedAt`, อีก 1 ใบ `active`; audit `family_create` 1 + `creation_grant_use` 1 (รวม 2)
  - mobile 390×844: `/account` แสดง "คุณมีสิทธิ์สร้างครอบครัวเพิ่มได้อีก 1 ครั้ง", overflow 0, axe 0
  - axe **3 states 0 violations**, overflow **2 checks 0**, pageErrors 0; cleanup temp family/user/grants/memberships = 0 (audit rows append-only remain ตาม invariant); server log ไม่มี passphrase/username
  - หมายเหตุ run1–3: script cleanup พังเพราะ audit_event append-only + cast text/uuid; แก้ script ให้ไม่ลบ audit และตรวจ grant DB status `consumed` (ไม่ใช่ wire `used`); run3 axe desktop พบ contrast ชั่วคราวระหว่างหน้า page entrance transition → รอ 700ms ก่อนวัด → run4 PASS
- **ยังไม่รัน:** full e2e/integration/security suites, Firefox/Safari/device/manual screen reader; first-family (zero membership) path ไม่ได้ browser smoke (unit render ครอบคลุมเงื่อนไข)

## ข้อจำกัด / ต่อไป

- **Eligibility เป็น server-derived:** `viewer.families.length === 0 || active grant > 0`; server ยังเป็น authority — ถ้า grant ถูกใช้/เพิกถอนระหว่างหน้าเปิดอยู่ การ submit จะได้ 409 `FAMILY_CREATION_NOT_ALLOWED` พร้อมข้อความเฉพาะ (ไม่ auto refresh หน้า)
- **ยังไม่มี UI จัดการ creation grant:** การออก/ถอน grant ยังใช้ API/operator; หน้านี้แสดงเฉพาะจำนวน grant ที่ตนมีและฟอร์มสร้าง כאשרมีสิทธิ์
- **Redirect assumption:** หลังสร้างสำเร็จพาไป `/families/<familyId>/members/new` เพื่อเพิ่มสมาชิกคนแรก; ไม่มีหน้ายืนยัน/success card; ยังไม่มี persistent active-family preference
- **First family path:** UI รองรับ `viewer.families.length === 0` แต่ browser smoke ทดสอบเฉพาะ path ที่มี active grant เพราะ Active User ปกติมี membership อย่างน้อยหนึ่ง Family
- ยังไม่ทำ grant UI, onboarding flow, full e2e/device/perf; งาน IT-016/IT-017/IT-018/IT-024/Ops/production deploy ยังค้างตามเดิม
