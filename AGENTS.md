## Agent skills

### Start and handoff

Read `docs/STATUS.md` first for the current phase and next action, then follow `docs/agents/workflow.md`. Verify live Git/ticket state before working. Before handing off, update the active ticket and `docs/STATUS.md`; update roadmap phase state only when its gate is met. Keep detailed answers in tickets/ADRs and link them from status rather than duplicating them.

### Current requirements

Start with `docs/INDEX.md` and `docs/requirements.md`. Track unresolved decisions in `docs/open-questions.md` and their linked tickets. `Our_Roots_SRS.md` is a preserved baseline, not the current specification on its own. Follow the supersession table in current requirements; do not turn research recommendations or prototype behavior into product decisions.

### Before implementation

The user explicitly requires a separate discussion of library choices and coding conventions after the documentation is ready and before coding starts, including project scaffolding/setup. Do not ask for these choices during the current documentation work. At the Phase 0 exit, ask the user, record their confirmed guidance in the project docs, and only then proceed with implementation. Existing stack directions and research are inputs, not a substitute for this discussion. See `docs/STATUS.md` and `docs/agents/workflow.md`. The user-confirmed outcome of the 2026-12-22 discussion is recorded in `docs/adr/0035-tech-stack-libraries-conventions-and-scaffold.md`, `docs/tech-stack.md`, and `docs/coding-conventions.md`; Phase 0 gate/sign-off/proofs still apply before any scaffold/implementation.

### Continuous work and commits

The user authorizes continuing in-scope work and local commits. Announce the next work item, complete proportionate verification/review, report results before committing, then report the commit and next item. Ask the user for missing product decisions while continuing independent work. This does not authorize paid services, pushes/PRs, or bypassing the pre-implementation discussion.

### Issue tracker

Issues and specs live as markdown files under `.scratch/<feature>/`. See `docs/agents/issue-tracker.md`.

### Domain docs

Single-context: read `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.
