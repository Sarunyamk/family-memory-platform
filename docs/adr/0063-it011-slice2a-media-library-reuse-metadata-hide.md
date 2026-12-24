# ADR-0063 — IT-011 Slice 2A: Family media library, profile reuse, source metadata, hide/unhide

วันที่: 2026-12-25
สถานะ: proposed-for-review (implemented + local checks ใน working tree; รอผู้ใช้ตรวจ/อนุมัติก่อน commit/push)
เกี่ยวข้อง: [ADR-0032](0032-web-image-primary-and-video-admission.md), [ADR-0033](0033-media-library-visibility-and-bounded-reuse.md), [ADR-0034](0034-profile-image-sources-and-derived-life-book.md), [ADR-0048](0048-media-foundation-r2-and-processing-assumptions.md), [ADR-0050](0050-it008-members-tree-life-book-assumptions.md), [ADR-0062](0062-it011-profile-image-management-slice1.md), [media.md](../media.md), [requirements.md](../requirements.md)

## บริบท

- IT-011 Slice 1 (committed+pushed `e94568c`…`b3db57b`) เพิ่ม signed-URL image layer (`MediaImage` แบบ `next/image` `fill`+`unoptimized`), profile image manager และรูปจริงใน profile/list/tree แต่ยังไม่มีคลังสื่อ, การใช้รูปเดิมซ้ำ, การแก้ข้อมูลประกอบ source, hide/unhide หรือ consent-hold guard ในระดับ action
- Schema IT-010 มี `Media.visibility`, `hiddenAt`, `consentHold`, `revision`, `sourceMetadata` (`name`, `photoDate`, `tagMemberIds`) และ `MediaUpload.contextType` อยู่แล้ว จึงไม่ต้องเพิ่ม migration ใน slice นี้
- ข้อกำหนด MED-09–40 กำหนดให้คลังแสดงเฉพาะไฟล์ที่ผู้ใช้มีสิทธิ์เห็นปัจจุบัน, reuse ต้องผ่าน source/target rights, metadata แก้ได้เฉพาะผู้อัปโหลด/FO ที่มีสิทธิ์เห็น, hide กระทบทุกจุดและไม่ลบไฟล์/ref, unhide ต้องไม่ข้าม consent hold, คลังไม่มีปุ่มลบ source ตรง
- ตรวจเอกสาร Next.js Image component (nextjs.org/docs/app/api-reference/components/image, อัปเดต 2026-12-04): default Image Optimization API ไม่ส่ง headers และ cache ภาพ → แนะนำ `unoptimized` สำหรับ `src` ที่ต้อง authenticated; `fill` ต้องมี parent positioned และใช้ `object-fit: cover` — ตรงกับแนวทาง `MediaImage` เดิม

## การตัดสินใจ

1. **ขอบเขตคลังสื่อที่เปิดใช้จริงในรอบนี้ (Family-wide profile media เท่านั้น):**
   - `MEDIA_LIBRARY_POLICY` กำหนด `familyVisibleContextTypes = ["member"]`, `familyVisiblePurposes = ["profile_portrait", "profile_card_image"]`, `familyVisibleTypes = ["image"]`
   - คล้าย `FamilyMedia` ต้องมี `status=ready`, `visibility=visible`, `consentHold=false` และ `MediaUpload` context `member` + purpose profile ที่ตรงกัน; ไฟล์จาก Memories draft/group, Capsule ก่อนเวลา, หรือ source อื่นที่ยังไม่มี audience resolver **ไม่เข้า** คลังนี้ (ป้องกันการรั่วไหลก่อนโมดูลเหล่านั้นพร้อม) — MED-09/10/15 บางส่วนยังเปิด
2. **Read API (no-store, ไม่คืน signed URL):**
   - `GET /api/families/{familyId}/media` — query `{ query?, status?: "visible"|"hidden", cursor?, limit? ≤50 }`; default `visible`, limit 12; active Family membership; visible list แสดงเฉพาะ ready/visible/no consentHold; hidden list แสดงเฉพาะไฟล์ที่ผู้เรียกจัดการได้ (uploader หรือ Family Owner จาก membership ปัจจุบัน) — actor อื่นเห็น list ว่าง; cursor signed scope `media-library:{actorId}:{familyId}:{status}:{needle}`; ค้นจาก `sourceMetadata.name`/`photoDate` (ไม่ค้นข้าม Family)
   - `GET /api/families/{familyId}/media/{mediaId}` — detail + `impact.visibleReferenceCount` (นับเฉพาะ MediaReference `member_portrait`/`member_card_image` ของสมาชิกที่ไม่ถูกลบใน Family — ไม่เปิดชื่อ/ตัวอย่าง reference ที่ผู้เรียกดูไม่ได้); manager ดู metadata ของ hidden/consentHold ได้แต่ non-manager ได้ 404 สำหรับไฟล์ที่ซ่อน/พัก consent; รายการ visible ที่ไม่ใช่ manager ได้ read-only projection
   - Item view: `mediaId`, type/mime/dimensions, purpose, `visibility`, `hiddenAt`, `consentHold`, `revision`, normalized `sourceMetadata`, `uploadedByMe`, `canEditMetadata`, `canManageVisibility`, timestamps — ไม่มี object key, signed URL, uploader identity หรือ storage path
3. **สิทธิ์จัดการ source (uploader หรือ Family Owner เท่านั้น):**
   - manager = `media.uploaderId === actor.id` หรือ membership roles มี `family_owner`; ตรวจ active membership ผ่าน `requireActiveFamilyMembership` (platform SA ไม่ข้าม membership) — ผู้ใช้ไฟล์ซ้ำ/ผู้สร้าง Board ไม่ได้สิทธิ์แก้/ซ่อน source
   - consentHold: manager ยังดู metadata/impact ได้ แต่ **แก้ metadata ไม่ได้** (409 `CONSENT_HOLD`) และ **unhide ไม่ได้** (409 `CONSENT_HOLD`) แม้เป็น FO; hide ยังทำได้เพื่อเพิ่มการป้องกัน; ไม่มี action เปลี่ยน `consentHold`/audience/owner/เนื้อหา Profile/Memories/Capsule ผ่าน route เหล่านี้ (schema `.strict()` ปฏิเสธ field แปลกปลอม)
4. **แก้ข้อมูลประกอบ source (`PATCH /api/families/{familyId}/media/{mediaId}`):**
   - body `{ name?, photoDate?, tagMemberIds?, expectedMediaRevision }`; K1 idempotency (optional key), origin guard + fresh session
   - `name` ≤100, `photoDate` ≤32 เก็บ trimmed ตามที่ส่ง (ไม่ตีความ/ไม่แปลงเป็น Event Date/ไม่แก้ Memories), `tagMemberIds` ≤50 unique UUID ต้องเป็นสมาชิก active (ไม่ถูกลบ) ใน Family เดียวกัน; `null`/array ว่างล้างค่าได้; ต้องส่งอย่างน้อยหนึ่ง metadata field
   - transaction + advisory lock `media:{mediaId}`; ตรวจ manager/visible/consentHold/revision อีกครั้ง; `expectedMediaRevision` ไม่ตรง → 409 `REVISION_CONFLICT` พร้อม `details.latest` (= detail view ล่าสุด) โดย client คงค่าที่กรอกและให้ทบทวนก่อนบันทึกใหม่; สำเร็จ bump `Media.revision` + audit `media_source_metadata_update` (เฉพาะชื่อ field/revision ไม่มีเนื้อหา metadata)
   - ไม่ bump Profile/Memories revision, ไม่แก้ `updatedAt` ของ Member/Memory, ไม่แก้ผู้ชม/เจ้าของ/consent
5. **ซ่อน/แสดงกลับ (`POST .../media/{mediaId}/hide` และ `/unhide`):**
   - body `{ confirmImpact: true, expectedMediaRevision }` (literal true), K2 idempotency **required** (`Idempotency-Key`), origin guard + fresh session
   - hide: manager + media ready + revision ตรง + ยังไม่ hidden → `visibility=hidden`, `hiddenAt=now`, `revision+1`; audit `media_source_hide`; ไม่ลบ Media/MediaReference/MediaVariant/อัปเดต storage ledger; impact คืน `visibleReferenceCount` ก่อน/หลัง
   - unhide: manager + ready + revision ตรง + consentHold=false + hidden → `visibility=visible`, `hiddenAt=null`, `revision+1`; audit `media_source_unhide`; ไม่คืน reference/container ที่ลบไปแล้ว
   - access URL (`POST .../media/{mediaId}/access`) เดิมตรวจ visibility/consentHold อยู่แล้ว → hidden ได้ 404, consentHold ได้ 409; signed URL ที่ออกก่อนหน้าหมดอายุเอง ≤60s ตาม ADR-0048; projection ของ member (`loadMemberProfileView`) แสดง placeholder `hidden`/`consent_hold` ต่อไป
   - replay K2 ตรวจสิทธิ์ manager ปัจจุบันก่อนคืนผล (`assertMediaManagerReplayAccess`): ถ้าถูกถอนสิทธิ์ → 404; consentHold → 409 สำหรับ edit/unhide replay
   - ไม่มี direct source delete route/ปุ่มในคลัง (MED-35)
6. **Reuse รูปโปรไฟล์จากคลัง (MED-18/19/24/26):**
   - `assertProfileMediaEligible` เปลี่ยนจากบังคับ purpose/context ตรง slot+member เป็นรับรูป ready image ที่มี purpose `profile_portrait` หรือ `profile_card_image` และ upload context `member` (ถ้ามี upload) — ใช้ได้ข้ามสมาชิกและข้าม slot portrait↔cardImage เพราะไฟล์ profile media เป็น Family-wide audience ตาม ADR-0034
   - ยังคงตรวจ Family เดียวกัน, type image, ready, visible, ไม่ consentHold; สิทธิ์แก้โปรไฟล์ปลายทางยังตรวจด้วย `requireProfileEditPermission` + `expectedProfileRevision`; `setMemberImage` อ้าง Media เดิม (ไม่คัดลอกไฟล์), สร้าง/ย้าย MediaReference และ bump profileRevision
   - ลบ/เปลี่ยนรูปโปรไฟล์ถอดเฉพาะ reference ไม่ลบ Media (cleanup เป็นงานถัดไป)
7. **Frontend (incremental real UI, Server Components First):**
   - หน้าใหม่ `/families/[familyId]/media` (Server Component + `loading.tsx`; โหลด initial list/members ผ่าน server loader) + client leaf `MediaLibraryExplorer`: search debounce, tabs `รูปที่มองเห็น`/`รูปที่ซ่อน/จัดการ`, cursor load more, states loading/error/empty/no-results พร้อม Attee, grid การ์ด (hidden ไม่มี preview), detail panel
   - `MediaLibraryDetailPanel` + `useMediaLibraryDetail`: metadata form (ชื่อ/วันที่/แท็ก), conflict banner แสดง latest + คง input เดิม + ปุ่ม `ใช้ค่าล่าสุดจากเซิร์ฟเวอร์`, save/reset, hide/unhide confirm panel พร้อม impact count, consentHold disabled state, notice/error roles; แก้ metadata สำเร็จแล้วอัปเดต list ผ่าน refresh callback
   - `MemberImageManager` เพิ่มปุ่ม `เลือกจากคลัง` ต่อ slot เปิด `MediaLibraryPicker` (visible-only, search, โหลดเพิ่ม, เลือกแล้วเรียก `PUT member images` ด้วย `expectedProfileRevision` + `Idempotency-Key`; local blob preview ถูกล้าง, mascot `saving`→`success`/`error`, notice `ใช้รูปจากคลังเรียบร้อยแล้ว`) และลิงก์ `จัดการคลังสื่อ`; `FamilyCard` เพิ่มลิงก์ `คลังสื่อ`
   - `MediaImage` ยังใช้ `next/image` `fill`+`unoptimized` (parent positioned) ตาม ADR-0062; รูปในคลัง/picker ใช้ variant `thumbnail`/`preview` ผ่าน signed access cache เดิม
8. **Shared HTTP helper:** `sendJsonEnvelope` (`src/lib/api/send-json-envelope.ts`) รองรับ POST/PATCH/PUT/DELETE, ส่ง `Idempotency-Key` เฉพาะเมื่อ caller ระบุ, ผ่าน frozen envelope + fallback error; request utils ของ media ใช้ helper นี้
9. **Consent hold:** ใช้ field `Media.consentHold` เดิมเป็น guard; ยังไม่สร้าง route/UI สำหรับยื่นคำขอถอน consent/พักไฟล์ (เป็นงาน privacy flow แยก) — integration test จำลองการเปลี่ยน flag ใน DB เพื่อพิสูจน์ว่า access/edit/unhide ถูกบล็อก

## ไฟล์

- Domain: `src/domain/constants/media.ts` (`MEDIA_LIBRARY_POLICY`, audit actions), `src/domain/constants/idempotency.ts` (`mediaSourceUpdate/Hide/Unhide`), `src/domain/schemas/media.ts` (list query, update metadata, visibility impact)
- Server: `src/server/media/media-library.ts` (list/detail/update/hide/unhide/replay guard), `src/server/members/member-media-eligibility.ts` (reuse eligibility), `src/server/members/{member-images,members}.ts` (call-site updates)
- Routes: `src/app/api/families/[familyId]/media/route.ts`, `.../media/[mediaId]/route.ts`, `.../[mediaId]/hide/route.ts`, `.../[mediaId]/unhide/route.ts`
- Shared API: `src/lib/api/send-json-envelope.ts`
- Frontend media: `src/features/media/types.ts`, `constants/media-library-content.ts`, `utils/{build-media-library-query-string,media-metadata-form,read-conflict-latest-media,request-list-media-library,request-media-library-detail,request-update-media-metadata,request-hide-media,request-unhide-media}.ts` (+tests), `hooks/{use-media-library-explorer,use-media-library-detail,use-media-library-picker}.ts`, `components/{media-library-explorer,media-library-toolbar,media-library-grid,media-library-item-card,media-library-detail-panel,media-library-picker}.tsx`, `server/load-media-library-page-data.ts`
- Pages: `src/app/families/[familyId]/media/{page.tsx,loading.tsx}`
- Members/families integration: `src/features/members/components/member-image-manager.tsx`, `src/features/members/hooks/use-member-image-manager.ts`, `src/features/members/constants/member-image-content.ts`, `src/features/families/components/family-card.tsx`, `src/features/families/constants/family-content.ts`
- Test: `src/features/media/utils/{media-metadata-form.test.ts,build-media-library-query-string.test.ts}`, `src/server/media/media-library.integration.test.ts`

## หลักฐาน local (2026-12-25)

- `pnpm format:check`, `pnpm lint` (0 warnings/errors), `pnpm typecheck`, `pnpm build` → ผ่าน
- `pnpm test` → **166 passed / 43 skipped** (54 passed / 13 skipped files; +4 unit tests: media metadata form 3, library query string 1; integration file skipped unless `RUN_DB_TESTS=1`)
- `pnpm test:e2e` → **11 passed** (rerun หลังเปลี่ยน UI)
- `pnpm exec vitest run src/server/media/media-library.integration.test.ts` (dev DB, `RUN_DB_TESTS=1`) → **4 passed** (≈5.5 นาทีเพราะ latency ของ dev DB):
  - lists/search/paginate/visibility guards + cross-family member upload 404
  - metadata PATCH: viewer 403, invalid tag 422, valid edit revision 1→2 + audit, stale revision 409 `details.latest` ตรง, clear metadata, unknown field 422
  - reuse: set member A portrait + member B cardImage ด้วย media เดียวกัน → impact 2; hide by viewer 403; missing K2 key 400; hide owner → hidden revision 2; replay key เดิม → revision ยัง 2 + audit เดียว; access hidden 404; member projection placeholder `{mediaId:null,placeholder:true,reason:"hidden"}`; viewer hidden list ว่าง/detail 404; unhide viewer 404; unhide owner → visible revision 3 + access 200; consentHold → visible list ซ่อน, access 409 `CONSENT_HOLD`, patch 409, hide ได้, unhide 409, หลังปลด hold unhide สำเร็จ revision 5; clear portrait ออกจาก member → Media ยังอยู่และ impact เหลือ 1
  - replay guard: manager ดู hidden ได้, viewer 404; viewer replay 404; owner unhide replay บน consentHold 409
- Full-stack browser fixture (dev DB seeded ready media 2 รายการ + route mock แทน signed access URL เพราะ env ไม่มี R2; API อื่นเป็นของจริงทั้งหมด):
  - `/families/{familyA}/media` desktop 1280: 2 cards/2 thumbnails ผ่าน `MediaImage` mock, overflow 0, axe 0
  - detail: conflict จริงจากอีกแท็บ (PATCH revision 1→2) → UI แสดง banner, คงชื่อ `ภาพครอบครัวใหม่`, แสดงชื่อล่าสุด `ชื่อจากอีกแท็บ`, alert ข้อความกลาง; กดใช้ค่าล่าสุด → แก้ชื่อ/วันที่/เพิ่มแท็ก → PATCH 200 revision 3, notice สำเร็จ, impact 0
  - hide: confirm panel + impact line → POST 200 hidden revision 4 → visible tab เหลือ 1 การ์ด, hidden tab แสดง badge `ซ่อนอยู่`, ข้อความ no preview, ไม่มี `<img>` ใน hidden card; เปิด detail hidden → unhide confirm → POST 200 visible revision 5 → visible tab กลับมา 2 การ์ด
  - mobile 390: เปิด detail; overflow 0, axe 0; screenshot ตรวจด้วยตา
  - profile picker: เปิด `เลือกจากคลัง` → 2 items/2 images → เลือก `ภาพครอบครัวแก้ไข` → PUT 200 revision 2 `portraitMediaId` ตรง → notice `ใช้รูปจากคลังเรียบร้อยแล้ว`, mascot `success`, picker ปิด, header avatar แสดงรูป, impact คลังเป็น 1; manager overflow 0/axe 0; member list avatar + tree card image แสดงรูปผ่าน access mock; ไม่มี page error
  - หลังตรวจ: ลบ seeded media/return member refs เป็น null แล้ว seed ready media 2 รายการ (`ภาพครอบครัวตัวอย่าง`/`ภาพทะเล`, uploader = reviewer, purpose profile_portrait, upload context member) กลับเข้า dev DB โดยตั้งใจสำหรับให้ผู้ใช้ตรวจ UI — รูปจะแสดง placeholder เพราะ env ไม่มี R2; ลบออกได้หลังตรวจ
- หมายเหตุ: `next/image` `fill`+`unoptimized` ตรวจกับเอกสาร Next.js Image component แล้วว่าเหมาะสมกับ authenticated short-lived URL; ไม่มี `/_next/image` optimizer request

## ข้อจำกัด / Planned (Slice 2B+)

- **Duplicate detection/choice (MED-24/25):** ยังไม่มี `duplicateCandidates` ในผล complete/status และยังไม่มี route `.../duplicate-choice` (`use_existing`/`upload_new`); ยังไม่ตรวจไฟล์ซ้ำอัตโนมัติ
- **Consent hold workflow (MED-33):** guard ทำงานครบ (access/edit/unhide ถูกบล็อก) แต่ยังไม่มี flow/route/UI สำหรับยื่นคำขอถอน consent หรือพักไฟล์ และการอนุมัติ/ปลด hold
- **Reference cleanup / orphan retention (MED-35/36):** ยังไม่มี cleanup job/route หรือคืน bytes; คลังไม่มีปุ่มลบ source; การลบ/เปลี่ยนรูปโปรไฟล์ถอดเฉพาะ reference และคง Media row ไว้ (พิสูจน์ใน integration test)
- **Source audience ยังไม่ครบทุกโมดูล:** คลังรองรับเฉพาะ Family-wide member profile media; Media จาก Board/Memories/Capsule/group-limited หรือ Capsule ตามเวลายังไม่เข้า/ยังไม่ตรวจ audience (โมดูลเหล่านั้นยังไม่ implement)
- **Real R2/HEIC/CORS proof:** ยังไม่มี R2 credentials ใน environment นี้; browser fixture mock signed access URL เท่านั้น; real upload ยัง 503
- **Manual/device proof:** Firefox/Safari/device จริง/200% zoom/screen-reader/LCP/INP ยังไม่ได้ทดสอบ; automated axe ไม่ใช่ manual a11y review; CI ยังตรวจผ่าน `gh` ไม่ได้
- งานถัดไปหลังอนุมัติ: commit/push ตาม topic, Slice 2B duplicate-choice + cleanup/consent flow, real R2 proof, Member/Relationship UI, Life Book Memories (IT-015), Boards/Realtime
