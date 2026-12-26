# ADR-0091 — IT-015 Slice 6D-B3b: Self-untag and tag-consent actions on detail page

วันที่: 2026-12-26
สถานะ: committed 2026-12-26 (`88f0ed9`) — implemented + local checks + browser smoke; ไม่มี migration ใหม่
เกี่ยวข้อง: [ADR-0090](0090-it015-slice6d-b3a-3-draft-cover-media-edit-ui.md), [ADR-0076](0076-it015-slice3-memory-tags-and-consent.md)

## การตัดสินใจ

- `loadMemoryDetailPageData` เพิ่ม `viewerTagActions`: โหลด Members ของ Family ที่ `ownerUserId = actor.id` + `memory_tag_guard` ของ Memory แล้วใช้ `resolveViewerTagActions` แยก `selfUntagMembers` (owned + แสดงเป็นแท็กอยู่) และ `pendingTagConsents` (guard ยัง block การแท็กกลับ ตาม `isMemoryRetagBlocked`)
- `MemoryTagActions` (client leaf) + `useMemoryTagActions` + `request-memory-tag-actions.ts` ในส่วนแท็กของหน้า detail:
  - ปุ่ม `ถอดแท็กตัวเอง` ต่อ owned Member ที่ถูกแท็ก → confirm dialog (`role="alertdialog"`) → `POST .../self-untag` body `{memberId, expectedDraftRevision}` + `Idempotency-Key` UUID → notice + `router.refresh()`
  - ปุ่ม `ยินยอมให้แท็กอีกครั้ง` สำหรับ pending consent → `POST .../tag-consents` body `{memberId}` + `Idempotency-Key` UUID → notice + `router.refresh()`; consent ไม่ใส่แท็กกลับเอง (ผู้สร้างต้องแท็กใหม่)
  - error แสดงข้อความจาก API + ปุ่ม `โหลดข้อมูลล่าสุด`; archived ไม่แสดง actions (read-only ตาม API 409)
- เพิ่ม unit test `resolve-viewer-tag-actions.test.ts` (+2)

## Evidence

- `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test` (**231 passed / 46 skipped**, 71 passed / 14 skipped files), `pnpm build` ผ่าน
- browser smoke production build + dev DB (ตั้ง `ownerUserId` ของ `mink` เป็น fixture user ชั่วคราว): ปุ่มถอดแท็กตัวเองแสดง → confirm dialog แสดง/ยกเลิกได้ → ยืนยัน POST 200 → แท็กหายจาก draft + published edition → ปุ่มยินยอมปรากฏ → PATCH re-tag 422 `TAG_CONSENT_REQUIRED` → กดยินยอม POST 200 → guard มี `reconsentedAt` + ปุ่มยินยอมหาย + notice + ไม่มี page errors; restore fixture memory/tags/edition/guard/owner/rateLimit ครบ
- **ไม่ได้รัน e2e/integration/axe ตามกฎ lightweight**; ยังไม่ทดสอบ UI ตอน archived, viewer ที่ไม่มี owned Member, 401/403, mobile
