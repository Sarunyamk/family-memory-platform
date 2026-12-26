# ADR-0081 — IT-015 Slice 6C: Memory lifecycle and permanent delete actions on the detail page

วันที่: 2026-12-26
สถานะ: committed 2026-12-26 (`644b015`) — implemented + local checks; ไม่มี migration ใหม่
เกี่ยวข้อง: [ADR-0078](0078-it015-slice5-likes-and-permanent-delete.md), [ADR-0080](0080-it015-slice6b-memory-detail-ui.md), [coding-conventions.md](../coding-conventions.md) §6.1

## บริบท

- Slice 6B ทำหน้ารายละเอียด Memories + likes แต่ผู้จัดการรายการยัง publish/unpublish/archive/unarchive/delete จาก UI ไม่ได้
- Increment นี้ต่อปุ่ม lifecycle/delete จริงบนหน้า detail โดยเรียก API Slice 4/5 ที่มีอยู่ และไม่ทำ create/edit/player

## การตัดสินใจ

1. **ปุ่มตามสถานะ (`MemoryLifecycleActions`):**
   - `draft`: เผยแพร่, เก็บเข้าคลัง (confirm), ลบถาวร (confirm)
   - `published`: ยกเลิกการเผยแพร่ (confirm), เก็บเข้าคลัง (confirm), ลบถาวร (confirm)
   - `archived`: เปิดกลับจากคลัง, ลบถาวร (confirm)
   - แสดงเฉพาะผู้จัดการ (`display.canManage` = `detail.draft !== null` จาก API)
2. **Hook `useMemoryLifecycleActions`:**
   - เรียก `POST publish` (`{expectedDraftRevision}`, K2 key `crypto.randomUUID()`), `POST unpublish/archive/unarchive` (`{expectedStatusRevision}`, K2 key), `DELETE` (`{confirmPermanent:true, expectedStatusRevision}`, K2 key)
   - หลังสำเร็จแสดง notice และ `router.refresh()` ให้ Server Component โหลด revision/สถานะล่าสุด; หลังลบสำเร็จ (`204`) ไป `/families/{familyId}/memories?memoryDeleted=1` + `router.refresh()` และหน้า list แสดง notice `ลบความทรงจำถาวรแล้ว`
   - ข้อผิดพลาดแสดงข้อความ API + ปุ่ม `โหลดข้อมูลล่าสุด` (`router.refresh()`) ไม่ retry อัตโนมัติ
   - confirm panel ใช้ `role="alertdialog"` + ข้อความยืนยันถาวรสำหรับ delete (`ลบความทรงจำนี้ถาวร กู้คืนไม่ได้`)
3. **Request utils:** `requestPublishMemory`, `requestMemoryStatusAction` (via `sendJsonEnvelope`), `requestDeleteMemory` (จัดการ 204 no-content โดยตรง; error อ่าน envelope เดิม)
4. **List notice:** `page.tsx` รับ `searchParams.memoryDeleted === "1"` แสดง status banner; ไม่กระทบ signed cursor/filters เดิม
5. **ไม่เปลี่ยน backend/API/schema/idempotency; ไม่มี preview/mock route; ไม่มี `if (`/`switch (` ใน `.tsx`**

## ไฟล์

- `src/features/memories/constants/memories-content.ts`, `src/features/memories/types.ts`, `src/features/memories/utils/build-memory-detail-display.ts`
- `src/features/memories/utils/{request-memory-lifecycle.ts,request-delete-memory.ts}`
- `src/features/memories/hooks/use-memory-lifecycle-actions.ts`
- `src/features/memories/components/memory-lifecycle-actions.tsx`
- `src/app/families/[familyId]/memories/[memoryId]/page.tsx`, `src/app/families/[familyId]/memories/page.tsx`
- Docs: ADR-0081 (ไฟล์นี้), `.scratch/it-015/spec.md`, STATUS/PROGRESS/README/coding-conventions/shared-code-registry

## หลักฐาน local (2026-12-26)

- `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm build` → ผ่าน
- `pnpm test` → **229 passed / 46 skipped** (70 passed / 14 skipped files; ไม่มี unit ใหม่ — browser smoke กับ UI จริง)
- Browser smoke production build + dev DB:
  - Archived sample: `เปิดกลับจากคลัง` → ปุ่มเปลี่ยนเป็น `ยกเลิกการเผยแพร่` + notice `เปิดกลับจากคลังแล้ว`; `เก็บเข้าคลัง` → confirm dialog → ยืนยัน → กลับเป็น archived (`เปิดกลับจากคลัง` + `ลบถาวร`)
  - Draft ใหม่ (สร้างผ่าน API + 1 ฉาก): detail แสดง `เผยแพร่`/`เก็บเข้าคลัง`/`ลบถาวร`; กด `เผยแพร่` → `เผยแพร่แล้ว` + like section; `ยกเลิกการเผยแพร่` → confirm dialog → ยืนยัน → `ฉบับร่าง` + like section หาย; `เผยแพร่` อีกครั้งสำเร็จ; `ลบถาวร` → confirm dialog แสดงข้อความยืนยันถาวร → ยืนยัน → redirect list + notice `ลบความทรงจำถาวรแล้ว` + การ์ดหาย + API detail 404
  - `pageerror` ว่าง; ข้อมูลตัวอย่าง 2 รายการยังคงอยู่ใน dev DB สำหรับตรวจ UI
- ไม่ได้รัน `pnpm test:e2e`, integration suites, axe ตามกฎ lightweight testing
- หมายเหตุ: ระหว่าง smoke พบว่า Neon/dev latency บางช่วงช้า ~10–17 วินาทีต่อคำขอ; smoke ใช้ timeout 30–40 วินาที

## ข้อจำกัด / งานถัดไป

- ยังไม่มี UI: สร้าง draft ใหม่, แก้ metadata/ฉาก/แท็ก, self-untag/tag-consent, upload สื่อใหม่, แก้ conflict/adopt latest, player ภาพเป็นฉาก/album, motion backlog §15
- ปุ่ม lifecycle อาศัย `detail.draft !== null` เป็นตัวบอกสิทธิ์จัดการ; กรณี FO ที่มีสิทธิ์ draft แต่ไม่ผ่าน live audience ของกลุ่มอาจเห็นปุ่มแต่ API ตอบ 404 (ไม่ทดสอบใน smoke)
- ยังไม่ได้ตรวจ axe/visual regression/Firefox/Safari/device/200% zoom
- งานถัดไป: IT-015 Slice 6D — create/edit draft UI + scenes/tags + player → Boards (IT-013/014) → IT-011 Slice 2C → production/proof deploy
