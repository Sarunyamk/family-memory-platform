# ADR-0080 — IT-015 Slice 6B: Memory detail page with scenes, tags, and like control

วันที่: 2026-12-26
สถานะ: committed 2026-12-26 (`333fbee`) — implemented + local checks; ไม่มี migration ใหม่
เกี่ยวข้อง: [ADR-0079](0079-it015-slice6a-memories-list-ui.md), [ADR-0078](0078-it015-slice5-likes-and-permanent-delete.md), [coding-conventions.md](../coding-conventions.md) §6.1

## บริบท

- Slice 6A ทำรายการ Memories + nav + like toggle บนการ์ดแล้ว แต่การ์ดยังไม่มีหน้า detail และผู้ใช้ยังดูฉาก/แท็ก/ยอดLike แบบเต็มไม่ได้
- Increment นี้ต่อยอดหน้า detail จริงจาก API เดิม (`getMemoryDetail`) โดยยังไม่ทำ edit/create/lifecycle/delete/player

## การตัดสินใจ

1. **Route detail จริง:** `/families/[familyId]/memories/[memoryId]` Server Component (`dynamic="force-dynamic"`) ใช้ `loadFamilyPageContext` + `FamilyAppShell activeNav="stories"`
   - `loadMemoryDetailPageData` เรียก `getMemoryDetail`; `ApiError` → Next `notFound()` (generic 404 ไม่เผย existence)
   - โหลดชื่อเล่น Members ที่ถูกแท็ก (`tagMembers`) จาก `MemoryDetailView` tag ids สำหรับแสดง badge
2. **Display builder:** `buildMemoryDetailDisplay` map `MemoryDetailView` → `MemoryDetailDisplay`
   - ถ้ามี published edition: ใช้ title/description/eventDate/category/theme/format/audience จาก published snapshot; scenes ใช้ media projection (placeholder → unavailableReason โดยไม่คืน mediaId) และ likes จาก `detail.likes`
   - ถ้าเป็น draft-only (ไม่มี published): ใช้ข้อมูล draft, badge `ฉบับร่าง`, แสดงข้อความแจ้งว่าร่างยังไม่เผยแพร่, ไม่มี likes, สถานะ archived=false
   - archived-from-published: badge `เก็บถาวร`, likes read-only (`canToggle=false`)
3. **Like control (`MemoryLikeControl` + `useMemoryLikeControl`):**
   - Client component แสดงยอด + รายชื่อผู้ถูกใจ (badges) + ปุ่ม `FilterChip` toggle เฉพาะ published; เรียก `requestSetMemoryLike` (`PUT/DELETE .../like`) และแทน state ด้วย `MemoryLikeStateView` จาก response (รวมชื่อผู้ถูกใจล่าสุด) — ไม่ optimistic
   - Archived แสดง Badge `ถูกใจ N ครั้ง · อ่านอย่างเดียว` ไม่มีปุ่ม
   - แยก logic/hook ไว้ `.ts` เพื่อเลี่ยง `if (` ใน `.tsx` ตาม convention
4. **Scene rendering:**
   - การ์ดฉากแสดง `MediaImage` (`variant="poster"` สำหรับ video / `"preview"` สำหรับ image) fallback เป็น paper motif; placeholder/ไม่มี mediaId แสดงข้อความ “สื่อนี้ยังไม่พร้อมหรือถูกซ่อนอยู่”
   - แสดงข้อความฉาก (ถ้ามี) และลำดับฉาก; empty state เมื่อไม่มีฉาก
5. **Navigation จาก list:** `MemoryCard` เพิ่ม `ButtonLink` “ดูรายละเอียด” ไปหน้า detail (ใช้ `familyId` + `memoryId`)

## ไฟล์

- `src/app/families/[familyId]/memories/[memoryId]/page.tsx`
- `src/features/memories/{types.ts,constants/memories-content.ts,hooks/use-memory-like-control.ts,server/load-memory-detail-page-data.ts,components/{memory-like-control.tsx,memory-card.tsx},utils/build-memory-detail-display.ts}`
- Docs: ADR-0080 (ไฟล์นี้), `.scratch/it-015/spec.md`, STATUS/PROGRESS/README/coding-conventions/shared-code-registry

## หลักฐาน local (2026-12-26)

- `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm build` → ผ่าน (0 warnings)
- `pnpm test` → **229 passed / 46 skipped** (70 passed / 14 skipped files; ไม่มี unit ใหม่ — ใช้ browser smoke กับ UI จริง)
- Browser smoke production build + dev DB (seed 2 memories เดิมจาก 6A):
  - คลิก “ดูรายละเอียด” จาก list → `/families/7546.../memories/2d8c...`; h1 `ทริปเชียงใหม่`, badge `เผยแพร่แล้ว`, วันที่ `25 ธ.ค. 2567`, หมวด `ไปเที่ยว`, รูปแบบ `ภาพเป็นฉาก`, ฉาก text `ภาพความทรงจำ`, แท็กสมาชิกแสดง badge
  - Like control: `ถูกใจแล้ว 1` (มีชื่อ fixture user) → คลิก unlike → `ถูกใจ 0` + `ยังไม่มีใครถูกใจ` → คลิก like → `ถูกใจแล้ว 1` + ชื่อกลับมา; API detail `likes.count=1, likedByViewer=true`, published scene 1
  - Back link กลับ list ได้; เปิด archived detail (`วันเกิดคุณยาย`) แสดง badge `เก็บถาวร`, `พ.ศ. 2566`, likes read-only (`อ่านอย่างเดียว`, ไม่มีปุ่ม)
  - Mobile 390×844 บน published detail: `scrollWidth 390 === innerWidth 390`, h1/scene แสดงครบ, no page error
  - ข้อมูลตัวอย่าง 2 รายการคงไว้ใน dev DB ให้ตรวจ UI ต่อ (ยังไม่ restore)
- ไม่ได้รัน `pnpm test:e2e`, integration suites, axe ตามกฎ lightweight testing

## ข้อจำกัด / งานถัดไป

- ยังไม่มี UI: สร้าง draft, แก้ metadata/ฉาก/แท็ก, publish/unpublish/archive/unarchive/delete buttons, หน้า editor/player, conflict/consent states, Upload ใหม่, self-untag/tag-consent UI
- Detail ยังแสดงเฉพาะฉากของ published (ถ้ามี) หรือ draft; ยังไม่แสดง working draft แยกเมื่อ published มีอยู่ (จะทำใน editor slice)
- ยังไม่ได้ตรวจ axe/visual regression/Firefox/Safari/device/200% zoom
- งานถัดไป: IT-015 Slice 6C — create/edit draft UI + scenes/tags editing + lifecycle/delete actions + player → Boards (IT-013/014) → IT-011 Slice 2C → production/proof deploy
