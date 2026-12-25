# ADR-0072 — Member UI Slice 3B-C: profile helpers and pre-owner custodian management

วันที่: 2026-12-25
สถานะ: committed 2026-12-25 (`c787037`) — implemented + local checks; ไม่เปลี่ยน schema/API contract
เกี่ยวข้อง: [ADR-0050](0050-it008-members-tree-life-book-assumptions.md), [ADR-0071](0071-member-delete-and-blind-restore-ui.md), [requirements.md](../requirements.md), [coding-conventions.md](../coding-conventions.md)

## บริบท

- Backend IT-008 มี routes เดิมอยู่แล้ว:
  - `GET /api/families/{familyId}/members/{memberId}/helpers` → `{ memberId, ownerLinked, custodyRevision, helpers: [{ userId, username, status: active|suspended, confirmedAt, userStatus }] }`; ผู้อ่านได้เฉพาะ platform SA, เจ้าของโปรไฟล์ (`ownerUserId === actor`), ผู้ดูแลแทนก่อนผูกบัญชี (`!ownerUserId && custodianUserId === actor`) หรือผู้ช่วยที่มี record อยู่ (รวม suspended)
  - `POST .../helpers` (`{ userId, expectedCustodyRevision }`, K1) — เฉพาะ platform SA / เจ้าของ / custodian ก่อนผูกบัญชี; target ต้องเป็นสมาชิกครอบครัวที่ active และไม่ใช่เจ้าของหรือ custodian ปัจจุบัน; ผูกบัญชีเจ้าของแล้วจะได้ `status: active` + `confirmedAt` ทันที, ก่อนผูกบัญชีจะได้ `active` แต่ `confirmedAt: null`
  - `DELETE .../helpers/{userId}` (`{ expectedCustodyRevision }`, optional body, K1) — ลบ grant ของ helper; `POST .../helpers/confirm` (`{ activeHelperUserIds, expectedCustodyRevision }`, K1) — เฉพาะเจ้าของ/SA และต้อง `ownerLinked` แล้ว; ตั้ง active/suspended ตามรายชื่อที่เลือกและ bump `custodyRevision` เมื่อมีการเปลี่ยน
  - `PUT .../custodian` (`{ userId, expectedCustodyRevision }`, K1) — เฉพาะ platform SA และเฉพาะเมื่อยังไม่ผูกบัญชีเจ้าของ (`ownerLinked=true` → `STATE_CONFLICT`)
- ยังไม่มี UI จัดการผู้ช่วย/ผู้ดูแลแทนบนหน้าโปรไฟล์; สิทธิ์แก้โปรไฟล์ (owner/custodian/helper) แยกจาก `graph.manage`/Family Owner โดยเด็ดขาด (ADR-0016)

## การตัดสินใจ

1. **Server loader (`loadMemberCustodyData`):**
   - เรียกจาก `loadMemberProfilePageData` หลังโหลด `memberRow`; ใช้ `listProfileHelpers` เป็นแหล่งตรวจสิทธิ์จริง (ถ้า 403 → คืน `null`) จึงไม่ส่งข้อมูลผู้ช่วย/บัญชีให้ผู้ที่ไม่มีสิทธิ์เห็นผ่าน RSC payload
   - คำนวณธงจาก role ของ actor เทียบ member row: `canManageHelpers = SA || owner || (!owner && custodian)`, `canConfirmHelpers = ownerLinked && (SA || owner)`, `canManageCustodian = SA`
   - โหลดรายชื่อผู้ใช้สมาชิกครอบครัว (`membership` + `auth_user`) และชื่อเล่นสมาชิกที่ผูกบัญชี (`Member.ownerUserId`) เพื่อแสดงชื่อที่อ่านง่าย: nickname → username → `ผู้ใช้ #<id8>`
   - `familyUsers` (เฉพาะ manager/SA) เก็บเฉพาะ active user, ตัดเจ้าของ และผู้ดูแลแทนปัจจุบัน (ก่อนผูกบัญชี) ตามกติกา backend; `custodian` ส่งเฉพาะ SA; helper viewer ได้แค่รายการ/สถานะ
2. **Profile UI (`MemberCustodyManager` + `useMemberCustodyManager`):**
   - แสดงใน `MemberProfileOverview` เมื่อ loader คืนข้อมูล (ผู้ดูแล/เจ้าของ/ผู้ช่วย) — การ์ด `ผู้ดูแลแทนและผู้ช่วยโปรไฟล์` พร้อม mascot states, notice/error alert
   - สรุป `ผูกบัญชีเจ้าของแล้ว`/`ยังไม่ผูกบัญชีเจ้าของ` + `ผู้ดูแลแทนปัจจุบัน` (เห็นเฉพาะ SA)
   - รายการ helper: ชื่อที่แสดง + username (ถ้าต่าง) + Badge `ใช้งานอยู่`/`ถูกพักไว้` + `บัญชีไม่ใช้งาน` (ถ้า userStatus inactive) + คำอธิบายเมื่อถูกพัก
   - **เพิ่มผู้ช่วย:** `<select>` จาก `familyUsers` ที่ยังไม่เป็น helper + ปุ่ม `เพิ่มผู้ช่วย` (disabled จนเลือก/ล็อกระหว่าง busy/conflict)
   - **ถอดผู้ช่วย:** ปุ่ม `ถอดผู้ช่วย` → inline confirm panel ระบุชื่อ + `ยืนยันถอดผู้ช่วย`/`ยกเลิก` (ไม่ให้ถอดเองโดยไม่มี confirm)
   - **ยืนยันรายชื่อผู้ช่วย (owner/SA หลังผูกบัญชี):** checkbox ต่อ helper (default ตามสถานะจริง) + ปุ่ม `ยืนยันรายชื่อผู้ช่วย` (disabled จนรายชื่อต่างจาก active เดิม) — ส่งรายการที่เลือกทั้งหมดให้ backend พัก/เปิดใช้งานตามนั้น; ถ้ายังไม่ผูกบัญชีแสดงข้อความว่ายืนยันไม่ได้
   - **ผู้ดูแลแทน (SA เท่านั้น):** ก่อนผูกบัญชีแสดง select + ปุ่ม `กำหนดผู้ดูแลแทน`; หลังผูกบัญชีแสดงข้อความล็อก; ถ้าไม่มี candidate แสดงข้อความ
   - ทุก mutation ใช้ `expectedCustodyRevision` จาก snapshot ปัจจุบัน + fresh `Idempotency-Key` (K1) ผ่าน `sendJsonEnvelope`; snapshot sync `server.custodyRevision >= local.custodyRevision`; `REVISION_CONFLICT` → alert + `โหลดข้อมูลล่าสุด` (`router.refresh`) + ล็อกฟิลด์จน refresh; สำเร็จอัปเดต snapshot ในเครื่อง, เคลียร์ picker/override, แสดง notice, `router.refresh()`; server ยังเป็นผู้ตัดสินสิทธิ์/สถานะ
3. **Pure helpers/content/types:**
   - `member-custody-form.ts` (+ `.test.ts`): `formatCustodyUserFallback`, `formatCustodyUserLabel`, `filterAddableHelperCandidates`, `filterCustodianCandidates`, `isConfirmHelperSelected`, `resolveConfirmHelperSelection`, `isConfirmSelectionChanged`
   - `member-custody-content.ts` รวมข้อความไทย; request utils แยกไฟล์ต่อ endpoint: `request-add-member-helper.ts`, `request-remove-member-helper.ts`, `request-confirm-member-helpers.ts`, `request-set-member-custodian.ts`
   - `types.ts` เพิ่ม `MemberCustodyUser`, `MemberHelperView`, `MemberCustodyData`, response types ของแต่ละ mutation; ไม่มี schema/route/backend/dependency/primitive ใหม่; `.tsx` ไม่มี raw hex และไม่มี `if (`/`switch (`

## ไฟล์ (เพิ่มจาก `cb684b0`; committed `c787037`)

- Loader/types: `src/features/members/server/load-member-custody-data.ts` (ใหม่), `server/load-member-profile-page-data.ts`, `src/features/members/types.ts`
- Constants/utils: `constants/member-custody-content.ts`, `utils/member-custody-form.ts` + `.test.ts`, `utils/request-{add-member-helper,remove-member-helper,confirm-member-helpers,set-member-custodian}.ts`
- Hook/component/wiring: `hooks/use-member-custody-manager.ts`, `components/member-custody-manager.tsx`, `components/member-profile-overview.tsx`, `src/app/families/[familyId]/members/[memberId]/page.tsx`
- Docs: ADR-0072 (ใหม่), `.scratch/member-management-ui/spec.md`, STATUS/PROGRESS/README/coding-conventions/shared-code-registry

## หลักฐาน local (2026-12-25)

- `pnpm format:check`, `pnpm lint` (0 warnings/errors), `pnpm typecheck`, `pnpm build` → ผ่าน
- `pnpm test` → **200 passed / 46 skipped** (61 passed / 14 skipped files; +5 unit tests ใหม่ใน `member-custody-form.test.ts`)
- ไม่ได้รัน `pnpm test:e2e` / integration/DB suites ตามกฎ lightweight testing (2026-12-25)
- **Browser smoke (real production build + dev DB, Playwright):**
  - Login fixture `tmp_tree_ui_owner_my1ly9ig` (custodian ของทุก member ใน Family A); profile สมปองแสดง section `ผู้ดูแลแทนและผู้ช่วยโปรไฟล์` + `ยังไม่ผูกบัญชีเจ้าของ` + candidate `it111w74ef_viewer` (เพิ่ม membership ชั่วคราวสำหรับ smoke)
  - **เพิ่มผู้ช่วย (custodian, no owner):** เลือก candidate → `POST .../helpers` สำเร็จ → notice `เพิ่มผู้ช่วยแล้ว: ...`, รายการแสดง helper `ใช้งานอยู่`, `custodyRevision` 1→2
  - **ถอดผู้ช่วย:** กด `ถอดผู้ช่วย` → confirm panel → `ยืนยันถอดผู้ช่วย` → `DELETE .../helpers/{userId}` สำเร็จ → notice `ถอดผู้ช่วยแล้ว: ...`, กลับเป็น `ยังไม่มีผู้ช่วยโปรไฟล์`, `custodyRevision` 2→3
  - **ผูกบัญชีเจ้าของ + ยืนยันรายชื่อ:** ตั้ง `ownerUserId` ของ member `mink` เป็น fixture ชั่วคราว → section แสดง `ผูกบัญชีเจ้าของแล้ว`; เพิ่ม helper สำเร็จ (confirmedAt มีค่า); uncheck checkbox → `ยืนยันรายชื่อผู้ช่วย` → helper เปลี่ยนเป็น `ถูกพักไว้`; check กลับ → ยืนยัน → `ใช้งานอยู่` อีกครั้ง
  - **ผู้ดูแลแทน (SA):** เพิ่ม `platformRole=platform_super_admin` ชั่วคราว → profile `chaw` แสดง select ผู้ดูแลแทน (candidate `it111w74ef_viewer`) → `กำหนดผู้ดูแลแทน` สำเร็จ → notice `กำหนดผู้ดูแลแทนเป็น ...`, DB `custodianUserId` เปลี่ยนเป็น candidate, `custodyRevision` 1→2
  - มือถือ 390: overflow 0 px; desktop/mobile screenshots; `pageerror`/console error ว่าง
  - Cleanup: คืน `ownerUserId=null`, `custodianUserId=fixture`, `custodyRevision=1` ทั้ง 13 members, ลบ `profile_helper` 0 แถว, ลบ membership ชั่วคราว (เหลือ 1), `platformRole=null`, เคลียร์ `auth_rate_limit`; append-only audit/idempotency rows คงอยู่ตามข้อกำหนด; รักษาข้อมูลผู้ใช้เดิม (13 active members)
  - หมายเหตุ: smoke ใช้ production build (`pnpm build` + `pnpm start` ผ่าน `with-dev-db`) และไม่ได้รัน axe/e2e

## ข้อจำกัด / งานถัดไป

- UI นี้ไม่มีการผูก/ยกเลิกการผูกบัญชีเจ้าของ (ทำผ่าน invitation redeem flow เดิม) — เมื่อผูกบัญชีแล้วจะยืนยันรายชื่อผู้ช่วยได้ และเปลี่ยน custodian ไม่ได้
- Helper ที่ถูกพักยังเห็นรายการ helper ได้ตาม backend; การถอด helper เป็นการลบ grant ถาวร (ไม่มี restore) จึงต้องยืนยันใน UI; ชื่อ helper มาจาก nickname ของสมาชิกที่ผูกบัญชี → username → `ผู้ใช้ #id8`
- Candidate picker โหลดสมาชิกครอบครัวทั้งหมดลง `<select>` (ไม่มี async search/paging) และไม่แสดงผู้ใช้ที่ inactive; ต้องมี membership ครอบครัวจึงเพิ่มเป็น helper ได้
- `REVISION_CONFLICT` ต้องกด `โหลดข้อมูลล่าสุด` เอง (ไม่มี auto-retry/realtime); snapshot sync ใช้ `custodyRevision` เทียบ; ไม่มี cross-tab sync
- ยังไม่ทดสอบ: automated authenticated e2e ของ helpers/custodian, integration tests ของ flow นี้ (backend เดิมมี integration tests อยู่แล้ว), axe/manual a11y, Firefox/Safari/200% zoom/device, membership-removal cleanup ผ่าน UI
- งานถัดไป: **Sibling order UI** (`PUT /api/families/{familyId}/sibling-orders/{parentSetKey}`), Life Book Memories IT-015 / Boards, IT-011 Slice 2C consent/cleanup/audience, production/proof migration deploy + HEIC/device proof
