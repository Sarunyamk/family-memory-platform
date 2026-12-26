# ADR-0084 — IT-015 Slice 6D-B2a: Edit draft member tags on the detail page

วันที่: 2026-12-26
สถานะ: committed 2026-12-26 (`d6d7813`) — implemented + local checks; ไม่มี migration ใหม่
เกี่ยวข้อง: [ADR-0083](0083-it015-slice6d-b1-edit-draft-metadata-ui.md), [ADR-0076](0076-it015-slice3-memory-tags-and-consent.md)

## การตัดสินใจ

- เพิ่มการเลือก/ถอดแท็ก Member ในฟอร์ม `MemoryDraftMetadataForm` (checkbox list ของ active Members ใน Family เรียงชื่อเล่น) โดยส่ง `tagMemberIds` ไปพร้อม `PATCH /draft` เดิม (K1) — server ยังตรวจ guard `TAG_CONSENT_REQUIRED`, Member ต้อง active/อยู่ Family เดียวกัน
- `loadMemoryDetailPageData` โหลด Members ทั้งหมดของ Family (`members`) และคำนวณ `tagMembers` จากรายการนั้น; หน้า detail ส่ง `members` + initial `tagMemberIds` จาก draft ให้ฟอร์ม
- ผลกับ published edition ยังไม่เปลี่ยนจน publish ใหม่; archived ไม่แสดงฟอร์ม; error จาก API แสดงใน notice เดิม
- ไม่เพิ่ม dependency/migration/route; ไม่มี `if (`/`switch (` ใน `.tsx`

## ไฟล์

- `src/features/memories/{types.ts,constants/memories-content.ts,components/memory-draft-metadata-form.tsx,hooks/use-memory-draft-metadata-form.ts,server/load-memory-detail-page-data.ts}`
- `src/app/families/[familyId]/memories/[memoryId]/page.tsx`
- Docs: ADR-0084, spec/STATUS/PROGRESS/README/shared-code-registry

## หลักฐาน

- `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test` (**229 passed / 46 skipped**), `pnpm build` → ผ่าน
- Browser smoke production build + dev DB (sample `ทริปเชียงใหม่`): checkbox สมาชิกแสดงในฟอร์ม, ถอดแท็ก `chaw` → บันทึก PATCH 200 → API draft tags เหลือ `[mink]`; คืนแท็กผ่าน API → `[mink, chaw]` ตามเดิม; `pageerror` ว่าง
- ยังไม่ได้ทดสอบ UI guard `TAG_CONSENT_REQUIRED`, self-untag/consent UI, mobile 390, axe, e2e/integration

## ข้อจำกัด / งานถัดไป

- ยังไม่มี UI จัดการฉาก/สื่อ/อัปโหลด/เรียงลำดับ, self-untag/tag-consent, event date/audience/cover edit, album/scene player, conflict handling
- งานถัดไป: IT-015 Slice 6D-B2b — scenes/media picker + reorder/delete + player
