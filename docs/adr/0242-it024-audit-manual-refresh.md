# ADR-0242 — IT-024 increment 10: Audit viewer manual refresh

วันที่: 2027-01-02
สถานะ: implemented + verified + committed 2027-01-02 (code `5e7f36d`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0241](0241-it024-audit-filter-focus-and-zoom-audit.md), [ADR-0240](0240-it024-audit-filter-url-persistence.md), [ADR-0237](0237-it024-admin-audit-family-filter.md), [ADR-0236](0236-it024-admin-platform-audit-viewer-ui.md), [work-plan.md](../work-plan.md)

## บริบท / ขอบเขต

- audit viewer โหลดหน้าแรกใหม่เมื่อ apply/clear filter และมี load more แต่ไม่มีวิธีขอดูเหตุการณ์ใหม่ที่ถูกบันทึกเพิ่มโดยไม่ refresh ทั้งหน้า; polling/live refresh ยังไม่ทำ (ADR-0238–0241 ระบุเป็นข้อจำกัด)
- รอบนี้เพิ่ม **ปุ่มรีเฟรชรายการแบบ manual** — ดึงหน้าแรกใหม่ด้วย applied filters ปัจจุบัน โดยไม่เปลี่ยน filter/URL — **ไม่มี schema/migration/dependency/API route contract/Worker/API backend change**
- ไม่อยู่ในรอบนี้: auto polling/interval/live push, refresh ต่อหน้า/คงรายการที่ load more ไว้, validate while typing, canonicalize URL, actor username resolution, retention/purge

## การตัดสินใจ / Implementation

1. **Hook (`useAuditExplorer`):** เพิ่ม `refresh()` — ถ้า `phase === "loading"` จะไม่ทำอะไร (กันคำขอซ้ำ); เรียก `loadFirstPage(appliedFilters)` ซึ่งใช้ filter/URL เดิม, รีเซ็ต `loadMoreError`, โหลดหน้าแรก 20 รายการใหม่ และ sync URL เดิม (ไม่เปลี่ยนค่า); error ใช้ error panel/retry เดิม
2. **UI (`AuditExplorer`):**
   - เพิ่ม `FAMILY_AUDIT_CONTENT.refreshLabel = "รีเฟรชรายการ"` และ `refreshingLabel = "กำลังรีเฟรช..."`
   - รวมแถวสถานะเหนือรายการ: เมื่อไม่ error แสดง result count (idle) หรือ loading status (`role="status"`, loading) ทางซ้าย และปุ่ม `variant="secondary"` ทางขวา; ระหว่าง loading label เปลี่ยนเป็น `refreshingLabel` แต่ปุ่มไม่ถูก disable เพื่อรักษา focus (hook guard กันซ้ำ); เมื่อ error ซ่อนแถวนี้และใช้ error panel + retry เดิม
   - ใช้ร่วมทั้ง family และ admin audit viewer; ไม่เปลี่ยน layout filter/clear/load more
3. **Tests:** static tests ของ admin/family explorer เพิ่ม assertion label รีเฟรช; browser smoke `smoke-admin-audit-ui.mjs` เพิ่ม flow refresh ขณะมี familyId filter และขณะไม่มี filter — ตรวจ request 200, URL/filter คงเดิม, focus อยู่ที่ปุ่มรีเฟรชหลังโหลดเสร็จ

## ไฟล์

- `src/features/audit/constants/audit-content.ts`
- `src/features/audit/hooks/use-audit-explorer.ts`
- `src/features/audit/components/audit-explorer.tsx`
- `src/features/audit/components/admin-audit-explorer.test.tsx`
- `src/features/audit/components/family-audit-explorer.test.tsx`
- Docs: ADR-0242, README/STATUS/PROGRESS/work-plan/shared-code-registry/implementation-tasks-draft
- **ไม่มี:** schema/migration/dependency/API route contract/Worker/API backend change

## หลักฐาน

- `pnpm format:check` ผ่าน
- `pnpm lint` ผ่าน 0 warnings
- `pnpm typecheck` ผ่าน
- Targeted audit tests **8 files / 24 tests passed**
- `pnpm test` **801 passed / 79 skipped** (260 passed / 26 skipped files)
- `pnpm build` ผ่าน
- Browser smoke `smoke-admin-audit-ui.mjs` — **PASS run9**:
  - refresh ขณะมี familyId filter → GET `/api/admin/audit?familyId=...&limit=20` 200 → URL ยังมี familyId, ปุ่มกลับเป็น “รีเฟรชรายการ”, **focus อยู่ที่ปุ่มรีเฟรช**
  - refresh ขณะไม่มี filter → GET `/api/admin/audit?limit=20` 200 → URL ว่าง, latest event แสดง, focus อยู่ที่ปุ่มรีเฟรช
  - flow เดิมทั้งหมดยังผ่าน: action/familyId/date filters + URL persistence + reload restore (0 API request) + client validation (0 requests) + invalid range keeps URL + clear focus restore + 200% zoom; axe **9 states 0 violations**, overflow **4 checks 0**, pageErrors 0; cleanup users/memberships/rateLimit = 0; server log ไม่มี secrets
- `git -c core.whitespace=cr-at-eol diff --check` — clean

## ข้อจำกัด / ต่อไป

- เป็น **manual refresh เท่านั้น** — ยังไม่มี auto polling/interval/live push (ผู้ใช้ต้องกดเอง)
- refresh โหลดหน้าแรก 20 รายการใหม่เสมอ — ถ้าเคย load more ไว้ รายการหน้าเพิ่มเติมจะหายไป; cursor ยังไม่เก็บใน URL
- ปุ่มรีเฟรชไม่ถูก disable ระหว่าง loading (กัน focus หาย) — label เปลี่ยนเป็น “กำลังรีเฟรช...” และ hook guard ไม่ส่งคำขอซ้ำ; ไม่มี `aria-busy` attribute เพิ่ม (loading status ใช้ `role="status"`)
- ถ้า refresh ล้มเหลวจะแสดง error panel แทนรายการพร้อม retry เดิม; URL ยังเป็น filter ที่ apply อยู่ (ไม่เปลี่ยน)
- browser smoke ตรวจ refresh บน admin viewer; family viewer ใช้ shared component/hook เดียวกันแต่ยังไม่มี browser smoke แยก
- ยังไม่ทำ validate while typing, focus server error/retry, canonicalize invalid URL, actor username resolution, retention/purge/export, keyboard Tab/Enter audit, full e2e/Firefox/Safari/device
- งาน IT-016/IT-018/IT-017 list route/cancel/Ops/deploy ยังค้างตามเดิม
