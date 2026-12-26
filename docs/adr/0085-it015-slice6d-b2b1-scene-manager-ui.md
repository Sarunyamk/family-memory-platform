# ADR-0085 — IT-015 Slice 6D-B2b1: Draft scene manager UI

วันที่: 2026-12-26
สถานะ: committed 2026-12-26 (`fa636a5`) — implemented + local checks; ไม่มี migration ใหม่
เกี่ยวข้อง: [ADR-0084](0084-it015-slice6d-b2a-draft-tags-ui.md), [ADR-0075](0075-it015-slice2-draft-scenes-and-media.md)

## การตัดสินใจ

- เพิ่ม `MemorySceneManager` + `useMemorySceneManager` บนหน้า detail (แสดงเมื่อมี draft และไม่ archived):
  - เพิ่มฉากจากคลังสื่อเดิมด้วย `MediaLibraryPicker` → `POST .../draft/scenes` (`mediaId`, `expectedDraftRevision`)
  - แก้ข้อความฉาก → `PATCH .../draft/scenes/{sceneId}` (`text`, `expectedDraftRevision`)
  - ลบฉาก → `DELETE .../draft/scenes/{sceneId}`
  - เลื่อนขึ้น/ลง → `PUT .../draft/scenes/order` (`orderedSceneIds`, `expectedDraftRevision`)
- ทุก mutation อัปเดต state จาก `MemoryView` ที่ API คืน + `router.refresh()`; error แสดงข้อความรวม; ไม่ bump revision เอง; ยังไม่อัปโหลดสื่อใหม่/player
- Request utils `requestAddMemoryScene`/`requestUpdateMemoryScene`/`requestDeleteMemoryScene`/`requestReorderMemoryScenes` (K1 optional); ใช้ `MediaImage` + `MediaLibraryPicker` เดิม; ไม่มี raw hex/`if (`/`switch (` ใน `.tsx`

## ไฟล์

- `src/features/memories/{utils/request-memory-scenes.ts,hooks/use-memory-scene-manager.ts,components/memory-scene-manager.tsx,constants/memories-content.ts}`
- `src/app/families/[familyId]/memories/[memoryId]/page.tsx`
- Docs: ADR-0085, spec/STATUS/PROGRESS/README/shared-code-registry

## หลักฐาน

- `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test` (**229 passed / 46 skipped**), `pnpm build` → ผ่าน
- Browser smoke production build + dev DB (sample `ทริปเชียงใหม่`): heading `จัดการฉากในฉบับร่าง` + ปุ่ม `เพิ่มฉากจากคลังสื่อ` แสดง; แก้ข้อความฉาก → `บันทึกข้อความ` → PATCH 200 → API draft scene text เปลี่ยน; คืนข้อความเดิมผ่าน API สำเร็จ; `pageerror` ว่าง
- ไม่ได้ทดสอบ UI add-from-picker/reorder/delete, mobile 390, axe, e2e/integration

## ข้อจำกัด / งานถัดไป

- ยังไม่มี UI อัปโหลดสื่อใหม่ (`draft/media-uploads`), album/scene player, self-untag/consent, event date/audience/cover edit, conflict handling
- งานถัดไป: IT-015 Slice 6D-B2b2 — upload media + album/scene player
