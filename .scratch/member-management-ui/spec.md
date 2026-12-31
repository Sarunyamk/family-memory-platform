# Member Management UI — Growing Roots (Slice 1–3B-D)

Type: implementation task (UI increments on IT-008 backend / IT-009 3B UI)
Phase: Phase 3 / P2
Status: **Slice 1–3B-D committed; เหลือ polish/verification/proofs**
Updated: 2027-01-01
Dependencies: IT-008 backend routes/schemas, ADR-0050, ADR-0057, ADR-0066–0073

> สถานะงาน/ลำดับปัจจุบันดู [docs/STATUS.md](../../docs/STATUS.md) · [docs/PROGRESS.md](../../docs/PROGRESS.md) · [docs/work-plan.md](../../docs/work-plan.md); ไฟล์นี้สรุปขอบเขตและหลักฐาน.

## Committed slices

- **Slice 1 — Create/Edit profile + BuddhistYearPicker (ADR-0066, `efeeb5d`/`42c4429`/`ee9b38e`):** `/families/[familyId]/members/new` (`graph.manage`) + `/members/[memberId]/edit` (`resolveProfileEditPermission`); `MemberProfileForm`/hook (RHF+Zod): nickname required, alias, explicit birth mode known B.E. 1–9999 or unknown, death year ≥ birth, lifeStatus, occupation/hobbies/catchphrase/likes/dislikes/bio optional→null; `BuddhistYearPicker` decade grid/manual fallback; duplicate nickname warning+confirm; edit 409 conflict banner + latest summary + preserve input/adopt-latest/overwrite; mascot states; CTA list/profile. Backend IT-008 reused.
- **Slice 2 — Mandatory initial relationships + relationship manager (ADR-0067):** `/members/new` requires ≥1 complete initial relationship when active candidates exist (first-member exemption); direction child/parent/partner + subtype/role/partner years; client validation; create flow `POST /members` → sequential `POST /relationships` with latest treeRevision/fresh K1, `CONFIRM_REQUIRED` warning panel, partial-state retry without recreating member, conflict refresh; `/members/[memberId]/relationships` manager add/edit/delete/restore (restore Owner/SA only), warning/conflict UX, snapshot sync. Backend IT-008 unchanged; mandatory relation is UI-level (direct API can still create member without relation).
- **Revision — child of couple (ADR-0068, `1db6c0f`):** direction `focus_is_child_of_couple` picks active partner couple (married/partnered/former), expands to 2 parent-child edges with sequential partial-satisfaction retry/confirm, exclude self, works in create page + profile manager.
- **Slice 3A — Create-page profile image picker (ADR-0069, `9d4c7a2`):** optional `รูปโปรไฟล์ (ไม่บังคับ)` fieldset (portrait/cardImage) preview `MediaImage`/placeholder, choose existing visible Family profile library media via `MediaLibraryPicker`, clear; no upload before member exists; payload `portraitMediaId`/`cardImageMediaId` via `createMediaIds`; backend creates MediaReference and revalidates eligibility.
- **Slice 3B-A — Generation override UI (ADR-0070, `c160f48`):** profile overview for `graph.manage`: effective/computed + badge auto/override/conflict, override 1–1,000,000, reset computed, `CONFIRM_REQUIRED` confirm panel, `REVISION_CONFLICT` refresh + snapshot sync.
- **Slice 3B-B — Member delete + blind restore UI (ADR-0071, `d09fa0d`):** profile delete section (confirm, K2, root guard hint + tree link, conflict refresh, redirect list notice); deleted members section blind metadata (short id + deleted date, no name/photo/content; FO/SA all, others owner-linked only) + restore (K2, snapshot sync); list explorer remount by treeRevision.
- **Slice 3B-C — Profile helpers/custodian management (ADR-0072, `c787037`):** profile overview manager for permitted actors: ownership badge, helper list/status, add helper select, remove inline confirm, owner/SA confirm checkboxes, SA custodian picker (pre-owner/locked post-owner), conflict refresh + custodyRevision sync.
- **Slice 3B-D — Sibling/child order management (ADR-0073, `8592365`):** relationships page group cards (siblings/children with ≥2 active children; child or parent involvement), effective order list (`ลำดับที่ N` + member badge), move up/down buttons (no drag), pending badge/save/cancel, default-order hint, `PUT .../sibling-orders/{parentSetKey}` (K1 + expectedTreeRevision), conflict/state refresh.

## Evidence summary

- Unit counts ณ Slice 3B-D: **204 passed/46 skipped**; format/lint/typecheck/build ผ่านทุก slice (0 warnings); e2e 11 passed (ก่อน lightweight rule; ไม่ได้รันซ้ำทุก increment)
- Real API/DB browser fixtures (production build) ครอบคลุม create/duplicate/edit/conflict, initial relation/warning/partial-state, manager add/edit/delete/restore/conflict, couple option partial warnings, image picker + DB MediaReference, generation override conflict/confirm/reset, member root-block/delete/blind-list/restore, helpers/custodian add/remove/confirm/SA set, sibling order move/cancel/conflict/save, mobile 390 overflow 0 + axe 0 ในหลาย flow; append-only audit/idempotency/ledger rows remain
- รายละเอียดหลักฐาน/limitations ต่อ slice อยู่ใน ADRs 0066–0073

## Motion revisions

- **Verified checkmark notices (ADR-0115, 2026-12-27, committed `26e224f`):** profile edit/create redirect to profile with `?profileSaved=1` / `?profileCreated=1` shows shared `VerifiedNotice` (“บันทึกโปรไฟล์สมาชิกแล้ว” / “สร้างโปรไฟล์สมาชิกแล้ว”); `MemberImageManager` success message uses the same checkmark notice; reduced motion static; smoke ผ่าน desktop edit+restore, mobile draft flow
- **MediaImage load-in settle (ADR-0116, 2026-12-27, committed `569eaf3`):** `MediaImage` keeps fallback underneath and settles signed image with opacity/scale 420ms (no blur, reduced static, no layout shift) — member avatars/profile images use this shared component
- **Notice enter/leave micro-motion (ADR-0117, 2026-12-27, committed `a19899f`):** member manager/form status & error notices use CSS `.our-notice-reveal` fade/slide 220ms (motion-safe, reduced static, aria-live not delayed)

## Remaining / limitations
- **ADR-0130 (2026-12-28, implemented + committed 1C.0 `d813b47`/`09e9c05`):** Member profile form ต้องเพิ่ม birth month (บังคับเมื่อ known year) + birth day (ไม่บังคับ) และ validation/error ตาม ADR-0130
- **ADR-0132 (2026-12-28, implemented + committed 1C.1 `98971ab`/`e087461`):** Member profile form (create/edit) เพิ่มส่วน “สีหนังสือ Life Book” — native color picker + hex `#RRGGBB` + preview + ปุ่มใช้สีอัตโนมัติ, validation/error, payload `lifeBookColor` (null=auto), conflict summary; shelf/overlay แสดงสีพร้อม auto text tone (ADR-0131)

- **Image upload on create:** implemented + verified + committed 2027-01-01 (code `c04a2c9`; docs commit แยก topic; ADR-0202; UI-only ใช้ member-scoped upload APIs หลังสร้างสมาชิก; consent/AI, duplicate choice, retry/skip; CSP `connect-src` R2 upload origin แก้ใน ADR-0201)
- **Unsaved-changes warning/draft autosave:** implemented + verified + committed 2027-01-01 (code `42c24af`; docs commit แยก topic; ADR-0203; sessionStorage draft per user/family/form 24h, ไม่เก็บไฟล์ใหม่/consent, beforeunload + internal-link alertdialog, restore/discard/clear on save)
- Automated authenticated e2e ครอบ flow create/edit/relationships ยังไม่ทำ; full axe/manual a11y/device/Firefox/Safari/200% zoom/LCP ยังไม่รัน
- Create + initial relationships ไม่ atomic (partial state UX รองรับ retry); mandatory relation เป็น UI-level; first member exemption
- Relationship candidate select โหลด active members ทั้งหมด (ไม่มี async search/paging); edit participants ไม่ได้ (ต้อง delete+add); deleted list แสดงเฉพาะ relations ที่ endpoints ยัง active ภายใน 30 วัน; conflicts ต้องกด refresh เอง ไม่มี realtime sync
- Purge หลัง 30 วันรอ scheduler Ops/IT-019; production/proof migration deploy + IT-011 2C consent/cleanup ยังเปิด

