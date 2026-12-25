# IT-011 — Media reuse / library / profile images

Type: implementation task
Phase: Phase 3 / P2
Owner: OpenCode
Updated: 2026-12-25
Dependencies: IT-008 (Member profile images & lifecycle), IT-010 (Media pipeline/access URL), IT-012 (quota/storage hooks), IT-009 3B (profile/list/tree UI), ADR-0062, ADR-0063, ADR-0064

## Slice 1 — committed+pushed 2026-12-25 (`e94568c`…`b3db57b`)

- Real member images via signed URLs: `MediaImage` (`next/image` `fill`+`unoptimized`) + `useMediaAccessUrl` + `loadMediaAccessUrl` dedupe/cache (recheck after expiry); `MemberAvatar`, tree portrait/list/detail/search/temp view with placeholder fallback.
- Profile image manager for authorized profile editors (`resolveProfileEditPermission`): upload/replace/remove `portrait` and `cardImage`, consent + AI checkboxes, client file validation, initiate → signed PUT → complete → set image with Idempotency-Key + expectedProfileRevision, two-step delete, revision sync/refresh, mascot states; `AtteeMascot` `key={effectiveState}` prevents WAAPI error on rapid transitions.
- Evidence: unit 162/39 skipped, e2e 11 passed, format/lint/typecheck/build passed; browser fixture with mocked signed access verified images/profile/list/tree, upload/delete, axe 0/overflow 0/no page errors, `optimizerRequests=0`.

## Slice 2A — committed+pushed 2026-12-25 (`3ba2a12`…`981a5e8`, ADR-0063)

- Family media library API (`GET /api/families/{familyId}/media`, `GET/PATCH .../media/{mediaId}`, `POST .../media/{mediaId}/hide|unhide`): library currently only ready/visible/no-consentHold Family-wide member profile media; hidden list manager-only (uploader/Family Owner); signed cursor + search name/photoDate; no signed URL/object key in responses; metadata PATCH optional `name`/`photoDate`/`tagMemberIds` with strict schema, same-Family active member tags, `expectedMediaRevision` conflict `details.latest`, consentHold blocks edit, audit; hide/unhide K2 required + `confirmImpact` + expected revision, hide allowed under consentHold but unhide 409 `CONSENT_HOLD`, hidden access 404, replay guard re-checks manager; no direct source delete.
- Profile reuse: `assertProfileMediaEligible` accepts ready Family-wide member profile media across members and across portrait/cardImage slots; `setMemberImage` still checks target profile permission + expectedProfileRevision.
- UI: `/families/[familyId]/media` page/explorer/detail panel (search, visible/hidden tabs, load more, hidden no-preview cards, metadata form + conflict latest banner preserving input, hide/unhide confirm with impact count, consentHold disabled state); `MemberImageManager` visible-only `MediaLibraryPicker` (`เลือกจากคลัง`) + `จัดการคลังสื่อ` link; `FamilyCard` `คลังสื่อ` link; shared `sendJsonEnvelope`.
- Evidence: unit 166 passed/43 skipped (+4), integration `media-library.integration.test.ts` 4 passed, e2e 11 passed, format/lint/typecheck/build passed; browser fixture (mock signed access only) verified library desktop/mobile axe 0/overflow 0, real 409 conflict banner + input preserved + latest, save/hide/unhide revisions, picker reuse revision 2 + member/list/tree images, no page errors.

## Slice 2B scope — implemented in working tree, awaiting review/approval (ADR-0064)

- **Migration `20261225030000_it011_media_input_sha256`:** `Media.inputSha256 VARCHAR(64) NULL` + index `[familyId, inputSha256]`; stores only SHA-256 hex of uploaded input bytes computed server-side from temp object; old rows null; applied to dev DB.
- **Duplicate detection on complete (member profile uploads only):** after temp fetch/size validation compute hash; if ready visible non-hold Family-wide member profile media with same hash exists (limit 5) → revert upload `processing`→`uploading`, keep temp/reservation, return HTTP 200 `{status:"duplicate_choice_required", uploadId, purpose, duplicateCandidates:[{mediaId,purpose,width,height,sourceMetadata:{name,photoDate}}]}` with no Media/Variant created; non-duplicate/other contexts keep existing 201 ready flow and store `inputSha256`. Replay guard re-checks upload still waiting and every candidate still visible/eligible.
- **`POST /api/families/{familyId}/media-uploads/{uploadId}/duplicate-choice` (K2 required `Idempotency-Key`):** `{choice:"use_existing", existingMediaId}` or `{choice:"upload_new"}`.
  - use_existing re-computes hash, validates candidate same Family/hash/visible/ready/no hold/profile member context (else 409 generic `STATE_CONFLICT`), deletes temp, cancels upload + releases reservation + audit `media_upload_duplicate_use_existing`; returns existing mediaId without creating any Media/Variant/Reference; profile binding continues via existing `PUT member images/{kind}` (rights + expectedProfileRevision checked there).
  - upload_new calls complete with duplicate check skipped, creates new Media with `inputSha256` + audit `media_upload_complete` + `media_upload_duplicate_upload_new`; returns ready result.
  - Replay guard re-checks owner + current member profile context permission; use_existing replay checks stored media still visible/eligible (404 otherwise); upload_new replay checks ready/visible media.
- **UI:** `useMemberImageManager` phase `"duplicate"` + `pendingDuplicate` + `chooseDuplicateExisting` / `chooseDuplicateUploadNew` / `cancelDuplicate`; slot panel `พบรูปนี้ในคลังแล้ว` with candidate thumbnail/name/date + `ใช้รูปเดิม` / `อัปโหลดเป็นรูปใหม่` / `ยกเลิก`; blob preview stays while pending, clears on use_existing/cancel, remains on upload_new; mascot idle→success; existing consent/file validation/server validation unchanged. Request util `request-media-upload-duplicate-choice.ts`; `requestCompleteMediaUpload` now returns union type.

## Slice 2B evidence (local 2026-12-25)

- `pnpm format:check`, `pnpm lint` (0 warnings/errors), `pnpm typecheck`, `pnpm build` → passed.
- `pnpm test` → **166 passed / 46 skipped** (54 passed / 14 skipped files; 3 new duplicate integration tests skipped in unit run).
- `pnpm exec vitest run src/server/media/media-duplicate.integration.test.ts` (dev DB, `RUN_DB_TESTS=1`) → **3 passed** (~4.9 นาที): exact duplicate detect/replay/hidden exclusion/hash stored; use_existing wrong/missing key/hidden between notice+choice 409 generic/success cancel+temp deleted+reservation release+audit+idempotent replay+hidden replay 404+profile bind; upload_new creates new hashed Media+audit.
- `pnpm exec vitest run src/server/media/media-library.integration.test.ts` → **4 passed** (rerun หลังปรับ test images ให้คนละ seed และตรวจ complete flow ใหม่).
- `pnpm test:e2e` → **11 passed**.
- Full-stack browser fixture (real set-image API; upload initiate/PUT/complete/duplicate-choice/delete mocks because env lacks R2; signed access mock): duplicate prompt desktop shows candidate name/date/thumbnail/buttons + blob preview + mascot idle; use_existing sends body `{choice:"use_existing",existingMediaId}`+key then PUT member image revision 1→2 cardImage=MEDIA_A, notice/mascot success/preview cleared; upload_new sends `{choice:"upload_new"}`+key then PUT revision 2→3 portrait=MEDIA_B, notice success/blob preview remains; cancel sends DELETE once, no duplicate-choice call, panel closes, slot preview clears; mobile prompt overflow 0/axe 0; desktop final overflow 0/axe 0; no page errors; fixture refs reset to null/revision 1 after check, seeded review media kept.

## Real R2 proof (2026-12-25, ADR-0065)

- พบ/แก้ bug header-auth SigV4 ใน `src/server/media/r2-sigv4.ts` (Authorization ต้องเป็น `AWS4-HMAC-SHA256 Credential=..., SignedHeaders=..., Signature=...`; เดิมมี comma หลัง scheme → R2 400); unit r2-sigv4/r2-object-storage 7 passed
- Server-side real R2 flow (dev DB, `.env` credentials ไม่ echo): complete 201 ready (640×800 JPEG; primary 18,236 B, thumbnail 6,458 B, preview 18,236 B), duplicate complete 200 `duplicate_choice_required` → use_existing 200 same mediaId/cancelled/temp removed, attach portrait revision 2, signed preview GET 200 18,236 B
- Browser real signed GET: profile header (thumbnail 256×320), member list, tree card แสดงรูปจริงจาก R2; no page error
- Fixture: คง media จริง 1 รายการ `35d97fab-8765-46e0-b134-c0570be4334a` (`ภาพครอบครัวตัวอย่างบน R2`) ผูก portrait สมปอง revision 2; fake/test media+uploads+R2 objects ลบแล้ว; pool used 42,930 reserved 0 pending 0
- **CORS ยังเปิด:** browser direct upload PUT ยัง `net::ERR_FAILED`; ต้องตั้ง bucket CORS (origin `http://localhost:3000`, methods PUT/GET/HEAD, allowed header `content-type`) แล้วทดสอบ browser upload ซ้ำ + HEIC/device

## Browser real CORS proof (2026-12-25, ADR-0065)

- CORS bucket ตั้งแล้ว: browser PUT ไป signed R2 URL 200 (ไม่ใช่ mock); flow cardImage upload → complete 201 → set image revision 3
- duplicate prompt จริง: candidate thumbnail R2 256×320 + blob preview + mascot idle → use_existing revision 4 (notice สำเร็จ/blob 0/mascot success) → duplicate upload_new revision 5 (media ใหม่/blob 1/mascot success) → duplicate cancel → DELETE upload 204, panel ปิด/preview 0; ไม่มี request failure/console/page error
- library 3 cards/3 images loaded จาก R2, overflow 0; cleanup test media/uploads/R2 objects → final fixture real media 1 รายการ `35d97fab-8765-46e0-b134-c0570be4334a` (`ภาพครอบครัวตัวอย่างบน R2`) portrait สมปอง revision 2, pool used 42,930/reserved 0/pending 0

## Remaining (Slice 2C+)

- Consent hold request/withdrawal workflow, approval, UI (current guards honor `consentHold` flag only).
- Reference cleanup/orphan retention job + storage bytes return (MED-35/36); library has no direct source delete.
- Duplicate detection for Board/Memories/Capsule uploads once those modules/audience rules exist; perceptual similarity explicitly out of scope.
- Real R2 server-side + browser CORS direct upload/duplicate/use_existing/upload_new/cancel/library images ผ่านแล้ว (ADR-0065); ยังเหลือ HEIC/iPhone/device proof และ production/proof migration deploy for `inputSha256`.
- Device/Firefox/Safari/200% zoom/screen-reader/LCP proof; manual a11y review; CI via `gh`.

## Limitations

- Duplicate matching is exact byte SHA-256 only; recompressed/edited images are not detected and old rows with null hash never match.
- Pending duplicate uploads hold temp/reservation until choice/cancel or 24h cleanup; no pending-upload management UI yet.
- Browser upload verification used route mocks before R2/CORS existed; หลังตั้ง R2+CORS แล้ว browser direct upload/duplicate choices/cancel/real R2 images ผ่านจริง (ADR-0065); HEIC/device ยังไม่ได้ทดสอบ; automated axe is not a manual accessibility audit.
- Audit events are append-only; integration fixtures leave historical audit rows with UUID references (no fixture text).
