# IT-011 — Media reuse / library / profile images (Slice 1 committed + pushed)

Type: implementation task
Phase: Phase 3 / P2
Owner: OpenCode
Updated: 2026-12-25
Dependencies: IT-008 (Member profile images & lifecycle), IT-010 (Media pipeline/access URL), IT-012 (quota/storage hooks), IT-009 3B (profile/list/tree UI), ADR-0062

## Slice 1 scope (implemented + committed+pushed 2026-12-25: `e94568c`…`d4bb036`)

- Real member images via signed URLs: `MediaImage`, `useMediaAccessUrl`, `loadMediaAccessUrl` dedupe/cache (recheck after expiry), `MemberAvatar`, tree portrait/list/detail/search/temp view. Placeholder fallback on missing/hidden/not-ready/error.
- Profile image manager for authorized profile editors only (`resolveProfileEditPermission` in `loadMemberProfilePageData`): upload/replace/remove `portrait` and `cardImage`, consent + AI checkboxes, client file pre-check, initiate → signed PUT → complete → set image with Idempotency-Key + expectedProfileRevision, two-step delete, revision sync/refresh error, mascot state machine states.
- Backend reused unchanged; no schema/migration/route changes.

## Evidence (local 2026-12-25)

- `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm build` → passed.
- `pnpm test` → **162 passed / 39 skipped** (52 passed / 12 skipped files; +7 tests: file validation 2, member image view 3, access cache 2).
- `pnpm test:e2e` → **11 passed**.
- `next/image` (`fill` + `unoptimized`) direct-fetch check: rendered signed URL directly, `optimizerRequests=0` on profile/list/tree, blob preview via `next/image`, no page errors; axe 0/overflow 0.
- Full-stack browser fixture: manager visible for custodian; seeded image rendered via signed-access mock in profile/list/tree; invalid file rejected; mocked upload flow validated bodies/keys/revision/preview/success mascot; delete flow cleared preview/notice; desktop/mobile axe 0/overflow 0; no page error after Attee `key={effectiveState}` fix; fixture seeded media/custodian reset after check (custodian links remain for review).
- Environment has no R2 credentials: real R2 upload/CORS/HEIC browser proof pending credential/free-tier gate; without R2 server returns 503 and UI shows error + refresh button.

## Remaining / Slice 2+

- Media library list/search/picker, reuse with duplicate-choice, source metadata edit, hide/unhide, consent hold, reference cleanup/orphan retention, source audience rules (MED-09–40).
- Drag/drop/camera capture/crop, real R2/HEIC/device/accessibility manual review, performance proof.

## Limitations

- Browser upload/access verification used route mocks because R2 env is absent; backend endpoints reused from IT-008/IT-010 (covered by prior integration tests).
- Replacing/removing a profile image removes the reference only; Media remains until Slice 2 cleanup.
- No Firefox/Safari/device/200% zoom/screen-reader/LCP proof; automated axe not manual a11y review; CI not verified via gh.
