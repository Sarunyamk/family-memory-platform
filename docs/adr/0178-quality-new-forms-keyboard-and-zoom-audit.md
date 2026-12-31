# ADR-0178 — Quality audit: keyboard-only flows + 200% zoom for Phase 2 new forms

วันที่: 2026-12-31
สถานะ: implemented + verified + committed 2026-12-31 (code `0e2adb6`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0168](0168-quality-keyboard-only-and-200-percent-zoom-audit.md), [ADR-0170](0170-account-change-password-ui.md), [ADR-0171](0171-account-family-settings-ui.md), [ADR-0172](0172-family-audit-viewer-ui.md), [ADR-0173](0173-group-management-ui-increment-1.md), [ADR-0174](0174-group-management-ui-increment-2a.md), [ADR-0175](0175-group-management-ui-increment-2b.md), [ADR-0176](0176-group-management-ui-increment-2c-1.md), [ADR-0177](0177-group-management-ui-increment-2c-2.md), [work-plan.md](../work-plan.md)

## บริบท / ขอบเขต

- ต่อจาก ADR-0168 (keyboard-only + 200% zoom audit หน้าหลัก/Boards) — รอบนี้ตรวจ **หน้า/ฟอร์ม Phase 2 ที่เพิ่มใหม่ปี 2026-12-31** (ADR-0170–0177): `/account` change-password, `/families/[familyId]/settings`, `/families/[familyId]/audit`, `/families/[familyId]/groups` (list/create/edit), `/families/[familyId]/groups/[groupId]` (manager memberships/owner/role/remove confirm/create, tree root, delete confirm, owner note; non-manager member read-only + leave confirm; outsider no-access)
- ตรวจ **keyboard-only flow** (ใช้เฉพาะ `page.keyboard` ไม่ใช้ mouse; `:focus-visible` + visible focus indicator; Tab order; Enter/Space activation; Escape ปิด alertdialog + focus restoration) และ **200% zoom/reflow** (เทียบเท่า 1280×900 ที่ 200% → CSS viewport 640×450, `deviceScaleFactor: 2`; วัด horizontal overflow + clipped text + full-page axe)
- ไม่แก้ backend API/schema/migration/dependency/Worker; รอบนี้ **พบข้อบกพร่อง 1 จุดและแก้ code** (inline group edit form focus management) + docs/evidence

## การตัดสินใจ / Implementation

### 1. ข้อบกพร่องที่พบ + code fix — inline group edit focus

- **อาการ:** ใน `/families/[familyId]/groups` เมื่อเปิดฟอร์มแก้ไขกลุ่มด้วยคีย์บอร์ด (Tab ถึงปุ่ม "แก้ไขชื่อ/คำอธิบาย" → Enter) ปุ่ม trigger ถูก unmount แล้ว `GroupEditForm` mount โดยไม่มี focus target → `document.activeElement` เป็น `<body>` (`groupEditOpenFocus` ใน run4: tag BODY, focusVisible false); ปิดฟอร์มด้วย cancel/save แล้ว focus ไม่กลับไปที่ edit trigger
- **แก้:**
  - ใหม่ `src/features/groups/hooks/use-group-item-edit-state.ts` (feature-local hook): รวม state `editing`/`notice` + `editTriggerRef` (รับ ref จาก component เพื่อเลี่ยง ref-access-during-render lint), `useEffect` คืน focus ให้ edit trigger เมื่อ `editing` เปลี่ยนจาก true → false (ทั้ง cancel และ save สำเร็จ), `openEdit`/`cancelEdit`/`handleUpdated`
  - `src/features/groups/components/group-item.tsx`: ใช้ hook + `useRef<HTMLButtonElement>` ที่ local ใน component แล้วส่งเข้า hook; ปุ่ม edit trigger ได้ `ref`; ไม่มี `if (`/`switch (` ใน `.tsx`
  - `src/features/groups/hooks/use-group-update-form.ts`: เพิ่ม `const { setFocus } = form; useEffect(() => { setFocus("name"); }, [setFocus]);` → ฟอร์มแก้ไขโฟกัสช่องชื่อกลุ่ม (`group-edit-name-{groupId}`) ทันทีที่ mount; RHF validation ยังโฟกัส field ผิดตามเดิม
  - ผลหลังแก้ (run6): `groupEditOpenFocus` INPUT `group-edit-name-...` (`:focus-visible` true, outline solid 2px); `groupEditCancelFocus`/`groupEditSavedFocus` BUTTON "แก้ไขชื่อ/คำอธิบาย" (`:focus-visible` true, outline 2px)
- ไฟล์แก้ 3 ไฟล์ (`group-item.tsx`, `use-group-update-form.ts`, ใหม่ `use-group-item-edit-state.ts`); ไม่มี schema/migration/dependency/Worker change

### 2. Keyboard-only audit (`smoke-quality-new-forms-keyboard.mjs` + `quality-new-forms-fixture.mjs` — temp ไม่ commit)

- Fixture: temp family + 1 Member row + 1 group + 4 users (owner = `family_owner` + `group_owner`; member = `family_viewer` + `group_viewer`; extra = `family_viewer` candidate; outsider = `family_viewer` no group) + 2 audit events; cleanup users/family/groups/idempotency + `auth_rate_limit`
- ใช้เฉพาะ `page.keyboard` (login ด้วย Tab/Enter; typing/ArrowDown/Space/Shift+Tab/Control+A); ตรวจ `activeInfo` = tag/id/text/`:focus-visible`/outline หรือ box-shadow/in-alertdialog; เก็บ `tabStops`, `focusChecks`
- Flow ที่ตรวจ:
  1. `/account`: current/new/confirm inputs + ปุ่ม toggle "แสดง"/"ซ่อน" ทั้ง 3 ช่อง (Enter เปิด type=text → Enter กลับ password); submit ว่าง → validation "กรุณากรอกรหัสผ่านปัจจุบัน"; กรอกผ่านคีย์บอร์ด → submit Enter → `role=status` "เปลี่ยนรหัสผ่านแล้ว..." (temp owner password เปลี่ยนเป็น `OurRootsNew2026!`; fixture ถูกลบ)
  2. `/families/[familyId]/settings`: focus name/timezone/submit/reset; แก้ชื่อ → Tab ถึง "รีเซ็ต" → Space คืนค่าเดิม; reload แล้วแก้ชื่อใหม่ → Tab timezone → Tab submit → Enter → `role=status` "บันทึกการตั้งค่าครอบครัวแล้ว" + DB family name ตรง
  3. `/families/[familyId]/audit`: พิมพ์ `family_settings_change` ในช่อง filter; Tab ถึง "กรอง" → Tab "ล้างตัวกรอง"; Shift+Tab กลับ "กรอง" → Enter → เห็นเฉพาะ `family_settings_change` (`group_create` หาย); Tab ถึง `<summary>` "รายละเอียดการเปลี่ยนแปลง" → Enter เปิด/ปิด `<details>`; Shift+Tab ถึง "ล้างตัวกรอง" → Enter → `group_create` กลับมา
  4. group detail (owner manager): focus owner select, add member (select candidate/role → submit Enter → status + `group_membership` เพิ่ม extra), role select ของ member → ArrowDown `group_viewer`→`group_editor` → Tab "บันทึก role" → Enter → status; remove confirm → Enter → alertdialog focus "ยกเลิก" → Tab "ยืนยันนำออก" (ใน alertdialog) → Escape ปิด + focus กลับ "นำออกจากกลุ่ม"; reload detail → tree root primary select ArrowDown เลือก member → Tab secondary → Tab "บันทึกจุดเริ่มต้นผัง" → Enter → status + DB `tree_root` บันทึก; delete confirm → Enter → alertdialog "ยกเลิก"/Tab "ยืนยันลบกลุ่ม"/Escape + focus กลับ "ลบกลุ่ม"; owner note แสดง
  5. group detail (member non-manager): read-only note + ไม่มี tree-root form; ปุ่ม "ออกจากกลุ่ม" → Enter → alertdialog focus "ยกเลิก" → Tab "ยืนยันออกจากกลุ่ม" → Escape + focus กลับ "ออกจากกลุ่ม"
  6. `/families/[familyId]/groups`: create form name/description/submit focus; submit ว่าง Enter → validation "กรุณากรอกชื่อกลุ่ม" + focus กลับ name input (RHF); พิมพ์ชื่อ/คำอธิบาย → Tab submit → Enter → status + group card ใหม่; edit trigger Enter → focus `group-edit-name-{id}` (หลัง fix); Tab description/save/cancel; Enter cancel → focus กลับ edit trigger; Enter เปิดใหม่ → type → Tab save → Enter → status + focus กลับ edit trigger หลัง save
- **ผล run6 PASS:** `tabStops=60`, `focusChecks=62`, `allFocusVisible=true`, `pageErrors=0`, cleanup สำเร็จ (`clean:true`)
- ประวัติ run1–5 เป็นการแก้ smoke script/fixture และการค้นพบจริง: run1 `audit_event` insert ใช้ column ผิด (`audit_event_id`); run2 locator ชี้ hidden `<option>`; run3 locator `[id^="group-edit-name-"]` ชน hint/input → ระบุ `input[...]`; run4 พบ `groupEditOpenFocus=BODY` (defect ข้างต้น) → แก้ code; run5 RHF validation โฟกัส name input อยู่แล้ว → แก้ assertion ของ script

### 3. 200% zoom / reflow audit (`smoke-quality-new-forms-zoom.mjs` — temp ไม่ commit)

- Context: `viewport {width:640,height:450}`, `deviceScaleFactor:2`; **15 states** วัด `documentElement.scrollWidth - window.innerWidth` และ `body.scrollWidth` (ต้อง ≤1) + clipped text detector (`h1,h2,h3,p,a,button,label,span,summary,pre,dt,dd,time`; ข้าม `.sr-only`; ตรวจ `scrollWidth > clientWidth + 1` เมื่อ `overflowX hidden/clip` และไม่ใช่ ellipsis) + full-page axe (WCAG 2 A/AA + 2.1/2.2 AA)
- States:
  1. account change-password default; 2. account validation error; 3. family settings default; 4. family settings validation error; 5. audit viewer default; 6. audit viewer details open (long changeSummary); 7. groups list default; 8. groups list edit form open; 9. group detail manager default; 10. remove confirm alertdialog; 11. tree-root validation error; 12. delete confirm alertdialog; 13. member read-only detail; 14. leave confirm alertdialog; 15. outsider no-access
- **ผล run1 PASS:** 15 states, `overflowPages=[]`, `clippedPages=[]`, `axeStates=15`, `axeViolations=[]`, `pageErrors=0`, cleanup สำเร็จ (`clean:true`)

## หลักฐาน

- Checks หลัง code fix: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test` (**580 passed / 50 skipped**, 189 passed / 14 skipped files; ไม่มี unit test ใหม่ — SSR tests เดิมผ่าน), `pnpm build` ผ่าน; cleanup checker 0 ทุกตัว (`existingMedia` 1)
- Keyboard: `smoke-quality-new-forms-keyboard-run6.log` — `KEYBOARD NEW FORMS PASS {"tabStops":60,"focusChecks":62,"allFocusVisible":true,"pageErrors":0}`; `KEYBOARD NEW FORMS FINISHED {"clean":true}`
- 200% zoom: `smoke-quality-new-forms-zoom-run1.log` — `ZOOM NEW FORMS DONE {"totalStates":15,"overflowPages":[],"clippedPages":[],"axeStates":15,"axeViolations":[],"pageErrors":0}`; `ZOOM NEW FORMS FINISHED {"clean":true}`
- Audit rows ที่สร้างจาก fixture/smoke เป็น append-only จึงคงใน dev DB; temp users/family/groups/idempotency ถูกลบ

## ข้อจำกัด / ต่อไป

- Keyboard audit เป็น automated Playwright keyboard events + computed focus indicator (`:focus-visible` + outline/box-shadow) ไม่ใช่ screen reader จริง (NVDA/VoiceOver) — ยังต้องมี manual screen-reader/visual keyboard review ก่อน Phase 6 QA
- 200% zoom ใช้ CSS viewport 640×450 + dpr 2 (reflow equivalent) ไม่ได้ทดสอบ browser zoom control จริง / text-only zoom / OS text scaling; axe ที่ 200% zoom ครอบ 15 states ของหน้า/ฟอร์มใหม่ ไม่ได้ครอบทุก route/state ของทั้งแอป (หน้าเดิมอยู่ใน ADR-0168/0160/0166)
- ไม่ได้ทดสอบ Firefox/Safari/real device/perf/screenshot visual diff; ไม่ได้ทดสอบ confirmed member removal (ยืนยันนำออกจริงจนรายการหาย) focus หลังรายการ unmount — รอบนี้ตรวจ remove confirm แบบ cancel/Escape + focus restoration ตาม ADR-0168; superadmin UI path และ conflict/network error banners ที่ 200% zoom ไม่ได้ครอบ
- ข้อจำกัดของ `GroupItem`: เมื่อแก้ไขแล้ว save/cancel focus กลับ edit trigger เสมอ (ไม่คืน focus ไป field ที่แก้); multi-edit/list reorder ยังไม่มี
- Group management UI / Phase 2 UI อื่น (admin/SA, family switcher, roles/capability override, quota/storage), IT-011 Slice 2C, IT-016 ส่วนที่เหลือ, IT-014C increment 7/deploy/production proofs ยังค้างตามเดิม; full e2e/integration/security suites ไม่ได้รัน
