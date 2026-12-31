# ADR-0188 — Quality audit: keyboard-only flows for quotas, access/owner transfer + fix quota member selector focus loss

วันที่: 2026-12-31
สถานะ: implemented + verified + committed 2026-12-31 (code `3d9bd3a`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0179](0179-quota-storage-request-and-approval-ui.md), [ADR-0180](0180-family-roles-and-capability-overrides-ui.md), [ADR-0181](0181-family-owner-transfer-ui.md), [ADR-0187](0187-quality-late-phase2-keyboard-and-zoom-audit.md), [ADR-0178](0178-quality-new-forms-keyboard-and-zoom-audit.md), [work-plan.md](../work-plan.md)

## บริบท / ขอบเขต

- ปิดช่องว่างที่ ADR-0187 ระบุไว้: **keyboard-only audit ของ quotas (ADR-0179), roles/capability overrides (ADR-0180) และ owner transfer (ADR-0181)** — หน้าเหล่านี้มี targeted smoke ที่รวม 200% zoom/mobile/axe แล้ว แต่ยังไม่มี keyboard-only audit แบบเจาะลึก
- ตรวจ keyboard-only flow (ใช้ `page.keyboard` เท่านั้นสำหรับการโต้ตอบ: Tab/Shift+Tab/Enter/Space/Arrow/พิมพ์; ตรวจ `:focus-visible` + visible focus indicator; focus ของ alertdialog + Tab trap + Escape/focus restoration) และตรวจ DB state หลัง mutation
- **พบข้อบกพร่องจริง 1 จุดและแก้ code:** quota manager member selector สูญเสีย focus ระหว่างโหลดข้อมูลหลังเลือกสมาชิกด้วยคีย์บอร์ด → แก้ `src/features/quotas/components/quota-member-manager.tsx` (ลบ `disabled={loading}` ออกจาก `<select>`)
- ไม่มี backend/API/schema/migration/dependency/Worker change; ไม่มี 200% zoom audit ใหม่ในรอบนี้ (หน้า ADR-0179–0181 ถูกตรวจ 200% zoom/mobile/axe ใน targeted smoke เดิมแล้ว)

## การตัดสินใจ / Implementation

### 1. ข้อบกพร่องที่พบ + code fix — quota manager member selector focus loss

- **อาการ:** ที่ `/families/[familyId]/quotas` (manager) `<select id="quota-manager-member">` มี `disabled={loading}`; เมื่อเลือกสมาชิกด้วยคีย์บอร์ด (Arrow key) `selectMember` เริ่มโหลด quotas ของสมาชิก (`loading=true`) แล้ว `<select>` ถูก disable ทันที → `document.activeElement` ตกไป `<body>` (focus indicator หาย, Arrow key ถัดไปไม่มีผล) ระหว่างที่ API โหลด (observed หลายวินาทีบน dev DB) หลังโหลดเสร็จ focus ไม่กลับมา ต้อง Tab จากต้นหน้าใหม่ทั้งหมด
- **แก้:** ลบ `disabled={loading}` ออกจาก `<select id="quota-manager-member">` — `useQuotaExplorer.selectMember` ตั้ง `selectedMemberId` ทันทีและมี `selectedRequestSequence` guard ไม่ให้ response เก่าทับอยู่แล้ว; ระหว่างโหลดยังแสดงสถานะ `กำลังโหลดโควตาของสมาชิก...` และซ่อนฟอร์มปรับเพดานจนข้อมูลใหม่มา; ผู้ใช้เปลี่ยนสมาชิกต่อด้วยคีย์บอร์ดได้โดย focus ไม่หลุด (stale request ถูก ignore)
- **ผลหลังแก้ (run4):** หลังเลือกสมาชิกและรอข้อมูลโหลดเสร็จ focus ยังอยู่ที่ `#quota-manager-member` (`:focus-visible` + indicator) แล้ว Tab ต่อไปยัง input `#quota-adjust-{memberId}-memories` ได้ตามลำดับ
- ไฟล์แก้ 1 ไฟล์ (`src/features/quotas/components/quota-member-manager.tsx`, ลบ 1 บรรทัด); ไม่มี schema/migration/dependency/Worker change

### 2. Keyboard-only audit (`smoke-quality-phase2-remaining-keyboard.mjs` + `quality-phase2-remaining-fixture.mjs` — temp ไม่ commit)

- Fixture: temp family + group + `storage_pool` + 4 users (`owner` = `family_owner` + `group_owner`; `member` = `family_viewer` + `group_viewer`; `extra`, `outsider` = `family_viewer`) — password hash คัดลอกจาก fixture เดิม; cleanup ลบ capability_override/quota_request/quota/storage_pool/group/member/family/users/sessions/policies/idempotency + `auth_rate_limit`; audit rows append-only remain
- Helper `activeInfo` ตรวจ `tag/id/text/:focus-visible` + indicator (`outline-style ≠ none` ≥1px หรือ `box-shadow ≠ none`) + `inAlert` + `context` (ข้อความใน `<article>` การ์ด); `tabUntil`/`shiftTabUntil` ใช้เฉพาะ Tab/Shift+Tab; login ทั้งสอง context ใช้คีย์บอร์ดล้วน
- **Flow ที่ตรวจ:**
  1. **Quotas — member (non-manager), `/families/[familyId]/quotas`:**
     - Tab ถึง `#quota-request-ceiling` → Tab reason → Tab submit "ส่งคำขอเพิ่มโควตา" → Enter ว่าง → "กรุณากรอกเพดานรวมใหม่" + RHF focus กลับ `#quota-request-ceiling`
     - พิมพ์ `3` (boards current ceiling 5) → submit Enter → "เพดานที่ขอต้องมากกว่าเพดานปัจจุบันของฟีเจอร์นี้" + `aria-invalid=true`; focus ยังอยู่บน submit (manual `setError`, role=alert) → Shift+Tab กลับ ceiling
     - `10` + reason → submit Enter → "ส่งคำขอเพิ่มโควตาแล้ว" + DB `quota_request` pending
     - Tab ถึง "ยกเลิกคำขอ" → Enter alertdialog focus "ไม่ยกเลิก" → Tab "ยืนยันยกเลิกคำขอ" → Shift+Tab → Escape ปิด + focus กลับ trigger (DB ยัง pending) → เปิดอีกครั้ง + Tab confirm + Enter → "ยกเลิกคำขอแล้ว" + DB `cancelled`
     - reload สร้าง pending boards 10 อีกครั้ง; reload เลือก feature `capsules` ด้วย select คีย์บอร์ด → ceilings 6 + reason → pending capsules
  2. **Quotas — owner (manager):**
     - Tab ถึง `#quota-manager-member` select → เลือก `member` ด้วยคีย์บอร์ด → รอโหลดข้อมูล → **focus ยังอยู่ที่ select หลังโหลดเสร็จ** (หลัง fix) → Tab `#quota-adjust-{memberId}-memories` → `12` → Tab "บันทึกเพดาน" → Enter → "บันทึกเพดาน ความทรงจำ แล้ว" + DB quota memories ceiling 12
     - reload → Tab `#quota-approve-ceiling-{capsulesId}` → `6` → Tab "อนุมัติคำขอ" → Enter → "อนุมัติคำขอแล้ว" + DB request `approved` grantedCeiling 6 + quota capsules 6
     - reload → Tab `#quota-reject-reason-{boardsId}` → reason → Tab "ปฏิเสธคำขอ" → Enter → "ปฏิเสธคำขอแล้ว" + DB `rejected`, decisionReason ตรง, grantedCeiling null
  3. **Access — role edit:** `/families/[familyId]/access` Tab `#access-role-{memberId}` select (viewer→editor ด้วยคีย์บอร์ด) → Tab "บันทึก role" → Enter → "บันทึก role ของ … แล้ว" + DB membership roles `["family_editor"]`
  4. **Access — owner promote/demote (extra):** Tab "แต่งตั้งเป็นเจ้าของครอบครัว" ในการ์ด extra → Enter alertdialog focus "ไม่แต่งตั้ง" → Tab "ยืนยันแต่งตั้งเจ้าของครอบครัว" → Shift+Tab → Escape + focus กลับ trigger (DB ยังไม่ใช่ owner) → เปิดอีกครั้ง + Tab confirm + Enter → "แต่งตั้ง … เป็นเจ้าของครอบครัวแล้ว" + DB roles มี `family_owner`; Tab "ถอด role เจ้าของครอบครัว" ในการ์ด extra → Enter dialog focus "ไม่ถอด" → Tab "ยืนยันถอดเจ้าของครอบครัว" → Escape + focus กลับ trigger (DB ยังเป็น owner) → เปิดอีกครั้ง + Tab confirm + Enter → "ถอด role เจ้าของครอบครัวของ … แล้ว" + DB roles กลับเป็น `["family_viewer"]`
  5. **Access — capability override:** Tab `#access-override-target` select → เลือก member ด้วยคีย์บอร์ด → Tab `#access-override-capability` select `group.manage` → Tab `#access-override-scope` select `group` → `#access-override-group` แสดงและมีค่า `groupId` → Tab effect select `deny` → Tab reason textarea → พิมพ์เหตุผล → Tab "บันทึก override" → Enter → "บันทึก override แล้ว" + DB override (userId member, capability `group.manage`, scope `group`, groupId, effect `deny`, reason) → Tab "ลบ override" → Enter alertdialog focus "ไม่ยกเลิก" → Tab "ยืนยันลบ override" → Shift+Tab → Escape + focus กลับ trigger (DB ยังมี 1 row) → เปิดอีกครั้ง + Tab confirm + Enter → "ลบ override แล้ว" + DB 0 row
- **ผล run4 PASS:** `tabStops=42`, `focusChecks=53`, `allFocusVisible=true`, `pageErrors=0`; cleanup `leftoverUsers 0`, `leftoverFamilies 0`, `rateLimit 0` — log `smoke-quality-phase2-remaining-keyboard-run4.log`
- ประวัติ run1–4: run1/run2 ติดที่ `selectByKeyboard` ของ manager member select เพราะ `<select>` ถูก disable ระหว่างโหลด (พบ defect ข้างต้น) → แก้ code + ปรับ helper; run3 ผ่าน quota flows ทั้งหมดและล้มที่ script assertion ของ PG enum array (`{family_editor}` string vs array) → เพิ่ม `pgArray` parser ใน script; run4 ผ่านทั้งหมด

## หลักฐาน

- Checks หลัง code fix: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test` **617 passed / 52 skipped**, `pnpm build` ผ่าน (ไม่มี unit test ใหม่ — SSR tests เดิมผ่าน)
- Keyboard: `smoke-quality-phase2-remaining-keyboard-run4.log` — `KEYBOARD PHASE2 REMAINING PASS {"tabStops":42,"focusChecks":53,"allFocusVisible":true,"pageErrors":0,...}`; `KEYBOARD PHASE2 REMAINING FINISHED {"clean":true,...}`
- cleanup checker: fixtureBoards 0, familyBoards 0, viewerUsers 0, orphanUploads 0, existingMedia 1, rateLimit 0, orphanBoardObjects 0; audit rows append-only remain
- ยังไม่ได้ rerun targeted smoke เดิมของ quotas/access/owner-transfer หลัง fix (one-line removal) และไม่ได้ rerun 200% zoom/axe รอบนี้ — keyboard audit ครอบ select/adjust/approve/reject/role/owner/override flows แล้ว

## ข้อจำกัด / ต่อไป

- Keyboard audit เป็น automated Playwright keyboard events + computed focus indicator ไม่ใช่ screen reader จริง (NVDA/VoiceOver) — ยังต้องมี manual screen-reader/visual keyboard review ก่อน Phase 6 QA
- ไม่ได้ทดสอบ Firefox/Safari/real device/real browser zoom/OS text scaling/perf/screenshot visual diff/full e2e-integration-security suites
- ข้อสังเกตไม่แก้ code: (1) quota `ceilingNotHigher` manual `setError` คง focus ที่ submit (error เป็น role=alert + `aria-invalid=true`) คล้าย owner invitation form ใน ADR-0187; (2) ปุ่ม submit/trigger ทั่วแอปถูก disable ระหว่าง pending (app-wide pattern) — ไม่ได้แก้รอบนี้; (3) ไม่ได้เพิ่ม unit test regression สำหรับ `disabled={loading}` ของ select (keyboard smoke เป็น temp ไม่ commit; SSR tests เดิมไม่ครอบ loading state)
- งานค้างเดิม: recovery-code redeem flow, storage cap (OQ-11/12), IT-011 Slice 2C (OPEN-01/02), IT-016 ส่วนที่เหลือ, IT-014C increment 7/deploy/production proofs
