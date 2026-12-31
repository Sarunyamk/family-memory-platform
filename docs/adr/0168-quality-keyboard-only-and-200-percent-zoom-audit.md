# ADR-0168 — Quality audit: keyboard-only flows + 200% zoom reflow

วันที่: 2026-12-31
สถานะ: implemented + verified + committed 2026-12-31 (docs-only; no code change)
เกี่ยวข้อง: [ADR-0160](0160-remaining-pages-full-page-axe-and-passphrase-toggle-fix.md), [ADR-0161](0161-board-escape-add-form-first.md), [ADR-0162](0162-inline-delete-confirm-keyboard-and-escape.md), [ADR-0166](0166-quality-a11y-recheck-and-invite-error-archived-states.md), [work-plan.md](../work-plan.md)

## บริบท / ขอบเขต

- ADR-0166 ปิด full-page axe 41 states แต่บันทึกข้อจำกัดว่ายังต้องมี keyboard-only flow และ 200% zoom/reflow audit ก่อน Phase 6 QA
- รอบนี้เป็น quality/a11y increment ต่อเนื่อง: ตรวจ **keyboard-only flow** (focus visible, Tab order, Enter/Space activation, Escape/focus restoration) และ **200% zoom** (เทียบเท่า 1280×900 ที่ 200% → CSS viewport 640×450, deviceScaleFactor 2) ครอบหน้าหลัก + Boards overlay พร้อม axe ที่ 200% zoom 4 states; ไม่แก้ backend/schema/dependency/Worker
- ผลคือ **ผ่านทุก assertion ไม่พบข้อบกพร่องต้องแก้** → **ไม่มี code change** (docs/evidence-only increment)

## การตัดสินใจ / Implementation

### 1. Keyboard-only flow audit (`C:/Users/Mink/AppData/Local/Temp/opencode/smoke-quality-keyboard-flow.mjs` — temp ไม่ commit)

- ทุก step ใช้เฉพาะ `page.keyboard` (Tab/Enter/Escape/typing) ไม่ใช้ mouse; fixture board สร้างผ่าน API (setup) และ cleanup
- Flow ที่ตรวจ:
  1. `/login`: Tab แรก → skip link "ข้ามไปยังเนื้อหาหลัก" (`:focus-visible` + outline 2px); Tab ถึง `#login-username` → พิมพ์; Tab ถึง `#login-passphrase` → พิมพ์; Tab ถึงปุ่ม toggle "แสดง" → Enter เปิดเป็น type=text + ปุ่มเปลี่ยนเป็น "ซ่อน" (focus indicator คงอยู่) → Enter กลับเป็น password; Tab ถึง submit → Enter → login สำเร็จ
  2. หน้า home: Tab ถึง nav link "บอร์ด" → Enter → ไปหน้า Boards
  3. Boards: Tab ถึงแผ่นบอร์ด (`button.our-board-canvas-sheet`) → Enter เปิด overlay; initial focus = ปุ่ม "กลับสู่ผนังบอร์ด" ใน dialog; Tab 14 stops ต่อเนื่อง (เพิ่มข้อความ/โน้ต/แท็ก/สติ๊กเกอร์, วัตถุบนบอร์ด, ยกเลิกการเลือก, ถูกใจ/ไม่ถูกใจ, ย้าย/ย่อ/ขยาย) อยู่ใน `role=dialog` ทุก stop และมี `:focus-visible` + focus indicator
  4. Add-text form: Tab ถึง "เพิ่มข้อความ" → Enter เปิดฟอร์ม (focus คงที่ปุ่ม trigger) → Tab 4 stops ถึง `#board-add-text` → พิมพ์ข้อความ → Escape ปิดเฉพาะฟอร์ม (overlay ยังอยู่ 1) → focus กลับ "เพิ่มข้อความ"
  5. Object selection/delete: Tab ถึง `.our-board-editor-object[role=button]` → Enter เลือกวัตถุ (`data-selected=true`, inspector เปิด) → Tab ถึง "ลบวัตถุ" → Enter เปิด `role=alertdialog` "ยืนยันลบวัตถุ" (focus = "ยกเลิก") → Tab ไป "ยืนยันลบวัตถุ" → Escape ยกเลิก confirm (overlay ยังอยู่) → focus กลับ "ลบวัตถุ"
  6. Board delete confirm: Tab ถึง "ลบบอร์ดถาวร" → Enter → alertdialog focus "ยกเลิก" → Tab → Escape ยกเลิก confirm (overlay ยังอยู่) → focus กลับ "ลบบอร์ดถาวร"; Escape ที่ overlay → ปิด overlay + focus กลับแผ่นบอร์ดต้นทาง
- Focus indicator helper: นับว่าผ่านเมื่อ `:focus-visible` เป็นจริง และมี `outline-style ≠ none` (≥1px) หรือ `box-shadow ≠ none`; 21 focus checks ผ่านทั้งหมด

### 2. 200% zoom / reflow audit (`C:/Users/Mink/AppData/Local/Temp/opencode/smoke-quality-zoom-200.mjs` — temp ไม่ commit)

- Browser context: `viewport {width:640,height:450}`, `deviceScaleFactor:2` (เทียบเท่า 1280×900 ที่ 200% zoom ตาม WCAG reflow; `window.innerWidth=640`, `devicePixelRatio=2`)
- **18 states** วัด `document.documentElement.scrollWidth - window.innerWidth` (ต้อง ≤1), `body.scrollWidth`, และ clipped text:
  - Public: home, login, invite empty, recovery (4)
  - Signed-in desktop pages: home, account, tree, members, member profile, member edit, member new, media library, memories list, memory new, archived memory detail, life-books shelf, boards overview (13)
  - Boards overlay เปิดจากแผ่น temp board: dialog/overlay ต้องไม่ทำให้หน้า overflow และต้องมีขอบเขต ≤ viewport (1)
- Axe ที่ 200% zoom 4 states: home public, login, boards overview, boards overlay → 0 violations ทุก state
- Clipped text detector: ตรวจ h1/h2/h3/p/a/button/label/span ที่มองเห็น (`scrollWidth > clientWidth + 1`, overflow hidden/clip, ไม่ใช่ text-overflow ellipsis), ข้าม `.sr-only`, ข้าม world ของ canvas (`[data-board-world]`) — ผล **0 clipped controls/headings ทุก state**
- หมายเหตุ detector: ช่วงแรกพบ vertical `scrollHeight > clientHeight` จาก line-box metrics ของชื่อใน Tree card (17px, leading-tight 21px); ตรวจด้วย Canvas `measureText` ของ Noto Serif Thai bold 17px แล้ว ink bounds (ascent+descent) = 14–17px < 21px line box → **ไม่มีการตัดตัวอักษรจริง** จึงไม่นับเป็น clipped (กัน false positive จาก font metrics) และยังคงใช้ ellipsis truncation ตามดีไซน์

## หลักฐาน

- **Keyboard audit run4** (`smoke-quality-keyboard-flow-run4.log`) — **PASS**: `tabStops=13`, `focusChecks=21`, `allFocusVisible=true`, `dialogStops=14` (อยู่ใน dialog ครบ), `errors=0`; cleanup temp board สำเร็จ
- **200% zoom audit run3** (`smoke-quality-zoom-200-run3.log`) — **PASS**: 18 states, `overflowPages=[]`, `clippedPages=[]`, `axeStates=4` (0 violations), overlay bounds `{width:640,height:450,innerWidth:640,innerHeight:450,scrollWidth:640,clientWidth:640}`; cleanup สำเร็จ
- **Cleanup checker:** fixtureBoards 0, familyBoards 0, viewerUsers 0, orphanUploads 0, existingMedia 1, rateLimit 0, orphanBoardObjects 0
- **Checks:** ไม่มี code change ใน increment นี้ → ไม่ได้รัน unit/lint/typecheck/test/build ใหม่ (suite ล่าสุดจาก IT-016 inc11: 550 passed/50 skipped); `pnpm format:check` ผ่านหลังแก้เอกสาร; `git -c core.whitespace=cr-at-eol diff --check` ผ่าน
- **ยังไม่รัน:** manual screen reader (NVDA/VoiceOver), Firefox/Safari/200% real browser zoom/OS text scaling, real device/perf, screenshot visual diff, full e2e/integration/security suites

## ข้อจำกัด / ต่อไป

- Keyboard audit เป็น automated Playwright keyboard events + computed-style focus indicator ไม่ใช่ screen reader จริง; ยังต้องมี manual screen reader/keyboard audit ก่อน Phase 6 QA
- Add-object form ไม่ auto-focus ช่องข้อความเมื่อเปิดด้วย Enter (focus คงที่ trigger ตาม ADR-0161); ผู้ใช้ Tab ไปช่อง `#board-add-text` (ผ่านปุ่ม toolbar อื่น 3 ปุ่มก่อน) — เป็น UX ที่อาจพิจารณา auto-focus/ลด tab stops ในอนาคต แต่ไม่ใช่ axe/focus-visibility failure และไม่ได้แก้รอบนี้
- 200% zoom ทดสอบด้วย CSS viewport 640×450 + dpr 2 (reflow equivalent) ไม่ได้ทดสอบ browser zoom control จริง / text-only zoom / OS text scaling; ชื่อใน Tree card ใช้ ellipsis truncation ตามดีไซน์ (ไม่ตัดตัวอักษรจริงตาม Canvas ink bounds)
- ยังไม่ครอบคลุมทุก route/state ที่ 200% zoom (เช่น invite token form, validation errors, boards confirm alertdialogs, media access flow); axe ที่ 200% zoom ตรวจ 4 states เท่านั้น
- งาน IT-016 / IT-014C increment 7 / IT-011 2C / deploy ยังค้างตามเดิม
