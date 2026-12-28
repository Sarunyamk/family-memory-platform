# ADR-0098 — Motion backlog §15: Polaroid arrival for Member profile images

วันที่: 2026-12-26
สถานะ: committed 2026-12-26 (`2d2dfb7`) — implemented + local checks + targeted browser smoke; ไม่มี migration/dependency ใหม่
เกี่ยวข้อง: [motion-requirements.md](../motion-requirements.md) §4, §15.4; [ADR-0096](0096-motion-polaroid-scene-arrival.md)

## การตัดสินใจ

- เพิ่ม **Polaroid arrival** ให้กรอบรูปใน `MemberImageManager` (รูปโปรไฟล์ / รูปการ์ดสมาชิก) **หลัง server ยืนยันการบันทึกรูปสำเร็จ** (`persistMemberImage` สำเร็จจาก upload/library/duplicate-choice):
  - hook เพิ่ม state `arrivedKind` (`MemberImageKind | null`) — ตั้งเป็น `kind` เมื่อ `persistMemberImage` สำเร็จ, ล้างเป็น `null` เมื่อเริ่ม upload/เลือกจากคลัง/ลบ/error/refresh
  - pure helper `isMemberImageArrivalActive({arrivedKind, kind, hasImage})` (`src/features/members/utils/is-member-image-arrival-active.ts` + test) ใช้ตัดสินว่าจะเติม class ให้กรอบของ slot นั้น
  - `MemberImageManager` เติม class `member-image-polaroid` + `data-image-arrival="polaroid"` บนกรอบรูปเมื่อ active
  - CSS `@keyframes member-image-polaroid`: opacity 0→1, translateY 8px→-3px→0, rotate -2deg→1deg→0, scale 0.96→1.01→1; 0.6s `cubic-bezier(0.2, 0.8, 0.2, 1)`; `prefers-reduced-motion: reduce` → `animation: none; opacity: 1; transform: none`
  - ระหว่างอัปโหลด (preview ก่อน server ยืนยัน) ไม่เล่น arrival; เมื่อ error/ยกเลิก/ลบ รูปจะไม่ค้าง animation
- อัปเดต `docs/motion-requirements.md` §4 (Implemented: Memories scene + Member image) และ §15.4 Polaroid upload appearance (ครบทั้งสอง flow)

## Evidence

- `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test` (**241 passed / 46 skipped**, 76 passed / 14 skipped files; +2 tests), `pnpm build` ผ่าน
- targeted browser smoke production build + dev DB (member `mink` ไม่มีรูปเริ่มต้น) ผ่าน:
  - เลือกรูปโปรไฟล์จาก `MediaLibraryPicker` → `PUT /members/{id}/images/portrait` 200 → `.member-image-polaroid`, `animationName=member-image-polaroid`, duration `0.6s`, running; pause ที่ 120ms ได้ opacity `0.881` + matrix scale/rotate/translateY; หลัง 750ms settled opacity `1` + identity matrix; notice `ใช้รูปจากคลังเรียบร้อยแล้ว` + `มีรูปแล้ว`; DB `portraitMediaId=35d97fab...`, `profileRevision=2`
  - กด `ลบรูป` → `ยืนยันลบรูป` → DELETE 200 → class `.member-image-polaroid` หาย, DB `portraitMediaId=null`, `profileRevision=3`
  - `prefers-reduced-motion: reduce` → เลือกรูปจากคลังอีกครั้ง → `data-image-arrival="polaroid"` แต่ `animationName=none`, opacity `1`, transform `none`
  - ไม่มี page errors; restore member (`profileRevision=1`, `portraitMediaId=null`, `cardImageMediaId=null`) + clear rateLimit ใน `finally`
- **ไม่ได้รัน e2e/integration รอบนี้ตามกฎ lightweight**; รอบ smoke ทดสอบ path เลือกรูปจากคลัง (path อัปโหลดจริง/duplicate-choice ใช้ `persistMemberImage` เดียวกันแต่ไม่ได้อัปโหลด R2 ซ้ำ); ยังไม่มี real-device performance proof

## สถานะ backlog

- §4 “อัปโหลดรูป → Polaroid” ครบทั้ง Memories scene add/upload (ADR-0096) และ Member profile image (ADR-0098); §15.4 Polaroid upload appearance ปิดได้
- ยังไม่ทำ: Page Curl/Cover Closing, Fan Spread/Pull-out, Living Stories ambient, Family Tree motion, mascot triggers, emotional triggers, Easter eggs, device performance proof
