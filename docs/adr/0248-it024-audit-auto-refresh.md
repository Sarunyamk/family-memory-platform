# ADR-0248 — IT-024 increment 16: Audit viewer opt-in auto refresh

วันที่: 2027-01-03
สถานะ: implemented + verified + committed 2027-01-03 (code `589448c`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0247](0247-it024-audit-keyboard-tab-enter-audit.md), [ADR-0242](0242-it024-audit-manual-refresh.md), [ADR-0241](0241-it024-audit-filter-focus-and-zoom-audit.md), [ADR-0240](0240-it024-audit-filter-url-persistence.md), [work-plan.md](../work-plan.md)

## บริบท / ขอบเขต

- increment 10 เพิ่มปุ่มรีเฟรชรายการแบบ manual แต่ยังไม่มี auto polling/auto-refresh (ADR-0242 ระบุเป็นข้อจำกัด) — ผู้ใช้ที่เปิดหน้า audit ค้างไว้ต้องกดรีเฟรชเองเพื่อเห็นเหตุการณ์ใหม่
- รอบนี้เพิ่ม **opt-in auto refresh** ทุก 30 วินาที (ค่าเริ่มต้นปิด) — ไม่เปลี่ยน API/backend/schema/dependency
- ไม่อยู่ในรอบนี้: push/SSE/live stream, เก็บสถานะ auto refresh ข้าม reload, refresh คงรายการที่ load more, actor username resolution, retention/purge

## การตัดสินใจ / Implementation

1. **Constants:** `AUDIT_AUTO_REFRESH_INTERVAL_MS = 30_000`; `FAMILY_AUDIT_CONTENT.autoRefreshLabelPrefix = "อัปเดตอัตโนมัติทุก "` + `autoRefreshLabelSuffix = " วินาที"` (component แสดงตัวเลขจาก interval constant)
2. **Hook (`useAuditExplorer`):**
   - เพิ่ม state `autoRefresh` (default `false`) + `setAutoRefresh`
   - `refresh()` guard เป็น `phase === "loading" || phase === "error"` (manual refresh เดิมปุ่มถูกซ่อนใน error อยู่แล้ว; auto tick จึงไม่ยิงซ้ำระหว่าง loading/error)
   - `refreshRef` อัปเดตทุก render ผ่าน effect; polling `useEffect` ตาม `[autoRefresh]` สร้าง `window.setInterval` ทุก 30 วินาที เรียก `refreshRef.current()` เฉพาะเมื่อ `document.visibilityState === "visible"`; cleanup interval เมื่อปิด toggle/ออกจากหน้า
   - ไม่มี overlap: tick ระหว่าง loading/error ถูก skip; tick ที่ tab ซ่อนอยู่ไม่ยิง request
3. **UI (`AuditExplorer`):**
   - ในแถวสถานะเหนือรายการ (เดียวกับปุ่มรีเฟรช) เพิ่ม checkbox `id="${filterIdPrefix}-auto-refresh"` ใน `<label>` min-h-12 + ข้อความ “อัปเดตอัตโนมัติทุก 30 วินาที” (unchecked by default)
   - checkbox อยู่ในกลุ่มเดียวกับปุ่มรีเฟรชด้วย `flex-wrap` รองรับ mobile/200% zoom; ใช้ native checkbox + visible focus ring
   - ใช้ร่วม family + admin viewers; ไม่เปลี่ยน filter/URL/clear/error flows
4. **Tests:** static tests admin/family เพิ่ม assertion checkbox id/label; browser smoke ใช้ context/page แยก + Playwright fake clock: เปิด checkbox → `clock.fastForward(30000)` → GET `/api/admin/audit?limit=20` 200 → latest event แสดง + checkbox ยัง checked + focus ยังอยู่ที่ checkbox + axe state 0

## ไฟล์

- `src/features/audit/constants/audit-content.ts`
- `src/features/audit/hooks/use-audit-explorer.ts`
- `src/features/audit/components/audit-explorer.tsx`
- `src/features/audit/components/admin-audit-explorer.test.tsx`
- `src/features/audit/components/family-audit-explorer.test.tsx`
- Docs: ADR-0248, README/STATUS/PROGRESS/work-plan/shared-code-registry/implementation-tasks-draft
- **ไม่มี:** schema/migration/dependency/API route contract/Worker/backend change

## หลักฐาน

- `pnpm format:check` ผ่าน
- `pnpm lint` ผ่าน 0 warnings
- `pnpm typecheck` ผ่าน
- Targeted audit tests **8 files / 24 tests passed**
- `pnpm test` **801 passed / 79 skipped** (260 passed / 26 skipped files)
- `pnpm build` ผ่าน
- Browser smoke `smoke-admin-audit-ui.mjs` — **PASS run15**:
  - context แยก (admin viewer) → เปิด checkbox “อัปเดตอัตโนมัติทุก 30 วินาที” → fake clock fast-forward 30s → GET `/api/admin/audit?limit=20` 200 → latest event แสดง, checkbox ยัง checked, focus อยู่ที่ `admin-audit-auto-refresh`, axe enabled state 0
  - flow เดิมทั้งหมดยังผ่าน: keyboard Tab/Enter, live/blur validation, URL persistence/reload, clear focus restore, manual refresh, server error focus/retry, invalid URL canonicalization, 200% zoom
  - axe **11 states 0 violations**, overflow **4 checks 0**, pageErrors 0; cleanup users/memberships/rateLimit = 0; server log ไม่มี secrets
- `git -c core.whitespace=cr-at-eol diff --check` — clean

## ข้อจำกัด / ต่อไป

- เป็น **opt-in** ค่าเริ่มต้นปิด และไม่ persist ข้าม reload/URL; เปิดแล้วจะ poll ทุก 30 วินาทีขณะที่หน้าเปิดและ tab visible
- tab ซ่อนอยู่: tick ยังเดินแต่ไม่ยิง request และไม่มีการ refresh ทันทีเมื่อกลับมา visible (ต้องรอ tick ถัดไป); ไม่มี push/SSE/live stream
- ระหว่าง tick ที่เกิดตอน loading/error จะถูก skip (ไม่ queue); polling tick ใช้ `loadFirstPage(appliedFilters)` เหมือน manual refresh — แสดง loading status และกลับไปหน้าแรก 20 รายการ (รายการ load more หาย)
- ถ้า auto refresh ล้มเหลวจะเข้า error panel (focus retry ตาม ADR-0245) และ tick ถัดไปจะไม่ยิงซ้ำจนกว่าผู้ใช้จะ retry สำเร็จ; หลังสำเร็จ polling กลับมาทำงานต่อ
- browser smoke ใช้ Playwright fake clock บน Chromium/admin viewer; family viewer ใช้ shared hook/component แต่ยังไม่มี smoke แยก; ไม่ได้ทดสอบ visibility hidden/visibilitychange จริงใน smoke
- ยังไม่ทำ cursor/limit ใน URL, actor username resolution, retention/purge/export, page/SSR error boundary, full-page keyboard audit, full e2e/Firefox/Safari/device
- งาน IT-016/IT-018/IT-017 list route/cancel/Ops/deploy ยังค้างตามเดิม
