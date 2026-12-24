# IT-011 — Media reuse / library / profile images

Type: implementation task
Phase: Phase 3 / P2
Owner: OpenCode
Updated: 2026-12-25
Dependencies: IT-008 (Member profile images & lifecycle), IT-010 (Media pipeline/access URL), IT-012 (quota/storage hooks), IT-009 3B (profile/list/tree UI), ADR-0062, ADR-0063

## Slice 1 scope — committed+pushed 2026-12-25 (`e94568c`…`b3db57b`)

- Real member images via signed URLs: `MediaImage` (`next/image` `fill`+`unoptimized`) + `useMediaAccessUrl` + `loadMediaAccessUrl` dedupe/cache (recheck after expiry); `MemberAvatar`, tree portrait/list/detail/search/temp view. Placeholder fallback on missing/hidden/not-ready/error.
- Profile image manager for authorized profile editors only (`resolveProfileEditPermission` in `loadMemberProfilePageData`): upload/replace/remove `portrait` and `cardImage`, consent + AI checkboxes, client file pre-check, initiate → signed PUT → complete → set image with Idempotency-Key + expectedProfileRevision, two-step delete, revision sync/refresh error, mascot state machine states.
- `AtteeMascot` `key={effectiveState}` prevents WAAPI error on rapid state transitions.
- Evidence: unit 162 passed/39 skipped, e2e 11 passed, format/lint/typecheck/build passed; browser fixture with mocked signed access verified profile/list/tree images, upload/delete flows, axe 0/overflow 0/no page errors, `optimizerRequests=0`.

## Slice 2A scope — implemented in working tree, awaiting review/approval (ADR-0063)

- **Family media library API:** `GET /api/families/{familyId}/media` (search name/photoDate, `status=visible|hidden`, signed cursor, limit ≤50 default 12) + `GET .../media/{mediaId}` (detail + impact count). Currently only ready/visible/consent-clear Family-wide member profile images are eligible; hidden list is manager-only (uploader or Family Owner). No signed URLs/object keys in responses; `Cache-Control: no-store`.
- **Source metadata PATCH:** `PATCH .../media/{mediaId}` optional `name`/`photoDate`/`tagMemberIds` + `expectedMediaRevision`; uploader or Family Owner only; tags must be active members of the same Family; `null` clears; conflict 409 with `details.latest`; consent hold blocks edits; audit `media_source_metadata_update`.
- **Hide/unhide:** `POST .../media/{mediaId}/hide` and `/unhide` with K2 required `Idempotency-Key`, `{ confirmImpact: true, expectedMediaRevision }`; uploader/Family Owner only; hide sets `visibility=hidden`/`hiddenAt` and bumps revision without deleting refs/files/bytes; unhide blocked 409 `CONSENT_HOLD` while hold exists, bumps revision; audit actions; signed access already returns 404 hidden/409 consent hold; member projections show placeholder; replay guard re-checks manager rights.
- **Profile reuse:** `assertProfileMediaEligible` accepts ready Family-wide member profile media across members and across `portrait`/`cardImage` slots; `setMemberImage` still requires target profile edit permission + expectedProfileRevision and attaches reference to existing Media (no file copy).
- **UI:** `/families/[familyId]/media` real page (server initial + client explorer) with search, visible/hidden tabs, pagination, hidden cards without preview, detail panel with metadata form + conflict banner preserving input + latest snapshot + adopt-latest, hide/unhide confirm with impact count; profile `MemberImageManager` adds `เลือกจากคลัง` picker (visible-only list/search/load more, reuse via set-image API) and `จัดการคลังสื่อ` link; `FamilyCard` adds `คลังสื่อ` link. `MediaImage` remains `next/image` `fill`+`unoptimized`.
- **Shared helper:** `sendJsonEnvelope` supports POST/PATCH/PUT/DELETE with optional `Idempotency-Key`.
- **No migration/schema change:** reuses existing Media `visibility/hiddenAt/consentHold/revision/sourceMetadata` + MediaUpload context.

## Slice 2A evidence (local 2026-12-25)

- `pnpm format:check`, `pnpm lint` (0 warnings/errors), `pnpm typecheck`, `pnpm build` → passed.
- `pnpm test` → **166 passed / 43 skipped** (54 passed / 13 skipped files; +4 unit tests: metadata form helpers 3, library query string 1; integration file skipped in unit run).
- `pnpm test:e2e` → **11 passed**.
- Integration (dev DB, `RUN_DB_TESTS=1`): `src/server/media/media-library.integration.test.ts` → **4 passed** (~5.5 min due to dev DB latency). Covers list/search/pagination/visibility guards + cross-family rejection; metadata edit permissions/validation/audit/conflict latest/clear/unknown field; hide/unhide with K2 required + idempotent replay (single audit/revision bump) + access revocation 404/200 + member placeholder + consent-hold blocks access/edit/unhide while hide allowed + profile refs impact/clear retains Media; replay guard manager/non-manager/consent.
- Full-stack browser fixture (dev DB seeded ready media + mocked signed access URL only because env lacks R2; all other APIs real): library desktop 2 cards/2 thumbnails, overflow 0/axe 0; real conflict (PATCH in another tab) shows banner + preserves input + shows latest + adopt-latest; save metadata revision 3; hide confirm → hidden revision 4 → visible tab 1 card → hidden tab badge/no-preview/no `<img>` → unhide revision 5 → visible tab 2 cards; mobile 390 detail overflow 0/axe 0; profile picker loads 2 items/2 images → select → PUT 200 revision 2 `portraitMediaId`, notice/mascot success, picker closes, header avatar + manager preview show image, impact 1; member list + tree image render; no page errors; หลังตรวจได้ seed ready media 2 รายการ (`ภาพครอบครัวตัวอย่าง`/`ภาพทะเล`, uploader = reviewer) กลับเข้า dev DB ให้ผู้ใช้ตรวจ UI โดยตั้งใจ (placeholder เพราะ env ไม่มี R2; ลบได้หลังตรวจ) และเคลียร์ rate limits แล้ว
- Real R2 upload/CORS/HEIC proof still blocked by missing R2 credentials; browser mock only covers signed access URL.

## Remaining (Slice 2B+)

- Duplicate detection on upload + `duplicateCandidates` + `.../duplicate-choice` (`use_existing`/`upload_new`) (MED-24/25).
- Consent hold request/withdrawal workflow, approval, and UI (current slice only honors `consentHold` flag in access/edit/unhide).
- Reference cleanup/orphan retention job + storage bytes return (MED-35/36); library has no direct source delete.
- Source audience coverage for Board/Memories/Capsule/group-limited media once those modules exist (currently only Family-wide member profile media are library-eligible).
- Real R2/HEIC/CORS proof, drag/drop/camera/crop, device/Firefox/Safari/200% zoom/screen-reader/LCP proof, manual a11y review, CI via `gh`.

## Limitations

- Audit events are append-only; integration fixtures leave historical audit rows with UUID references (no fixture text).
- Profile image replacement/removal removes the reference only; Media stays for Slice 2B cleanup.
- Browser verification used route mocks for signed access URLs (R2 not configured) and fixed screenshots; automated axe is not a manual accessibility audit.
