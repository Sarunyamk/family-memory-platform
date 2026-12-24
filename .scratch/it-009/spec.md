# IT-009 — Tree read/layout API + performance dataset (3A backend slice)

Type: implementation task
Status: 3A committed (`eea8862`…`d6dd46d`; CI `51547874034`); UI slice 0 committed (`aa5df99`…`c3549de`; CI `51557138611`); UI slice 1 committed (`bdd05bd`…`0d86271`; CI `51559136430`); UI slice 2 committed (`e9374de`…`152cac3`; CI `51560600816`); UI slice 3 preview committed (`79ced7c`…`83ad98b`; CI `51563054525`) and retired; Real auth feature committed (`5352524`…`c256be3`; CI `51570945606`; ADR-0056); Real app shell + Members directory/profile/relatives/Life Book committed (`d28a149`, `d752f55`, `3635bc3`, `6fff8a2`, `4177819`, `29d52b9`; CI `51593306218`; ADR-0057); Passphrase policy committed (`3d853bc` + docs `29d52b9`; CI `51593306218`; ADR-0058); Real Family Tree UI committed+pushed (`662f89f` motion, `c8668f9` tree, `417b5fd` docs; ADR-0059); outside-branch temporary view + conflict check implemented in working tree — awaiting user review/approval before commit/push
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
- UI slice 0 committed `aa5df99`…`c3549de` (CI `51557138611`); UI slice 1 committed `bdd05bd`…`0d86271` (CI `51559136430`); UI slice 2 committed `e9374de`…`152cac3` (CI `51560600816`); UI slice 3 preview committed `79ced7c`…`83ad98b` และถูกเลิกใช้/ลบแล้ว; real auth committed `5352524`…`c256be3` (CI `51570945606`); real app shell + Members/Profile/relatives/Life Book committed `d28a149`…`29d52b9` (CI `51593306218`); real Family Tree UI (React Flow + server layout + root setter) implemented + local checks passed in working tree — awaiting user review/approval (ADR-0059); layout ยังไม่ผ่าน visual/UX/TR-01–18 และ performance/QA21 ยังเปิด.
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


## 3B Real app shell + Members directory/profile/relatives/Life Book (committed `d28a149`, `d752f55`, `3635bc3`, `6fff8a2`, `4177819`, `29d52b9`; CI `51593306218`; ADR-0057)

Scope: `GET /api/me` (`src/app/api/me/route.ts`, `src/server/families/{viewer-context,viewer-context.integration.test}.ts`), shared `src/lib/api/get-json-envelope.ts` + moved `format-api-error-notice`/`resolve-family-role-label`, `src/server/members/{member-relatives,member-relatives.test}.ts` + `listMemberGenerationOptions`, `src/features/families/**` (content/nav/server loaders/FamilyAppShell/FamilyCard/FamilyHomeView/AccountPageView), `src/features/auth` account additions + shared label/formatter imports, `src/features/members/**` real API types/hook/utils/server/components, `src/components/app-shell/**` real nav (home/members, nullable activeNav, dynamic bottom grid, header overflow fix), real routes `/` (signed-in), `/account`, `/families/[familyId]/members`, `/families/[familyId]/members/[memberId]`, loading/error states, all preview removed (`src/app/preview/**`, `src/features/ui-preview/**`, preview e2e), `tests/e2e/family-pages.spec.ts`; docs [ADR-0057](../../docs/adr/0057-real-app-shell-members-profile-life-book.md), ADR-0056 status, registry/STATUS/PROGRESS/README/coding-conventions.

Evidence (local, 2026-12-24):
- `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm build` → passed (build routes: `/`, `/account`, `/families/[familyId]/members`, `/families/[familyId]/members/[memberId]`, `/api/me`; no `/preview/**`).
- `pnpm test` → 122 passed / 38 skipped (+9 unit, +2 skipped gated; preview fixture removed from member-card-view test).
- Targeted DB integration via `with-dev-db.mjs`: viewer-context integration 2/2 + member-relatives unit 2/2 → 4 passed.
- `pnpm test:e2e` → 9 passed (6 auth + smoke + 2 family-pages: signed-out redirects with safe next for /account/members/profile; public home axe 0/no preview links/no overflow).
- Full-stack real browser check against dev DB via wrapper + temporary fixture (26 members, 3 generations, relationships): login → home family card/AppShell → members 20/26 → load more 26 → search/filter/generation via real API → profile หลานสมหวัง (facts, relatives พ่อแม่/พี่น้อง, Life Book empty, axe 0, no overflow 390px) → father profile → grandfather profile (facts + relatives) → /account + desktop rail 1280px → sign out; ~1.3 min due Neon RTT. Found and fixed mobile header overflow with long family name (Header/FamilyChip/HeaderBrandLink) then reran build + full-stack test passed.
- Temporary review fixture (`ครอบครัวตรวจสอบ hv1vh`, owner `tmp_ui_owner_hv1vh`, 26 members) ใช้ตรวจ UI ชั่วคราวและถูกลบออกจาก dev DB แล้วหลังจบรอบตรวจ/ก่อน commit (ไม่ได้ commit ข้อมูลรับรอง).
- Limitations: read-only member profile (no create/edit/delete/invite/relationship mutation UI), profile images remain initial circle (IT-011 signed URL/media reuse pending), Life Book memories empty until IT-015, relatives projection basic (no subtype/years/ended partner), list filters not URL-synced, account page no change-passphrase/session management, local `.env` DB not aligned with `foundation_dev`, no Firefox/Safari/device/200% zoom/visual regression/LCP-CLS proof; full integration suite not rerun (targeted only).

### Passphrase policy change (2026-12-24, ADR-0058, committed `3d853bc` + docs `29d52b9`; CI `51593306218`)

- เปลี่ยนรหัสผ่านเป็นภาษาอังกฤษ printable ASCII เท่านั้น 8–128 ตัวอักษร (ไม่รับไทย/Unicode อื่น), blocklist/variety, ตรวจ client+server (login 401 generic, change-password 422, invite redeem 422); unit 124 passed/39 skipped, targeted auth integration 6/6 passed; fixtures เป็นอังกฤษ; review fixture `OurRootsReview2026!` — ดู [ADR-0058](../../docs/adr/0058-english-only-passphrase-minimum-8.md).

## 3B Real Family Tree UI — React Flow renderer + server layout + search/focus + list fallback + root setter (in review, 2026-12-24)

> **สถานะ:** ยังไม่ commit — รอผู้ใช้ตรวจ UI/อนุมัติ; ดู [ADR-0059](../../docs/adr/0059-real-family-tree-ui-react-flow-and-root-setter.md)

Scope: route `/families/[familyId]/tree` (Server Component, dynamic, loading skeleton, signed-out → login next, family read); `src/features/tree/**` — types/constants/content/server loader (`loadTreePageData`: `readFamilyTree({rootContext:"family"})` + root candidates เฉพาะผู้มี `tree.root.manage`) / utils (`buildTreeMemberCardView`, `buildTreeFlowModel` ใช้ server positions, `buildTreeRelationshipSummaries`, `getTreeMemberCenter`, `getTreeRootCenter`, `applyInitialTreeViewport`, `filterTreeMembers`, `buildTreeGenerationFilterOptions`, `validateTreeRootSelection`, `tree-viewport-storage`, `requestSetTreeRoot`) / components (provider+workspace, toolbar, canvas, controls, member node, relationship edge, legend, member detail, list, search results, hidden-members note, root setter/settings/unset, page skeleton); families nav เพิ่ม `แผนผัง` + `FamilyCard` ลิงก์ `ดูแผนผังครอบครัว`; `src/app/layout.tsx` import `@xyflow/react/dist/style.css` + `globals.css` override `.our-tree-flow`; `tests/e2e/family-pages.spec.ts` เพิ่ม signed-out tree path; unit tests 3 ไฟล์.

Decisions:
- React Flow (`@xyflow/react@13.1.0`, MIT) เป็น client renderer; ใช้ shared layout positions จาก backend (ไม่ใช้ ELK/ไม่คำนวณตำแหน่งใหม่; `elkjs` ยังรอ license review); ไม่มี manual card drag
- การ์ด 220×120 canvas units (first draft; revision เปลี่ยนเป็น 156×204 — ดู §Revision); parent-child edges bottom→top + arrow head + smoothstep; partner edges left↔right (เรียงซ้าย→ขวา) + straight; subtype แยกด้วย dash pattern + ป้ายไทยผ่าน `EdgeLabelRenderer`; legend 8 รายการ + คำอธิบายลูกศร (ไม่พึ่งสี); detail มีข้อความความสัมพันธ์แบบอ่านได้
- เปิดครั้งแรก: restore viewport จาก localStorage ต่ออุปกรณ์; ถ้าไม่มี fit (`padding 0.08`, maxZoom 1) และถ้า zoom <0.75 (จอแคบ) จัดกลาง root เดี่ยว/คู่ที่ zoom 0.75 + บันทึก; controls ซูมเข้า/ออก/พอดีหน้าจอ/จุดเริ่มต้นผัง (48px, Thai aria-label, reduced-motion duration 0)
- ค้นหาเฉพาะในสาขาที่มองเห็น (ชื่อเล่น/ฉายา, trim, case-insensitive) → เลือก+focus (`setCenter`, zoom ≥1); list view แสดงสมาชิกในสาขา + ค้นหา/กรองรุ่น/กรองสถานะชีวิต + `ดูในผัง`/`เปิดโปรไฟล์`; hidden-member note + ลิงก์ members; root unset EmptyState + form
- Root setter: 1–2 select จาก candidates (เฉพาะ family scope), client validation, ส่ง `PUT /api/families/{familyId}/tree/root` ด้วย `Idempotency-Key` (UUID ต่อการส่ง) + `expectedTreeRevision`; สำเร็จ → notice + `router.refresh()` (page keyed `treeRevision`); error → ข้อความ envelope + ปุ่มโหลดล่าสุด; server ยังตรวจสิทธิ์/active/duplicate/revision
- ไม่แก้ backend/API contract/schema; `tree.root.manage` ตรวจจาก `FamilyContext.effectiveCapabilities`; root candidates โหลดหลัง `requireFamilyReadAccess`

Evidence (local, 2026-12-24):
- `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm build` → ผ่าน (route `/families/[familyId]/tree` + loading segment; ไม่มี preview route)
- `pnpm test` → 133 passed / 39 skipped (+9 unit ใหม่: flow model 4, filter/generation options 3, root validation 2) — first pass; revision เพิ่ม +4 helper tests → 151 passed / 39 skipped
- `pnpm test:e2e` → 9 passed (รวม signed-out redirect `/families/{familyId}/tree` → `/login?next=...`)
- Full-stack real browser check (dev DB wrapper + Playwright + temporary fixture; temp tests ลบออกจาก repo แล้ว): configured family A 11 members/3 gen → 9 visible/2 hidden/13 edges, node aria-label + edge labels/dashes, legend 8, search `หลานชาย` → 1 → focus `อรุณ ใจดี`, no-result, node select `สมศรี ใจดี` (เสียชีวิต/พ.ศ. 2558), controls + viewport persistence across reload, list view 9 → filter gen 3 = 2 → +deceased = 0/empty → clear = 9 → `ดูในผัง` focuses `สมปอง ใจดี`; mobile 390 fresh viewport root-centered `scale(0.75)`, both root couple visible, no horizontal overflow; axe (WCAG 2.0/2.1/2.2 A/AA) configured desktop + mobile + root-set = 0 violations; family B root-unset → client validation required/duplicate → select root → real PUT with Idempotency-Key ≥22 + expectedTreeRevision 1 → 200 `{scope:"family",treeRevision:2}` → tree 2 nodes/root badge → change root → 200 (revision 3)
- Review fixture (family A configured, family B root-unset) remains temporarily in dev DB + dev server wrapper at localhost:3000 for user review; credentials shared in chat; will be removed after review; refresh after root PUT ~10s local due Neon RTT

Limitations (อัปเดต 2026-12-24 หลัง outside-branch temporary view): outside-branch search opens a temporary member view and restores the exact tree view; root-setter conflict 409 shows server message + refresh button; no relationship editing/sibling order/generation override UI; no real images (IT-011), PDF export, realtime, URL query sync; no screen-reader/200% zoom/Firefox/Safari/device/100+ node performance proof; `onlyRenderVisibleElements` culls offscreen nodes; local dev latency not production performance; group branch reads whole family graph ตาม ADR-0014.

### Revision 2026-12-24 — Prototype/Theme/Motion alignment (after first review, in review)

> ผู้ใช้ชี้ว่าหน้าจอแรกไม่ตรง prototype/Theme Direction และไม่มี animation; requirement ใหม่ [docs/motion-requirements.md](../../docs/motion-requirements.md) ระบุ animation เป็นส่วนหนึ่งของ design system ตั้งแต่ต้น; ดู [ADR-0059](../../docs/adr/0059-real-family-tree-ui-react-flow-and-root-setter.md) §Revision, [ADR-0047](../../docs/adr/0047-mascot-and-motion-design.md), [ADR-0051](../../docs/adr/0051-it009-tree-read-layout-and-perf-assumptions.md) note.

Changes:
- `TREE_LAYOUT_METRICS` เปลี่ยนเป็น portrait 156×204, columnGap 30, rowGap 88, padding 48 (API field names/algorithm semantics เดิม)
- การ์ด: paper gradient/double gold inset border, original paper-cut silhouette illustration (5 decorative palettes ตาม stable hash + glasses/leaf), monogram badge, Thai numeral pip, root ◆ mark, memorial ✦ + life years, nickname serif; ไม่มี manual drag; ภาพจริงยังรอ IT-011 (placeholder illustration ไม่ใช่ภาพจริง)
- Canvas: dotted paper stage, floating hint (auto-hide 8s/interaction), floating round controls + live zoom % (desktop vertical right / mobile horizontal bottom), legend footer 8 subtype (ไม่บังการ์ด), pixel fit insets; desktop fit overview (~68%), mobile root couple zoom 0.78 persisted ต่ออุปกรณ์
- Toolbar/list/detail: search icon + clear 48px; segmented switch `การ์ด/รายชื่อ` morphing pill (Motion layoutId); list grouped by generation (`รุ่นที่ N · Thai numeral`); detail paper card; compact mobile header (description/root names ซ่อนบนจอแคบ)
- Shared motion: `src/lib/constants/ui/motion.ts`, `AtteeMascot` (original SVG + idle bob, reduced-motion static), `EmptyState.illustration`, Button/ButtonLink/FilterChip motion-safe squash-stretch
- Tree motion: `useTreeCardMotion` entrance stagger/pointer tilt 8°/hover lift/selected spring (reduced-motion off), CSS selected pulse (motion-safe), view switch morph, search smooth `setCenter` + pulse, `TreeSavedNotice` animated check path, view `AnimatePresence`, mascot loading/empty/detail prompt, compact toolbar transitions
- Tests: `src/features/tree/utils/tree-presentation-helpers.test.ts` (+4 tests: Thai digits, life years, portrait variant stability, generation grouping); unit 151 passed/39 skipped; full-stack Playwright: hover tilt transform, mobile no overflow/axe 0, root save PUT 200 → animated check path → configured 2-node tree, axe 0 configured, reduced-motion static transform/transition 1e-05s

- **Bugfix หลังผู้ใช้ตรวจรอบสอง:** edge SVG lines กลับมาแสดง (ลบ `svg` ออกจาก global `max-width:100%` + override `.react-flow__edges > svg { max-width:none; overflow:visible }` + regression test), mascot เพิ่ม layer `attee-arms-down` (arms/sleeves/bracelet) + test, partner edge line เลื่อนลง 28 canvas units ให้พ้น label pill + strokeWidth 2.2/2.8; unit **151 passed / 39 skipped** (+3 tests: mascot 2 + globals CSS 1); สถานะงาน: Business/Flow เสร็จ, Visual อยู่ระหว่างตรวจ, Motion partial — **ยังไม่เสร็จสมบูรณ์/ยังไม่พร้อม commit**

- **Edge routing รอบสาม (2026-12-24):** เอาป้ายข้อความทั้งหมดออกจากผัง; partner line card-edge→card-edge; parent-child group by exact parent set ใช้ midpoint ของ partner line เป็น anchor → trunk ลงระหว่างคู่พ่อแม่ → bus → branch ต่อลูกพร้อม arrow + subtype dash; single child merged; mixed subtype parallel; IDs `parent-stem:<parentSetKey>`/`parent-branch:<childId>`; legend/detail คงข้อความอธิบาย; unit **151 passed / 39 skipped** (+1 routing test)
- **Branch folding (2026-12-24):** `compute-tree-fold-view.ts` (parent-set branch keys, default fold deeper than root+1 generation, multi-path/partner visible rule, closed-branch edge filtering, toggle counts), `expand-tree-folds-for-member.ts` (expand only needed ancestors; also via partner), `tree-fold-storage.ts` (`ourroots:tree:folds:{familyId}:family`), `TreeWorkspace` fold state + badges + detail 48px fold buttons (both parents) + `fitView` after toggle; card badge `ซ่อน N คน`; search/list focus auto-expands hidden target; unit +4 → **151 passed / 39 skipped**; browser verified default 7/9 nodes + badge/status, expand→9 nodes, reload persistence, re-fold, search hidden grandchild auto-expand, axe 0
- **Group branch/root UI (2026-12-24):** `src/app/families/[familyId]/tree/page.tsx` (searchParams.group + key), `src/features/tree/server/load-tree-page-data.ts` (groups/validation/group-scoped capability/root candidates), `src/features/tree/components/tree-branch-switcher.tsx`, workspace/root setter/settings/unset/board/canvas groupId wiring + scope-aware fit/storage, `src/features/tree/utils/{request-set-tree-root,tree-viewport-storage,tree-fold-storage,apply-initial-tree-viewport}.ts`, `types.ts`/`tree-content.ts`; unit +5 (storage scope key 3 + request endpoint 2) → **151 passed / 39 skipped**; full-stack browser (dev DB fixture family A + group `สาขาบ้านสวน`): family switcher 2 ตัวเลือก → select group → unset title/form → บันทึก group root ผ่าน UI PUT 200 `{scope:"group",groupId,treeRevision}` → 4 nodes (สมปอง/มาลี/อรุณ/เพ็ญ) status 4/4 → reload คงสถานะ → พับกิ่งกลุ่ม 2 nodes + badge `ซ่อน 2 คน` + fold key `...:group:{groupId}` แยกจาก family → viewport keys `...:family`/`...:group:{groupId}` แยกกัน → desktop/mobile axe 0/no overflow → unknown/malformed group not-found 404 body (HTTP 200 streaming shell เช่นเดียวกับ route อื่น) → signed-out deep link ไป `/login?next=...group...`; family root ไม่ถูกแก้ (configured 9 visible)
- **Outside-branch temporary view + conflict check (2026-12-24, working tree รอตรวจ):** **Outside-branch temporary view + conflict check (2026-12-24, working tree รอตรวจ/ยังไม่ commit):** `loadTreePageData` โหลด directory สมาชิกนอกสาขา (`outsideMembers`) พร้อม `rootCandidates` จาก active graph ครั้งเดียว, toolbar search ค้นทั้งในสาขาและนอกสาขาผ่าน `filterTreeDirectoryMembers`; ผลนอกสาขาแสดง badge `นอกสาขา` + ปุ่ม `เปิดมุมมองชั่วคราว`; `TreeTemporaryMemberView` แสดงการ์ดชั่วคราว (portrait/facts/profile link) โดยซ่อน `TreeBoard` ไว้แต่ยัง mount อยู่ → ปุ่ม `กลับผังเดิม` คืน viewport/zoom/fold/selected เดิมโดยไม่เปลี่ยน root และย้าย focus กลับช่องค้นหา; hidden note อัปเดตข้อความให้ค้นหาเพื่อเปิดมุมมองชั่วคราว; conflict UX ของ root setter ยืนยันผ่าน browser route 409 `REVISION_CONFLICT` → แสดงข้อความ server + ปุ่ม `โหลดข้อมูลล่าสุด`; unit +1 (directory search) → **151 passed / 39 skipped**; full-stack dev DB fixture: family A ค้น `คุณทอง` → `พบ 1 คน (1 นอกสาขา)` → temp view (desktop/mobile axe 0/no overflow; zoom 114% คงเดิม, selected `สมปอง ใจดี` คงเดิม, root ไม่เปลี่ยน), group branch ค้น `สมชาย` → temp view → root เดิม 4 visible, ไม่มี page error; **ยังเหลือ:** visual/motion polish, รูปจริง IT-011, performance proof และ relationship edit UI
Limitations: real member photos pending IT-011; other animation-table items (logo branching, login door, app-wide page transition, add-member drop, profile→book, page flip, Polaroid upload/drag/release, like heart, Time Capsule, Living Stories) remain planned with their features in [motion-requirements.md](../../docs/motion-requirements.md); no LCP/CLS/INP/30fps/device/200%-zoom/screen-reader/Firefox/Safari/visual-regression proof yet.
