# ADR-0054 — UI slice 2: Member profile detail, relatives, and Life Book preview

วันที่: 2026-12-24
สถานะ: committed 2026-12-24 (UI slice 2 — 3 topic commits `e9374de`…`152cac3`; GitHub Actions run `51560600816` success; ไม่เปลี่ยนข้อตัดสินใจผลิตภัณฑ์ v1 ใน [ADR-0046](0046-v1-freeze-and-phase0-gate.md); UI slice 3 อยู่ใน [ADR-0055](0055-ui-slice3-auth-login-invite-recovery-preview.md))
เกี่ยวข้อง: [ADR-0040](0040-ui-theme-modern-heritage-2.md), [ADR-0050](0050-it008-members-tree-life-book-assumptions.md), [ADR-0052](0052-ui-slice0-design-tokens-and-primitives.md), [ADR-0053](0053-ui-slice1-members-list-and-profile-card.md), [coding-conventions.md](../coding-conventions.md) §6.1, [workflow.md](../agents/workflow.md) §4

## บริบท

ต่อจาก UI slice 1 (Member list/search) — slice 2 ทำหน้า **Member profile detail + relatives + Life Book section preview** พร้อมสถานะโหลด/ยังไม่มีความทรงจำ/โหลดไม่สำเร็จ โดยยังใช้ sample data และไม่ผูก API/auth จริง; คงกฎแยก component ย่อย, ข้อมูล/constants/utils อยู่นอก component, ไม่มี `if`/`switch` ใน `.tsx` ของ component/page.

## สิ่งที่ implement

1. **Members feature additions (`src/features/members/`):**
   - `types.ts`: `MemberProfileSource` (เพิ่ม likes/dislikes), `MemberProfileDetailView`, `MemberRelativeGroup`, `LifeBookMemoryPreview`
   - `utils/build-member-profile-detail-view.ts`: แปลง source → ข้อความ facts (ปีเกิด พ.ศ./ไม่ทราบปีเกิด, ปีเสียชีวิต, อาชีพ, งานอดิเรก, คำพูดติดปาก, ความชอบ/ไม่ชอบ, note override/conflict) + bio + owner label
   - `components/`:
     - `member-profile-header-card.tsx` — avatar initial 64px, ชื่อเล่น/ฉายา, life status + generation badges, owner label, bio
     - `member-profile-facts-card.tsx` — `<dl>` ข้อมูลส่วนตัว
     - `member-profile-overview.tsx` — section “ข้อมูลสมาชิก” + 2 การ์ด
     - `member-relatives-section.tsx` — section “ครอบครัว” + กลุ่มคู่สมรส/ลูก/หลานเป็น badges
     - `member-profile-skeleton.tsx`, `member-profile-loading.tsx` — loading state (`role="status"` + sr-only “กำลังโหลดโปรไฟล์สมาชิก”)
     - `member-life-book-memory-card.tsx` — การ์ดความทรงจำ (Event Date label + title + excerpt)
     - `member-life-book-section.tsx` — section “Life Book” + grid การ์ด
     - `member-life-book-empty.tsx` — empty state “ยังไม่มีความทรงจำที่แท็กสมาชิกคนนี้” + link กลับรายชื่อ
     - `member-life-book-error.tsx` — error state “โหลด Life Book ไม่สำเร็จ” + link ลองใหม่
     - `member-life-book-skeleton.tsx` — loading state (`role="status"` + sr-only “กำลังโหลด Life Book”)
   - components render UI เท่านั้น ไม่มี `if`/`switch`; logic การแปลงข้อมูลอยู่ใน utils
2. **Preview feature (`src/features/ui-preview/` + `src/app/preview/ui/members/profile/`):**
   - `constants/member-profile-preview-content.ts` — sample profile “ปู่สมชาย” (facts ครบรวม likes/dislikes), กลุ่มญาติตัวอย่าง, Life Book 3 รายการ (ปี/เดือน+ปี/วัน+เดือน+ปี), `PREVIEW_PROFILE_STATE_LINKS`
   - `components/member-profile-preview-header.tsx`, `member-profile-preview-state-nav.tsx`, `ui-member-profile-preview-layout.tsx` (AppShell activeNav `tree`)
   - Routes (static preview pages แยกหน้า ไม่มี branch ใน component):
     - `/preview/ui/members/profile` — profile + relatives + Life Book populated
     - `/preview/ui/members/profile/loading` — profile + Life Book skeleton
     - `/preview/ui/members/profile/empty-life-book` — profile + relatives + empty Life Book
     - `/preview/ui/members/profile/error` — profile + relatives + Life Book error
   - `MembersPreviewHeader` เพิ่มลิงก์ “ดูตัวอย่างโปรไฟล์”
3. **Tests:**
   - unit test เพิ่มใน `member-card-view.test.ts`: `buildMemberProfileDetailView` (likes/dislikes facts, unknown birthYear ไม่สร้างปี, ไม่มี optional fields ก็ไม่ error)
   - `tests/e2e/member-profile-preview.spec.ts` — mobile loaded page, viewport 360/390/768/1440 overflow, loading/empty-life-book/error states + axe

## สมมติ/ข้อตัดสินใจของ slice

- Route preview เป็น static `/preview/ui/members/profile` (ยังไม่มี `[memberId]` route/API lookup); ลิงก์จากรายชื่อใช้หน้าโปรไฟล์ตัวอย่างเดียวกัน
- ข้อมูลทั้งหมดเป็น synthetic: กลุ่มญาติและ Life Book เป็น sample display ไม่ได้ derive จากกราฟ/Memories API จริง และ Event Date ที่แสดงเป็น label ตัวอย่าง (ยังไม่ใช้ comparator/cursor จาก IT-008)
- การ์ด Life Book แสดงเฉพาะหัวข้อ/Event Date label/ข้อความย่อ; ยังไม่มีรูปสื่อ/placeholder จาก Media จริง, ไม่มี Like/ความเห็น/ปุ่มเปิด Memory/Life Book เต็มหน้า
- ปุ่มแก้ไขโปรไฟล์/จัดการผู้ช่วยยังไม่ทำใน slice นี้; ปุ่ม “ลองใหม่”/“กลับรายชื่อสมาชิก” เป็น navigation link ใน preview
- ยังไม่มี auth/session และไม่มี API call

## ผลตรวจ local (2026-12-24)

- `pnpm test` → **100 passed / 36 skipped** (+1 unit test profile detail facts)
- `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm build` → ผ่าน (static routes เพิ่ม 4 หน้า)
- `pnpm test:e2e` → **10 passed** (7 เดิม + 3 slice 2):
  - mobile 390px: เปิดจากปุ่ม “ดูตัวอย่างโปรไฟล์” → heading หน้า/ชื่อเล่น/ปีเกิด/ปีเสียชีวิต/ความชอบ/ญาติ/Life Book titles+dates, no horizontal overflow, axe WCAG 2.0/2.1/2.2 A/AA 0 violations
  - viewports 360/390/768/1440: profile page no horizontal overflow
  - loading/empty-life-book/error: role=status/empty message ต่างกัน, state nav active `aria-current="page"`, axe 0 violations ทุกหน้า
- Preview: `pnpm dev` หรือ `pnpm build && pnpm start` → `http://localhost:3000/preview/ui/members/profile` (+`/loading`, `/empty-life-book`, `/error`)

## ข้อจำกัด/งานต่อ

- ยังไม่ผูก API/auth/session; ยังไม่มี `[memberId]` dynamic lookup และไม่มีการดึง MemberProfileView/relatives/Life Book จาก backend จริง
- ยังไม่มี profile image/signed URL/Media placeholder, ปุ่มแก้ไขโปรไฟล์, helper/custodian UI, Life Book pagination/cursor, relations navigation จริง
- ยังไม่มี Firefox/Safari/device จริง, 200% zoom, reduced-motion browser, visual regression, LCP/CLS; automated axe ไม่แทน manual a11y review
- ยังไม่มี route tree canvas/React Flow+ELK, board, memories, capsule

## ผลกระทบ

- ไม่แตะ API/DB/schema; เพิ่มเฉพาะ UI components/preview routes/tests/docs
- ขั้นถัดไปหลัง review slice 2: ตัวเลือก UI slice 3 — auth/login UI (เพื่อเริ่มผูก API จริง) หรือ tree canvas/React Flow preview
