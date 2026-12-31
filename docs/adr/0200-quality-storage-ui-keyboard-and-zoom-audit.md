# ADR-0200 — Quality audit: keyboard-only + 200% zoom for storage UIs + focus restoration fixes

วันที่: 2027-01-01
สถานะ: implemented + verified + committed 2027-01-01 (code `991893b`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0196](0196-quality-recovery-codes-ui-keyboard-and-zoom-audit.md), [ADR-0198](0198-admin-storage-management-ui.md), [ADR-0199](0199-family-storage-request-ui.md), [work-plan.md](../work-plan.md)

## บริบท / ขอบเขต

- ปิด quality/a11y coverage ของ storage UIs ที่เพิ่มใหม่: `/admin/storage` (ADR-0198) และ `/families/[familyId]/quotas` ส่วน storage card/request form/list/cancel dialog (ADR-0199) ด้วย **keyboard-only audit** + **200% zoom/reflow audit** (640×450 CSS, dpr 2) พร้อม clipped text detector + full-page axe
- Audit รอบแรกพบ **keyboard focus-loss 5 จุด** หลัง mutation สำเร็จ (ปุ่ม/ฟอร์มที่ focus ถูก unmount) → แก้โค้ด 3 ไฟล์ + เพิ่ม focus assertions; **ไม่มี backend/API/schema/migration/dependency/Worker change**
- **ไม่อยู่ในรอบนี้:** manual screen reader/Firefox/Safari/real zoom/device/perf/full suites, load-more browser test, conflict full-page-reload focus

## การตัดสินใจ / Implementation

### 1. Defects ที่พบและแก้ (focus restoration หลัง mutation)

1. **Admin storage หลัง cap save/approve/reject → focus ตก `BODY`** (log run1: `[focus after admin cap save] BODY`, `[focus after admin approve] BODY`, `[focus after admin reject] BODY`) — ปุ่ม/การ์ดที่ focus ถูก unmount/remount (family card key ตาม revision, pending request card เปลี่ยนสถานะ)
   - แก้ `src/features/admin/components/admin-storage-explorer.tsx`: success banner `<p id="admin-storage-success" ref={successRef} role="status" tabIndex={-1} className="... focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus">` + `useEffect(() => { successRef.current?.focus(); }, [explorer.successMessage])` → focus ย้ายไป success message ของ mutation ล่าสุด (covers cap update/approve/reject)
2. **FO quotas หลังส่งคำขอ pending → focus ตก `BODY`** (log run1: `[focus after create pending] BODY`) — ฟอร์มถูกแทนที่ด้วย pending notice
   - แก้ `src/features/quotas/components/family-storage-request-section.tsx`: pending notice `<div ref={pendingNoticeRef} id="storage-request-pending-notice" tabIndex={-1} className="... focus-visible:outline...">` + `focusPendingAfterCreateRef`; `useEffect` บน `[hasPending]` focus pending notice เฉพาะหลัง create สำเร็จ (ไม่ focus ตอน initial page load ที่มี pending อยู่แล้ว)
3. **FO quotas หลังยกเลิกคำขอ pending → focus ตก `BODY`** (log run1: `[focus after cancel pending] BODY`) — ปุ่ม trigger/confirm ถูก unmount เมื่อสถานะเปลี่ยนเป็น cancelled
   - แก้ `src/features/quotas/components/family-storage-request-card.tsx`: cancel success `<p id="storage-request-cancel-success-{requestId}" ref={successRef} role="status" tabIndex={-1} className="... focus-visible:outline...">` + `useEffect(() => { successRef.current?.focus(); }, [cancel.successMessage])` → focus อยู่ที่ข้อความยกเลิกสำเร็จในการ์ด (ฟอร์มขอใหม่กลับมาในหน้า)
- ไม่พบ defect อื่นเพิ่มเติม (ไม่มี overflow/clipped/axe violation); ไม่มีไฟล์อื่นที่แก้

### 2. Keyboard-only audit (`smoke-quality-storage-keyboard.mjs` — temp ไม่ commit)

- Fixture: temp SA + owner (family_owner) + member (family_editor) + Family; login ผ่าน UI ด้วย `page.keyboard` เท่านั้น; `activeInfo` ตรวจ tag/id/text/`:focus-visible` + focus indicator (`outline-style ≠ none` ≥1px หรือ `box-shadow ≠ none`) + `inAlert`
- Flow ที่ตรวจ:
  1. **FO `/families/{familyId}/quotas`:** Tab `#storage-request-bytes` → `#storage-request-unit` → `#storage-request-reason` → submit `ส่งคำขอเพิ่มพื้นที่` → Enter → pending notice + focus `#storage-request-pending-notice`; Tab ถึง `ยกเลิกคำขอเพิ่มพื้นที่` → Enter dialog focus `ไม่ยกเลิก` → Tab `ยืนยันยกเลิกคำขอเพิ่มพื้นที่` → Shift+Tab กลับ → Escape ปิด + focus trigger (DB ยัง pending) → Enter + Tab + Enter ยืนยัน → cancelled + ฟอร์มกลับมา + focus `#storage-request-cancel-success-{id}`; สร้างคำขอที่ 2 (1.2 GB เลือก GB ด้วย ArrowDown) → pending
  2. **SA `/admin/storage`:** Tab `#admin-storage-cap-{familyId}` → type 600 → Tab unit → Tab submit `บันทึกเพดานพื้นที่` → Enter → focus `#admin-storage-success`; Tab ถึง approve input `#admin-storage-approve-{requestId}` → type 0.9 (GB) → Tab unit → Tab `อนุมัติคำขอ` → Enter → focus `#admin-storage-success`; สร้าง pending request ผ่าน owner API + reload หน้า → Tab reject reason `#admin-storage-reject-reason-{id}` → Tab `ปฏิเสธคำขอ` → Enter → focus `#admin-storage-success`; DB สถานะ approved/rejected ตรง
- **ผล run1 (ก่อนแก้):** assertion พื้นฐาน PASS แต่ log แสดง focus เป็น `BODY` ทั้ง 5 จุด → พบ defects ข้างต้น
- **ผล run2 (หลังแก้ + เพิ่ม strict focus assertions):** **PASS** — `tabStops=22`, `focusChecks=31`, `allFocusVisible=true`, `pageErrors=0`; cleanup `leftoverUsers 0`, `leftoverRequests 0`, `leftoverPools 0`, `rateLimit 0` — log `smoke-quality-storage-keyboard-run2.log`

### 3. 200% zoom / reflow audit (`smoke-quality-storage-zoom.mjs` — temp ไม่ commit)

- Context: `viewport {width:640,height:450}`, `deviceScaleFactor:2`; วัด `documentElement.scrollWidth - window.innerWidth` + `body.scrollWidth` + alertdialog `scrollWidth - clientWidth` (ต้อง ≤1) + clipped text detector (`h1,h2,h3,p,a,button,label,span,summary,pre,dt,dd,time,code`; ข้าม `.sr-only`/ellipsis) + full-page axe (WCAG 2 A/AA + 2.1/2.2 AA)
- **6 states:** FO quotas storage form (default 500 MB/empty), FO quotas pending notice + pending card + approved history, FO cancel alertdialog, SA admin storage with pending request, SA admin approve validation error, SA admin family cap validation error
- **ผล run1 PASS:** 6 states, `overflowPages=[]`, `clippedPages=[]`, `axeStates=6`, `axeViolations=[]`, `pageErrors=0`; cleanup `leftoverUsers 0`, `leftoverRequests 0`, `leftoverPools 0`, `leftoverSessions 0`, `rateLimit 0` — log `smoke-quality-storage-zoom-run1.log`

## หลักฐาน

- Checks หลังแก้โค้ด: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test` **664 passed / 63 skipped** (ไม่เปลี่ยนจำนวน), `pnpm build` ผ่าน (server รัน build ใหม่)
- Keyboard: `smoke-quality-storage-keyboard-run2.log` — `KEYBOARD STORAGE PASS {"tabStops":22,"focusChecks":31,"allFocusVisible":true,"pageErrors":0}`; `KEYBOARD STORAGE FINISHED {"clean":true,...}`
- 200% zoom: `smoke-quality-storage-zoom-run1.log` — `ZOOM STORAGE DONE {"totalStates":6,"overflowPages":[],"clippedPages":[],"axeStates":6,"axeViolations":[],"pageErrors":0}`; `ZOOM STORAGE FINISHED {"clean":true,...}`
- Regression smokes หลังแก้:
  - `smoke-storage-request-ui.mjs` **PASS run2** (axe 10 states 0 violations, overflow 7 checks 0, cleanup 0/0/0/0/0/0/0)
  - `smoke-storage-admin-ui.mjs` **PASS run5** (axe 12 states 0 violations, overflow 5 checks 0, cleanup 0/0/0/0/0/0/0)
- Cleanup checker `check-it013d-cleanup.mjs` = 0 ทุกตัว (`existingMedia: 1`); audit rows append-only remain

## ข้อจำกัด / ต่อไป

- Keyboard audit ใช้ automated Playwright keyboard events + computed focus indicator ไม่ใช่ screen reader จริง (NVDA/VoiceOver) — ยังต้องมี manual screen-reader/visual keyboard review ก่อน Phase 6 QA
- 200% zoom ใช้ CSS viewport 640×450 + dpr 2 (reflow equivalent) ไม่ได้ทดสอบ browser zoom control จริง / text-only zoom / OS text scaling; clipped detector เป็น heuristic ตาม selector
- Focus fixes ตรวจด้วย Playwright keyboard audit + regression smokes; ไม่มี unit test สำหรับ DOM focus (SSR tests ไม่รัน effect); `tabIndex={-1}` focus targets เป็น success/notice containers ที่มี `focus-visible` outline — programmatic focus อาศัย browser matching `:focus-visible` หลัง keyboard interaction (ผ่านใน Chromium)
- Conflict reload ยังใช้ full page reload (focus reset เป็นธรรมชาติของ reload — ไม่ได้อยู่ใน keyboard flow รอบนี้); load-more cursor path ของ storage requests ยังไม่ถูก browser exercise; ยังไม่ทดสอบ manual screen reader/Firefox/Safari/real device/perf/full suites/429
- ไม่มี backend/API/schema/migration/dependency/Worker change; งานค้างอื่น เช่น production migration deploy/Worker/free-tier proofs, `it012` integration upload drift เดิม ยังคงเดิม
