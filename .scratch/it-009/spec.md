# IT-009 — Tree read/layout API + performance dataset (3A backend slice)

Type: implementation task
Status: 3A committed (`eea8862`…`d6dd46d`; CI `51547874034`); UI slice 0 committed (`aa5df99`…`c3549de`; CI `51557138611`); UI slice 1 committed (`bdd05bd`…`0d86271`; CI `51559136430`); UI slice 2 committed (`e9374de`…`152cac3`; CI `51560600816`); UI slice 3 preview committed (`79ced7c`…`83ad98b`; CI `51563054525`) and retired; Real auth feature committed `5352524`…`c256be3` (CI `51570945606`; ADR-0056); Real app shell + Members directory/profile/relatives/Life Book implemented + local checks passed in working tree — awaiting user review/approval before commit/push (ADR-0057)
Phase: Phase 3 / P2
Owner: OpenCode
Updated: 2026-12-24
Dependencies: IT-008 (Member/Relationship/SiblingOrder/GenerationState/TreeRoot), IT-007 (error envelope/no-store), IT-004/005/006 (auth/Family roles)

## Scope ของ 3A

- `GET /api/families/{familyId}/tree?rootContext=family|group&groupContext=<uuid>` — snapshot ผังตามบริบท Family/Group พร้อม layout ตำแหน่งร่วม deterministic; ยังไม่เริ่ม UI.
- Branch View ตาม ADR-0014: root + descendant parent-child ทุก subtype + partner ของคนในเส้นทาง; ไม่ไล่พ่อแม่/พี่น้อง/ลูกอื่นของ partner; นับ `hiddenMemberCount` ของคนนอก branch.
- Projection การ์ด Member ที่ปลอดภัย (ไม่คืน email/User/owner/custodian/createdBy/bio/ signed URL) + placeholder รูปเดิม; edges ที่ทั้งสองปลายอยู่ใน branch; `treeRevision`; `Cache-Control: no-store`.
- Query strict allowlist (`rootContext`, `groupContext`) — unknown query/รูปผิด → 422; group ข้าม Family/ไม่พบ → 404; outsider → 404; ไม่มี session → 401.
- Root unset → 200 `rootState: "unset"`, members/edges ว่าง, `hiddenMemberCount=activeMemberCount` (ไม่เดา root).
- Deterministic pure-TS layout (`TREE_LAYOUT_METRICS`, generation rows, effective sibling order left-to-right, partner adjacency, stable under input reorder) — ยังไม่ใช้ ELK/React Flow บน server (license review ยังเปิด; เก็บไว้เป็น client direction).
- Dataset 300/1,000 คน 10 รุ่น + gated performance integration test + artifact `.scratch/it-009/perf-results.json`.
- Schema fix `20261224030000_it009_tree_root_scope_unique`: `TreeRoot` unique เป็น `(familyId, scopeKey)` แทน global `scopeKey` เพื่อให้หลาย Family ตั้ง family root ได้; update `setFamilyTreeRoot`/`setGroupTreeRoot`; apply `foundation_dev` แล้ว.

## Decisions / assumptions

ดู [ADR-0051](../../docs/adr/0051-it009-tree-read-layout-and-perf-assumptions.md): query/response fields, branch traversal, layout algorithm/metrics, auth (same `requireFamilyReadAccess` incl. platform SA), no cursor/pagination in 3A, RepeatableRead snapshot, performance findings (dev RTT bottleneck), limits.

## Acceptance evidence (local, 2026-12-24)

- Unit: `pnpm test` → 93 passed / 36 skipped (+7 unit tests: layout 4, tree query schema 3).
- Targeted IT-009 integration: `pnpm exec vitest run src/server/tree/it009.integration.test.ts` (with dev DB env) → 2/2 passed (78.00s).
- Performance integration (gated): `RUN_TREE_PERF_TESTS=1 ... it009-performance.integration.test.ts` → 1/1 passed (~109s); metrics:
  - 300 members / 10 gen / 744 edges: domain compute 18.27 ms, cold 4,034 ms, p50 3,032 ms, p95 6,286 ms, JSON 317,087 bytes.
  - 1,000 members / 10 gen / 2,496 edges: domain compute 15.95 ms, cold 3,787 ms, p50 3,567 ms, p95 6,956 ms, JSON 1,060,406 bytes.
- Migration `20261224030000_it009_tree_root_scope_unique` apply `foundation_dev` ผ่าน (`prisma migrate deploy`).
- Checks: `pnpm exec prisma format`, `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm format:check`, `pnpm build`, `pnpm test:e2e` (1/1), `git diff --check` ผ่าน; relative links ในเอกสารที่แก้ 328 links / 0 broken.
- Full integration: `pnpm test:integration` บน `foundation_dev` → 35 passed / 1 skipped (36; skipped = gated performance suite), 881.19s; ครอบคลุม IT-009 integration 2/2 + IT-008/IT-012/IT-010/IT-007/IT-006/IT-005/auth/schema/recovery.

## Commits

- `eea8862` `feat(tree): add deterministic branch layout and tree read API`
- `18fc8e1` `test(tree): cover tree read contexts, layout ordering, and 1,000-member performance fixtures`
- `d6dd46d` `docs: record IT-009 3A tree read layout and performance evidence`
- Push `e5cbbcd..d6dd46d main -> main`; GitHub Actions run `51547874034` (`quality`) success.

## Open items / limitations

- Performance เป้า NFR-01 p95 ≤800 ms **ยังไม่ผ่านใน local/dev นี้** (Neon US East RTT 250–320 ms/query × ~9 query); ต้องวัด region deploy จริง/ลด round trips/QA21/Ops20 — ไม่ใช่ runtime proof.
- UI slice 0 committed `aa5df99`…`c3549de` (CI `51557138611`); UI slice 1 committed `bdd05bd`…`0d86271` (CI `51559136430`); UI slice 2 committed `e9374de`…`152cac3` (CI `51560600816`); UI slice 3 preview committed `79ced7c`…`83ad98b` และถูกเลิกใช้แทนที่ด้วย real auth feature ซึ่งอยู่ใน working tree รอตรวจ (ADR-0056); real App Shell/Members/Profile/Family Tree ยังไม่เริ่ม — ต้องทำเป็น real feature increment ตามกฎใหม่ (ไม่ทำ preview ใหม่); layout ยังไม่ผ่าน visual/UX/TR-01–18.
- ยังไม่มี cursor/pagination; 1,000-member snapshot ~1.06 MB.
- ยังไม่มี rate limit ของ route / realtime invalidation / multi-instance race proof.
- Group branch อ่านได้โดยไม่ต้องเป็นสมาชิกกลุ่ม (ตาม ADR-0014) และ groupName ปรากฏใน context — ยืนยันกับ privacy/QA.
- Migration ใหม่ต้อง apply staging/production ตอน deploy.

## 3B UI slice 0 — Modern Heritage tokens, shared primitives, app shell preview (committed)

Commits: `aa5df99` (feature), `e221b14` (tests), `c3549de` (docs); CI run `51557138611` success.

Scope: `src/app/globals.css` Theme A tokens + Tailwind 4 mapping; self-hosted Noto Sans/Serif Thai TTF variable files in `src/assets/fonts/` + OFL license files + `src/lib/fonts.ts` via `next/font/local` (imported by `src/app/layout.tsx`; no external font fetch); `src/components/ui/{button,card,text-field,badge,skeleton,empty-state}.tsx` with style maps in `src/lib/constants/ui/*`; `src/components/app-shell/` split into `app-shell`, `header`, `desktop-rail`, `bottom-nav`, nav links, `header-brand-link`, `desktop-brand-link`, `brand-mark`, `family-chip`, `account-avatar-link`, `account-link`, `account-avatar`, `nav-icon`, `skip-link`; `src/components/ui/{button,button-link,card,text-field,badge,skeleton,empty-state}.tsx` `src/lib/constants/navigation.ts`; `src/lib/styles/join-class-names.ts`; preview feature split into `src/features/ui-preview/{constants,types,utils,components}` with thin `src/app/preview/ui/page.tsx`; home split into `src/features/home/components/{home-header,home-actions,home-status-card}.tsx` with thin `src/app/page.tsx`; home `/` updated; unit `src/app/globals.test.ts`; e2e `tests/e2e/ui-preview.spec.ts`; docs [ADR-0052](../../docs/adr/0052-ui-slice0-design-tokens-and-primitives.md).

Evidence (local, 2026-12-24):
- `pnpm test` → 96 passed / 36 skipped (+3: token contrast 21 pairs + no raw hex in app/components/features + no if/switch branch in component `.tsx`).
- `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm build` → passed.
- `pnpm test:e2e` → 4 passed (smoke + preview: 360px mobile bottom nav/axe/no overflow; desktop 1280 rail active state ?view=tree/axe/no overflow; viewports 360/390/768/1440 no horizontal overflow). Axe tags WCAG 2.0/2.1/2.2 A/AA: 0 violations on mobile/desktop preview.
- Preview: `pnpm dev` or `pnpm build && pnpm start` → `http://localhost:3000/preview/ui`.
- Limitations: no feature screens/auth wiring/AppShell root-layout integration yet; nav/account/family are preview placeholders; no dark mode/mascot motion; no Firefox/Safari/real-device, 200% zoom, reduced-motion browser, visual regression, LCP/CLS proof; automated axe not manual a11y review; self-hosted variable TTF files are full-font assets (no subsetting/performance proof yet) but no external font fetch at build/runtime.

## 3B UI slice 1 — Member list/search + profile card + preview states (committed)

Commits: `bdd05bd` (feature), `20629fb` (tests), `0d86271` (docs); CI run `51559136430` success.

Scope: `FilterChip` shared primitive + `aria-current` on `ButtonLink`; `src/features/members/{types.ts,constants/member-display.ts,utils/{build-member-card-view,filter-member-cards}.ts,hooks/use-member-list-explorer.ts,components/*}` (search nickname/alias, filter generation/lifeStatus, reset; profile card status/generation/birth year B.E./unknown/override-conflict/owner label; loading/empty/error/no-permission/no-results states; no `if`/`switch` in `.tsx`); preview `src/features/ui-preview/{constants/members-preview-content.ts,components/{members-preview-header,members-preview-state-nav,ui-members-preview-layout}.tsx}`, routes `/preview/ui/members` + `/loading|/empty|/error|/no-permission`; docs [ADR-0053](../../docs/adr/0053-ui-slice1-members-list-and-profile-card.md).

Evidence (local, 2026-12-24):
- `pnpm test` → 99 passed / 36 skipped (+3 unit tests: member card view/unknown year/override conflict + filter search/alias/generation/status).
- `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm build` → passed.
- `pnpm test:e2e` → 7 passed (4 slice 0 + 3 members: mobile search/filter/reset/no-results with axe 0 violations + no overflow; viewports 360/390/768/1440 no overflow; loading/empty/error/no-permission routes distinct messages + state nav aria-current + axe 0 violations each).
- Preview: `http://localhost:3000/preview/ui/members` (+ `/loading`, `/empty`, `/error`, `/no-permission`).
- Limitations: no API/auth wiring yet (sample data + client-side filter only), no pagination/server search/URL sync/real images/profile actions; no Firefox/Safari/device/200% zoom/reduced-motion browser/visual regression/LCP-CLS proof; automated axe not manual a11y review.

## 3B UI slice 2 — Member profile detail + relatives + Life Book preview (committed)

Commits: `e9374de` (feature), `9331147` (tests), `152cac3` (docs); CI run `51560600816` success.

Scope: members feature additions (`types.ts`, `utils/build-member-profile-detail-view.ts`, `components/{member-profile-overview,member-profile-header-card,member-profile-facts-card,member-profile-skeleton,member-profile-loading,member-relatives-section,member-life-book-section,member-life-book-memory-card,member-life-book-empty,member-life-book-error,member-life-book-skeleton}.tsx`), preview `src/features/ui-preview/{constants/member-profile-preview-content.ts,components/{member-profile-preview-header,member-profile-preview-state-nav,ui-member-profile-preview-layout,members-preview-header}.tsx}`, routes `/preview/ui/members/profile` + `/loading|/empty-life-book|/error`; docs [ADR-0054](../../docs/adr/0054-ui-slice2-member-profile-and-life-book-preview.md).

Evidence (local, 2026-12-24):
- `pnpm test` → 100 passed / 36 skipped (+1 profile detail facts test).
- `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm build` → passed (static routes 13 generate).
- `pnpm test:e2e` → 10 passed (7 slice 0/1 + 3 slice 2: mobile profile from link + facts/relatives/Life Book + axe 0 + no overflow; viewports 360/390/768/1440 no overflow; loading/empty-life-book/error states distinct + state nav aria-current + axe 0 each).
- Preview: `http://localhost:3000/preview/ui/members/profile` (+ `/loading`, `/empty-life-book`, `/error`).
- Limitations: no API/auth wiring yet (sample profile/relatives/Life Book data; static route not `[memberId]`), no real images/profile action/pagination/EventDate comparator integration; no Firefox/Safari/device/200% zoom/reduced-motion browser/visual regression/LCP-CLS proof; automated axe not manual a11y review.

## 3B UI slice 3 — Auth/login + invite + recovery preview (committed; retired by real auth feature)

Commits: `79ced7c` (feature), `0f8bae5` (tests), `83ad98b` (docs); CI run `51563054525` success. Preview auth routes/components ถูกเลิกใช้และลบแล้วใน real auth feature (ADR-0056).

Scope: `src/features/auth/{hooks/{use-passphrase-visibility,use-preview-form-submit}.ts,components/{auth-screen-layout,auth-error-summary,passphrase-field,remember-device-field,login-preview-form,login-error-preview,login-loading-preview,invite-inspect-form,invite-details-card,invite-redeem-form,invite-invalid-notice,recovery-form,recovery-invalid-notice}.tsx}`, preview `src/features/ui-preview/{constants/auth-preview-content.ts,components/{auth-preview-shell,auth-preview-nav,preview-page-header}.tsx}`, routes `/preview/auth/login` (+`/loading`,`/error`), `/preview/auth/invite` (+`/details`,`/redeem`,`/invalid`), `/preview/auth/recovery` (+`/invalid`); docs [ADR-0055](../../docs/adr/0055-ui-slice3-auth-login-invite-recovery-preview.md).

Evidence (local, 2026-12-24):
- `pnpm test` → 100 passed / 36 skipped (no new unit; e2e/axe coverage).
- `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm build` → passed (static routes 9 auth pages added).
- `pnpm test:e2e` → 14 passed (10 prior + 4 auth: mobile login passphrase toggle + remember + submit notice + axe 0 + no overflow; viewports 360/390/768/1440 no overflow; invite details→redeem + recovery submit notice; 8 auth routes axe 0).
- Preview: `http://localhost:3000/preview/auth/login`, `/preview/auth/invite`, `/preview/auth/recovery` + state routes.
- Notes: stopped stale local `next start` process on port 3000 before rerun (old build served mismatched assets) — restart `pnpm start` after build for local preview.
- Limitations: no API/auth/session/CSRF/rate-limit/reauth wiring; preview forms preventDefault only (no validation/submission); no existing-user invite redeem/decline/recovery-success/redirect flows; no Firefox/Safari/device/200% zoom/reduced-motion browser/visual regression/LCP-CLS proof; automated axe not manual a11y review.

## 3B Real auth feature — login + invite + recovery help + session/logout (committed)

> **อัปเดตนโยบาย 2026-12-24 (ADR-0058):** passphrase เป็นภาษาอังกฤษ ASCII printable 8–128 ตัวอักษร ไม่รับภาษาไทย/Unicode อื่น (ดู [ADR-0058](../../docs/adr/0058-english-only-passphrase-minimum-8.md)); เอกสาร/เทสต์ในหัวข้อด้านล่างที่กล่าวถึง 15–128/ไทยเป็นประวัติก่อนเปลี่ยน

Commits: `5352524` (env fix), `03015d1` (preview auth retired), `0ded891` (shared API/session), `5075d31` (real auth routes), `3325fc9` (tests), `c256be3` (docs); CI run `51570945606` success.

Scope: shared API envelope helpers (`src/lib/api/{api-envelope,api-error-payload,read-api-envelope,post-json-envelope}.ts`), `src/server/auth/{current-session.ts (+getCurrentUserSessionFromHeaders),viewer-session.ts}`, `src/server/env.ts` (blank optional R2/backup → unset), `src/components/ui/text-field.tsx` (ComponentPropsWithRef), `src/features/auth/**` (types/constants/schemas/hooks/utils/server/components), routes `/login`, `/invite`, `/recovery`, session-aware `/` + sign-out, home components `home-viewer-card` + updated header/actions/status; deleted legacy preview auth (`src/app/preview/auth/**`, preview auth components/constants/hooks, `tests/e2e/auth-preview.spec.ts`, link in `/preview/ui`); tests `tests/e2e/auth.spec.ts`; docs [ADR-0056](../../docs/adr/0056-real-auth-login-invite-recovery-help.md), coding-conventions/workflow/AGENTS rule update, registry/STATUS/PROGRESS/README.

Evidence (local, 2026-12-24):
- `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm build` → passed (build routes: dynamic `/`, `/login`, `/invite`, `/recovery`; preview auth routes removed).
- `pnpm test` → 113 passed / 36 skipped (+13 unit: API envelope 2, auth schemas 3, auth utils 3, extract token 2, safe next 2, env blank optional 1).
- `pnpm test:e2e` → 16 passed (10 prior + 6 auth with Playwright API route interception: login validation/toggle/remember/generic 401/axe/no overflow; safe vs unsafe next redirect; invite prefilled link inspect → new passphrase validation → server 422 field mapping → accept success; manual link/existing signed-out prompt/start over/decline/axe; invalid invite generic; home/recovery/auth pages axe 0 + viewports 360/390/768/1440 no overflow).
- Real full-stack check against dev DB via `with-dev-db.mjs` (temporary fixtures, removed after): owner login → `/` signed-in card → sign out → `/invite?token=...` inspect (family/member/role) → new passphrase accept → accepted card → `/` signed-in as new user → reload keeps session → sign out → login with new passphrase passed (~38s due to Neon RTT); append-only `audit_event` rows from verification remain (DB trigger blocks delete); temp users/family/invitation removed.
- Real UI URLs: `http://localhost:3000/login`, `/invite`, `/recovery`, `/`.
- Limitations: recovery form/backend not implemented (`POST /api/auth/recovery/redeem` + SA issuance/attempts/expiry/revoke sessions need separate backend slice); existing-user signed-in accept/decline UI branch not browser-tested with a live session (signed-out UI prompt + backend integration covered); local `.env` DB in this workspace failed Prisma User query (column not available) so real login check used dev DB wrapper — verify `.env` points to migrated `foundation_dev` before trying live login; no Firefox/Safari/device/200% zoom/reduced-motion browser/visual regression/LCP-CLS proof; no explicit CSRF token header (Origin guard + same-origin fetch only); legacy `/preview/ui/**` remains until next real feature increments replace it.


## 3B Real app shell + Members directory/profile/relatives/Life Book (in review)

Scope: `GET /api/me` (`src/app/api/me/route.ts`, `src/server/families/{viewer-context,viewer-context.integration.test}.ts`), shared `src/lib/api/get-json-envelope.ts` + moved `format-api-error-notice`/`resolve-family-role-label`, `src/server/members/{member-relatives,member-relatives.test}.ts` + `listMemberGenerationOptions`, `src/features/families/**` (content/nav/server loaders/FamilyAppShell/FamilyCard/FamilyHomeView/AccountPageView), `src/features/auth` account additions + shared label/formatter imports, `src/features/members/**` real API types/hook/utils/server/components, `src/components/app-shell/**` real nav (home/members, nullable activeNav, dynamic bottom grid, header overflow fix), real routes `/` (signed-in), `/account`, `/families/[familyId]/members`, `/families/[familyId]/members/[memberId]`, loading/error states, all preview removed (`src/app/preview/**`, `src/features/ui-preview/**`, preview e2e), `tests/e2e/family-pages.spec.ts`; docs [ADR-0057](../../docs/adr/0057-real-app-shell-members-profile-life-book.md), ADR-0056 status, registry/STATUS/PROGRESS/README/coding-conventions.

Evidence (local, 2026-12-24):
- `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm build` → passed (build routes: `/`, `/account`, `/families/[familyId]/members`, `/families/[familyId]/members/[memberId]`, `/api/me`; no `/preview/**`).
- `pnpm test` → 122 passed / 38 skipped (+9 unit, +2 skipped gated; preview fixture removed from member-card-view test).
- Targeted DB integration via `with-dev-db.mjs`: viewer-context integration 2/2 + member-relatives unit 2/2 → 4 passed.
- `pnpm test:e2e` → 9 passed (6 auth + smoke + 2 family-pages: signed-out redirects with safe next for /account/members/profile; public home axe 0/no preview links/no overflow).
- Full-stack real browser check against dev DB via wrapper + temporary fixture (26 members, 3 generations, relationships): login → home family card/AppShell → members 20/26 → load more 26 → search/filter/generation via real API → profile หลานสมหวัง (facts, relatives พ่อแม่/พี่น้อง, Life Book empty, axe 0, no overflow 390px) → father profile → grandfather profile (facts + relatives) → /account + desktop rail 1280px → sign out; ~1.3 min due Neon RTT. Found and fixed mobile header overflow with long family name (Header/FamilyChip/HeaderBrandLink) then reran build + full-stack test passed.
- Temporary review fixture (`ครอบครัวตรวจสอบ hv1vh`, owner `tmp_ui_owner_hv1vh`, 26 members) remains in dev DB + dev server via wrapper on `localhost:3000` for user UI review; credentials shared only in chat; fixture to be removed after review.
- Limitations: read-only member profile (no create/edit/delete/invite/relationship mutation UI), profile images remain initial circle (IT-011 signed URL/media reuse pending), Life Book memories empty until IT-015, relatives projection basic (no subtype/years/ended partner), list filters not URL-synced, account page no change-passphrase/session management, local `.env` DB not aligned with `foundation_dev`, no Firefox/Safari/device/200% zoom/visual regression/LCP-CLS proof; full integration suite not rerun (targeted only).

### Passphrase policy change (2026-12-24, ADR-0058, in review)

- เปลี่ยนรหัสผ่านเป็นภาษาอังกฤษ printable ASCII เท่านั้น 8–128 ตัวอักษร (ไม่รับไทย/Unicode อื่น), blocklist/variety, ตรวจ client+server (login 401 generic, change-password 422, invite redeem 422); unit 124 passed/39 skipped, targeted auth integration 6/6 passed; fixtures เป็นอังกฤษ; review fixture `OurRootsReview2026!` — ดู [ADR-0058](../../docs/adr/0058-english-only-passphrase-minimum-8.md).
