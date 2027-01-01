# ADR-0212 — IT-018 increment 5: Super Admin privacy request management UI

วันที่: 2027-01-01
สถานะ: implemented + verified + committed 2027-01-01 (code `0ec620a`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0209](0209-it018-admin-privacy-requests-backend-increment-2.md), [ADR-0211](0211-it018-user-privacy-requests-ui.md), [api-privacy-request-flow.md](../api-privacy-request-flow.md), [work-plan.md](../work-plan.md)

## บริบท / ขอบเขต

- ต่อจาก IT-018 increment 1–4 เป็น **increment 5 real feature UI** สำหรับ Super Admin: หน้า `/admin/privacy-requests` ดูรายการคำขอ (ตัวกรอง + โหลดเพิ่ม) ตรวจรายละเอียด และดำเนินการตาม state machine ผ่าน API เดิมจาก ADR-0209
- ใช้ API เดิมเท่านั้น: `GET /api/admin/privacy-requests` (filters state/type/requesterKind + cursor/limit), `POST .../{requestId}/triage|await-requester|start|resolve|reject|withdraw` (UI ส่ง `Idempotency-Key` UUID ทุก mutation; K2 required ตาม endpoint)
- เพิ่มลิงก์เข้าหน้าจาก `/account` (การ์ดเฉพาะ Super Admin) และ cross-link ระหว่าง `/admin/accounts`, `/admin/storage`, `/admin/privacy-requests`
- **ไม่มี backend/API/schema/migration/dependency/Worker change**; ไม่มี preview route/mock data; Server Components First (`'use client'` เฉพาะ explorer/card/hooks)

## การตัดสินใจ / Implementation

1. **Server page + loader:**
   - `src/features/admin/server/load-admin-privacy-requests-page-data.ts` ตรวจ `isPlatformSuperAdmin`; ถ้าไม่ใช่คืน `{ canAccess: false }` (หน้าแสดง EmptyState ไม่เปิดเผยข้อมูล) ถ้าใช่เรียก `listAdminPrivacyRequests({ limit: 20 })` ผ่าน service เดิม; catch `ApiError` 403 เป็น no-access
   - `src/app/admin/privacy-requests/page.tsx` (Server Component) ใช้ `FamilyAppShell` + links กลับ `/account`/`/admin/accounts`/`/admin/storage` + `AdminPrivacyRequestsExplorer`
   - `/account` เพิ่มการ์ด admin "คำขอความเป็นส่วนตัว (ผู้ดูแลระบบ)" → `/admin/privacy-requests` (label ลิงก์ "จัดการคำขอในฐานะผู้ดูแลระบบ" แยกจากลิงก์ผู้ใช้ "จัดการคำขอความเป็นส่วนตัว" เพื่อไม่ให้ชื่อชนกัน); `/admin/accounts` + `/admin/storage` เพิ่มลิงก์มาหน้าใหม่
2. **Shared refactor (UI-only):**
   - ย้าย `PRIVACY_REQUEST_STATE_META` และ `PRIVACY_REQUEST_TYPE_LABELS` → `src/lib/constants/privacy-request-status.ts` ใช้ร่วม user UI (`src/features/privacy-requests`) และ admin UI
   - ย้าย `isPrivacyRequestOpenState` (+test) → `src/lib/privacy/is-privacy-request-open-state.ts` ใช้ร่วมทั้งสองฝั่ง
3. **Admin feature (`src/features/admin/`):**
   - `types.ts`: `AdminPrivacyRequestView` (staff projection + `assignedRole`), `AdminPrivacyRequestListData`/`PageInfo`, `AdminPrivacyRequestFilters`
   - `constants/admin-privacy-requests-content.ts`: Thai copy กลางทั้งหมด + label map `requesterKind`/`channel` (ไม่ hardcode ใน component)
   - `utils/`: request helper แยกไฟล์ต่อ action — `request-list-admin-privacy-requests.ts` (`getJsonEnvelope`), `request-triage/await-requester/start/resolve/reject/withdraw-admin-privacy-request.ts` (`sendJsonEnvelope` + body fields ตาม contract); `resolve-admin-privacy-state-note.ts`; `format-optional-privacy-date.ts`
   - `hooks/use-admin-privacy-requests-explorer.ts`: initial list/pageInfo จาก server; draft filters (state/type/requesterKind) → apply/reset เรียก GET ใหม่ limit 20; load more ด้วย cursor; `replaceRequest` อัปเดตการ์ดจาก response; success banner message; filter/loadMore error handling
   - `hooks/use-admin-privacy-request-actions.ts`: per-card actions + validation ฝั่ง client (reason required ≤500, resolve outcomeCode required ≤64/outcomeSummary ≤1000, reject ต้องมี outcomeCode หรือ outcomeSummary, reason ≤500, ใช้ domain constants `PRIVACY_REQUEST_*_MAX_LENGTH`); pending action เดียวต่อการ์ด; `REVISION_CONFLICT`/`STATE_CONFLICT` → conflict panel + reload; success → `onUpdated` + success banner; withdraw confirm ใช้ `useInlineConfirmDialog` (focus cancel, Tab trap, Escape restore)
   - `components/admin-privacy-request-card.tsx`: แสดง requestId, ประเภท, Badge สถานะ, requesterKind/channel labels, requesterUserId/subjectMemberId/familyId/submittedByUserId, assignedRole, summary, targetRefs, SLA target/firstResponse/resolvedAt, outcomeCode/outcomeSummary (เมื่อมี), createdAt/updatedAt/revision + state note; action panel เฉพาะ open state:
     - `received` → ปุ่ม triage
     - `triage` → ปุ่ม start + ฟอร์ม await-requester + ฟอร์ม reject
     - `awaiting_requester` → ปุ่ม start + ฟอร์ม reject
     - `in_progress` → ฟอร์ม resolve + ฟอร์ม reject
     - open + `requesterKind !== "user"` → ปุ่ม admin withdraw (พร้อม alertdialog) ; open + user → แสดงข้อความว่าต้องให้เจ้าของคำขอยกเลิกเอง (ไม่มีปุ่ม)
     - closed → แสดง note ปิดคำขอ ไม่มี action controls
   - `components/admin-privacy-requests-explorer.tsx`: success banner (`#admin-privacy-requests-success`, `role="status"`, `tabIndex={-1}`, focus เมื่อเปลี่ยน), filter card (3 selects + apply/reset + error retry), list card (EmptyState/การ์ด/load more + error retry)
   - ไม่มี `if (`/`switch (` ใน `.tsx`; ใช้ tokens/primitive เดิม; ไม่มี raw hex
4. **Tests:** `admin-privacy-requests-explorer.test.tsx` +5 (filters/empty; received user card triage-only + blocked withdraw note; triage contact controls start/await/reject/withdraw; in-progress member resolve/reject/withdraw; closed no actions + load more) + ปรับ account-page-view.test ให้ตรวจ admin link; ย้าย open-state test ไป shared (+2 เดิม)

## ไฟล์

- Shared: `src/lib/constants/privacy-request-status.ts`, `src/lib/privacy/is-privacy-request-open-state.ts` (+test); ปรับ import ใน `src/features/privacy-requests/constants/privacy-requests-content.ts`, `components/privacy-request-card.tsx`, `components/privacy-request-create-card.tsx`; ลบไฟล์ util/test เดิมใน `src/features/privacy-requests/utils/`
- Admin UI: `src/app/admin/privacy-requests/page.tsx`, `src/features/admin/server/load-admin-privacy-requests-page-data.ts`, `components/admin-privacy-requests-explorer.tsx` (+test), `components/admin-privacy-request-card.tsx`, `constants/admin-privacy-requests-content.ts`, `hooks/use-admin-privacy-requests-explorer.ts`, `hooks/use-admin-privacy-request-actions.ts`, `utils/` 9 ไฟล์, `types.ts`
- Links: `src/features/families/components/account-page-view.tsx` (+test), `src/features/families/constants/family-content.ts`, `src/app/admin/accounts/page.tsx`, `src/app/admin/storage/page.tsx`, `src/features/admin/constants/admin-accounts-content.ts`, `admin-storage-content.ts`
- Docs: ADR-0212, README/STATUS/PROGRESS/work-plan/shared-code-registry/implementation-tasks-draft
- **ไม่มี:** backend/API/schema/migration/dependency/Worker change; ไม่มี preview route

## หลักฐาน

- Checks: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test` **718 passed / 70 skipped** (+5 passed จาก 713/70), `pnpm build` ผ่าน
- Browser smoke `smoke-admin-privacy-requests-ui.mjs` (Playwright Chromium + AxeBuilder, production build + dev DB + temp SA/user):
  - SA `/account` มีลิงก์ "จัดการคำขอในฐานะผู้ดูแลระบบ" → `/admin/privacy-requests`; หน้าแสดงรายการที่ seed (contact 3 + user 1), overflow 0, axe 0
  - filter state=resolved → empty state; reset → รายการกลับมา
  - lifecycle contact A: triage → focus success banner `#admin-privacy-requests-success` + DB state triage/assignedRole platform_super_admin; await-requester empty reason → field error โดยไม่เรียก API; fill reason → awaiting_requester + DB slaPausedAt/slaPauseUsed; start → in_progress + DB SLA target เลื่อน; resolve empty outcomeCode → field error; fill export_ready/summary → resolved + DB outcome/openKey null/resolvedAt/rev5 + audit transitions 4 + action panel หาย
  - reject contact B: validation ต้องมี outcomeCode หรือ outcomeSummary → fill summary/reason → rejected + DB outcomeSummary/openKey null/resolvedAt null + audit reason
  - withdraw contact C alertdialog ด้วยคีย์บอร์ด: focus cancel/Tab trap/Shift+Tab/Escape restore (DB ยัง received) → confirm → withdrawn rev2/openKey null
  - user request card: แสดง blocked note, ไม่มีปุ่ม admin withdraw
  - non-SA: `/account` ไม่มี admin link; `/admin/privacy-requests` แสดง no-access EmptyState; overflow 0, axe 0
  - mobile 390 + 200% zoom: overflow 0, axe 0; axe **6 states 0 violations**; overflow **4 checks 0**; pageErrors 0; cleanup clean (users/requests/sessions/idempotency/rateLimit = 0); server log ไม่มี secrets
  - หมายเหตุ: smoke run แรกพบชื่อลิงก์ admin ชนกับลิงก์ผู้ใช้บน `/account` (count 2) → เปลี่ยน label admin เป็น "จัดการคำขอในฐานะผู้ดูแลระบบ" (code fix + test) แล้ว PASS รอบสุดท้าย

## ข้อจำกัด / ต่อไป

- **ยังไม่มี:** ฟอร์ม admin intake (สร้างคำขอช่องทาง email/contact ผ่าน UI — ยังใช้ API/manual), ตัวกรอง familyId/subjectMemberId ใน UI (API รองรับ), หน้า detail แยก, แก้ `assignedRole` เอง, แสดง `slaPausedAt`/`openKey` internals, family privacy request management UI, action mapping/side effects, retention/purge Ops20
- Conflict panel ใช้ `window.location.reload()` (เหมือน admin storage UI); success banner ค้างจนกว่าจะมี action ถัดไป/เปลี่ยนหน้า; filter change ไม่ auto-apply ต้องกดปุ่ม
- ปุ่ม/ฟอร์มทุก action แสดงพร้อมกันตาม state ของการ์ด (triage/awaiting/in_progress) — ผู้ใช้เลือก action ที่ต้องการ; withdraw ของ user request ถูกซ่อนและอธิบายเหตุผล (API ยังกัน 403)
- ไม่มี browser smoke สำหรับ Firefox/Safari/real device/manual screen reader; full e2e suite ไม่ได้รัน (ตามคำสั่งผู้ใช้ 2026-12-25)
