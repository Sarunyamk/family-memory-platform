# ADR-0232 — Foundation management UI: Creation grant issue/revoke on family access page

วันที่: 2027-01-02
สถานะ: implemented + verified + committed 2027-01-02 (code `4108087`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0231](0231-foundation-family-creation-ui.md), [ADR-0011](0011-single-use-additional-family-creation-grants.md), [ADR-0180](0180-family-roles-and-capability-overrides-ui.md), [ADR-0005](0005-family-groups-audience-and-family-creation.md), [work-plan.md](../work-plan.md)

## บริบท / ขอบเขต

- ต่อจาก ADR-0231 (family creation UI): ผู้ใช้ที่มี active creation grant สร้างครอบครัวเพิ่มได้แล้ว แต่ยังไม่มี UI ให้ Family Owner/Platform Super Admin **ออกหรือเพิกถอน creation grant** (เดิมใช้ API/operator เท่านั้น)
- Increment นี้เพิ่มส่วน **“สิทธิ์สร้างครอบครัวเพิ่ม”** ในหน้า `/families/[familyId]/access` โดยใช้ mutation API เดิมเท่านั้น:
  - `POST /api/families/[familyId]/creation-grants` (`{ username }`, K2 + Idempotency-Key + fresh session + CSRF)
  - `DELETE /api/families/[familyId]/creation-grants/[grantId]` (K2 + Idempotency-Key + fresh session + CSRF → 204)
- เพื่อแสดงรายการที่ออกจากครอบครัวนี้ เพิ่ม server-only service `listFamilyCreationGrants` (ตรวจ `requireFamilyManager` = Family Owner/SA; metadata เท่านั้น; ไม่เพิ่ม public API route/contract)
- **ไม่มี** schema/migration/dependency/API route/Worker/backend mutation change; UI ใช้ Server Components First (`AccessExplorer` client leaf เดิม + section ใหม่)
- ไม่อยู่ในรอบนี้: pagination/load more ของรายการ grant, user directory/autocomplete, หน้า grant management แยก, first-family onboarding UI

## การตัดสินใจ / Implementation

1. **Server read (`src/server/families/creation-grants.ts`):** `listFamilyCreationGrants({ actor, db, familyId })` → ตรวจ UUID + `requireFamilyManager` → query `creationGrant` where `familyId` เรียงใหม่→เก่า limit 100 → projection `{ grantId, issuedToUserId, issuedToUsername, status (unused/used/revoked), createdAt, consumedAt, revokedAt }` (ไม่มี secret/token)
2. **Access loader/page:** `loadFamilyAccessPageData` โหลด `creationGrants` เพิ่มใน `Promise.all`; `/families/[familyId]/access` ส่ง `initialCreationGrants` เข้า `AccessExplorer`; `AccessExplorer` แสดง `<CreationGrantSection>` ต่อจาก override list
3. **Types/content:** `AccessCreationGrant`/`IssuedCreationGrantResult`; `CREATION_GRANT_STATUS_META` (unused primary / used success / revoked neutral) + Thai copy ทั้งหมดใน `access-content.ts`
4. **Request utils:** `request-issue-creation-grant.ts` (`sendJsonEnvelope` POST + UUID key), `request-revoke-creation-grant.ts` (DELETE + `Idempotency-Key` + CSRF; 204 → ok null)
5. **UI components:**
   - `creation-grant-section.tsx` (`"use client"`): ฟอร์ม `#creation-grant-username` (label/hint/error; validation ตาม `AUTH_POLICY` 3–30 `a-zA-Z0-9_.`) → POST; สำเร็จเพิ่มรายการใหม่บนสุด + role=status; error ผ่าน `formatApiErrorNotice`; list + EmptyState; ไม่มี `if (`/`switch (` ใน TSX
   - `creation-grant-item.tsx`: การ์ดผู้รับ (username) + วันที่ออก (Asia/Bangkok) + Badge สถานะ; ปุ่มเพิกถอนเฉพาะ `unused`; inline `role="alertdialog"` ยืนยันด้วย `useInlineConfirmDialog` (focus cancel, Tab trap, Escape ยกเลิก, คืน focus trigger); DELETE สำเร็จ → อัปเดตสถานะเป็น revoked ในรายการ + role=status ที่ section; error alert
6. **Tests:** `creation-grant-section.test.tsx` 2 tests (empty form, list + revoke only unused); `access-explorer.test.tsx` เพิ่ม prop + assert section heading

## ไฟล์

- `src/server/families/creation-grants.ts` (`listFamilyCreationGrants`)
- `src/features/access/server/load-family-access-page-data.ts`, `src/app/families/[familyId]/access/page.tsx`
- `src/features/access/types.ts`, `constants/access-content.ts`
- `src/features/access/utils/request-issue-creation-grant.ts`, `request-revoke-creation-grant.ts`
- `src/features/access/components/creation-grant-section.tsx` (+test), `creation-grant-item.tsx`, `access-explorer.tsx` (+test)
- Docs: ADR-0232, README/STATUS/PROGRESS/work-plan/shared-code-registry/implementation-tasks-draft
- **ไม่มี:** schema/migration/dependency/API route/Worker/backend mutation change

## หลักฐาน

- `pnpm format:check` ผ่าน
- `pnpm lint` ผ่าน 0 warnings
- `pnpm typecheck` ผ่าน
- `pnpm test` **777 passed / 79 skipped** (+2 unit)
- `pnpm build` ผ่าน
- Targeted unit: `creation-grant-section.test.tsx` 2 + `access-explorer.test.tsx` 3 + `globals.test.ts` (ไม่มี if/switch ใน TSX) ผ่าน
- Browser smoke `smoke-creation-grants-ui.mjs` (Playwright Chromium + AxeBuilder, production build + dev DB) — **PASS run2**:
  - fixture: temp owner + temp source family + temp target user (active)
  - desktop 1280×900: `/families/<source>/access` แสดง heading “สิทธิ์สร้างครอบครัวเพิ่ม”; empty list; overflow 0; axe 0
  - submit ว่าง → “กรุณากรอกชื่อผู้ใช้”; axe 0
  - กรอก target username → POST `/creation-grants` **201** → role=status “ออกสิทธิ์ให้ ... แล้ว”, list มี “ผู้รับ: ...”, DB `status=active`, audit `creation_grant_issue` = 1
  - click “เพิกถอนสิทธิ์” → alertdialog เปิด → กด Escape → dialog ปิด + DB ยัง `active`; เปิดใหม่ → “ยืนยันเพิกถอนสิทธิ์” → DELETE **204** → role=status, DB `status=revoked` + `revokedAt`, audit `creation_grant_revoke` = 1, ปุ่มเพิกถอนหาย
  - mobile 390×844: section แสดง, overflow 0, axe 0
  - axe **4 states 0 violations**, overflow **3 checks 0**, pageErrors 0; cleanup temp family/users/grants/memberships = 0 (audit rows append-only remain); server log ไม่มี passphrase/username
  - หมายเหตุ: smoke run1 PASS; หลัง refactor TSX เพื่อเลี่ยง `if (` ตาม `globals.test.ts` ได้ build + smoke run2 PASS ซ้ำ
- **ยังไม่รัน:** full e2e/integration/security suites, Firefox/Safari/device/manual screen reader

## ข้อจำกัด / ต่อไป

- รายการแสดงเฉพาะ grant ที่ `familyId` = ครอบครัวปัจจุบัน (ที่ออกจากครอบครัวนี้) limit 100 รายการ ไม่มี pagination/load more; grant เก่าที่ออกโดยครอบครัวอื่นไม่แสดง
- ต้องพิมพ์ username ผู้รับตรงตัว ไม่มี directory/autocomplete (ตาม contract ไม่มี user search); ถ้าไม่พบผู้ใช้หรือไม่ active → server 404 แสดง generic error
- หลังออก/เพิกถอนอัปเดต state ในหน้าเท่านั้น (ไม่ refetch จาก server); ถ้ามีผู้อื่นแก้พร้อมกัน หน้าเดิมอาจแสดงสถานะไม่ล่าสุดจน reload — server ยังเป็น authority
- endpoint ใช้ `requireFreshUserSession`; UI แสดง error จาก server ตามปกติ ไม่มี pre-warning/reauth flow แยก
- revoke ทำได้เฉพาะ `unused`; grant ที่ `used`/`revoked` แสดงสถานะอ่านอย่างเดียว
- งาน Foundation UI อื่น/full e2e/device/perf/Ops/deploy ยังค้างตามเดิม
