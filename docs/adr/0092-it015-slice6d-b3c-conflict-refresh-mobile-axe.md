# ADR-0092 — IT-015 Slice 6D-B3c: Revision-conflict refresh UI and mobile/axe smoke

วันที่: 2026-12-26
สถานะ: committed 2026-12-26 (`b1ae8cc`) — implemented + local checks + targeted browser smoke; ไม่มี migration ใหม่
เกี่ยวข้อง: [ADR-0091](0091-it015-slice6d-b3b-self-untag-tag-consent-ui.md)

## การตัดสินใจ

- เพิ่ม `refreshLatest` (`โหลดข้อมูลล่าสุด`) ใน `useMemoryDraftMetadataForm` และ `useMemorySceneManager`
  - `MemoryDraftMetadataForm` และ `MemorySceneManager` แสดง error เป็น `role="alert"` พร้อมปุ่ม refresh; กดแล้วล้าง error/notice (`router.refresh()`) เพื่อรับ `draftRevision` และข้อมูลล่าสุดจาก server — เมื่อ revision เปลี่ยน component ถูก remount ด้วย key `draft-meta-{revision}` / `draft-scenes-{revision}` จึงโหลดค่าล่าสุด
  - scene manager refresh ยกเลิก upload run ที่ค้าง (`uploadRunRef`), ปิด picker และล้าง text drafts
- เพิ่ม constant `MEMORIES_CONTENT.conflictRefresh`; actions อื่น (`MemoryLifecycleActions`, `MemoryTagActions`) มีปุ่ม refresh อยู่แล้ว
- ทดสอบ mobile/axe เฉพาะหน้า detail (ไม่รัน full e2e suite ตามกฎ lightweight)

## Evidence

- `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test` (**231 passed / 46 skipped**, 71 passed / 14 skipped files), `pnpm build` ผ่าน
- targeted browser smoke production build + dev DB ผ่าน:
  - external `PATCH /draft` bump revision → ฟอร์ม draft ส่ง `PATCH /draft` ได้ 409 + ข้อความ `ข้อมูลถูกแก้ไขจากที่อื่น...` + ปุ่ม `โหลดข้อมูลล่าสุด`; scene text save ได้ 409 + ข้อความเดียวกัน + ปุ่ม refresh; กด refresh แล้วทั้งสองส่วนโหลดค่าล่าสุด (draft title = ค่าจากที่อื่น, scene text = ค่าเดิม, error หาย); บันทึกชื่อกลับสำเร็จ 200
  - mobile 390px: `scrollWidth = 390` ไม่มี overflow; ปุ่ม `ถอดแท็กตัวเอง` สูง 48px; เปิด confirm dialog (`role="alertdialog"`)
  - axe WCAG tags `wcag2a/wcag2aa/wcag21aa/wcag22aa`: mobile (dialog เปิด) 0 violations, desktop 0 violations; desktop 1280px ไม่มี overflow; no page errors
  - restore fixture memory title/draftRevision, member owner, rateLimit ครบ (append-only audit/idempotency คงอยู่)
- **ไม่ได้รัน e2e/integration ตามกฎ lightweight**; axe/mobile ครอบคลุมเฉพาะหน้า detail และ state ที่ทดสอบ ไม่ได้ครอบคลุมทุกหน้า Memories/ทุก state; ยังไม่ได้ทดสอบ browser smoke ของ audience/event date/cover picker แยกต่างหาก
