# ADR-0213 — IT-018 increment 6: Family Owner/Editor privacy request UI

วันที่: 2027-01-01
สถานะ: implemented + verified + committed 2027-01-01 (code `5b88d54`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0210](0210-it018-family-member-privacy-requests-backend-increment-3.md), [ADR-0211](0211-it018-user-privacy-requests-ui.md), [ADR-0212](0212-it018-admin-privacy-requests-ui.md), [api-privacy-request-flow.md](../api-privacy-request-flow.md), [work-plan.md](../work-plan.md)

## บริบท / ขอบเขต

- ต่อจาก IT-018 increment 1–5 เป็น **increment 6 real feature UI** สำหรับ Family Owner/Editor (FO/Editor): หน้า `/families/[familyId]/privacy-requests` ดูคำขอของสมาชิกที่ไม่มีบัญชีผู้ใช้ ส่งคำขอแทนสมาชิก คัดกรอง และยกเลิกคำขอที่ยังเปิดอยู่
- ใช้ API เดิมจาก ADR-0210 เท่านั้น: `POST /api/families/{familyId}/privacy-requests` (create; UI ส่ง `Idempotency-Key` UUID), `POST .../{requestId}/triage` (K1 optional + UUID key), `POST .../{requestId}/withdraw` (K2 required + UUID key + `expectedRequestRevision`)
- รายการเริ่มต้น + ตัวเลือกสมาชิก (เฉพาะสมาชิกที่ไม่มีบัญชีผู้ใช้และไม่ถูกลบ) โหลดฝั่ง Server Component ผ่าน loader ใหม่ที่อ่านตารางเดิม (ไม่เพิ่ม/แก้ API) — หลัง create/triage/withdraw ใช้ response จาก API อัปเดต state ของ client
- เพิ่มลิงก์จาก `FamilyCard` (หน้า `/account` ส่วนครอบครัวของคุณ) เฉพาะ role `family_owner`/`family_editor`
- **ไม่มี backend/API/schema/migration/dependency/Worker change**; ไม่มี preview route/mock data; Server Components First (`'use client'` เฉพาะ explorer/create card/request card/hooks)

## การตัดสินใจ / Implementation

1. **Route/page + loader:**
   - `src/features/family-privacy-requests/server/load-family-privacy-requests-page-data.ts`: ใช้ `requireActiveFamilyMembership` + `resolveFamilyPrivacyRole` (owner/editor); viewer/role อื่นคืน `{ canAccess: false }`; อ่าน `privacyRequest` เฉพาะ `familyId + requesterKind member_without_user + channel in_app_family` เรียง `createdAt desc, id desc` แล้ว map ด้วย `toPrivacyRequestView` (requester-safe); อ่าน `member` ที่ `deletedAt: null, ownerUserId: null` เรียง nickname/id เป็นตัวเลือกฟอร์ม
   - `src/app/families/[familyId]/privacy-requests/page.tsx` (Server Component) ใช้ `loadFamilyPageContext` (non-member ได้ 404 generic) + `FamilyAppShell`; ถ้า `canAccess: false` แสดง EmptyState no-access; header มี back link `/account` + ชื่อครอบครัว; เนื้อหาเป็น `FamilyPrivacyRequestsExplorer`
   - `FamilyCard` เพิ่มลิงก์ `/families/{id}/privacy-requests` เมื่อ `canHelpFamilyPrivacyRequests(family.roles)` (owner/editor; util ใหม่ `src/features/families/utils/can-help-family-privacy-requests.ts`) + copy `familyPrivacyRequestsLinkLabel` ใน `family-content.ts`
2. **Feature `src/features/family-privacy-requests/`:**
   - `types.ts`: `FamilyPrivacyRequestView` (requester-safe projection ตาม API), `FamilyPrivacyMemberOption`, `CreateFamilyPrivacyRequestFormInput`
   - `constants/family-privacy-requests-content.ts`: Thai copy กลางทั้งหมด (create/list/card/actions/conflict/state notes/error messages)
   - `utils/`: `request-create-family-privacy-request.ts`, `request-triage-family-privacy-request.ts`, `request-withdraw-family-privacy-request.ts` (`sendJsonEnvelope`), `resolve-family-privacy-state-note.ts`
   - `hooks/use-family-privacy-requests.ts`: list state; create prepend, triage/withdraw replace ตาม `requestId`; ทุก mutation ใช้ `crypto.randomUUID()` เป็น `Idempotency-Key`
   - `hooks/use-family-privacy-request-create-form.ts`: default member = สมาชิกคนแรก; validate member ต้องมี + summary trim ≤ `PRIVACY_REQUEST_SUMMARY_MAX_LENGTH` (1000); `PRIVACY_REQUEST_OPEN` → ข้อความ dedupe ที่เป็นมิตร; สำเร็จล้าง summary + success notice
   - `hooks/use-family-privacy-request-actions.ts`: per-card `triage`/`withdraw` pending เดียว; conflict (`REVISION_CONFLICT`/`STATE_CONFLICT`) → conflict panel + reload; withdraw confirm ใช้ `useInlineConfirmDialog` (focus cancel, Tab trap, Escape restore)
   - Components (ไม่มี `if (`/`switch (` ใน `.tsx`; ใช้ tokens/primitive เดิม):
     - `family-privacy-request-create-card.tsx`: ถ้าไม่มีสมาชิกที่ไม่มีบัญชี → EmptyState; ไม่งั้นฟอร์ม member select + type select (6 ประเภทจาก shared labels) + summary `TextAreaField` (maxLength 1000, hint 1,000) + notice + submit + success (`role="status"` focus) / error notices
     - `family-privacy-request-card.tsx`: requester-safe fields (summary/targetRefs/outcome/resolvedAt/created/SLA), Badge state, state note; open state → ปุ่ม triage เฉพาะ `received` + ปุ่มยกเลิก + alertdialog confirmation; closed → ไม่มี action; error/conflict notices
     - `family-privacy-requests-explorer.tsx`: success banner (`#family-privacy-requests-success`, role status, tabIndex -1, focus เมื่อเปลี่ยน), create card, list card + EmptyState
3. **Tests:** `family-privacy-requests-explorer.test.tsx` +5 (no members; create form options/limit; received triage+withdraw; triage withdraw-only; closed no actions) + `family-card.test.tsx` +1 (owner/editor เห็นลิงก์, viewer ไม่เห็น)

## ไฟล์

- Page/loader: `src/app/families/[familyId]/privacy-requests/page.tsx`, `src/features/family-privacy-requests/server/load-family-privacy-requests-page-data.ts`
- Feature: `src/features/family-privacy-requests/` — `types.ts`, `constants/family-privacy-requests-content.ts`, `utils/` 4 ไฟล์, `hooks/` 3 ไฟล์, `components/` 3 ไฟล์ (+test)
- Family link: `src/features/families/components/family-card.tsx` (+test), `src/features/families/constants/family-content.ts`, `src/features/families/utils/can-help-family-privacy-requests.ts`
- Docs: ADR-0213, README/STATUS/PROGRESS/work-plan/shared-code-registry/implementation-tasks-draft
- **ไม่มี:** backend/API/schema/migration/dependency/Worker change; ไม่มี preview route

## หลักฐาน

- Checks: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test` **724 passed / 70 skipped** (+6 passed จาก 718/70), `pnpm build` ผ่าน
- Browser smoke `smoke-family-privacy-requests-ui.mjs` (Playwright Chromium + AxeBuilder, production build + dev DB + temp family/owner/editor/viewer + linked/unlinked members) **PASS run1**:
  - editor `/account` เห็นลิงก์ "คำขอความเป็นส่วนตัว" → `/families/{familyId}/privacy-requests`; หน้าแสดงชื่อครอบครัว, empty state, ฟอร์ม; ตัวเลือกสมาชิกมีเฉพาะ unlinked (ลุงสมชาย/ป้าสมศรี) ไม่มี linked member; overflow 0, axe 0
  - create `correction` + summary → success notice + การ์ด "ขอแก้ไขข้อมูล"/"รับเรื่องแล้ว"/SLA/ปุ่ม triage+withdraw; DB row requesterKind member_without_user/channel in_app_family/requesterUserId null/subjectMemberId/familyId/submittedByUserId editor/state received/rev1/openKey `member:<id>:correction:`
  - duplicate ประเภทเดิม → ข้อความ dedupe, DB count ยัง 1
  - triage → badge "กำลังคัดกรอง", focus `#family-privacy-requests-success`, DB state triage/assignedRole family_editor/firstResponseAt/rev2, ปุ่ม triage หาย; overflow 0, axe 0
  - withdraw alertdialog ด้วยคีย์บอร์ด: focus cancel/Tab trap/Shift+Tab/Escape restore (DB ยัง triage) → confirm → success banner "ยกเลิกคำขอแล้ว" + badge "ยกเลิกแล้ว" + focus banner; DB state withdrawn/rev3/openKey null; ปุ่ม action หาย
  - mobile 390: สร้าง `deletion` ให้สมาชิกคนที่ 2 สำเร็จ, overflow 0, axe 0; 200% zoom: overflow 0, axe 0
  - viewer: `/account` ไม่มีลิงก์; หน้า family privacy แสดง no-access EmptyState, ไม่มีฟอร์ม; overflow 0, axe 0
  - axe **7 states 0 violations**; overflow **5 checks 0**; pageErrors 0; cleanup clean (users/families/requests/sessions/idempotency/rateLimit = 0); server log ไม่มี secrets

## ข้อจำกัด / ต่อไป

- **ยังไม่มี:** UI เลือก `targetRefs` (ส่ง member/type/summary), หน้า detail แยก/เรียก GET detail, pagination หรือตัวกรองรายการ (loader ดึงคำขอ family-scoped ทั้งหมด), family-side `await-requester/start/resolve/reject` (SA จัดการผ่าน admin UI), UI สำหรับคำขอของ Member ที่ผูก User (403 ตาม backend), การจัดการ side effects/export/delete/hide/consent hold, retention/purge Ops20
- หลัง SA อัปเดตสถานะคำขอจากหน้าอื่น ผู้ใช้ต้อง reload หน้าเพื่อเห็นสถานะล่าสุด; conflict panel ใช้ `window.location.reload()`; ไม่มี realtime push
- รายการไม่จำกัดจำนวน (backend ไม่มี family list pagination) — อาจต้องเพิ่ม limit/pagination ใน increment ถัดไปหากข้อมูลมาก
- ไม่มี browser smoke สำหรับ Firefox/Safari/real device/manual screen reader; full e2e suite ไม่ได้รัน (ตามคำสั่งผู้ใช้ 2026-12-25)
