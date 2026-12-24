# ADR-0062 — IT-011 Slice 1: Profile image management UI and real member image display

วันที่: 2026-12-25
สถานะ: accepted — implemented + committed+pushed 2026-12-25 (`e94568c`…`d4bb036`, 5 topic commits); ไม่เปลี่ยน schema/API contract ของ IT-008/IT-010; รูป signed URL และ blob preview ใช้ `next/image` (`fill` + `unoptimized`)
เกี่ยวข้อง: [ADR-0048](0048-media-foundation-r2-and-processing-assumptions.md), [ADR-0050](0050-it008-members-tree-life-book-assumptions.md), [ADR-0057](0057-real-app-shell-members-profile-life-book.md), [ADR-0059](0059-real-family-tree-ui-react-flow-and-root-setter.md), [media.md](../media.md), [requirements.md](../requirements.md)

## บริบท

- IT-008 มี backend สำหรับ `POST .../members/{memberId}/media-uploads` (member context upload), `POST .../media-uploads/{uploadId}/complete`, `PUT/DELETE .../members/{memberId}/images/{portrait|cardImage}` และ projection `portrait/cardImage/displayImage` อยู่แล้ว; IT-010 มี media pipeline/signed access URL (`POST .../media/{mediaId}/access`)
- หน้าจอจริงยังแสดงภาพประกอบ paper-cut/initial แทนรูปจริงทั้งหมด และยังไม่มี UI ให้เจ้าของ/ผู้ดูแล/ผู้ช่วยอัปโหลด เปลี่ยน หรือลบรูป
- ข้อกำหนด MED-18/19/20/21/24/25/26/39/40: รูปโปรไฟล์ต้องผ่านสิทธิ์แก้โปรไฟล์ (Owner/Custodian/Helper ไม่ใช่ FO โดยบทบาทอย่างเดียว), consent/AI declaration, ไม่ทับข้อมูลเดิมเมื่อ revision ชน, ไม่ลบไฟล์ในคลังเมื่อเอารูปออกจากโปรไฟล์, และ placeholder เมื่อไฟล์ไม่พร้อม/ถูกซ่อน/pending

## การตัดสินใจ

1. **Signed-URL image layer (`src/features/media`):**
   - `MediaImage` (client leaf) ขอ signed URL ผ่าน `POST /api/families/{familyId}/media/{mediaId}/access` ตาม variant (`thumbnail` สำหรับ avatar/tree/search, `preview` สำหรับ profile/detail/manager) แล้ว render ด้วย `next/image` (`fill` + `unoptimized`); ระหว่างโหลด/ถูกปฏิเสธ/โหลดรูปไม่ขึ้น จะแสดง fallback placeholder เดิมเสมอ
   - `media-access-cache.ts` dedupe คำขอพร้อมกันต่อ `(familyId, mediaId, variant)` และ cache เฉพาะช่วงก่อนหมดอายุ (เผื่อ 10 วินาที) — ไม่ cache failure และหมดอายุแล้วขอสิทธิ์ใหม่; ข้อจำกัด: signed URL ที่ได้แล้วใช้ได้จนหมดอายุ ≤60s ตามนโยบายเดิม
   - ใช้ `next/image` แบบ `unoptimized` + `fill` โดยตั้งใจ (ไม่ใช้ default optimizer) เพราะ signed URL เป็น private/short-lived และ pipeline แปลง variant ฝั่งเว็บแล้ว: default optimizer จะ proxy ผ่าน `/_next/image` แล้ว cache ภาพส่วนตัวไว้เกินอายุ signed URL, ต้องตั้ง `remotePatterns` ตาม host ของ R2 และเปลือง image optimization quota ของ Vercel Hobby; ส่วน blob preview ของไฟล์ที่เพิ่งเลือกก็ใช้ `next/image` (`unoptimized` + `fill`) เช่นกันและไม่ต้อง eslint-disable — ตรวจเอกสาร Next.js Image component (2026-12-04) แล้วว่า default optimizer ไม่ส่ง headers และ cache ภาพ จึงแนะนำ `unoptimized` สำหรับ authenticated `src`; `fill` ต้องมี parent positioned และใช้ `object-fit: cover`
2. **Member image views & display:**
   - `MemberCardSource` รับ `portrait/cardImage/displayImage` แบบ optional (รองรับ unit test fixtures เดิม); `buildMemberCardView`/`buildMemberProfileDetailView` สร้าง `displayImage` (`mediaId/source/isPlaceholder/reason`) + `portraitMediaId/cardImageMediaId/profileRevision`
   - `MemberAvatar` ใช้ `MediaImage variant="thumbnail"` fallback เป็นวงกลม initial เดิม; ใช้ใน `MemberProfileHeaderCard`, `MemberProfileCard` (รายชื่อ) — `MemberListGrid` ส่ง `familyId`
   - Tree: `TreeMemberView` รับ image projection optional; `buildTreeMemberCardDisplay` เพิ่ม `imageMediaId`; `TreeMemberPortrait` แสดง `<MediaImage>` เมื่อมี `familyId+mediaId` (fallback เป็น SVG paper-cut เดิม), ใช้กับ node/list/detail/search results/temporary outside-branch view; `loadTreeDirectory` project `portrait/cardImage/displayImage` ของ `outsideMembers` ด้วย `loadMediaStateMap` (อ่าน media states เพิ่มจาก DB ครั้งเดียว)
3. **Profile image manager (`MemberImageManager` + `useMemberImageManager`):**
   - แสดงเฉพาะผู้มีสิทธิ์แก้โปรไฟล์จริง: `loadMemberProfilePageData` ตรวจ `resolveProfileEditPermission` (Owner ถ้า `ownerUserId` ตรง, Custodian ถ้าไม่มี owner และ `custodianUserId` ตรง, Helper ที่ active) แล้วส่ง `canEditProfile`; server ยังเป็นผู้ตรวจสิทธิ์จริงทุกครั้ง
   - 2 ช่อง (`portrait`, `cardImage`): preview รูปปัจจุบัน/placeholder, สถานะมีรูป/ยังไม่มีรูป, ปุ่มอัปโหลด/เปลี่ยนรูป, ลบรูปแบบ two-step confirm, checkbox consent (บังคับก่อนอัปโหลด) และ AI-generated declaration
   - Client pre-check ชนิดไฟล์ (JPEG/PNG/WebP/HEIC/HEIF) และ ≤20MB; server ยังตรวจ bytes/ชนิดจริง/ประมวลผลผ่าน pipeline เดิม
   - Flow: `POST member media-uploads` (`Idempotency-Key`, purpose ตาม slot, declared byte/MIME, consent, aiGenerated) → `PUT` ไฟล์ไป signed upload URL → `POST media-uploads/{uploadId}/complete` (`Idempotency-Key`) → `PUT members/{memberId}/images/{kind}` (`{mediaId, expectedProfileRevision}`, `Idempotency-Key`); ถ้า PUT ล้มเหลวเรียก cancel upload แบบ best-effort; แสดง local object-URL preview ทันทีหลังเลือกไฟล์
   - ลบรูป: `DELETE members/{memberId}/images/{kind}` (`{expectedProfileRevision}`, `Idempotency-Key`) — server ลบเฉพาะ reference (ไม่ลบ Media ตาม ADR-0050)
   - Revision: เก็บ revision ล่าสุดใน state/ref หลัง mutation สำเร็จ; error แสดงข้อความ server + ปุ่มโหลดข้อมูลล่าสุด (`router.refresh`); sync props เมื่อ revision/media props เปลี่ยน
   - Mascot ใช้ state machine กลาง: `idle` → `uploading` → `saving` → `success`/`error`; `AtteeMascot` เพิ่ม `key={effectiveState}` เพื่อ remount animation ต่อ state และหลีกเลี่ยง WAAPI KeyframeEffect error เมื่อ state เปลี่ยนเร็ว (พบจาก browser test)
4. **ไม่แตะ backend schema/route:** ใช้ route/service เดิมทั้งหมด; ไม่มี migration; media library/reuse/hide-unhide/consent hold/reference cleanup เป็น Slice 2

## ไฟล์

- Media: `src/features/media/{types.ts,constants/media-ui.ts,utils/request-media-access-url.ts,utils/media-access-cache.ts (+test),hooks/use-media-access-url.ts,components/media-image.tsx}`
- Members: `src/features/members/{types.ts,constants/member-image-content.ts,utils/validate-member-image-file.ts (+test),utils/request-member-image-upload.ts,utils/put-media-upload-file.ts,utils/request-complete-media-upload.ts,utils/cancel-media-upload.ts,utils/request-set-member-image.ts,utils/request-clear-member-image.ts,utils/build-member-card-view.ts,utils/build-member-profile-detail-view.ts (+ member-image-view.test.ts),hooks/use-member-image-manager.ts,components/member-image-manager.tsx,components/member-avatar.tsx,components/member-profile-header-card.tsx,components/member-profile-overview.tsx,components/member-profile-card.tsx,components/member-list-grid.tsx,server/load-member-profile-page-data.ts}`
- Route: `src/app/families/[familyId]/members/[memberId]/page.tsx`
- Tree: `src/features/tree/{types.ts,server/load-tree-page-data.ts,utils/build-tree-member-card-view.ts,utils/build-tree-flow-model.ts,components/tree-member-portrait.tsx,tree-member-node.tsx,tree-member-detail.tsx,tree-member-list.tsx,tree-search-results.tsx,tree-temporary-member-view.tsx,tree-workspace.tsx}`
- CSS: `.our-portrait__image` ใน `src/app/globals.css`

## หลักฐาน local (2026-12-25)

- `pnpm format:check`, `pnpm lint` (0 warnings/errors), `pnpm typecheck`, `pnpm build` → ผ่าน
- `pnpm test` → **162 passed / 39 skipped** (52 passed / 12 skipped files; +7 tests: validate file 2, member image view 3, media access cache 2)
- `pnpm test:e2e` → **11 passed** (final rerun หลังการแก้ key/IT-011)
- Full-stack browser fixture (dev DB, temporary seeded ready media + mocked upload/access routes เพราะ env ไม่มี R2 credentials):
  - Profile (desktop 1280): manager แสดงเมื่อ reviewer เป็น custodian; seeded `portraitMediaId` แสดงภาพผ่าน `next/image` (unoptimized) ใน header/manager ผ่าน signed access mock (`thumbnail` + `preview`); overflow 0, axe 0
  - ตรวจหลังเปลี่ยนเป็น `next/image` (`fill` + `unoptimized`): `<img>` ที่ render ใช้ signed URL โดยตรง (ไม่ใช่ `/_next/image`), ไม่มี request ไป optimizer เลย (`optimizerRequests=0`) ทั้ง profile/list/tree, blob preview ของไฟล์ที่เลือกแสดงผ่าน `next/image` ได้, mascot `success`, ไม่มี page error; rerun หลังแก้แล้ว axe 0/overflow 0
  - Invalid file (`application/pdf`) ถูก reject ฝั่ง client พร้อมข้อความไทยและปุ่มโหลดข้อมูลล่าสุด; ไม่มี initiate request
  - Upload flow (mock): initiate body `{purpose:"profile_card_image",declaredByteSize,declaredMimeType:"image/png",consentAttestation:true,aiGenerated:false}` + `Idempotency-Key`; PUT ไป signed URL; complete + `Idempotency-Key`; set image body `{mediaId, expectedProfileRevision:2}`; notice `บันทึกรูปเรียบร้อยแล้ว`, blob preview แสดง, mascot `success`, ไม่มี alert
  - Delete flow: two-step confirm → DELETE body `{expectedProfileRevision:3}` → notice `ลบรูปออกจากโปรไฟล์แล้ว`, blob preview หายไป
  - Mobile 390: overflow 0, axe 0; Member list + Tree card แสดงรูปจริงของ seeded media ผ่าน signed access mock (tree card img alt `สมปอง ใจดี`, overflow 0, axe 0)
  - หลังแก้ `key={effectiveState}` ไม่มี page error จาก WAAPI; fixture seeded media ถูกลบและ reset profileRevision=1 หลังตรวจ; คง custodian link ของ reviewer ไว้ให้ทดลอง UI
  - หมายเหตุ: environment นี้ไม่มี R2 credentials จริง จึงไม่สามารถอัปโหลด/ออก signed URL จริงผ่าน R2 ได้; browser test ใช้ route mock และ backend flow เดิมมี IT-010 integration tests รองรับ

## ข้อจำกัด / Planned

- ยังไม่ทดสอบอัปโหลดไฟล์จริงกับ R2/CORS/HEIC จริงผ่าน browser (ต้องมี R2 credential/free-tier proof; ถ้าไม่มี R2 server ตอบ 503 และ UI แสดง error + ปุ่มโหลดข้อมูลล่าสุด)
- ยังไม่มี Media library/reuse/duplicate choice/source metadata edit/hide-unhide/consent hold/reference cleanup (IT-011 Slice 2)
- ยังไม่มี drag/drop, camera capture, crop/rotate; การแทนที่รูปไม่ลบ Media เก่าทันที (reference ถูกถอด; cleanup job ตาม retention)
- ยังไม่ทดสอบ Firefox/Safari/device จริง/200% zoom/screen-reader/LCP; automated axe ไม่ใช่ manual a11y review; CI ไม่ได้ตรวจผ่าน gh (ไม่ได้ login)
