## Agent skills

### Start and handoff

Read `docs/STATUS.md` first for the current phase and next action, then read `docs/PROGRESS.md` and `docs/work-plan.md` and follow `docs/agents/workflow.md`. Verify live Git/ticket state before working. Before handing off, update the active ticket and `docs/STATUS.md`/`docs/PROGRESS.md`/`docs/work-plan.md` as applicable; update roadmap phase state only when its gate is met. Keep detailed answers in tickets/ADRs and link them from status rather than duplicating them. Current user-approved order (2026-12-26): docs reconciliation → close Memories + Motion before Boards; do not start Boards first.

### Current requirements

Start with `docs/INDEX.md` and `docs/requirements.md`. Current status/roadmap/remaining plan live only in `STATUS.md`, `PROGRESS.md`, `work-plan.md`, `roadmap.md` and current `open-questions.md`; docs marked frozen/historical are specifications/history, not current status. Track unresolved decisions in `docs/open-questions.md` and their linked tickets. `Our_Roots_SRS.md` is a preserved baseline, not the current specification on its own. Follow the supersession table in current requirements; do not turn research recommendations or prototype behavior into product decisions.

### Before implementation

The user requires a separate discussion of library choices and coding conventions before coding starts, including project scaffolding/setup. That discussion happened on 2026-12-22 (stack/scaffold → `docs/adr/0035-tech-stack-libraries-conventions-and-scaffold.md`, `docs/tech-stack.md`) and was refined on 2026-12-23 for code organization, env validation, shared-code registry, Server Components First, constants and review workflow → `docs/coding-conventions.md` and `docs/shared-code-registry.md`. Phase 0 gate passed on 2026-12-23 (`docs/adr/0046-v1-freeze-and-phase0-gate.md`); implementation proceeds by phase gates with the confirmed conventions.

### Coding conventions

Follow `docs/coding-conventions.md`: separate files/folders by responsibility (utils/functions, types/Zod, components, constants, server), kebab-case file names, one component per file (similar component families may share a file), one file per shared function, shared code documented in `docs/shared-code-registry.md`, Zod validation for env before use, constants in topic-split folders, Server Components First with `'use client'` only on justified leaves, no unnecessary hardcoding, tests colocated (`tests/e2e/` for E2E), and the before/after-coding checks listed there.

### Incremental real-feature UI/TSX workflow

UI/TSX work ships as small, reviewable **real feature increments** — never big-bang UI and **no new `/preview/**` routes, mock preview pages, or preview-only deliverables**. Existing preview routes/components are legacy/interim and must be retired as real features replace them. One increment = one real page, flow, or component family wired to real server/client code and data (or real API contracts with justified states). Write code in small inspectable pieces: types/constants → server/data → utils/hooks → components → route → tests. For each increment: state scope, files, acceptance, and checks; implement only that increment; run a runnable local app plus lightweight checks sufficient to confirm no bugs/errors (`pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, plus a quick targeted smoke only when needed). **User instruction 2026-12-25:** full `pnpm test:e2e` and integration/DB test suites are too heavy to run on every increment — skip them unless the user explicitly asks or a change truly needs them; then stop and send a review summary with actual results and `git diff --stat`. When a feature is done locally, tell the user it is ready to review with its `localhost:3000` URL. Wait for explicit user approval before committing/pushing and before starting the next increment. Keep Server Components First and isolate `'use client'` to justified leaves. See `docs/coding-conventions.md` §6.1 and `docs/agents/workflow.md` §4.

### Progress tracking and related docs

After every work item, before asking for review, update [docs/PROGRESS.md](docs/PROGRESS.md) (tick completed checklist items with evidence, update current/next item and pending-review list), [docs/work-plan.md](docs/work-plan.md) when scope/status/order changes, and all related docs (STATUS, ADR/spec, README, shared-code-registry, ticket/checklist as applicable). Never tick an item without actual evidence/results, and keep untested/runtime-gate items open. Detail stays in STATUS/tickets/ADRs; PROGRESS is the at-a-glance checklist for the user. Avoid writing transient “working tree awaiting commit” statuses into durable docs after commit.

### Continuous work, review and commits

The user's instruction of 2026-12-23 overrides the earlier automatic local-commit authorization: continue in-scope work, complete proportionate verification, then stop and send the user a review summary (what changed, files, commands/results actually run, limitations/risks, `git diff --stat`). Do NOT `git commit` or `git push` until the user explicitly approves that change; this applies to documentation-only changes too. After approval, commit and push as approved, then report the commit and next item. The user also requires topic-based commits (2026-12-23): split work into separate commits by topic (for example CI fix, convention/docs, each feature slice) instead of bundling unrelated changes in one commit; when one review contains multiple topics, state the planned commit split explicitly. Ask the user for missing product decisions while continuing independent work. Never use paid services or bypass phase gates/conventions.

### Issue tracker

Issues and specs live as markdown files under `.scratch/<feature>/`. See `docs/agents/issue-tracker.md`.

### Domain docs

Single-context: read `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.
