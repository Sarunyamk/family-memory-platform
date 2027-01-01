# ADR-0211 — IT-018 increment 4: User self-service privacy requests UI

วันที่: 2027-01-01
สถานะ: implemented + verified + committed 2027-01-01 (code `6af3fe6`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0208](0208-it018-user-privacy-requests-backend-increment-1.md), [ADR-0209](0209-it018-admin-privacy-requests-backend-increment-2.md), [ADR-0210](0210-it018-family-member-privacy-requests-backend-increment-3.md), [api-privacy-request-flow.md](../api-privacy-request-flow.md), [work-plan.md](../work-plan.md)

## บริบท / ขอบเขต

- ต่อจาก IT-018 increment 1–3 เป็น **increment 4 real feature UI** สำหรับผู้ใช้ทั่วไป: หน้า `/account/privacy-requests` ดูคำขอของตนเอง สร้างคำขอใหม่ และยกเลิกคำขอที่ยังเปิดอยู่ พร้อมลิงก์จากการ์ดในหน้า `/account`
- ใช้ API เดิมจาก increment 1 เท่านั้น: `POST /api/me/privacy-requests` (สร้าง, K1 optional แต่ UI ส่ง `Idempotency-Key` UUID ทุกครั้ง), `POST /api/me/privacy-requests/{requestId}/withdraw` (ยกเลิก, K2 required + `expectedRequestRevision`); รายการเริ่มต้นโหลดฝั่ง Server Component ผ่าน `listOwnPrivacyRequests`
- **ไม่มี backend/API/schema/migration/dependency/Worker change**; ไม่มี preview route/mock data; Server Components First (`'use client'` เฉพาะ leaf components/hooks ของ explorer)

## การตัดสินใจ / Implementation

1. **Server page (`src/app/account/privacy-requests/page.tsx`):**
   - `loadViewerPageContext("/account/privacy-requests")` + `listOwnPrivacyRequests({ db: getPrisma(), actor: session.user })` ส่ง initial requester-safe list เข้า `MyPrivacyRequestsExplorer`; `FamilyAppShell activeNav={null}` + back link `/account`; header eyebrow/title/description จาก constants กลาง
   - หน้า `/account` (`AccountPageView`) เพิ่มการ์ด "คำขอความเป็นส่วนตัว" + ลิงก์ `ButtonLink` ไป `/account/privacy-requests` (copy ใน `family-content.ts`; อัปเดต `account-page-view.test.tsx`)
2. **Feature `src/features/privacy-requests/` (client-safe types/content/utils/hooks/components):**
   - `types.ts`: `MyPrivacyRequestView` (requester-safe projection ตาม API), `CreateMyPrivacyRequestFormInput`
   - `constants/privacy-requests-content.ts`: Thai copy กลาง + `PRIVACY_REQUEST_STATE_META` (label/tone ต่อ state ครบ 7 สถานะ) + `PRIVACY_REQUEST_TYPE_LABELS` (6 ประเภท)
   - `utils/is-privacy-request-open-state.ts` ใช้ `PRIVACY_REQUEST_OPEN_STATES` จาก domain; `request-create-own-privacy-request.ts` / `request-withdraw-own-privacy-request.ts` ใช้ `sendJsonEnvelope` เดิม (CSRF header, same-origin, envelope parsing)
   - `hooks/use-my-privacy-requests.ts`: เก็บ list state; create/withdraw เรียก API พร้อม `crypto.randomUUID()` เป็น `Idempotency-Key`; สำเร็จ upsert จาก response (สร้างใหม่ prepend, withdrawal replace ตาม `requestId`)
   - `hooks/use-privacy-request-create-form.ts`: type (default `access_export`) + optional summary trim ≤ `PRIVACY_REQUEST_SUMMARY_MAX_LENGTH` (1000) จาก domain constant; `PRIVACY_REQUEST_OPEN` → ข้อความอธิบายว่ามีคำขอเปิดอยู่แล้ว; error อื่นใช้ `formatApiErrorNotice`; สำเร็จล้าง summary + แสดง success notice
   - `hooks/use-privacy-request-withdraw.ts`: inline confirm ใช้ `useInlineConfirmDialog` เดิม (focus ปุ่มยกเลิกบน dialog, Tab trap, Escape ปิด+คืน focus trigger); สำเร็จแสดง success notice; `REVISION_CONFLICT`/`STATE_CONFLICT` → conflict panel พร้อมปุ่มโหลดข้อมูลล่าสุด (`window.location.reload()`); error อื่นแสดง alert
   - Components (ไม่มี `if (`/`switch (` ใน `.tsx`, ใช้ tokens/primitive เดิม `Card`/`Button`/`TextAreaField`/`Badge`/`EmptyState`):
     - `privacy-request-create-card.tsx`: type `<select>` + `TextAreaField` (maxLength 1000, hint บอกจำนวนตัวอักษร) + SLA/pause notice + submit button + success/error notice (focus success ด้วย `role="status"` `tabIndex={-1}`)
     - `privacy-request-card.tsx`: การ์ดคำขอแสดงประเภท/สถานะ badge/summary/targetRefs/outcome/resolvedAt/createdAt/slaTargetAt, note เมื่อ `awaiting_requester`, note ว่ายกเลิกได้เมื่อยังเปิด, ปุ่มยกเลิก + alertdialog confirmation (focus success notice หลังยกเลิกสำเร็จ)
     - `my-privacy-requests-explorer.tsx`: ประกอบ create card + list card/empty state
   - ไม่แสดง `assignedRole`/`openKey`/SLA pause internals (client type มีเฉพาะ field ของ requester-safe projection)
3. **Tests:** unit open-state classifier 2, explorer static render 3 (empty/open/awaiting+resolved), create card static render 1 (6 ประเภท, maxLength 1000, hint 1,000), account page link +1; รวม +7 passed
4. **Accessibility/mobile:** mobile-first layout classes เดิม, labels ผูก input/select, `aria-describedby` ผ่าน primitive, `role="status"`/`role="alert"`/`role="alertdialog"` + `aria-labelledby`, focus management ผ่าน `useInlineConfirmDialog` + focus success notice, keyboard path ตรวจใน browser smoke, axe 0 violations 6 states (desktop empty/create/withdraw dialog/after withdraw + mobile 390 + 200% zoom) และ overflow 0 ทุกจุด

## ไฟล์

- Page: `src/app/account/privacy-requests/page.tsx`
- Feature: `src/features/privacy-requests/types.ts`, `constants/privacy-requests-content.ts`, `utils/is-privacy-request-open-state.ts` (+test), `utils/request-create-own-privacy-request.ts`, `utils/request-withdraw-own-privacy-request.ts`, `hooks/use-my-privacy-requests.ts`, `hooks/use-privacy-request-create-form.ts`, `hooks/use-privacy-request-withdraw.ts`, `components/privacy-request-create-card.tsx` (+test), `components/privacy-request-card.tsx`, `components/my-privacy-requests-explorer.tsx` (+test)
- Account link: `src/features/families/constants/family-content.ts`, `src/features/families/components/account-page-view.tsx` (+test)
- Docs: ADR-0211, README/STATUS/PROGRESS/work-plan/shared-code-registry/implementation-tasks-draft
- **ไม่มี:** backend/API/schema/migration/dependency/Worker change; ไม่มี preview route

## หลักฐาน

- Checks: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test` **713 passed / 70 skipped** (+7 passed จาก 706/70), `pnpm build` ผ่าน
- Browser smoke `smoke-privacy-requests-ui.mjs` (Playwright Chromium + AxeBuilder, production build + dev DB + temp user):
  - `/account` แสดงลิงก์ "จัดการคำขอความเป็นส่วนตัว" → `/account/privacy-requests`; หน้าใหม่ heading/empty state/form ครบ
  - create `correction` + summary "ขอแก้ไขชื่อเล่น" → success status + การ์ด "ขอแก้ไขข้อมูล"/"รับเรื่องแล้ว"/SLA target/ปุ่มยกเลิก; DB row requesterKind user/channel in_app_user/state received/revision 1/openKey non-null
  - duplicate type เดิม → ข้อความ dedupe ที่เป็นมิตร, DB count ยัง 1
  - withdraw dialog ด้วยคีย์บอร์ด: focus ปุ่ม "ไม่ใช่ ตอนนี้" ตอนเปิด, Tab ไป "ยืนยันยกเลิกคำขอ", Shift+Tab กลับ, Escape ปิด + คืน focus trigger + DB ยัง received; เปิดใหม่ + confirm → success notice + badge "ยกเลิกแล้ว" + ปุ่มยกเลิกหาย + DB state withdrawn/revision 2/openKey null + focus ไปที่ success notice (`privacy-request-withdraw-success-...`)
  - mobile 390: สร้าง `access_export` สำเร็จ, overflow 0, axe 0; 200% zoom (640x450 deviceScaleFactor 2): แสดงรายการ, overflow 0, axe 0
  - axe **6 states 0 violations**; overflow **5 checks 0**; pageErrors 0; cleanup clean (leftoverUsers/Requests/Sessions/Idempotency/rateLimit = 0); server log ไม่มี session/csrf/passphrase
  - หมายเหตุ: smoke script run แรกพังที่ selector `getByText("ขอสำเนาข้อมูล")` ชน `<option>` กับ `<h3>` (ตัวแอปไม่ได้ผิด) → แก้ selector เป็น `getByRole("heading", ...)` แล้ว PASS รอบสุดท้าย

## ข้อจำกัด / ต่อไป

- **ยังไม่มี:** UI เลือก `targetRefs` (ส่งเฉพาะ type/summary; API ยังรองรับ targetRefs), หน้า detail แยก (ใช้ข้อมูลเต็มจาก list projection), pagination (API คืนคำขอของผู้ใช้ทั้งหมด), admin/family privacy request management UI (increment ถัดไป), UI จัดการ side effects/export/delete/hide/consent hold, retention/purge Ops20
- Conflict panel ใช้ `window.location.reload()` (เหมือน storage request UI) ไม่ได้ refetch เฉพาะรายการ; success notice หลังยกเลิกซ่อนไม่ได้จนกว่าจะเปลี่ยนหน้า/reload (เหมือนแนวทาง storage UI)
- ไม่มี browser smoke สำหรับ Firefox/Safari/real device/manual screen reader ตามข้อจำกัดเดิม; full e2e suite ไม่ได้รัน (ตามคำสั่งผู้ใช้ 2026-12-25)
