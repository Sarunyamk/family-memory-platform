# Member Management UI — Growing Roots (Slice 1–2 + couple + Slice 3A + Slice 3B-A generation override committed)

Type: implementation task (UI increments on IT-008 backend / IT-009 3B UI)
Phase: Phase 3 / P2
Owner: OpenCode
Updated: 2026-12-25
Dependencies: IT-008 backend routes/schemas, ADR-0050, ADR-0057, ADR-0066, ADR-0067, ADR-0068, ADR-0069, ADR-0070

## Committed scope — Slice 1–2 committed 2026-12-25 (`efeeb5d`/`42c4429`/`ee9b38e`; docs `1c139a4`)

### Slice 1 (ADR-0066)

- **Create member:** `/families/[familyId]/members/new` (Server Component, `graph.manage` via `loadMemberCreatePageData`) + `MemberProfileForm` client leaf; CTA `เพิ่มสมาชิก` on members list; success redirect to new member profile.
- **Edit profile:** `/families/[familyId]/members/[memberId]/edit` + `loadMemberEditPageData` (`getMember` + `resolveProfileEditPermission`; unauthorized → notFound); CTA `แก้ไขโปรไฟล์` on profile when `canEditProfile`; success redirect + refresh.
- **Form fields:** nickname required; alias; explicit birth mode `known` (B.E. digits 1–9999) or `unknown` (no guessed year); death year optional and ≥ birth; lifeStatus; occupation/hobbies/catchphrase/likes/dislikes/bio optional (empty → null). No real name/full birth date.
- **BuddhistYearPicker:** year-only ปฏิทินปี พ.ศ. decade grid (10 years, prev/next decade, manual 1–9999 fallback, clear); extended with `partnerStart`/`partnerEnd` purposes + `disabled`.
- **API reuse (unchanged backend):** `POST /api/families/{familyId}/members` (K1; `confirmDuplicateNickname` only after 409 warning + explicit button), `PATCH /api/families/{familyId}/members/{memberId}` (all fields + `expectedProfileRevision`, K1).
- **Edit conflict:** 409 `REVISION_CONFLICT` + guarded `details.latest` → banner with latest summary, input preserved, save disabled; adopt latest or explicit overwrite with latest revision.
- **Shared UI:** `TextAreaField` primitive + `TEXT_AREA_INPUT_CLASSES`; request utils via `sendJsonEnvelope`; mascot states idle/searching/saving/error/success; Thai content; 48px targets; mobile-first.

### Slice 2 (ADR-0067) — mandatory initial relationships + profile relationship management

- **Required initial relationships on create page:** `loadMemberCreatePageData` returns `graph.manage`-gated active member candidates; `InitialRelationshipsSection` + row state + `RelationshipFormFields` (direction: new member is child / parent / partner of selected active member; subtype; optional roleLabel ≤60; partner years via BuddhistYearPicker). At least one complete row required before ANY member POST when candidates exist; client checks required/duplicate/reverse parent-child cycle/subtype/label/partner years. **First-member exemption:** an empty Family (0 active members) shows an explanatory note and can create the first member without a relation.
- **Create orchestration (`useMemberProfileForm`):** validate relations → `POST /members` (duplicate nickname flow preserved) → use returned `treeRevision` → sequential `POST /relationships` per row with latest `expectedTreeRevision` + fresh K1 key. `CONFIRM_REQUIRED` stops and shows `RelationshipWarningPanel` for that row; confirm resubmits that row with `confirmWarnings:true`. Partial failure after member creation hides profile fields, shows partial-state banner + saved relations + pending rows; `บันทึกความสัมพันธ์ที่เหลือ` retries only pending rows without recreating the member. `REVISION_CONFLICT` reads latest revision from `GET /tree`, updates state, asks user to retry. Full success redirects to the new profile.
- **Mandatory is UI-level:** backend contract unchanged; direct API calls can still create a member without a relationship. Atomic create+relations would need a new backend contract/approval (documented limitation).
- **Profile relationship management page:** `/families/[familyId]/members/[memberId]/relationships` + `loadMemberRelationshipsPageData` (graph.manage → generic 404; loads target member, active candidates, active relationships, treeRevision, and within-30-day deleted relationships with active endpoints only for Owner/Super Admin). Profile CTA `จัดการความสัมพันธ์` in the `ครอบครัว` section when `graph.manage`.
- **Manager capabilities:** readable list (`from เป็นพ่อแม่ของ to`, `from กับ to` + subtype/role/partner years), add form, inline edit (subtype/role/partner years only; participants fixed), inline delete confirm, recently deleted list + restore only for Owner/SA. All mutations use existing endpoints with expectedTreeRevision + K1/K2 keys. Warning confirmation panel; conflict banner + preserved input + locked fields + `โหลดข้อมูลล่าสุด` (`router.refresh`) then retry; server remains authority for duplicate/cycle/validation.
- **Snapshot sync fix:** local list from successful responses stays until refreshed server props have `treeRevision >= local.treeRevision`, preventing an older in-flight refresh (e.g., delete) from temporarily overwriting a newer restore result.
- **Shared helpers/components:** `member-relationship-content.ts`, `member-relationship-form.ts` (pure helpers + tests), `relationship-form-fields.tsx`, `relationship-edit-form.tsx`, `relationship-warning-panel.tsx`, `initial-relationships-section.tsx`, `member-relationship-manager.tsx`, `use-member-relationship-manager.ts`, request utils `request-{create,update,delete,restore}-relationship.ts`, `request-family-tree-revision.ts`.
- **No backend/schema/route changes; no new dependencies; no raw hex; no `if (`/`switch (` in `.tsx`.**

## Slice 2 revision — “child of couple” option (committed 2026-12-25 `1db6c0f`, ADR-0068)

- **ทิศทางใหม่:** `focus_is_child_of_couple` — “สมาชิกใหม่/สมาชิกนี้เป็นลูกของคู่สมรส/คู่ครองหรืออดีตคู่ (เลือกคู่)” เลือกคู่จาก active partner relationships (married/partnered/former ที่ทั้งสองฝั่งยัง active) แสดงเป็น `ชื่อ และ ชื่อ (ประเภทคู่)`
- **สร้างสอง edge:** แต่ละแถวของคู่ขยายเป็น parent-child 2 รายการ (จากสมาชิกแต่ละคนในคู่ → focus) ส่งตามลำดับด้วย treeRevision ล่าสุด + fresh K1 key; validation ตรวจ required couple/duplicate/cycle และรู้จัก partial satisfaction (edge ที่สำเร็จแล้วของแถวเดิมจะข้าม ไม่สร้างซ้ำ)
- **Create flow:** saved summary ต่อ edge (rowId|edgeKey), แถวที่สำเร็จบางส่วนคงอยู่พร้อมข้อความ partial + ล็อกฟิลด์ (ลบแถวเพื่อข้ามส่วนที่เหลือได้), retry/confirm ส่งเฉพาะ edge ที่ขาด; ไม่ auto เพิ่มคู่ให้การเลือกพ่อ/แม่คนเดียว
- **Profile manager add:** `submitAdd` ส่งหลาย intent ตามลำดับ; warning/partial หลัง edge แรกสำเร็จจะคงフォーム/ค่าไว้และยืนยันซ้ำเฉพาะ edge ที่เหลือ รองรับ warning หลายครั้งต่อเนื่อง; คู่ที่มีสมาชิกเป้าหมายเองถูกตัดออกจากตัวเลือก
- **Loaders/types/helpers:** `loadActivePartnerCouples` (`excludeMemberId` สำหรับ profile), `MemberRelationshipCouple`, `buildCreateRelationshipIntents`/`buildCreateRelationshipPayloadFromIntent`, validation แบบ edge conflict/satisfied, saved entry มี `rowId`+`edge`
- **ไม่แก้ backend/schema/route/dependency;** UI/validation ยังเป็น client helpers + API เดิม

## Slice 3A — Profile image picker on create (committed 2026-12-25 `9d4c7a2`, ADR-0069)

- **Create page optional images:** `MemberCreateImageFields` เพิ่ม fieldset `รูปโปรไฟล์ (ไม่บังคับ)` ในหน้า `/members/new` โดยมี 2 ช่อง (`รูปโปรไฟล์` / `รูปการ์ดสมาชิก`) แสดง preview ผ่าน `MediaImage` หรือ placeholder, สถานะ `ยังไม่ได้เลือกรูป` / `เลือกรูปแล้ว`
- **Library reuse:** ปุ่ม `เลือกรูปจากคลัง` / `เปลี่ยนรูปจากคลัง` เปิด `MediaLibraryPicker` เดิมแบบ inline (visible library + search/load-more); เลือกแล้วเก็บ mediaId ใน state และปิด picker; `ล้างรูป` ล้างช่องนั้น; **ไม่มีการ upload ในหน้า create** เพราะ backend upload ต้องมี memberId (อัปโหลดภายหลังที่หน้าโปรไฟล์)
- **Payload/state:** `useMemberProfileForm` เก็บ `createMediaIds` แยกจาก RHF; `buildCreateMemberPayload(values, confirmDuplicateNickname, media)` ใส่ `portraitMediaId`/`cardImageMediaId` เฉพาะเมื่อมีค่า; duplicate nickname confirm ใช้ค่าเดิม; `applyApiError` map field error `mediaId`/`portraitMediaId`/`cardImageMediaId` เป็นข้อความไทย; ฟิลด์ถูก disable ระหว่างส่งและซ่อนเมื่อ partial relation state (member สร้างแล้ว)
- **Backend เดิมไม่แก้:** `POST /members` ตรวจ eligibility/visibility/consentHold ซ้ำและสร้าง `MediaReference` ให้ตอนสร้างสมาชิก; frontend ใช้ `MediaLibraryPicker`/`MediaImage` เดิมทั้งหมด

## Slice 3B-A — Generation override UI (committed 2026-12-25 `c160f48`, ADR-0070)

- **Generation manager:** `MemberGenerationManager` แสดงใน profile overview เฉพาะผู้มี `graph.manage`; `loadMemberProfilePageData` คืน `treeRevision`; `MemberProfileDetailView` เพิ่ม `computedGeneration`/`hasOverride`/`generationConflict`
- **UI/controls:** สรุป `รุ่นที่ใช้อยู่` / `รุ่นที่คำนวณจากกราฟ` + Badge อัตโนมัติ/กำหนดเอง/ขัดกับกราฟ; input override 1–1,000,000 + ปุ่มบันทึก; ปุ่ม `ใช้รุ่นที่คำนวณอัตโนมัติ` เฉพาะเมื่อมี override; confirm panel เมื่อ backend ตอบ `CONFIRM_REQUIRED` (computed/override) + ปุ่มยืนยันส่ง `confirmConflict:true`; error alert + `โหลดข้อมูลล่าสุด` เมื่อ `REVISION_CONFLICT` (input คงอยู่/ล็อกฟิลด์)
- **Utils/hook:** `member-generation-form.ts` (`parseGenerationOverride`, payload builders, `readGenerationConflictDetails`) + `useMemberGenerationManager` (snapshot sync `server.treeRevision >= local.treeRevision`, confirm/refresh, mascot states); request util ผ่าน `sendJsonEnvelope` (`PATCH .../generation`, K1); backend IT-008 เดิมไม่แก้

## Evidence (local 2026-12-25)

- `pnpm format:check`, `pnpm lint` (0 warnings/errors), `pnpm typecheck`, `pnpm build` → passed.
- `pnpm test` → **195 passed / 46 skipped** (60 passed / 14 skipped files; Slice 3A 192 → Slice 3B-A +3 generation form tests; builder assertions updated).
- `pnpm test:e2e` → **11 passed** (rerun after Slice 3B-A generation override).
- **Child-of-couple browser fixture (real API/DB):** create new member as child of couple `สมชาย ใจดี (ปู่ใหญ่) และ สมศรี ใจดี (ย่า) (คู่สมรส)` → POST member 201 + 2×POST relationships 201; tree มี 2 parent-child edges (biological) จากทั้งสองคน; manager ของ new member แสดง 2 แถวพ่อแม่. Manager add couple ให้ `วิภา แสงดี` → 2×POST 201, list 1→3; mobile 390 overflow 0/axe 0. Manager add couple ให้ `อรุณ ใจดี` (มีพ่อแม่สายเลือดเดิม 2) → 409 warning ครั้งแรก, confirm → edge แรก 201 + edge ที่สอง 409 warning ซ้ำ (list 2→3 partial), confirm อีกครั้ง → 201, list 2→4 สำเร็จ/warning หาย; page errors ว่าง. Cleanup: ลบเฉพาะ test member/relations, คืน siblingOrder snapshot + treeRevision 8, เคลียร์ rateLimit, **รักษาสมาชิก `mink` ที่ผู้ใช้สร้างเอง (12 active members) และ deleted relationships เดิม 2 รายการ** (14 active relationships, siblingOrder 1 row).
- **Slice 3B-A browser fixture (real API/DB):** profile สมปองแสดง manager (`รุ่นที่ใช้อยู่ 2`/`คำนวณจากกราฟ 2`, badge `คำนวณอัตโนมัติ`, input 2); กรอก `0` → error client/no PATCH. External PATCH generation ของวิภา (override 3 + confirmConflict:true) → treeRevision 12→13; UI ส่ง override 5 → 409 REVISION_CONFLICT (alert `ข้อมูลผังถูกแก้ไขจากที่อื่น`, input 5 คงอยู่, ฟิลด์/ปุ่ม disabled, ปุ่ม `โหลดข้อมูลล่าสุด`) → refresh → ใช้งานต่อได้. ส่ง override 5 อีกครั้ง → 409 CONFIRM_REQUIRED (computed 2 / override 5) → confirm → PATCH 200; effective 5/computed 2, badge conflict, ปุ่ม reset ปรากฏ; mobile 390 overflow 0/axe 0; reset computed → PATCH 200; effective 2/computed 2, badge auto, ปุ่ม reset หาย, input 2; API member fields ตรง; desktop axe 0, `pageerror` ว่าง. Cleanup ลบ override ที่สร้าง (วิภา/สมปอง), คืน treeRevision 12, generationState ว่าง, 13 members/17 relations, เคลียร์ rateLimit (รักษาข้อมูลผู้ใช้).
- **Slice 3A browser fixture (real API/DB/R2):** `/members/new` แสดง `รูปโปรไฟล์ (ไม่บังคับ)` + 2 ช่อง; เปิด picker ช่อง portrait → เห็น `ภาพครอบครัวตัวอย่างบน R2` → `ใช้รูปนี้` → `เลือกรูปแล้ว`/`เปลี่ยนรูปจากคลัง`/`ล้างรูป` + picker ปิด (preview จริงแสดงใน screenshot); ช่อง cardImage เลือกแล้ว `ล้างรูป` → `ยังไม่ได้เลือกรูป`, portrait ยังเลือกอยู่; มือถือ 390 เปิด picker overflow 0/axe 0; สร้างสมาชิก `ทดสอบ รูปตอนสร้าง` (birth unknown + relation 1 แถว) → POST `/members` 201 + POST `/relationships` 201; DB member `portraitMediaId=35d97fab-8765-46e0-b134-c0570be4334a`, `cardImageMediaId=null`, MediaReference 1 รายการ; หน้าโปรไฟล์แสดงรูปจริง; `pageerror` ว่าง. Cleanup: ลบ test member + 1 relation + 1 MediaReference, media ยังอยู่ 1 รายการ, คืน `treeRevision 12`/siblingOrder 2 แถว/13 active members/17 active relationships ตาม pre-test snapshot (รักษาข้อมูลผู้ใช้ที่เพิ่มระหว่างตรวจ), เคลียร์ rateLimit.
- **Slice 1 + year picker browser fixture (earlier evidence, real API/DB):** create validation/toggle/death-before-birth/full create revision 1/redirect, duplicate warning+confirm, edit prefill/update revision 2, 409 conflict adopt→save revision 4, overwrite→revision 6; year picker panel decade navigation/manual invalid/manual valid/clear/create with year 2524; mobile axe 0/overflow 0; no page errors.
- **Slice 2 browser fixture (real API/DB, logged-in fixture Owner/custodian):**
  - Create page desktop axe 0; mobile 390 overflow 0/axe 0; `ความสัมพันธ์เริ่มต้น (บังคับ)` visible.
  - Submit without selecting a related member → error `กรุณาเลือกสมาชิกที่เกี่ยวข้อง`, URL stays `/new`, members 11 → 11 (no POST).
  - Two initial rows: new member is child of สมปอง ใจดี (biological, role `พ่อทดสอบ`) + partner of สมปอง ใจดี (married, role `คู่ทดสอบ`, years 2510–2550). `POST /members` 201; first relation saved; second returns 409 `CONFIRM_REQUIRED` (`PARTNER_BLOOD_RELATIVE`) → partial state title, saved list, warning panel, profile fields hidden; confirm → redirect to real member profile (`birthYearUnknown=true`, `profileRevision=1`).
  - Profile has `จัดการความสัมพันธ์`; manager list shows 2 items. Edit parent → adoptive + role `พ่อผู้เลี้ยงดู` (PATCH 200, meta updated). Edit partner → partnered + clear ended year (PATCH 200, meta shows `เริ่ม พ.ศ. 2510` only). Add form shows required / duplicate / reverse-cycle validation errors.
  - Manager mobile 390 with add form open: overflow 0/axe 0. External real `POST /relationships` bumps treeRevision to 9 → UI add gets 409 conflict banner, input preserved, fields/save disabled → `โหลดข้อมูลล่าสุด` re-enables → retry 201, active list 3.
  - Delete confirm → 200, active 2, deleted list shows `สมศรี ใจดี เป็นพ่อแม่ของ ...` + `ลบเมื่อ 25 ธ.ค. 2569`; restore → 200, active **3 immediately**, deleted section gone. Final desktop axe 0; no page errors.
  - Duplicate nickname regression: duplicate nickname + valid relation → warning + `ยืนยันสร้างชื่อเล่นซ้ำ` button, URL stays `/new`, members 11 unchanged.
  - Fixture cleanup: test member/relationships + external pair deleted, `treeRevision` restored 3, 11 active members, 14 active relationships, sibling order/generation pruned, `rateLimit` cleared; append-only audit/deletion ledger rows remain as designed. Existing real media fixture (`35d97fab-8765-46e0-b134-c0570be4334a` portrait สมปอง revision 2; pool used 42,930/reserved 0/pending 0) untouched.

## Remaining / Slice 3+

- Image **upload** on create (library selection on create is in review in Slice 3A; upload from profile page after create works today), unsaved-changes warning/draft autosave
- Profile helpers/custodian management UI; sibling order UI; member delete/restore UI with root-reference block + 30-day window; **generation override UI อยู่ใน review (Slice 3B-A)**
- Automated authenticated e2e for create/edit/relationship flows; manual a11y/device/Firefox/Safari/200% zoom/LCP; CI via `gh`
- Production/proof migration deploy (`20261225030000_it011_media_input_sha256`), HEIC/device proof
- IT-011 Slice 2C consent hold flow + cleanup/orphan retention + audience (product decisions pending); Life Book Memories IT-015; Boards/Realtime

## Limitations

- Create + initial relationships are not atomic: a relation failure after member creation leaves the member created; UI surfaces saved/pending rows and retries without recreating. Mandatory relation is enforced by UI, not by the unchanged `POST /members` API contract.
- First member in a Family with zero active members is exempt from the relationship requirement (no one to link to).
- Relationship management requires `graph.manage`; restore requires Family Owner/Super Admin. Profile edit permission remains owner/custodian/helper only (ADR-0016).
- Candidate picker loads all active members into one `<select>` (no async search/paging yet); edit cannot change participants; deleted list only shows relationships with active endpoints within 30 days; conflicts require manual refresh; no realtime cross-tab sync.
- Profile page entrance animation can cause transient axe contrast if scanned before it settles; after settle axe 0 (existing behavior, not changed here).
- Local dev fixture cleanup leaves append-only audit/deletion ledger and idempotency rows; only fixture members/relationships/revision/rate limits were restored.
- **Child-of-couple option (ADR-0068, committed `1db6c0f`):** available only for the “child of couple” direction (not auto-added when picking a single parent); two parent-child edges are sequential/non-atomic so a warning/error can leave the first edge saved and the second pending (UI shows partial and resumes only the missing edge); editing participants still requires delete + add.
- **Generation override (ADR-0070, committed `c160f48`):** visible only for `graph.manage`; conflicting overrides require explicit confirmation and remain in conflict state until reset to computed; `REVISION_CONFLICT` needs manual `โหลดข้อมูลล่าสุด`; no auto-retry/realtime sync.
- **Create image picker (ADR-0069, committed `9d4c7a2`):** only selects existing visible Family profile media (no upload before member exists); if media is hidden/held between selection and submit the server rejects and user reselects; no realtime sync of library while form open; same media can be reused for both slots without copying.
