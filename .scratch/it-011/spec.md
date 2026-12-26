# IT-011 — Media reuse / library / profile images

Type: implementation task
Phase: Phase 3 / P2
Status: **Partial — Slice 1, 2A, 2B, 2C-3a (Memories duplicate) implemented; consent hold/cleanup/Board/Capsule ยังไม่ทำ**
Updated: 2026-12-27
Dependencies: IT-008 (Member profile images & lifecycle), IT-010 (Media pipeline/access URL), IT-012 (quota/storage hooks), IT-009 3B (profile/list/tree UI), IT-015 (memory draft media), ADR-0062–0065

> สถานะงาน/ลำดับปัจจุบันดู [docs/STATUS.md](../../docs/STATUS.md) · [docs/PROGRESS.md](../../docs/PROGRESS.md) · [docs/work-plan.md](../../docs/work-plan.md); ไฟล์นี้เก็บรายละเอียด implementation/หลักฐานของ IT-011.

## Slice 1 — Real member images + profile image manager (committed `e94568c`…`b3db57b`, ADR-0062)

- `MediaImage` (`next/image` `fill`+`unoptimized`) + `useMediaAccessUrl`/`loadMediaAccessUrl` signed URL cache/dedupe + recheck after expiry; `MemberAvatar`, `TreeMemberPortrait` (profile/list/tree/detail/search/temp view) fallback to placeholder/paper-cut.
- `MemberImageManager`/`useMemberImageManager` (`resolveProfileEditPermission` gate): upload/replace/remove `portrait`/`cardImage`, consent + AI checkboxes, client validation (JPEG/PNG/WebP/HEIC/HEIF ≤20MB), initiate → signed PUT → complete → set image with Idempotency-Key + `expectedProfileRevision`, two-step delete, blob preview, revision sync/refresh, mascot states.
- Evidence: unit 162/39 skipped, e2e 11 passed, format/lint/typecheck/build; browser fixture (mocked signed access) profile/list/tree images, upload/delete, axe 0/overflow 0/no page errors.

## Slice 2A — Family media library, reuse, metadata, hide/unhide (committed `3ba2a12`…`981a5e8`, ADR-0063)

- API: `GET /api/families/{familyId}/media` (ready/visible/no-consentHold Family-wide member profile media currently), `GET/PATCH .../media/{mediaId}`, `POST .../media/{mediaId}/hide|unhide`. Hidden list manager-only (uploader/Family Owner); signed cursor + search name/photoDate; no signed URL/object key in responses; optional metadata `name`/`photoDate`/`tagMemberIds`; `expectedMediaRevision` conflict + `details.latest`; hide/unhide K2 + confirmImpact + expected revision; consentHold blocks edit/unhide; hidden access 404; replay guard re-checks manager; no direct source delete.
- Profile reuse: `assertProfileMediaEligible` accepts ready Family-wide profile media across members/slots; `setMemberImage` still checks target profile permission + profile revision.
- UI: `/families/[familyId]/media` page/explorer/detail panel (search, visible/hidden tabs, load more, hidden no-preview cards, metadata form + conflict banner + input preserved, hide/unhide confirm impact count, consentHold disabled state), `MediaLibraryPicker` in profile manager, FamilyCard `คลังสื่อ` link.
- Evidence: unit 166/43 skipped (+4), integration `media-library.integration.test.ts` 4 passed, e2e 11 passed; browser fixture library desktop/mobile axe 0/overflow 0, real 409 conflict banner/input preserved/latest, save/hide/unhide revisions, picker reuse revision 2 + member/list/tree images, no page errors.

## Slice 2B — Exact duplicate detection/choice + real R2 proof (committed `4756e01`…`87d7058`, ADR-0064/0065)

- Migration `20261225030000_it011_media_input_sha256`: `Media.inputSha256 VARCHAR(64) NULL` + index `[familyId, inputSha256]` (dev DB apply แล้ว; production/proof ยังไม่ deploy).
- Duplicate detection on complete (member profile uploads only): compute SHA-256 of uploaded temp object; ready/visible/no-hold Family-wide profile media with same hash (limit 5) → revert upload `processing`→`uploading`, keep temp/reservation, return 200 `{status:"duplicate_choice_required", duplicateCandidates:[...]}` with no Media/Variant; non-duplicate stores hash and creates ready media.
- `POST /api/families/{familyId}/media-uploads/{uploadId}/duplicate-choice` (K2 required): `{choice:"use_existing", existingMediaId}` (revalidate hash/rights/visibility, delete temp, cancel upload + release reservation, audit, return existing mediaId without copy) or `{choice:"upload_new"}` (complete with duplicate check skipped, new hashed Media + audit). Replay guards recheck waiting state/rights/visibility.
- UI: `useMemberImageManager` duplicate phase/pendingDuplicate + `chooseDuplicateExisting`/`chooseDuplicateUploadNew`/`cancelDuplicate`; panel `พบรูปนี้ในคลังแล้ว` with candidate thumbnail/name/date + `ใช้รูปเดิม`/`อัปโหลดเป็นรูปใหม่`/`ยกเลิก`; blob preview/mascot states.
- Real R2 proof (ADR-0065): fixed SigV4 header format bug; real server-side upload/complete/duplicate/use_existing/cancel/profile attach + signed preview GET 200 worked; browser real CORS upload/duplicate flow/library images passed; keep fixture media `35d97fab-8765-46e0-b134-c0570be4334a` (`ภาพครอบครัวตัวอย่างบน R2`) portrait สมปอง revision 2.
- Evidence: unit 166/46 skipped, duplicate integration 3 passed, media library integration 4 passed, e2e 11 passed; browser real flow + axe 0.

## Slice 2C-3a — Memory draft duplicate uploads (2026-12-27, ADR-0104)

- `media-duplicate-policy.ts` (+4 unit tests): exact-byte image duplicate policy สำหรับ member profile และ memory draft (`memory_cover`/`memory_scene_image`): Family library profile media ใช้ได้กับ Memory targets; same-memory draft purpose ตรงตาม role; memory อื่น/hidden/consentHold/failed/video/unsupported ไม่ถูกเสนอ
- `media-uploads.ts`: generalized candidate lookup/choice/replay guards; `assertMediaUploadCompleteReplayAccess` รับ `authorizeContext`; complete route ส่ง combined authorizer; `upload_new` complete ต่อ + audit; no route/schema/migration/dependency ใหม่
- UI: `MemorySceneManager` duplicate panel (candidate thumbnail/ชื่อ/วันที่ + ใช้ไฟล์เดิม/อัปโหลดเป็นไฟล์ใหม่/ยกเลิก), `MediaUploadAuthorizationData.purpose` → `MediaPurpose`; state-continuity fix removing `key={draft-scenes-...}` + adopt newer server snapshot only when idle (กัน `router.refresh()` remount ทำ upload/duplicate state หาย)
- Evidence: unit **252 passed / 47 skipped** (+4), integration `media-duplicate.integration.test.ts` **4/4 passed** (เพิ่ม memory case), targeted browser smokes ผ่าน (real R2 use_existing/cancel, mocked upload_new UI, mobile 390 overflow 0, no page errors; Memories closure list/detail/player axe/overflow, picker/reorder/delete/mobile), format/lint/typecheck/build ผ่าน
- **ยังไม่ทำ:** Board/Capsule duplicate/audience; persistent real-R2 `upload_new` browser smoke (server covered by in-memory integration; browser mocked)

## Remaining — Slice 2C+ (ยังไม่ทำ; ต้องปิดก่อน Boards ตาม work-plan สำหรับส่วนที่เกี่ยวกับ Memories)

1. **Consent-hold workflow:** request/withdrawal/approval/release flow + UI (current guards only honor `consentHold` boolean; no route/UI to set/clear); ต้องมี decision brief (OPEN-01) ก่อน implement
2. **Reference cleanup/orphan retention + storage bytes:** internal cleanup job ตรวจ refs ทุก owner/status (draft/published/archive/unpublish/hide/consentHold/Capsule/export), lock/claim, idempotent delete, reduce bytes เมื่อลบจริง, reconcile reservation/storage pool, temp/failed 24h; ต้องประสาน Ops20/IT-019 (OPEN-02)
3. **Duplicate/audience ต่อ Board/Capsule:** Memories memory draft image uploads ทำแล้ว (Slice 2C-3a); ยังเหลือ Board/Capsule uploads เมื่อมี context/audience rules; perceptual similarity ไม่อยู่ใน scope
4. **Proof ที่ยังเปิด:** HEIC/iPhone/Android/device proof, production/proof migration deploy (`inputSha256`), manual a11y/Firefox/Safari/200% zoom/LCP, CI via `gh`

## Limitations

- Duplicate matching exact byte SHA-256 only; recompressed/edited images not detected; old rows with null hash never match
- Pending duplicate uploads hold temp/reservation until choice/cancel or 24h cleanup; no pending-upload management UI
- Browser upload real R2/CORS proof done for profile flow; HEIC/device and full upload suite ยังไม่รัน
- Audit events append-only; integration fixtures leave historical audit/idempotency rows (no fixture text)
