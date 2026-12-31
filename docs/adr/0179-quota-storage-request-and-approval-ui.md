# ADR-0179 — Quota/storage request & approval UI (`/families/[familyId]/quotas`)

วันที่: 2026-12-31
สถานะ: implemented + verified + committed 2026-12-31 (code `64007b6`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0170](0170-account-change-password-ui.md), [ADR-0171](0171-account-family-settings-ui.md), [ADR-0172](0172-family-audit-viewer-ui.md), [ADR-0173](0173-group-management-ui-increment-1.md), [ADR-0177](0177-group-management-ui-increment-2c-2.md), [ADR-0178](0178-quality-new-forms-keyboard-and-zoom-audit.md), [quotas.md](../quotas.md), [api-action-contract.md](../api-action-contract.md) กลุ่ม G, [work-plan.md](../work-plan.md) Phase 2

## บริบท / ขอบเขต

- ต่อจาก Foundation management UI (change-password, family settings, audit viewer, groups) — increment นี้ทำ **UI โควตาจำนวนรายการและพื้นที่จัดเก็บของครอบครัว**: ดูยอดใช้/เพดาน/คงเหลือของตน, ดูพื้นที่กองกลางของครอบครัว, ส่งคำขอเพิ่มโควตารายฟีเจอร์, ติดตามผล/ยกเลิกคำขอของตน, และสำหรับผู้จัดการโควตา (Family Owner / Super Admin / ผู้มี `quota.manage`) เลือกดู/ปรับเพดานรายบุคคล อนุมัติ/ปฏิเสธคำขอทั้งหมดในครอบครัว
- ใช้ API เดิมทั้งหมด — **ไม่แก้ backend API/schema/migration/dependency/Worker**:
  - `GET /api/families/[familyId]/quotas` (`userId` สำหรับผู้จัดการดูสมาชิกคนอื่น)
  - `GET/POST /api/families/[familyId]/quota-requests` (K2 create; หนึ่ง pending ต่อ user/family/feature)
  - `POST .../quota-requests/[requestId]/cancel` (requester; pending only)
  - `POST .../quota-requests/[requestId]/approve` (`grantedCeiling`, `expectedRequestRevision`; แทนเพดานเดิม)
  - `POST .../quota-requests/[requestId]/reject` (`expectedRequestRevision`, `reason?`)
  - `PUT /api/families/[familyId]/quotas/[userId]/[feature]` (`ceiling`, `expectedRevision`; direct adjust; ปิด pending เป็น `received` เมื่อถึง/เกินที่ขอ)
- **ไม่อยู่ในรอบนี้:** ปรับ storage cap ของครอบครัว (SA-only `PATCH .../storage-cap` + flow คำขอพื้นที่/หน่วย GB ยังเปิด OQ-11/12/Ops20), หน้าดูพื้นที่ของ SA (`GET /api/admin/storage`), filter คำขอตาม status/feature/user, admin/SA accounts & invitations, family switcher, roles/capability override UI

## การตัดสินใจ / Implementation

### 1. Route + entry link

- ใหม่ `src/app/families/[familyId]/quotas/page.tsx` (`force-dynamic`): `loadFamilyPageContext` → `loadFamilyQuotasPageData` → `<FamilyAppShell>` + header + `<QuotaExplorer>`
- `src/features/families/constants/family-content.ts`: เพิ่ม `familyQuotasLinkLabel = "โควตาและพื้นที่จัดเก็บ"`
- `src/features/families/components/family-card.tsx`: เพิ่ม `ButtonLink` ไป `/families/{id}/quotas` ให้สมาชิกทุกคน (ไม่ใช่เฉพาะ manager)

### 2. Server loader (`src/features/quotas/server/load-family-quotas-page-data.ts`)

- `canManage` = `isPlatformSuperAdmin(actor)` หรือ `evaluateMemberCapabilitiesInFamily(...).capabilities["quota.manage"]` (Family Owner preset + explicit override) — ตรงกับ `requireQuotaManagerAccess` ฝั่ง server
- member active: `ownQuotas = getFamilyQuotas(query {})`, `ownRequests = listQuotaRequests({userId: actor.id, limit: 20})`; `managerRequests = listQuotaRequests({limit: 20})` + `members` active family memberships (username/roles) เมื่อ `canManage`
- `storage = getStoragePoolView(db, familyId)` แยกจาก own quotas เพื่อให้หน้าแสดงพื้นที่กองกลางได้แม้ Super Admin ที่ไม่ใช่สมาชิก (`ownQuotas = null` แล้วใช้ manager section เลือกสมาชิก)
- return `{ canManage, ownQuotas, ownRequests, managerRequests, storage, members }`; ไม่มีข้อมูลไฟล์/body เกินสิทธิ์

### 3. Client state (`src/features/quotas/hooks/use-quota-explorer.ts`)

- state: `ownQuotas`, `ownRequests`+`ownPageInfo`+loading/error โหลดเพิ่ม, `managerRequests`+`managerPageInfo`+loading/error, `selectedMemberId`, `selectedQuotas`, `selectedLoading`, `selectedLoadError`
- actions (K2 + `Idempotency-Key` + CSRF ผ่าน request helpers):
  - `createRequest(input)` → POST; สำเร็จ upsert เข้า own list + manager list (ถ้ามี)
  - `cancelRequest(requestId, expectedRevision)` → POST cancel; upsert สถานะใหม่ทั้งสอง list
  - `approveRequest(request, grantedCeiling)` → POST approve; upsert request; `applyQuotaRecord` ให้ `ownQuotas` (ถ้าเป็นผู้ขอ) และ `selectedQuotas` (ถ้าเลือกสมาชิกคนนั้นอยู่)
  - `rejectRequest(request, reason?)` → POST reject; upsert request
  - `adjustQuota(userId, feature, ceiling, expectedRevision)` → PUT; `applyQuotaRecord` ให้ selected/own quotas; ถ้ามี `closedRequest` ก็ upsert เข้า requests list
  - `selectMember(memberId)` → GET quotas?userId=... (sequence guard กัน response เก่าทับ), loading/error/retry; `loadMoreOwnRequests` / `loadMoreManagerRequests` (cursor + dedupe by requestId)
- helpers: `applyQuotaRecord` (อัปเดต ceiling/remaining/revision เฉพาะ feature; ใช้ `computeQuotaRemaining`), `upsertRequest`, `appendRequests`
- request helpers แยกไฟล์ใน `src/features/quotas/utils/`: `request-family-quotas.ts`, `request-list-quota-requests.ts` (+ `build-quota-requests-query-string.ts`), `request-create-quota-request.ts`, `request-cancel-quota-request.ts`, `request-approve-quota-request.ts`, `request-reject-quota-request.ts`, `request-adjust-quota.ts`; `format-quota-bytes.ts` (แสดงจำนวนเต็มไบต์พร้อม comma — หน่วย KB/MB/GB ยังไม่ freeze จึงไม่แปลงหน่วย), `parse-quota-ceiling-input.ts`
- types `src/features/quotas/types.ts`; content ไทยทั้งหมด `constants/quotas-content.ts` (feature labels, status labels/tones, validation, ข้อความปุ่ม/สถานะ/conflict); schema ฟอร์มคำขอ `schemas/quota-request-form-schema.ts` (zod: feature enum, ceiling เป็นเลขจำนวนเต็ม ≥0 ≤ `MAX_QUOTA_CEILING`, reason ≤500)

### 4. UI components (`src/features/quotas/components/**`)

- `QuotaExplorer` (client): ประกอบ own section + storage + manager section; non-manager เห็น note "เฉพาะเจ้าของครอบครัวหรือผู้มีสิทธิ์จัดการโควตาจึงปรับเพดานและพิจารณาคำขอได้"
- Own section:
  - `QuotaFeatureList`: 3 การ์ด บอร์ด/ความทรงจำ/แคปซูลเวลา แสดงใช้ไป/เพดาน/คงเหลือ + Badge เต็มเพดาน/เหลือ N รายการ
  - `QuotaRequestForm` (RHF + zodResolver): select ฟีเจอร์ (`#quota-request-feature`), เพดานรวมใหม่ (`#quota-request-ceiling`) + hint เพดานปัจจุบัน, เหตุผล (`#quota-request-reason`); validate เพดานต้องมากกว่าเพดานปัจจุบัน; submit Enter; error/status banners; duplicate pending 409 แสดงข้อความจาก API
  - `OwnQuotaRequests` + `OwnQuotaRequestCard`: สถานะไทย (รอพิจารณา/อนุมัติแล้ว/ปฏิเสธแล้ว/ยกเลิกแล้ว/ได้รับโควตาแล้ว) + ขอ/ได้รับ/เหตุผล/เหตุผลการพิจารณา; ปุ่ม "ยกเลิกคำขอ" เฉพาะ pending → inline `alertdialog` ใช้ shared `useInlineConfirmDialog` (focus "ไม่ยกเลิก", Tab ไป "ยืนยันยกเลิกคำขอ", Escape ปิด + focus กลับ trigger); สำเร็จแสดง status + อัปเดตการ์ดเป็นยกเลิกแล้ว; conflict/error banners; ปุ่มโหลดเพิ่มเติม
- `FamilyStorageCard`: แสดงใช้ไป/จองไว้/รอคืนพื้นที่/เพดานพื้นที่/คงเหลือเป็นไบต์ (`,` คั่น) + "ยังไม่ได้กำหนดเพดานพื้นที่" เมื่อ ceiling null + note ว่าเฉพาะ Super Admin ปรับเพดานพื้นที่
- `QuotaManagerSection` (แสดงเฉพาะ canManage):
  - `QuotaMemberManager`: select สมาชิก (`#quota-manager-member`) → `selectMember` โหลดโควตาผ่าน API; loading/error/retry; แสดง `QuotaFeatureList` ของสมาชิกที่เลือก + `QuotaAdjustRow` ต่อฟีเจอร์ (`#quota-adjust-{userId}-{feature}`, expectedRevision, validation, notice สำเร็จรวมข้อความปิดคำขอ `received`, conflict notice + "โหลดข้อมูลล่าสุด" reload, error banner); แถว remount เมื่อ revision เปลี่ยนเพื่อซิงก์ค่า input
  - `QuotaRequestDecisionCard` ต่อคำขอทั้งหมด (มี requester username จาก members map): แสดงรายละเอียด/สถานะ; เฉพาะ pending แสดงฟอร์มอนุมัติ (`#quota-approve-ceiling-{requestId}`, `grantedCeiling` แทนเพดานเดิม) และปฏิเสธ (`#quota-reject-reason-{requestId}`, reason ไม่บังคับ); validation; สำเร็จแสดง status + อัปเดต list/quotas; `REVISION_CONFLICT`/`STATE_CONFLICT` → conflict notice + reload latest; error banner; ปุ่มโหลดเพิ่มเติม
- ทุก `.tsx` ไม่มี `if (`/`switch (` (logic อยู่ใน hooks/utils; JSX ใช้ ternary); Server Components First — `"use client"` เฉพาะ leaf ที่มี state/event (QuotaExplorer, QuotaRequestForm, OwnQuotaRequests, OwnQuotaRequestCard, QuotaManagerSection, QuotaMemberManager, QuotaAdjustRow, QuotaRequestDecisionCard)

### 5. Tests

- ใหม่ `components/quota-explorer.test.tsx` (+2 SSR): manager เห็น own quotas/request form/own requests/storage/manager select/manager requests; non-manager ซ่อน manager controls + note
- ใหม่ `schemas/quota-request-form-schema.test.ts` (+2), `utils/format-quota-bytes.test.ts` (+2), `utils/apply-quota-record.test.ts` (+1), `utils/parse-quota-ceiling-input.test.ts` (+2)
- ใหม่ `src/features/families/components/family-card.test.tsx` (+2): quotas link แสดงทุกสมาชิก; settings/audit แสดงเฉพาะ manager
- Unit รวม **591 passed / 50 skipped** (195 passed / 14 skipped files; +11 tests, +6 files จาก 580)

## หลักฐาน

- Checks: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test` (591 passed/50 skipped), `pnpm build` ผ่าน; ไม่มี dependency/schema/migration/Worker change
- Targeted browser smoke `smoke-quota-storage-ui.mjs` (production build `next start` + dev DB `foundation_dev`; temp family + owner `family_owner` + member `family_viewer` + seeded `storage_pool` 1,024/2,048/512/1,048,576 bytes, remaining 1,044,992; log `smoke-quota-storage-ui-run1.log`) — **PASS run1**:
  - **14 full-page axe states 0 violations**: member default, member validation, cancel confirm dialog, member pending requests, manager default, manager after direct adjust, manager after approve, manager reject conflict, manager after reject, manager 200% zoom (640×450), manager mobile 390, member final results, member 200% zoom, member mobile 390
  - member: เห็นโควตาของตน 0/5 ทั้ง 3 ฟีเจอร์, storage card แสดง 1,024/2,048/512/1,048,576/1,044,992 ไบต์, ไม่เห็น manager section; validation ceiling 5 ≤ 5 → "เพดานที่ขอต้องมากกว่าเพดานปัจจุบันของฟีเจอร์นี้"; สร้างคำขอบอร์ด 10 → pending card + DB pending revision 1; ยื่นซ้ำ → error "มีคำขอเพิ่มโควตารอพิจารณาอยู่แล้ว" + DB pending 1; ยกเลิกผ่าน alertdialog (focus "ไม่ยกเลิก" → Tab "ยืนยันยกเลิกคำขอ" → Escape ปิด+focus กลับ "ยกเลิกคำขอ" → เปิดใหม่+ยืนยัน) → การ์ด "ยกเลิกแล้ว" + notice + DB cancelled; สร้าง memories 10 / capsules 8 / boards 10 → pending 3 รายการ
  - manager (owner): เห็น manager heading/member select/all requests 4 รายการพร้อม `ผู้ขอ: member`; เลือกสมาชิก → โหลด quotas (input 5); direct adjust memories → 12 → notice "บันทึกเพดาน ความทรงจำ แล้ว และปิดคำขอที่รอเป็นได้รับโควตาแล้ว", DB quota ceiling 12, request memories `received` granted 12, input row 12; approve capsules ด้วย 6 → DB quota 6/request `approved` granted 6/row 6; external bump request revision → reject boards → 409 conflict notice + request ยัง pending; reload latest → reject พร้อมเหตุผล "ยังไม่จำเป็นในรอบนี้" → DB `rejected`, decisionReason ตรง, granted null, boards quota ยัง default 5; page errors 0
  - member reload: เห็น 0/12, 0/6, 0/5 และสถานะครบ approved/rejected/received/cancelled + granted/reason
  - 200% zoom + mobile 390: overflow 0 ทั้ง member/owner (4 ค่า); axe 0 violations; cleanup temp users/family/quota/quota_request/storage_pool/idempotency + `auth_rate_limit` → leftoverUsers 0/leftoverFamilies 0; cleanup checker 0 ทุกตัว (`existingMedia` 1); audit rows append-only คงใน dev DB
- ยังไม่รัน: full e2e/integration/security suites, Firefox/Safari/device/real screen reader/perf, manual keyboard-only flow เต็มหน้า, superadmin non-member UI path, load-more pagination ใน browser, direct-adjust conflict path (decision conflict ผ่านแล้ว), storage cap adjustment (ไม่อยู่ใน scope)

## ข้อจำกัด / ต่อไป

- Storage เป็น read-only ใน UI รอบนี้: แสดงยอดใช้/จอง/รอคืน/เพดาน/คงเหลือเป็นจำนวนไบต์ตรง (ไม่แปลง KB/MB/GB เพราะหน่วยยังไม่ freeze); การปรับ storage cap เป็น SA-only และ flow คำขอพื้นที่/Retention ยังเปิด (OQ-11/12/Ops) — ไม่มีปุ่มปรับหรือขอเพิ่มพื้นที่ และไม่หลอกว่าขอเพิ่มจำนวนแล้วพื้นที่จะเพิ่ม
- ไม่มี filter (status/feature/user) ในรายการคำขอ; แสดงหน้าละ 20 รายการ + ปุ่ม "โหลดเพิ่มเติม" (pagination ผ่าน API integration tests เดิม แต่ browser smoke ไม่ได้ทดสอบหน้า 2); รายการถูกอัปเดตเฉพาะที่โหลดไว้/หน้าที่เปิด; การเปลี่ยนแปลงจากอีก session ต้อง reload
- Manager ดู/ปรับโควตาตามรายชื่อสมาชิก active; Super Admin ที่ไม่ใช่สมาชิกครอบครัวจะไม่เห็น own section (ownQuotas null) และใช้ manager section ได้ — UI path นี้ยังไม่ได้ smoke; capability override `quota.manage` ตรวจจาก capability evaluator เดิม (unit/API tests เดิมครอบ)
- Conflict ใช้ full page reload (`window.location.reload()`); success ของ direct adjust / approve / reject / cancel อัปเดต state ในหน้า แต่ถ้า selected member เปลี่ยนระหว่างคำขอ pending อาจต้องเลือกใหม่ (ไม่มี race lock)
- Capsule usage ยังเป็น 0 จาก backend `resolveQuotaUsage` เดิม (UI แสดงค่าตาม API ตรง); ไม่มี auto-approve/paid upgrade; คำขอไม่หมดอายุ
- งานที่เหลือ: Foundation management UI อื่น (admin/SA accounts & invitations, family switcher, roles/capability override UI), storage request/cap UI (SA, OQ-11/12), IT-011 Slice 2C, IT-016 ส่วนที่เหลือ, IT-014C increment 7/deploy/production proofs, full e2e/integration/security suites
