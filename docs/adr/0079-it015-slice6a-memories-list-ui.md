# ADR-0079 — IT-015 Slice 6A: Memories list page, navigation, and like toggle UI

วันที่: 2026-12-26
สถานะ: committed 2026-12-26 (`9a36b55`) — implemented + local checks; ไม่มี migration ใหม่
เกี่ยวข้อง: [ADR-0077](0077-it015-slice4-published-editions-lifecycle-and-life-book.md), [ADR-0078](0078-it015-slice5-likes-and-permanent-delete.md), [coding-conventions.md](../coding-conventions.md) §6.1, [shared-code-registry.md](../shared-code-registry.md)

## บริบท

- IT-015 backend Slice 1–5 พร้อมแล้ว (draft/scenes/tags/publish/lifecycle/likes/permanent delete/list/detail/Life Book) แต่ยังไม่มีหน้า UI Memories จริง
- ตาม incremental real-feature UI workflow ต้องส่งเป็นชิ้นเล็กตรวจได้ ทีละหน้า/flow จริง ผูก API จริง ไม่มี `/preview/**` หรือ mock page
- Increment นี้คือ **รายการ Memories (list)** + navigation + ถูกใจ/ยกเลิกถูกใจจริง; การสร้าง/แก้ draft/detail/editor/player จะเป็น increment ถัดไป

## การตัดสินใจ

1. **Route จริง:** `/families/[familyId]/memories` เป็น Server Component (`dynamic = "force-dynamic"`) ใช้ `loadFamilyPageContext` + `FamilyAppShell activeNav="stories"`; ไม่มี route preview/mock
   - Server loader `loadMemoriesPageData` เรียก `listMemories` ตรงด้วย `limit = 12`; คืน `initialItems`/`initialPageInfo`
   - `loading.tsx` skeleton ใช้ layout/โทนเดียวกับหน้า Members/Media
2. **Navigation:** เพิ่ม `ความทรงจำ` ใน `buildFamilyNavItems` โดยใช้ `id: "stories"` (มี icon อยู่แล้วใน `NAV_ICON_PATHS`, bottom nav 4 คอลัมน์รองรับ) + `FAMILY_NAV_LABELS.memories`; เพิ่มปุ่ม `ความทรงจำ` ใน `FamilyCard`
3. **Client explorer (`MemoriesExplorer` + `useMemoriesExplorer`):**
   - Tabs `ทั้งหมด` / `เผยแพร่` / `เก็บถาวร` ใช้ `FilterChip` (48px + `aria-pressed`) เรียก `GET /api/families/{familyId}/memories?status=...&limit=12`; stale response protection ด้วย request sequence; load more ด้วย signed cursor
   - States: loading skeleton + `role="status"`, error card + retry (`AtteeMascot state="error"`), empty state (`AtteeMascot state="empty"`) แยกข้อความตามแท็บ, load-more error
   - Like toggle บนการ์ดที่ `published`: เรียก `PUT/DELETE .../memories/{memoryId}/like` ตาม `likedByViewer` ปัจจุบัน (K0) แล้วอัปเดต `likeInfo` จาก response จริง; ปิดปุ่มระหว่าง pending ผ่าน state; แสดง error แจ้งเตือนด้านบน; การ์ด `archived` แสดงยอดแบบอ่านอย่างเดียวไม่มีปุ่ม
4. **การ์ด (`MemoryCard`):**
   - ภาพปกจาก `coverMedia.mediaId` ผ่าน `MediaImage` (`variant="thumbnail"`, fallback paper motif) — placeholder `hidden/consent_hold/not_ready` แสดง fallback โดยไม่เรียก signed URL
   - แสดงวันที่เหตุการณ์ในรูปแบบ พ.ศ. (`formatMemoryEventDate` ใช้เฉพาะ precision ที่ API ส่ง), ชื่อ, คำอธิบาย (ถ้ามี), badge รูปแบบ/หมวด/ธีม/ผู้ชม, จำนวนฉาก/แท็ก, สถานะ archived
   - ไม่มี raw hex/`if (`/`switch (` ใน `.tsx`; ใช้ semantic tokens และ primitives เดิม
5. **Utilities/Types/Content:** `src/features/memories/{types.ts,constants/memories-content.ts,utils/{build-memories-query-string,request-list-memories,request-set-memory-like,format-memory-event-date}.ts}` + unit tests (`build-memories-query-string`, `format-memory-event-date`)
6. **Life Book UI:** ไม่แก้ component เพิ่มเติม — การ์ด Life Book ใช้ `likeInfo` จาก Slice 5 อยู่แล้ว (`ถูกใจ N ครั้ง`) และตรวจผ่านหน้าโปรไฟล์สมาชิกจริง

## ไฟล์

- `src/app/families/[familyId]/memories/{page.tsx,loading.tsx}`
- `src/features/memories/{types.ts,constants/memories-content.ts,hooks/use-memories-explorer.ts,server/load-memories-page-data.ts,components/{memories-explorer,memories-toolbar,memory-card}.tsx,utils/{build-memories-query-string,build-memories-query-string.test,format-memory-event-date,format-memory-event-date.test,request-list-memories,request-set-memory-like}.ts}`
- `src/features/families/{constants/family-content.ts,utils/build-family-nav-items.ts,utils/build-family-nav-items.test.ts,components/family-card.tsx}`
- Docs: ADR-0079 (ไฟล์นี้), `.scratch/it-015/spec.md`, STATUS/PROGRESS/README/coding-conventions/shared-code-registry

## หลักฐาน local (2026-12-26)

- `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm build` → ผ่าน
- `pnpm test` → **229 passed / 46 skipped** (70 passed / 14 skipped files; +2 tests ใหม่: build query string, format event date)
- Browser smoke production build + dev DB (Playwright; seed 2 memories ผ่าน API จริง + media fixture เดิม):
  - Desktop 1280: หน้า `/families/7546.../memories` แสดง 2 การ์ด (`ทริปเชียงใหม่` published, `วันเกิดคุณยาย` archived), วันที่/หมวด/รูปแบบถูกต้อง, nav active `ความทรงจำ`
  - Like toggle: `ถูกใจ 0` → `ถูกใจแล้ว 1` (API detail `likes.count=1, likedByViewer=true`) → toggle กลับเป็น 0 → กลับเป็น 1; ไม่มี page error
  - Tabs: `เก็บถาวร` แสดงการ์ด archived เดียวแบบ read-only (`ถูกใจ 0 ครั้ง · อ่านอย่างเดียว`, ไม่มีปุ่ม); `เผยแพร่` แสดงการ์ด published; Life Book ของ Member ที่ถูกแท็กแสดง `ถูกใจ 1 ครั้ง`
  - Mobile 390×844: bottom nav 4 ลิงก์มี `ความทรงจำ`, `scrollWidth 390 === innerWidth 390` ไม่ล้น, chip 48px, 2 การ์ดแสดงครบ
  - หลัง smoke restore fixture (`memory/quota/likes/scenes/edition/refs/tags/guards/rateLimit = 0`, active members 13, group membership/media เดิม) แล้ว seed ข้อมูลตัวอย่าง 2 รายการค้างไว้ให้ตรวจ UI ชั่วคราว
- ไม่ได้รัน `pnpm test:e2e`, integration suites, axe ตามกฎ lightweight testing

## ข้อจำกัด / งานถัดไป

- ยังไม่มี UI: สร้าง draft ใหม่, แก้ metadata/ฉาก/แท็ก, publish/archive/unpublish/unarchive/delete, หน้า detail/editor, album/scene player, consent/conflict states, empty/error compositing เฉพาะ creation flow — เป็น Slice 6B/6C ถัดไป
- Like toggle ยังไม่ optimistic (รอ response), ไม่มี realtime update ของยอดจากผู้ใช้อื่น
- Card ไม่มีลิงก์ไป detail เพราะยังไม่มีหน้า detail (จะเพิ่มเมื่อทำ 6B)
- ยังไม่ได้ตรวจ axe/visual regression/Firefox/Safari/device/200% zoom; mobile overflow ตรวจเฉพาะ 390px
