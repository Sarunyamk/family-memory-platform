# ADR-0203 — Member form unsaved-changes warning + session-tab draft autosave

วันที่: 2027-01-01
สถานะ: implemented + verified + committed 2027-01-01 (code `42c24af`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0066](0066-member-management-ui-create-and-edit-profile.md), [ADR-0069](0069-member-create-profile-image-picker.md), [ADR-0202](0202-member-create-profile-image-upload.md), [spec](../../.scratch/member-management-ui/spec.md), [work-plan.md](../work-plan.md)

## บริบท / ขอบเขต

- ปิดรายการค้าง **unsaved-changes warning/draft autosave** ของ Member Management UI (`/families/[familyId]/members/new` + `/members/[memberId]/edit`) ต่อจาก ADR-0202
- **UI-only ไม่มี backend/API/schema/migration/dependency/Worker change** — ฉบับร่างเก็บใน `sessionStorage` ของแท็บ (ไม่ส่งข้อมูลขึ้น server, ไม่เสียค่าใช้จ่าย, ไม่เก็บ secrets/ไฟล์)
- เป้าหมาย: กันข้อมูลหายเมื่อออกจากฟอร์มโดยไม่ตั้งใจ + กู้คืนข้อมูลที่กรอกไว้เมื่อกลับมาในแท็บเดิม + เตือนก่อนออกผ่านลิงก์/รีโหลด/ปิดแท็บ

## การตัดสินใจ / Implementation

1. **Draft storage (`src/features/members/utils/member-profile-draft.ts` + test 6):**
   - key: `or:member-profile-draft:v1:{familyId}:{create|edit}:{memberId|new}:{userId}` — แยกตามผู้ใช้/ครอบครัว/โหมด/สมาชิก; เก็บใน `sessionStorage` (ตายเมื่อปิดแท็บ)
   - draft `version: 1`, `savedAt` ISO, `values` (MemberProfileFormValues ทั้งหมด), `mediaIds` เฉพาะ create (รูปจากคลัง portrait/cardImage), `relationshipRows` เฉพาะ create (rowId/values) — **ไม่เก็บ** `File` ใหม่, consent/AI attestation, savedRelationships/createdMember
   - Zod schema เข้มกับชนิด/enum/ความยาว; จำกัด raw ≤200,000 chars, row ≤50, ค่า rowId `^[a-zA-Z0-9_-]+$`; หมดอายุ >24 ชม. หรือ future skew >5 นาที → ปฏิเสธและลบ; storage ว่าง/throw (private mode/quota) → fail closed (`null`/`false`, ไม่ throw)
   - helper `formatMemberProfileDraftSavedAt` (th-TH), `hasRelationshipRowsContent` (เทียบค่า default), `relationshipRowsToDraft`/`restoreRelationshipRows`, `nextInitialRowNumberAfter`
2. **Draft/autosave hook (`src/features/members/hooks/use-member-profile-draft.ts`):**
   - restore on mount (defer 1 tick ผ่าน `setTimeout(0)` เพื่อไม่ให้ setState ใน effect โดยตรง) → `reset(draft.values)` + คืน library media ids + คืน relationship rows (เฉพาะ create) + แสดง notice `restoredAt`; invalid/หมดอายุถูกลบ
   - autosave debounce 450ms จาก RHF `watch` + effect เมื่อ `mediaIds`/`relationshipRows` เปลี่ยน; เขียนเมื่อ `isDirty || restoredAt || create mediaIds จากคลัง || relationshipRows มีเนื้อหา`; ถ้าไม่มีข้อมูลที่ยังไม่บันทึก → ลบ draft; timer ถูกเคลียร์บน unmount/reset
   - `clearStoredDraft()` ลบ storage + timer + state; เรียกหลัง `POST /members` สำเร็จ (ก่อน upload/relationships) และหลัง `PATCH /members` สำเร็จ; `enabled` = create `createdMember === null` / edit `phase !== "success"`
   - `useMemberCreateImageUploads` เพิ่ม `restoreLibraryMediaIds`, `clearSelections`, `hasAnySelection`
3. **Unsaved-changes guard (`src/features/members/hooks/use-unsaved-changes-guard.ts` + `MemberUnsavedChangesDialog`):**
   - active เมื่อ `phase !== "success"` และ (`isDirty` || มี restored draft || create mode มี `hasAnySelection` || relationship rows มีเนื้อหา || `createdMember !== null` ระหว่างสร้างยังไม่ครบ)
   - native `beforeunload` (`preventDefault` + `returnValue=""`) สำหรับ reload/ปิดแท็บ; capture click listener บน `document` สำหรับ `<a href>` ภายใน origin ที่คลิกซ้ายธรรมดา (รวม Next Link app-shell) → preventDefault/stopPropagation แล้วเปิด alertdialog; ข้าม anchor ที่ `download`, `target` ต่าง, modifier keys, hash-only, external, path+search เดิม, `[data-unsaved-ignore="true"]`
   - dialog `role="alertdialog"` `aria-modal="true"` `aria-labelledby`/`aria-describedby`; focus ปุ่ม `อยู่ต่อ` เมื่อเปิด, Tab/Shift+Tab trap, Escape ปิด, คืน focus ให้ลิงก์ที่คลิก; ปุ่ม `ออกจากหน้านี้` เรียก `router.push`; มีข้อความ variant `partialCreate` หลังสร้างสมาชิกแล้วแต่ยังไม่ครบ; ลิงก์ `ไปที่โปรไฟล์สมาชิก` ถูก wrap `data-unsaved-ignore="true"` (`contents`) เพื่อไม่บล็อกผู้ใช้ที่ตั้งใจไปจัดการรูป/ความสัมพันธ์ต่อ
4. **Form integration:**
   - `new/page.tsx` + `edit/page.tsx` ส่ง `viewerUserId={context.session.user.id}` → `MemberProfileForm` → `useMemberProfileForm` สร้าง draft key
   - `member-profile-form.tsx` แสดง `#member-profile-draft-restored` (role=status ข้อความ + ปุ่ม `ล้างฉบับร่าง`) หรือ note `บันทึกฉบับร่างอัตโนมัติในแท็บนี้แล้ว`; `discardRestoredDraft()` clear draft + reset initialValues/initial relationship row/library selections + errors/conflict/duplicate/phase; dialog mount ที่ `CardContent`
   - copy ใหม่ใน `MEMBER_MANAGEMENT_CONTENT.draft`; ไม่มี raw hex/`if (` ใน `.tsx`

## ไฟล์

- ใหม่: `src/features/members/utils/member-profile-draft.ts` (+ `.test.ts`), `src/features/members/hooks/use-member-profile-draft.ts`, `src/features/members/hooks/use-unsaved-changes-guard.ts`, `src/features/members/components/member-unsaved-changes-dialog.tsx`
- แก้: `src/features/members/hooks/use-member-profile-form.ts`, `src/features/members/hooks/use-member-create-image-uploads.ts`, `src/features/members/components/member-profile-form.tsx`, `src/features/members/constants/member-management-content.ts`, `src/app/families/[familyId]/members/new/page.tsx`, `src/app/families/[familyId]/members/[memberId]/edit/page.tsx`
- Docs: ADR-0203, spec, STATUS/PROGRESS/work-plan/shared-code-registry/README

## หลักฐาน

- Checks: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test` **684 passed / 63 skipped** (สุทธิ +6 draft tests จาก 678/63), `pnpm build` ผ่าน
- Browser smoke `smoke-member-profile-draft-guard.mjs` **PASS run4** (production build + dev DB `foundation_dev` + R2 จริง; log `smoke-member-profile-draft-guard-run4.log`):
  - create draft autosave: กรอก nickname/alias/ไม่ทราบปีเกิด/เลือกความสัมพันธ์ member0/เลือกรูปจากคลัง → sessionStorage draft มีค่าครบ, `relationshipRows[0].values.relativeMemberId = member0Id`, `mediaIds.portrait = media0Id`, ไม่มี consent/pendingFiles keys, note autosaved แสดง, `beforeunload` preventable
  - link guard: คลิก sidebar Next Link (`/tree`) → alertdialog เปิด, URL ไม่เปลี่ยน, focus `อยู่ต่อ`, Shift+Tab → `ออกจากหน้านี้`, Tab กลับ, Escape ปิด + focus กลับลิงก์; axe desktop dialog 0 violations, overflow 0
  - plain anchor back link → dialog → `ออกจากหน้านี้` → ไป `/members`; draft ยังอยู่ใน sessionStorage; กลับผ่านลิงก์ `เพิ่มสมาชิก` → notice กู้คืนแสดง, nickname/alias/birthMode/relationship/library media กลับมาครบ, consent unchecked, axe + overflow desktop/mobile 390/200% zoom width (640px) = 0; `ล้างฉบับร่าง` reset ฟิลด์/library/draft storage และ `beforeunload` หลุด
  - create save success: draft ถูก autosave แล้ว submit → navigate `?profileCreated=1`, DB nickname ตรง, draft key ถูกลบ
  - edit draft: เปลี่ยน nickname → draft key edit บันทึก, `beforeunload` preventable; mobile 390 dialog overflow 0 + axe 0, Escape คืน focus; confirm leave → กลับ edit ผ่าน `แก้ไขโปรไฟล์` → notice edit restore + nickname เดิมจาก draft; `ล้างฉบับร่าง` → กลับค่า server เดิม + ลบ draft + `beforeunload` หลุด
  - edit save success: เปลี่ยน nickname อีกครั้ง → draft autosave → `บันทึกโปรไฟล์` → DB nickname ใหม่, draft key ถูกลบ
  - สรุป: overflow 5 states 0/clipped 0, axe 5 states 0 violations, `pageErrors 0` (รวม CSP console errors), cleanup DB users/families/members/media/uploads/rateLimit = 0
- Regression: `smoke-member-create-image-upload.mjs` **PASS run8** (increment 1 ยังทำงานครบ: consent gate, happy path 2 uploads, duplicate, error retry/skip; overflow 4 states 0, axe 4 states 0 violations, cleanup DB 0)

## ข้อจำกัด / ต่อไป

- browser back/forward ภายใน SPA ไม่ถูก intercept ด้วย alertdialog (draft autosave ยังกู้คืนได้เมื่อกลับมา; `beforeunload` ครอบเฉพาะ reload/ปิดแท็บ/ออกนอกเว็บ)
- native `beforeunload` prompt ไม่ได้ทดสอบหน้าตาจริงบน browser (ทดสอบ listener ผ่าน dispatched cancelable event); manual screen reader/Firefox/Safari/device/real zoom/perf/full suites ยังไม่รัน
- draft เป็น sessionStorage ของแท็บ: key แยกตาม userId กันการกู้คืนข้ามผู้ใช้ แต่ bytes เดิมยังอยู่ในแท็บจนปิดแท็บ/ครบ 24 ชม./ล้าง; ไม่เข้ารหัส (ไม่มี secret; เป็นข้อมูลโปรไฟล์ที่ผู้ใช้กรอกเองในอุปกรณ์); ไฟล์รูปใหม่และ consent/AI ไม่ถูกบันทึก ต้องเลือก/ยืนยันใหม่
- relationship rows ที่กู้คืนไม่ได้ revalidate candidate กับ server จนกว่าจะ submit (validation/API ยังเป็น authoritative); partial state หลังสร้างสมาชิกแล้วยังกู้คืนข้าม reload ไม่ได้ (เหมือนเดิม)
- งานค้างอื่นคงเดิม: purge scheduler 30 วัน (Ops/IT-019), IT-011 2C consent/cleanup, IT-014C increment 7/production, production migration deploy/free-tier proofs
