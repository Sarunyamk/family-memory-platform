# ADR-0129 — Motion/UI: Life Book as an open book experience (M6.7)

วันที่: 2026-12-28
สถานะ: implemented + local checks + targeted browser smoke + committed 2026-12-28 (code `57d6f33`); ไม่มี migration/dependency ใหม่
เกี่ยวข้อง: [motion-requirements.md](../motion-requirements.md) §4, §8, §15.10 M6; [ADR-0060](0060-shared-polish-home-login-transitions-and-profile-book.md), [ADR-0109](0109-motion-card-to-book-shared-element.md), [ADR-0123](0123-motion-life-book-reader-page-curl.md), [ADR-0125](0125-motion-life-comes-alive-book-handoff.md), [ADR-0128](0128-motion-priority-and-living-tree-plan.md)

## บริบท / คำสั่งผู้ใช้ 2026-12-28

- ผู้ใช้ระบุว่าต้องการเปลี่ยน **Life Book ให้เป็นหนังสือจริง ๆ** และให้ความรู้สึกเหมือนกำลัง**เปิดหนังสืออ่าน Life Book** ไม่ใช่เพียงกล่อง reader ขนาดเล็กในการ์ด
- ต่อยอดจาก M3.2 (`MemberLifeBookReader` cover/page curl) + M3.4 (Life Comes Alive handoff) โดยคง fallback รายการการ์ดเดิมและพฤติกรรม/สิทธิ์/ข้อมูลเดิม

## Decision note

- **Surface = Member profile Life Book (`MemberLifeBookReader`)** — เปลี่ยนรูปทรงเป็นหนังสือปกแข็ง + หน้าหนังสือเปิดอ่าน:
  - **Closed (ปกปิด):** ปกหนังสือปกแข็งมีสันหนังสือ (spine), กรอบทองคู่, ลาย ornament ต้นไม้/ใบไม้, “LIFE BOOK”, “หนังสือความทรงจำ”, “ของ {ชื่อสมาชิก}”, “รวม N เรื่อง”, tagline “หนังสือที่รวบรวมเรื่องราวของครอบครัว” และขอบหน้าหนังสือซ้อนด้านหลัง (`.our-life-book::before`); ปุ่ม toggle เดิม (`aria-expanded`, “เปิดหนังสืออ่านทีละเรื่อง”/“ปิดหนังสือ”) ยังเป็นปุ่มจริง
  - **Open (เปิดอ่าน):** ปกหมุนด้วย CSS 3D `rotateY(0 ↔ -108deg)` 460ms เดิม เผย **สองหน้าคู่** บนหน้าจอ `≥640px` (หน้าซ้าย = ภาพประกอบปกความทรงจำ/plate + วันที่ + badge archived; หน้าขวา = “บันทึกความทรงจำ”, ชื่อเรื่อง, like summary, รายละเอียด link, เลขหน้า) และ **เรียงหน้าเดียว** บนมือถือ; มีรางหนังสือ (gutter) ตรงกลางเฉพาะ desktop, ribbon bookmark, เส้นคั่นหน้า, เงาขอบหนังสือ
  - **Page turn:** ใช้ keyframe/คลาสเดิม (`our-life-book-page--next/prev`, `our-life-book-curl-shadow`, 460ms) กับ `<article data-life-book-page>` ทั้ง spread → reduced เปลี่ยนหน้าทันที; สถานะ `role="status"` “หน้า X จาก Y”, prev/next disabled ตามขอบเหมือนเดิม
  - **ข้อมูลจริง:** เพิ่ม `coverMediaId` ใน `LifeBookMemoryView` (`buildLifeBookMemoryView`: ใช้ `coverMedia.mediaId` เมื่อไม่ใช่ placeholder) → หน้าซ้ายแสดง `MediaImage` (`variant="preview"`, alt “ภาพประกอบความทรงจำ: {title}”) พร้อม fallback เป็น bookplate; ส่ง `memberName` จากหน้า profile → `MemberLifeBookSection` → reader เพื่อแสดง “ของ {ชื่อ}” บนปก/plate
  - **ไม่ทำลายของเดิม:** คง `data-member-life-book-reader`, `data-life-book-state`, `data-life-book-open`, `data-life-book-cover`, `data-life-book-page`, `data-life-book-turn`, `data-life-book-cover="true"` (Life Comes Alive handoff ยัง fly เข้าปกได้), list การ์ด Life Book เดิมยังเป็น fallback/ทางเลือก; `useMemberLifeBookReader` / context registration ไม่เปลี่ยน
  - **A11y/reduced/perf:** องค์ประกอบตกแต่ง `aria-hidden`; ภาพประกอบมี alt; ข้อความใช้ token เดิม (ไม่เพิ่ม contrast pair ใหม่); reduced motion = cover transition none/page animation none; ไม่มี blur; ไม่มี `if (`/`switch (` ใน `.tsx`; ไม่มี raw hex; ไม่มี schema/API/dependency ใหม่

## การเปลี่ยนแปลง

- `src/features/members/types.ts`: `LifeBookMemoryView.coverMediaId`
- `src/features/members/utils/build-life-book-memory-view.ts` (+`member-view-builders.test.ts`): map `coverMediaId` (non-placeholder)
- `src/app/families/[familyId]/members/[memberId]/page.tsx`, `member-life-book-section.tsx`: ส่ง `memberName={profile.nickname}` → `MemberLifeBookReader`
- `src/features/members/components/member-life-book-reader.tsx`: โครงสร้างหนังสือปกแข็ง/spread สองหน้า/หน้าเดียว mobile, BookOrnament/BookPagePlate, `MediaImage` หน้าซ้าย, ribbon/gutter/spine/frame; ยังคง data hooks/คลาส animation เดิม
- `src/features/members/constants/member-life-book-content.ts`: `readerCoverMemberPrefix`, `readerCoverTagline`, `readerSpreadMemoLabel`, `readerSpreadPhotoAltPrefix`
- `src/app/globals.css` (ภายในบล็อก Member Life Book reader): `.our-life-book::before` ขอบหนังสือ, `.our-life-book-spread` (1→2 คอลัมน์ที่ ≥640px), `.our-life-book-left/right`, gutter/ribbon/spine/cover-border/cover-frame/plate/page-rule; คงกฎ cover/page curl/ reduced motion เดิม
- tests: `member-life-book-reader.test.ts` อัปเดต expected section/page/memberName + เพิ่ม assertions book structure/CSS; `member-view-builders.test.ts` อัปเดต coverMediaId
- docs: ADR-0129 + อัปเดต motion-requirements (§4/§15.10 M6), ADR-0128, STATUS, PROGRESS, work-plan, roadmap, shared-code-registry, INDEX, implementation-tasks-draft, README, `.scratch/it-015/spec.md`

## Evidence

- Unit: `pnpm test` → **325 passed / 47 skipped** (106 passed / 14 skipped files; ปรับ assertions เดิม + ไม่มี test ใหม่)
- Checks: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm build` ผ่าน
- Targeted browser smoke production build + dev DB (`smoke-motion-life-book-open-book.mjs`; fixture member `mink`, ไม่แก้ข้อมูล):
  - **Desktop 1280×900:** closed → cover height ≥420, ข้อความ “Life Book/หนังสือความทรงจำ/ของ mink/รวม 1 เรื่อง/หนังสือที่รวบรวมเรื่องราวของครอบครัว”, toggle aria-expanded false, page 0; เปิด → cover `aria-hidden=true`, transition 0.46s, rotateY(-108°) matrix, spread 2 คอลัมน์หน้า 1/1 “ทริปเชียงใหม่” + “25 ธ.ค. 2567” + “บันทึกความทรงจำ”, ภาพประกอบ `our-media-image--settled` alt ถูกต้อง, plate fallback, spine/ribbon/gutter opacity 1, left/right อยู่คู่กันกว้าง >200px, link/status/prev-next disabled ถูกต้อง; ปิดกลับ closed; overflow 0; axe `main` 0; no page errors; screenshot closed/open ตรวจแล้ว
  - **Reduced desktop:** cover transition 0s/1e-05s + rotateY(-108°), page animation none; overflow 0; axe `main` 0; no page errors
  - **Mobile 390×844 touch:** closed/open book อยู่ใน viewport; เปิดแล้ว left/right เรียงหน้าเดียว (left bottom ≤ right top), gutter opacity 0, overflow 0; axe `main` 0; no page errors; screenshot เปิดหนังสือตรวจแล้ว
- Regression smokes ผ่าน:
  - `smoke-motion-life-book-reader.mjs` (M3.2; temp memory 2 หน้าแล้วลบ, cleanup 2 memories): open/next/prev/close + reduced + mobile ผ่าน (cover/page curl/status/labels เดิม)
  - `smoke-motion-life-comes-alive.mjs` (M3.4; no mutation, cleanup 2 memories): Life Comes Alive CTA คลิกการ์ด → overlay morph → เปิดปกหนังสือใหม่สำเร็จ (desktop minCoverDelta ~1.3px, mobile ~0.5px, reduced instant), axe/overflow 0
- **ไม่ได้รัน:** full e2e/integration/axe full-page/device/perf, Firefox/Safari/200% zoom, real-device visual/frame-rate; manual screen-reader review; keyboard-only visual review ของ spread; ภาพหน้าปกโหลดช้า/error fallback ใน browser แยก (มี BookPagePlate fallback + MediaImage fallback เดิม); book หลายหน้า >2 ใน browser (M3.2 smoke 2 หน้าผ่าน); performance/CLS/GPU ของ spread/transform

## ทิศทางถัดไป — M6.8 Life Book Shelf + book-realism upgrade (แนวทาง A — ยืนยันแล้ว 2026-12-28; ยังไม่เริ่ม implement)

- ผู้ใช้ 2026-12-28 ขอให้ Life Book “เหมือนหนังสือจริงมากกว่านี้” และเพิ่มแนวคิด **ชั้นหนังสือ Life Book ของครอบครัว (Bookshelf)** — หนังสือแต่ละเล่ม = Life Book ของสมาชิก 1 คน; หลังดู reference (Scrolltide Bookshelf/Quarto และอื่น ๆ) ผู้ใช้เลือก **แนวทาง A: CSS 3D + Motion shelf** ก่อน (ไม่ใช้ WebGL/Three.js ใน increment นี้; B/C เป็น progressive enhancement อนาคต)
- บันทึก scope ที่ยืนยันแล้วใน [ADR-0128](0128-motion-priority-and-living-tree-plan.md) M6.8:
  - **หน้าใหม่ระดับครอบครัว:** `/families/[familyId]/life-books` + ลิงก์จาก nav/FamilyCard
  - **หนังสือทุกเล่ม = สมาชิก active 1 คน** (รวมคนที่ยังไม่มีความทรงจำ = หนังสือปกว่าง/สมุดใหม่ + empty state; จำนวน/เนื้อหาตามสิทธิ์ผู้ชม)
  - ชั้นหนังสือ CSS 3D+Motion มีแสง/เงา/ความลึก; hover/tap หนังสือขยับ/หยิบออก → เปิด **overlay เต็มจอ** เป็นหนังสือจริง (หน้าคู่ ≥640px / หน้าเดียว mobile), ปก/สันหนา, layered paper edges, spine shift, gutter shadow, ribbon bookmark, ลาก/ปัด + click + ปุ่ม + ลูกศรคีย์บอร์ด, focus/status a11y
  - **เสียงเปิด/พลิกหนังสือ:** WebAudio สังเคราะห์, user-initiated, mute/จำค่า, ไม่ autoplay
  - **ธีม light/dark:** dark = ชั้นไม้โทนเข้ม/แสงอบอุ่น; light = Modern Heritage อบอุ่น/กระดาษครีม; ใช้ tokens/no raw hex
  - reduced motion = static/instant; คงหน้า Life Book เดิมใน profile + handoff M3.4 + list fallback
- Reference ที่ research 2026-12-28 (ใช้แนวคิดเท่านั้น ไม่คัดลอกโค้ด/ภาพ): Scrolltide Bookshelf/Quarto (paid/ลิขสิทธิ์), Subframe Specimen Book (MIT), Wensity UI, Avara UI, SunUI, React Bits Pro — ดูภาคผนวก ADR-0128

## สถานะ backlog

- งาน **M6.7 Life Book — open book experience** (required ตามผู้ใช้ 2026-12-28) — implemented + committed 2026-12-28 (code `57d6f33`)
- ต่อยอด planned (ยืนยันแนวทางแล้ว — ยังไม่เริ่ม implement): **M6.8 Life Book Shelf + book-realism upgrade (แนวทาง A, หน้า `/families/[familyId]/life-books`)** + M6.1–M6.6 ตาม [ADR-0128](0128-motion-priority-and-living-tree-plan.md); ลำดับใหม่ทำ Motion/Visual บนหน้าจอที่มีอยู่ก่อน Boards (ดู ADR-0128 ข้อ 3)
