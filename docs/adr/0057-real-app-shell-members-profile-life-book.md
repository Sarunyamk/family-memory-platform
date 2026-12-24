# ADR-0057 — Real app shell + Members directory, profile, relatives, and Life Book

วันที่: 2026-12-24
สถานะ: committed 2026-12-24 — topic commits `d28a149`, `d752f55`, `3635bc3`, `6fff8a2`, `4177819`, `29d52b9` (+ passphrase policy แยก `3d853bc`; docs/evidence finalized in `29d52b9`) + CI run `51593306218` success; ไม่เปลี่ยนข้อตัดสินใจผลิตภัณฑ์ v1 ใน [ADR-0046](0046-v1-freeze-and-phase0-gate.md)
เกี่ยวข้อง: [ADR-0006](0006-authorization-permission-matrix-and-audit.md), [ADR-0058](0058-english-only-passphrase-minimum-8.md), [ADR-0009](0009-local-invite-login-and-device-sessions.md), [ADR-0014](0014-shared-tree-layout-and-personal-view.md), [ADR-0016](0016-profile-ownership-and-delegated-editing.md), [ADR-0034](0034-profile-image-sources-and-derived-life-book.md), [ADR-0050](0050-it008-members-tree-life-book-assumptions.md), [ADR-0056](0056-real-auth-login-invite-recovery-help.md), [coding-conventions.md](../coding-conventions.md) §6.1, [workflow.md](../agents/workflow.md) §4

## บริบท

- ต่อจาก real auth feature (committed `5352524`…`c256be3`, CI `51570945606`) — ขั้นถัดไปตามลำดับที่ตกลงคือ **real App Shell + Members/Profile/Life Book** โดยไม่ทำ preview ใหม่ และให้ผู้ใช้ตรวจ UI จริงบน `localhost:3000`
- Backend ที่มีอยู่: `GET /api/families/{familyId}/members` (query/generation/lifeStatus/cursor/limit), `GET /api/families/{familyId}/members/{memberId}`, `GET .../life-book`, `GET /api/families/{familyId}`; **ยังไม่มี `GET /api/me`** ทั้งที่ frozen contract ระบุ, ไม่มี relatives read route และ Life Book resolver คืน `[]` จนถึง IT-015
- preview เดิม `/preview/ui/**` + `src/features/ui-preview/**` ยังอยู่ใน repo; งานนี้ retire ทั้งหมด

## สิ่งที่ implement

1. **Session/Family context API (`GET /api/me`):**
   - `src/server/families/viewer-context.ts` — `getViewerContext({db, actor})` คืน `{ user: { id, username, platformRole }, families: [{ id, name, timezone, roles, capabilities }] }` ตาม frozen contract; เอาเฉพาะ membership ปัจจุบันของ actor; ไม่คืน email/credential/ข้อมูลบัญชีอื่น; platform SA ได้ capabilities ครบ; ถ้า SA ไม่มี membership จะไม่แสดง Family ในรายการ
   - `src/app/api/me/route.ts` — GET + `requireCurrentUserSession` + `apiJsonResponse` (`Cache-Control: no-store` ผ่าน helper)
2. **Shared helpers:**
   - `src/lib/api/get-json-envelope.ts` — same-origin JSON GET ผ่าน envelope + network fallback (คู่กับ `postJsonEnvelope`)
   - `src/lib/api/format-api-error-notice.ts` — ย้ายมาจาก auth feature (ใช้ร่วม auth + members)
   - `src/lib/labels/resolve-family-role-label.ts` — ย้ายมาจาก auth feature (ใช้ร่วม auth + families)
3. **Families feature (`src/features/families/`):**
   - `constants/family-content.ts`, `utils/build-family-nav-items.ts` — nav จริง: `หน้าหลัก` (`/`) และ `สมาชิก` (`/families/{familyId}/members`); ไม่มี placeholder tab อื่น
   - `server/require-family-context.ts` — เรียก `getFamilyContext` ของเดิม; `ApiError` (invalid UUID/ไม่มีสิทธิ์/ไม่พบ) → `notFound()` generic
   - `server/load-viewer-page.ts`, `server/load-family-page.ts` — โหลด session (redirect `/login?next=...` ถ้า signed out) + viewer context + family context
   - `components/family-app-shell.tsx` — ประกอบ `AppShell` ด้วยชื่อ family/role/account ลิงก์ `/account`
   - `components/family-card.tsx`, `family-home-view.tsx`, `account-page-view.tsx` — หน้า home/account จริง
4. **App shell updates (`src/components/app-shell/`):**
   - `AppShell` รับ `navItems` ที่ต้องส่งจริง + `activeNav` เป็น `MainNavId | null` (account page ไม่มี tab active)
   - `BottomNav` ปรับ grid ตามจำนวน nav items (`bottom-nav-grid.ts` + unit test); `NAV_ICON_PATHS` เพิ่ม `members`; `src/lib/constants/navigation.ts` เพิ่ม `members` และตัด `MAIN_NAV_ITEMS`/`isMainNavId` ที่ไม่ใช้
   - แก้ overflow ของ mobile header เมื่อชื่อ family ยาว: `Header` ให้ family chip อยู่ใน `min-w-0 flex-1 justify-end`, `FamilyChip` `min-w-0 shrink`, `HeaderBrandLink` `shrink-0`
5. **Routes:**
   - `/` — signed-out คง public landing + CTA login/invite; signed-in แสดง `FamilyAppShell` (activeNav `home`) + `FamilyHomeView` (การ์ดครอบครัวจาก `/api/me` service + ลิงก์ไปสมาชิก)
   - `/account` — ต้อง login; `FamilyAppShell` (activeNav `null`) + `AccountPageView` (ชื่อเข้าใช้/ชื่อที่แสดง/บทบาทแพลตฟอร์ม + การ์ดครอบครัว + ปุ่มออกจากระบบ)
   - `/families/[familyId]/members` — ต้อง login + family read; server render หน้าแรก (`listMembers` limit default 20) + generation facets จากกราฟ (`listMemberGenerationOptions`, ใช้ `loadActiveFamilyGraph`) แล้วส่งเข้า `MemberListExplorer` (client)
   - `/families/[familyId]/members/[memberId]` — ต้อง login + family member read; server render `readLifeBook` + `readMemberRelatives`; profile overview (header/facts), relatives, Life Book (empty state จนถึง IT-015 หรือการ์ดเมื่อมี memories)
   - `loading.tsx` skeleton สำหรับ members list/profile; `error.tsx` generic retry boundary ของ segment `/families/[familyId]`
6. **Members feature (`src/features/members/`):**
   - `types.ts` อัปเดตตาม API จริง (`MemberProfileApiView`, list pageInfo, LifeBook memory card/date, relative groups)
   - `constants/member-display.ts` เพิ่ม life-status filter options, relative group labels, `isMemberLifeStatus`, `MEMBER_LIST_PAGE_SIZE`
   - `utils/build-generation-filter-options.ts`, `format-life-book-event-date.ts`, `build-life-book-memory-view.ts`, `build-member-relative-group-views.ts`, `build-members-query-string.ts`, `request-list-members.ts`
   - `hooks/use-member-list-explorer.ts` เขียนใหม่: เรียก `GET /api/families/{familyId}/members` จริงเมื่อ search (debounce 300ms)/filter เปลี่ยน, ignore stale responses, retry, โหลดเพิ่มด้วย cursor (`nextCursor`), loading/error/empty/no-results
   - components อัปเดต: `member-list-explorer`, `member-list-toolbar` (result count + hasMore), `member-list-grid` (ลิงก์ `ดูโปรไฟล์` ไป route จริง), `member-list-error` (retry), `member-list-empty`; `member-relative-section` แสดงปุ่มลิงก์สมาชิกจริง + empty note; `member-life-book-section`/`member-life-book-memory-card`/`member-life-book-empty` ใช้ view types จริง; ลบ `member-list-permission`, `member-life-book-error`, `filter-member-cards`
   - `server/load-member-list-page-data.ts`, `server/load-member-profile-page-data.ts` — เรียก service จริง, แปลง `ApiError` → `notFound()`
7. **Relatives read helper (`src/server/members/member-relatives.ts`):**
   - `readMemberRelatives` ตรวจ `requireFamilyReadAccess` + active member แล้ว query active relationships ที่เกี่ยวกับ member + sibling rows ผ่านพ่อแม่ร่วม; `groupMemberRelatives` จัดกลุ่ม `parents`/`partners`/`children`/`siblings`, กรอง counterpart ที่ถูกลบ, sort ชื่อแบบ `th`; unit test (`member-relatives.test.ts`) — **ไม่เพิ่ม public HTTP route**
8. **Retire preview ทั้งหมด:**
   - ลบ `src/app/preview/**` (ทุกหน้า), `src/features/ui-preview/**`, `tests/e2e/{ui-preview,members-preview,member-profile-preview}.spec.ts`; `src/app/globals.test.ts` สแกน raw hex ใน `src/features` ทั้งหมด; `tests/e2e/auth.spec.ts` ยังตรวจไม่มีลิงก์ `/preview/auth`
9. **Tests:**
   - Unit: `src/server/families/viewer-context.integration.test.ts` (gated DB: viewer context returns only joined family/editor capability + unauth `GET /api/me` 401 envelope), `member-relatives.test.ts`, `member-view-builders.test.ts`, updated `member-card-view.test.ts`, `bottom-nav-grid.test.ts`, `build-family-nav-items.test.ts`, `account-utils.test.ts`
   - E2E: `tests/e2e/family-pages.spec.ts` (signed-out redirects `/account`, members, member profile → `/login?next=...`; public home axe/no preview links)

## สมมติ/ข้อตัดสินใจ

- `GET /api/me` ใช้ frozen contract; `families` มาจาก memberships ของ actor ปัจจุบันเท่านั้น; `roles` เป็น membership roles; `capabilities` คำนวณจาก effective capabilities (family-level; group roles/overrides ตาม evaluator เดิม) — platform SA ได้ capabilities ทั้ง catalog; ไม่คืน email/hash/session
- หน้า members เป็น **read-only directory** ก่อน: ค้นหา/กรอง/โหลดเพิ่มผ่าน API จริง; หน้าแรก render จาก service ฝั่ง server; ตัวกรอง generation มาจาก effective generation ที่มีอยู่จริงในกราฟของ Family (facet จาก server) ไม่ hardcode 1–3; ตัวเลข "แสดง N คน" คือจำนวนที่โหลดมาแล้ว (ถ้ามีเพิ่มจะแจ้งว่ายังมีสมาชิกเพิ่มเติม) ไม่ใช่ total ทั้งFamily
- `MemberListExplorer` ใช้ client fetch กับ API route จริง (Server Components First สำหรับหน้า; client leaf เฉพาะ interactive list) — ต้องมี session cookie; signed-out จะถูก redirect ก่อนถึงหน้า
- Relatives เป็น read-only projection จาก active `Relationship` ภายใน Family หลังผ่าน family read access; นิยามกลุ่ม: `parents` = parent_child ที่ member เป็น child, `children` = member เป็น parent, `partners` = partner ทั้งสองทิศ, `siblings` = ลูกคนอื่นของพ่อแม่เดียวกัน (จาก active relationships); ไม่แสดง subtype/years และไม่ดึงคู่ครองที่จบแล้ว; เรียงชื่อด้วย `localeCompare("th")`
- Life Book ใช้ `readLifeBook` เดิม (resolver คืน `[]` จนถึง IT-015) — แสดง empty state จริง; การ์ดใช้เฉพาะ metadata ที่ API คืน (title/event date/archived/likes) ไม่ประดิษฐ์ excerpt/body; วันที่จัดรูปแบบตาม precision (`unknown`/`year`/`month`/`day`) เป็น พ.ศ.
- รูปโปรไฟล์ยังไม่แสดงรูปจริง: projection ของ IT-008 คืน placeholder/mediaId โดยไม่มี signed URL และการขอ signed URL/คลังสื่อยังผูก IT-011; UI ใช้ initial circle แทน; ไม่ fake รูป
- Nav หลักมีเฉพาะหน้าจริง (`หน้าหลัก`, `สมาชิก`) — ตัดบอร์ด/เรื่องเล่า/เพิ่มเติมชั่วคราวจนมีหน้าจริง; account link ไป `/account` จริง
- หน้า `/account` แสดงข้อมูลบัญชี + ครอบครัว + sign out; ยังไม่มีเปลี่ยนรหัส/session management (ต้องมี backend route/reauth ที่ยังไม่ implement)
- Signed-out redirect ใช้ `/login?next=<encoded safe path>` ผ่าน helper เดิม; family/member ที่ไม่มีสิทธิ์/ไม่พบ → `notFound()` generic (404) ตาม ADR-0006; error boundary ใน segment family แสดงข้อความ generic + retry
- สำหรับการตรวจ UI ของผู้ใช้: เปิด dev server ผ่าน `with-dev-db.mjs` (`.env` ใน workspace ชี้ DB ที่ยังไม่ migrate ครบ) และสร้าง fixture ตัวอย่างชั่วคราวใน `foundation_dev` (owner/family/members/relationships) — fixture นี้ไม่ได้ commit และจะลบเมื่อจบรอบตรวจ; ข้อมูลรับรองแจ้งใน chat เท่านั้น

## ผลตรวจ local (2026-12-24)

- `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm build` → ผ่าน; build แสดงเฉพาะ route จริง (`/`, `/account`, `/families/[familyId]/members`, `/families/[familyId]/members/[memberId]`, `/api/me`) — ไม่มี `/preview/**` เหลือใน build
- `pnpm test` → **122 passed / 38 skipped** (+9 unit ใหม่จาก 113: member-relatives 2, member-view-builders 4, bottom-nav-grid 1, family-nav 1, account-utils 1; ปรับ member-card-view test เอา preview fixture ออก −1; +2 skipped = viewer-context integration)
- Targeted DB integration (ผ่าน `with-dev-db.mjs`): `src/server/families/viewer-context.integration.test.ts` + `member-relatives.test.ts` → 4 passed/4 (2 integration + 2 unit); integration ตรวจ `GET /api/me` unauthenticated 401 envelope + no-store และ viewer context คืนเฉพาะ Family ที่เป็นสมาชิกพร้อม capability `graph.manage` ของ editor
- `pnpm test:e2e` → **9 passed** (auth 6 เดิม + smoke + `family-pages.spec.ts` 2 ใหม่: signed-out redirect พร้อม `next` ครบ 3 route, public home axe 0/no preview links/no overflow)
- **Full-stack real check (dev DB ผ่าน wrapper + Playwright, fixture ชั่วคราว 26 members):**
  - login owner → `/` แสดง AppShell + การ์ดครอบครัว + nav หน้าหลัก/สมาชิก
  - `/families/{familyId}/members` โหลด 20 คนจาก 26 (`แสดง 20 คน (ยังมีสมาชิกเพิ่มเติม)`) → กด `โหลดสมาชิกเพิ่มเติม` → `พบ 26 คน`; ค้นหา "สมชาย" → 1 คน; กรองสถานะ "เสียชีวิต" → 1 คน; กรองรุ่น 3 → 2 คน (หลานสมหวัง/หลานสมใจ) ผ่าน API จริง
  - เปิดโปรไฟล์หลานสมหวัง: h1 โปรไฟล์สมาชิก, facts ไม่ทราบปีเกิด/สถานะ/นักเรียน, relatives พ่อแม่ (พ่อสมปอง) + พี่น้อง (หลานสมใจ), Life Book empty, axe 0 violations, no horizontal overflow 390px
  - คลิกพ่อสมปอง → เห็นพ่อแม่ (ปู่สมชาย/ย่าสมศรี) + ลูก; คลิกปู่สมชาย → ปีเกิด 2480/เสียชีวิต 2580/อาชีพ/คำพูดติดปาก/ความชอบ/คู่สมรส ย่าสมศรี
  - `/account` แสดงชื่อเข้าใช้/ครอบครัว + desktop rail (1280px) + sign out → กลับ public home สำเร็จ; test ใช้เวลา ~1.3 นาทีเพราะ Neon RTT
  - ระหว่างทดสอบพบบั๊ก mobile header overflow เมื่อชื่อ Family ยาว (avatar ถูกดันเกิน 390px) → แก้ `header`/`family-chip`/`header-brand-link` แล้ว build/restart และรัน full-stack test ผ่าน; `tests/e2e/auth.spec.ts`/family-pages ครอบ no overflow ของหน้า public
  - Fixture ตัวอย่าง (`ครอบครัวตรวจสอบ hv1vh`, owner `tmp_ui_owner_hv1vh`) ถูกเก็บไว้ชั่วคราวใน dev DB + dev server รันผ่าน wrapper ที่ `localhost:3000` เพื่อให้ผู้ใช้ตรวจ UI; ลบ fixture ออกจาก dev DB แล้วหลังจบรอบตรวจ/ก่อน commit (ไม่ได้ commit ข้อมูลรับรอง)
- หมายเหตุ: ยังไม่ได้รัน full integration suite ทั้งชุด (ใช้เวลา ~15 นาที); รันเฉพาะ targeted DB test ใหม่ + unit/build/e2e ตาม scope

## ข้อจำกัด/งานต่อ

- Read-only: ยังไม่มี UI สร้าง/แก้/ลบ Member, จัดการ relationship/sibling order/generation/root, เชิญสมาชิกใหม่, quota/storage; ยังไม่มี mutation UI
- รูปโปรไฟล์/การ์ดยังเป็น initial circle (ไม่ดึง signed URL; รอ IT-011 media reuse/hide + source authorization)
- Life Book ไม่มี memories จนถึง IT-015; ยังไม่มี load-more UI ของ Life Book หรือหน้ารายละเอียด Memory
- Relatives projection ไม่แสดง subtype/years/ended partner หรือประวัติความสัมพันธ์; sibling คำนวณจาก active พ่อแม่ร่วมเท่านั้น
- Members directory ยังไม่ sync URL query (แบ่งปันลิงก์ตัวกรองไม่ได้), ยังไม่มี server-side pagination links/back-forward restore; โหลดเพิ่มแบบ append ใน client
- Account page ยังไม่มีเปลี่ยนรหัส/session list/revoke; recovery redeem ยังรอ backend
- `.env` ใน workspace ยังชี้ DB ที่ไม่ตรงกับ `foundation_dev`; ผู้ใช้ตรวจผ่าน dev server ที่รันด้วย wrapper/fixture ชั่วคราว; ต้องระวัง rate limit login 5 ครั้ง/15 นาทีหากลองซ้ำ
- ยังไม่มี Firefox/Safari/device จริง, 200% zoom, reduced-motion browser, visual regression, LCP/CLS; automated axe ไม่แทน manual a11y review

## ผลกระทบ

- เปลี่ยน `/`, เพิ่ม `/account`, `/families/[familyId]/members`, `/families/[familyId]/members/[memberId]`, `/api/me`; ลบ preview ทั้งหมด; AppShell/nav เป็นของจริง
- หลัง commit/push: ต่อด้วย real Family Tree UI ([ADR-0059](0059-real-family-tree-ui-react-flow-and-root-setter.md)); GitHub Actions run `51593306218` (push `29d52b9`) success
