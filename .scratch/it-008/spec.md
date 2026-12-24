# IT-008 — Member/Profile/helper/custodian + relationship/sibling/generation/tree root + Life Book read

Type: implementation task
Status: committed (6 topic commits `297d61f`…`f3e75b5`; GitHub Actions run `51537732431` success)
Phase: Phase 2–3 / P2
Owner: OpenCode
Updated: 2026-12-24
Dependencies: IT-004/005 (auth/invitation), IT-006 (Family/roles/capability/group), IT-007 (audit/idempotency), IT-010 (Media), IT-012 (storage accounting)

## Scope

Implement Group C contracts from [docs/api-action-contract.md](../../docs/api-action-contract.md) §5 that do not require the Memories/layout engines yet:

- Member profile create/list/search/get/update, profile portrait/card images (MediaReference), member-context profile media upload (RF-01).
- Profile Owner/Custodian/Helper lifecycle, custodian reassignment (SA only pre-owner), helper confirmation after owner binding; invitation `memberId` validation, inspect nickname, atomic owner binding + helper suspension on redeem; helper cleanup on membership removal.
- Member soft delete/restore (30-day window, blind metadata-only restore, root guard, deletion ledger), relationship create/update/delete/restore with graph invariants/warnings, sibling order PUT, generation computation + override, Family/Group tree root PUT, Life Book read with current-rights resolver hook (empty until IT-015).

## Implementation notes / decisions

See [ADR-0050](../../docs/adr/0050-it008-members-tree-life-book-assumptions.md): schema/migration `20261224020000_it008_members_tree`, generation fixpoint/override semantics, sibling `parentSetKey` representation, root authorization interpretation, blind-restore projection/authorization, media eligibility, Life Book resolver limitation, audit action proposals.

- Commits: `297d61f` (schema/migration/domain), `8fe9b18` (member services), `386ed02` (tree services/routes), `e4b246d` (invitation binding), `e3e8c2c` (tests), `f3e75b5` (docs).
- GitHub Actions: run `51537732431` (`quality` job) success; pushed `main` to `origin/main`.

## Acceptance evidence (local, 2026-12-24)

- Unit: `pnpm test` → 86 passed / 33 skipped (17 new domain tests).
- Integration: `src/server/members/it008.integration.test.ts` 4/4; full `pnpm test:integration` → 33/33 passed (877.14s on `foundation_dev`).
- Checks: `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm build`, `pnpm test:e2e` (1/1), `pnpm audit` (0) all passed; migration `20261224020000_it008_members_tree` applied to `foundation_dev`.

## Open items / limitations

- Life Book Memories/tag/audience/consent real query blocked on IT-015; default resolver returns empty cards.
- Purge after 30 days / trash listing / scheduler blocked on Ops20/IT-019; no public trash list endpoint in v1 slice.
- Tree read/layout API/UI and performance dataset remain IT-009; profile media library/reuse/hide/consent hold remains IT-011.
- Runtime proofs (R2, Vercel, free-tier, multi-instance race, device/a11y) remain open; real Neon dev DB `foundation_dev` used for integration only.
