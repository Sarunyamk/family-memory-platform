# ADR-0187 — Quality audit: keyboard-only flows + 200% zoom for late Phase 2 pages

วันที่: 2026-12-31
สถานะ: implemented + verified + committed 2026-12-31 (docs-only; no code change)
เกี่ยวข้อง: [ADR-0168](0168-quality-keyboard-only-and-200-percent-zoom-audit.md), [ADR-0178](0178-quality-new-forms-keyboard-and-zoom-audit.md), [ADR-0182](0182-admin-accounts-and-invitations-ui.md), [ADR-0183](0183-family-owner-invitation-ui.md), [ADR-0184](0184-family-switcher-ui.md), [ADR-0186](0186-account-session-management-ui.md), [work-plan.md](../work-plan.md)

## บริบท / ขอบเขต

- ต่อจาก ADR-0178 (keyboard-only + 200% zoom audit ของหน้า/ฟอร์ม Phase 2 ADR-0170–0177) — หลัง ADR-0178 ยังมีหน้า Phase 2 เพิ่มใหม่อีก: `/admin/accounts` (ADR-0182), `/families/[familyId]/invitations` (ADR-0183), family switcher ใน app shell (ADR-0184), และการ์ด session management ใน `/account` (ADR-0186)
- รอบนี้ตรวจ **keyboard-only flow** (ใช้ `page.keyboard` เท่านั้นสำหรับการโต้ตอบ: Tab/Shift+Tab/Enter/Space/Arrow/พิมพ์; ตรวจ `:focus-visible` + visible focus indicator; alertdialog focus `ยกเลิก`/`ไม่ดำเนินการ`, Tab trap, Escape + focus restoration) และ **200% zoom / reflow** (CSS viewport 640×450 + `deviceScaleFactor: 2` เทียบเท่า 1280×900 ที่ 200%; วัด horizontal overflow + clipped text + full-page axe)
- เป็น **quality/a11y audit increment** — ผลคือ **ผ่านทุก assertion ไม่พบข้อบกพร่องที่ต้องแก้ code** → **ไม่มี code/API/schema/migration/dependency/Worker change** (docs/evidence-only)
- **ไม่อยู่ในรอบนี้:** keyboard-only audit ของ quota/storage (ADR-0179), roles/capability overrides + owner transfer (ADR-0180–0181) — หน้าเหล่านั้นมี targeted smoke ที่รวม 200% zoom/mobile/axe แล้ว แต่ยังไม่มี keyboard-only audit แบบเจาะลึก; manual screen reader/keyboard, Firefox/Safari/real browser zoom/device/perf/full suites

## การตัดสินใจ / Implementation

### 1. Fixture (`quality-phase2-late-fixture.mjs` — temp ไม่ commit)

- Temp families A/B (`ครอบครัวคุณภาพระยะหลัง A/B <short>`), Member 1 แถวใน family A (ยังไม่ผูกบัญชี) สำหรับ member select; temp users 4 คน (`it_qpl_sa_*` = `platform_super_admin` + `family_owner` A; `it_qpl_owner_*` = `family_owner` A + `family_viewer` B; `it_qpl_tgt_*` และ `it_qpl_tgt2_*` = `family_viewer` B) — คัดลอก password hash จาก fixture เดิมเพื่อ login ด้วยรหัสผ่านมาตรฐาน; admin UI สร้าง user ใหม่ `it_qpl_new_<short>` ระหว่าง audit
- Cleanup: ลบ `auth_invitation` ของ temp families/users → ลบ temp families → ลบ sessions/policies/idempotency/group_membership/membership/auth_account/auth_user ของ `it_qpl_%` → clear `auth_rate_limit`; audit rows เป็น append-only จึงคงใน dev DB
- ตั้งใจไม่ mutate suspend/platform role จริงใน keyboard audit (ทดสอบเฉพาะ cancel/Escape + focus restore; DB ตรวจว่ายัง active/ไม่เปลี่ยน role); ส่วน create user / invite / revoke / reissue ทำจริงผ่าน UI และตรวจ DB

### 2. Keyboard-only audit (`smoke-quality-phase2-late-keyboard.mjs` — temp ไม่ commit)

- Helper `activeInfo` ตรวจ `tag/id/text/:focus-visible` + focus indicator (`outline-style ≠ none` ≥1px หรือ `box-shadow ≠ none`) + `inAlert` + `context` (ข้อความใน `<article>` การ์ด) เพื่อระบุปุ่มใน user/invitation card ที่ถูกต้อง; `tabUntil`/`shiftTabUntil` ใช้ Tab/Shift+Tab เท่านั้น; login ทุก context ใช้คีย์บอร์ดล้วน
- **Flow ที่ตรวจ:**
  1. **`/families/[familyId]/invitations` (owner):** Tab ถึง `#family-invite-username` → focus visible; Tab ผ่าน member/role checkbox ถึง submit "ออกคำเชิญ" → Enter ทั้งที่ว่าง → validation "กรุณากรอก username ของผู้ใช้", input `aria-invalid=true`, error เป็น `role=alert`, focus ยังอยู่บน submit (visible); Shift+Tab กลับ username → พิมพ์ username เป้าหมาย → Tab member select `ArrowDown` เลือก member → Tab role editor → Tab role viewer (default checked; Space toggle false→true) → Tab submit Enter → issued notice "คำเชิญถูกออกแล้ว" + DB invitation pending; Tab ถึงปุ่ม "ซ่อนข้อมูลคำเชิญ" → Enter ซ่อน secret; Tab ถึง "เพิกถอนคำเชิญ" → Enter เปิด alertdialog focus "ไม่ดำเนินการ" → Tab "ยืนยันเพิกถอนคำเชิญ" → Shift+Tab กลับ → Escape ปิด + focus กลับ trigger (DB ยัง pending); เปิดอีกครั้ง Enter + Tab confirm + Enter → "เพิกถอนคำเชิญแล้ว" + DB revoked; Tab ถึง "ออกคำเชิญใหม่" → Enter dialog focus "ไม่ดำเนินการ" → Escape + focus กลับ trigger; เปิดอีกครั้ง Enter + Tab confirm + Enter → "ออกคำเชิญใหม่แล้ว" + issued notice ใหม่
  2. **Family switcher (desktop rail):** `/families/A/members` มี `<select>` ใน `<aside>` แสดง 2 ตัวเลือก; Tab ถึง select → focus visible + indicator; Arrow ไป family B → URL `/families/B/members`, select เป็น B และ nav link สมาชิกชี้ B; Tab ถึง select แล้ว Home+ArrowDown กลับ A → URL `/families/A/members`, select เป็น A
  3. **`/account` session management:** owner login context ที่สอง → หน้า `/account` แสดง 2 session; Tab ถึง "ออกจากเซสชันนี้" → Enter เปิด alertdialog focus "ยกเลิก" → Tab "ยืนยันออกจากเซสชัน" → Shift+Tab กลับ → Escape ปิด + focus กลับ trigger; เปิดอีกครั้ง Enter + Tab confirm + Enter → "ออกจากเซสชันแล้ว", รายการ 2→1, DB owner sessions เหลือ 1
  4. **`/admin/accounts` (SA):** Tab ถึง `#admin-create-username` → Tab submit "สร้างบัญชี" Enter ทั้งที่ว่าง → "กรุณากรอกชื่อเข้าใช้" + focus กลับ username (RHF); พิมพ์ username ใหม่ → Tab submit Enter → success "สร้างบัญชี it_qpl_new_... แล้ว..." + DB user ถูกสร้าง; Tab ถึง "ระงับบัญชี" ในการ์ด target → Enter dialog focus "ไม่ดำเนินการ" → Tab "ยืนยันระงับบัญชี" → Escape ปิด + focus กลับ trigger + DB ยัง active; Tab ถึง "ตั้งเป็นผู้ดูแลระบบแพลตฟอร์ม" → Enter dialog focus "ไม่ดำเนินการ" → Escape + focus กลับ; Tab ถึง `#admin-invite-target` select → Home+ArrowDown เลือก target2 → Tab `#admin-invite-family` select → Home+ArrowDown เลือก family A → Tab member select (ข้าม) → Tab role editor checkbox Space check → Tab submit "ออกคำเชิญ" Enter → issued notice "คำเชิญถูกออกแล้ว" + DB invitation pending; Shift+Tab ถึง "ซ่อนข้อมูลคำเชิญ" Enter ซ่อน; Tab ถึง "เพิกถอนคำเชิญ" ใน card target2 → Enter dialog focus "ไม่ดำเนินการ" → Tab "ยืนยันเพิกถอนคำเชิญ" → Escape + focus กลับ; เปิดอีกครั้ง Enter + Tab confirm + Enter → "เพิกถอนคำเชิญแล้ว" + DB revoked
- **ผล run2 PASS:** `tabStops=37`, `focusChecks=53`, `allFocusVisible=true`, `pageErrors=0`; cleanup `leftoverUsers 0`, `leftoverFamilies 0`, `rateLimit 0` — log `smoke-quality-phase2-late-keyboard-run2.log`
- ประวัติ run1: หยุดที่ assertion แรกของ family invitation validation เพราะคาดว่า focus จะย้ายไป username แต่ฟอร์ม owner invitation ใช้ manual `useState` + `safeParse` (ไม่ใช่ RHF) จึงคง focus ที่ submit; ตรวจแล้ว error แสดงผ่าน `role=alert` + `aria-invalid=true` + `aria-describedby` และ focus ยัง visible → ปรับ expectation เป็น "focus คงอยู่บน submit + error ถูกประกาศ + Shift+Tab กลับ username ได้" (ดูข้อสังเกตด้านล่าง)

### 3. 200% zoom / reflow audit (`smoke-quality-phase2-late-zoom.mjs` — temp ไม่ commit)

- Context: `viewport {width:640,height:450}`, `deviceScaleFactor:2`; วัด `documentElement.scrollWidth - window.innerWidth` และ `body.scrollWidth` (ต้อง ≤1) + clipped text detector (ชุด selector เดียวกับ ADR-0178: `h1,h2,h3,p,a,button,label,span,summary,pre,dt,dd,time`; ข้าม `.sr-only`/board world/ellipsis) + full-page axe (WCAG 2 A/AA + 2.1/2.2 AA)
- **16 states:**
  1. family invitations default; 2. validation error; 3. issued notice (link+code); 4. revoke confirm alertdialog; 5. account sessions default; 6. account sessions 2 รายการ + mobile header family switcher visible; 7. account sessions revoke confirm alertdialog; 8. account sessions load-error (intercept `GET /api/me/sessions` → 500 envelope); 9. family members page + mobile header switcher; 10. admin accounts default; 11. admin create-user validation; 12. admin create-user success; 13. admin invitation validation; 14. admin invitation issued notice; 15. admin invitation revoke confirm alertdialog; 16. admin accounts no-access (owner/non-SA)
- **ผล run1 PASS:** 16 states, `overflowPages=[]`, `clippedPages=[]`, `axeStates=16`, `axeViolations=[]`, `pageErrors=0`; cleanup `leftoverUsers 0`, `leftoverFamilies 0`, `rateLimit 0` — log `smoke-quality-phase2-late-zoom-run1.log`

### 4. ข้อสังเกต (ไม่แก้ code รอบนี้)

- ฟอร์ม owner invitation (`OwnerInvitationForm` ใช้ `useState` + `ownerInvitationFormSchema.safeParse` เอง) ไม่ย้าย focus ไปช่อง username เมื่อ validation ล้มเหลว แต่ยังอยู่บน submit พร้อม focus indicator, input มี `aria-invalid=true` และ error เป็น `role="alert"` จึงไม่ใช่การทำ focus หาย (distinct จาก defect เดิมใน ADR-0178 ที่ focus ตกไป `<body>`); ต่างจากฟอร์มที่ใช้ RHF (เช่น สร้างกลุ่ม/สร้างบัญชี) ที่ RHF ย้าย focus ไป field แรกที่ผิด — บันทึกเป็น UX consistency follow-up (เพิ่ม ref focus ช่องแรก) หากต้องการ

## หลักฐาน

- **Docs-only increment:** ไม่มี code change → ไม่ได้รัน unit/lint/typecheck/test/build ใหม่ (suite ล่าสุดจาก ADR-0186 commit `9e5e5f3`: 617 passed/52 skipped); `pnpm format:check` + `git -c core.whitespace=cr-at-eol diff --check` ผ่านหลังอัปเดตเอกสาร
- Keyboard: `smoke-quality-phase2-late-keyboard-run2.log` — `KEYBOARD PHASE2 LATE PASS {"tabStops":37,"focusChecks":53,"allFocusVisible":true,"pageErrors":0,...}`; `KEYBOARD PHASE2 LATE FINISHED {"clean":true,...}`
- 200% zoom: `smoke-quality-phase2-late-zoom-run1.log` — `ZOOM PHASE2 LATE DONE {"totalStates":16,"overflowPages":[],"clippedPages":[],"axeStates":16,"axeViolations":[],"pageErrors":0}`; `ZOOM PHASE2 LATE FINISHED {"clean":true,...}`
- cleanup checker: fixtureBoards 0, familyBoards 0, viewerUsers 0, orphanUploads 0, existingMedia 1, rateLimit 0, orphanBoardObjects 0; audit rows append-only remain

## ข้อจำกัด / ต่อไป

- Keyboard audit ใช้ automated Playwright keyboard events + computed focus indicator (`:focus-visible` + outline/box-shadow) ไม่ใช่ screen reader จริง (NVDA/VoiceOver) — ยังต้องมี manual screen-reader/visual keyboard review ก่อน Phase 6 QA
- 200% zoom ใช้ CSS viewport 640×450 + dpr 2 (reflow equivalent) ไม่ได้ทดสอบ browser zoom control จริง / text-only zoom / OS text scaling
- ไม่ได้ครอบ keyboard-only audit ของ ADR-0179–0181 (quotas, roles/capability overrides, owner transfer) — มี targeted smoke ที่รวม 200% zoom/mobile/axe แล้วแต่ยังไม่มี keyboard-only audit; เพื่อนบ้าน/conflict/network-error banners และ confirm-success ของ suspend/platform role ไม่ได้ทดสอบใน keyboard audit (ทดสอบเฉพาะ cancel/Escape/focus restore + ตรวจ DB ไม่เปลี่ยน)
- ไม่ได้ทดสอบ Firefox/Safari/real device/perf/screenshot visual diff; focus หลังรายการถูก remove (เช่น revoke สำเร็จแล้ว focus ไปไหน) ไม่ได้ยืนยัน; full e2e/integration/security suites ไม่ได้รัน
- งานค้างเดิม: recovery-code redeem flow, storage cap (OQ-11/12), IT-011 Slice 2C (OPEN-01/02), IT-016 ส่วนที่เหลือ, IT-014C increment 7/deploy/production proofs
