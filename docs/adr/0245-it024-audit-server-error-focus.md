# ADR-0245 — IT-024 increment 13: Audit server error focus and retry recovery

วันที่: 2027-01-03
สถานะ: implemented + verified + committed 2027-01-03 (code `28a666d`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0244](0244-it024-audit-blur-validation.md), [ADR-0243](0243-it024-audit-live-filter-validation.md), [ADR-0241](0241-it024-audit-filter-focus-and-zoom-audit.md), [ADR-0236](0236-it024-admin-platform-audit-viewer-ui.md), [work-plan.md](../work-plan.md)

## บริบท / ขอบเขต

- เมื่อ request โหลด audit ล้มเหลว (filter apply/refresh) UI แสดง error panel (`role="alert"`) + ปุ่ม retry แต่ focus ยังอยู่ที่ปุ่มที่ผู้ใช้กด ซึ่งถูกซ่อน/ถูกแทนที่เมื่อเข้า error phase — keyboard/screen reader ผู้ใช้เสีย focus; เมื่อกด retry สำเร็จ error panel + ปุ่ม retry ถูก unmount ทำให้ focus หายอีกครั้ง (ADR-0243/0244 ระบุ "focus server error/retry" เป็นข้อจำกัด)
- รอบนี้ปรับ focus management เฉพาะฝั่ง component เมื่อเข้า/ออก error phase — **ไม่มี schema/migration/dependency/API route contract/Worker/backend change และไม่แก้ hook/validator**
- ไม่อยู่ในรอบนี้: error boundary ระดับหน้า/SSR, network offline retry strategy, canonicalize invalid URL, cursor/limit ใน URL, polling, actor username resolution, retention/purge

## การตัดสินใจ / Implementation

1. **Refs:** `AuditExplorer` เพิ่ม `retryButtonRef` (ปุ่ม retry ใน error panel), `refreshButtonRef` (ปุ่มรีเฟรชรายการ) และ `focusAfterRetryRef`; ใช้ `ref` prop ของ `Button` primitive เดิม (ไม่แก้ primitive)
2. **Error focus effect:** `useEffect` ตาม `audit.phase` เท่านั้น (DOM focus side effect, ไม่ setState):
   - `phase === "error"` → focus ปุ่ม retry (ปุ่ม actionable ภายใน `role="alert"` panel)
   - `phase === "idle"` และ `focusAfterRetryRef.current === true` → focus ปุ่มรีเฟรชรายการหนึ่งครั้งแล้ว reset flag (ปุ่ม refresh เป็น control ที่เสถียรและอยู่ใกล้รายการ)
   - `phase === "loading"` หรือ idle ปกติ → ไม่ย้าย focus (ไม่ steal focus จากการ apply/clear/refresh ปกติ)
3. **Retry handler:** ปุ่ม retry ตั้ง `focusAfterRetryRef.current = true` แล้วเรียก `audit.retry()`; ถ้า retry ล้มเหลวอีก phase กลับเป็น error → focus ปุ่ม retry อีกครั้ง; ถ้าสำเร็จ phase idle → focus ปุ่ม refresh; clear focus effect / validation focus / manual refresh behavior เดิมไม่เปลี่ยน
4. **Tests:** ไม่มี unit test ใหม่ (DOM focus เหมาะกับ browser smoke); ขยาย `smoke-admin-audit-ui.mjs`:
   - ใช้ `page.route` ตอบ 500 JSON envelope สำหรับ `/api/admin/audit?` หนึ่งช่วง → กด refresh → error panel “โหลดประวัติการใช้งานไม่สำเร็จ” แสดง + focus อยู่ที่ปุ่ม “ลองใหม่อีกครั้ง” + axe error state 0
   - `page.unroute` แล้วกด retry → request 200 → error panel หาย + latest event กลับมา + focus ย้ายไปปุ่ม “รีเฟรชรายการ”

## ไฟล์

- `src/features/audit/components/audit-explorer.tsx`
- Docs: ADR-0245, README/STATUS/PROGRESS/work-plan/shared-code-registry/implementation-tasks-draft
- **ไม่มี:** schema/migration/dependency/API route contract/Worker/backend change; ไม่มี hook/test file ใหม่

## หลักฐาน

- `pnpm format:check` ผ่าน
- `pnpm lint` ผ่าน 0 warnings
- `pnpm typecheck` ผ่าน
- Targeted audit tests **8 files / 24 tests passed**
- `pnpm test` **801 passed / 79 skipped** (260 passed / 26 skipped files)
- `pnpm build` ผ่าน
- Browser smoke `smoke-admin-audit-ui.mjs` — **PASS run12**:
  - simulated server error: error panel แสดง, **focus อยู่ที่ปุ่ม retry (“ลองใหม่อีกครั้ง”)**, axe error state 0
  - retry สำเร็จ: GET `/api/admin/audit?limit=20` 200, error panel หาย, latest event แสดง, **focus ย้ายไปปุ่ม refresh (“รีเฟรชรายการ”)**
  - flow เดิมทั้งหมดยังผ่าน: action/familyId/date filters, URL persistence/reload restore, live + blur validation, clear focus restore, manual refresh, 200% zoom; axe **10 states 0 violations**, overflow **4 checks 0**, pageErrors 0; cleanup users/memberships/rateLimit = 0; server log ไม่มี secrets
- `git -c core.whitespace=cr-at-eol diff --check` — clean

## ข้อจำกัด / ต่อไป

- focus recovery ครอบคลุมเฉพาะ client-side request error ที่แสดงใน error panel ของ `AuditExplorer`; error ระดับ server render/page error boundary ยังไม่ครอบคลุม
- หลัง retry สำเร็จ focus ไปที่ปุ่ม refresh เสมอ (ไม่ใช่ปุ่มที่ผู้ใช้กดก่อนเกิด error เช่นปุ่มกรอง) — เป็น control ที่เสถียรแต่ต่างจากจุดเริ่มต้น; ถ้า retry ล้มเหลวซ้ำจะ focus ปุ่ม retry อีกครั้ง
- smoke จำลอง 500 ด้วย `route.fulfill` JSON envelope ไม่ใช่ server outage/network offline จริง; ตรวจบน Chromium/admin viewer เท่านั้น (family ใช้ shared component)
- ยังไม่ทำ canonicalize invalid URL, cursor/limit ใน URL, polling/auto-refresh, actor username resolution, retention/purge/export, full Tab-order/Enter audit, full e2e/Firefox/Safari/device
- งาน IT-016/IT-018/IT-017 list route/cancel/Ops/deploy ยังค้างตามเดิม
