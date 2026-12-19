# OpenCode delegation — Phase 0 preparation

Requested by user: 2026-12-19. Coordinator: Codex main agent.

Use ONLY `opencode/deepseek-v4.1-flash-free`. Never switch provider/model or paid tier automatically. No code/setup/dependencies/service signup/deploy/push. User requires a library/coding-conventions discussion after docs are ready, before any implementation.

## Workspace and authority

Work only in your isolated worktree for family-memory-book. Read AGENTS.md, docs/STATUS.md, docs/agents/workflow.md, docs/README.md, docs/requirements.md, GLOSSARY.md, relevant docs/adr and current tickets first. Do not read secrets, .env, auth stores, private OS files, or credentials. Do not edit outside this worktree. Do not modify AGENTS.md, approved requirements/ADRs, ticket statuses, prototype/application code, or main STATUS. Do not claim/resolve HITL tickets: this task is preparation for human decisions, not resolving those decisions. No git commits, merges, branch switching, destructive commands or package installation. Coordinator will review/import/commit separately.

Read-only shell diagnostics and document creation are allowed. Use apply_patch for file edits. Limit output files to `.scratch/product-docs/opencode-prep/` in YOUR worktree.

## Confirmed context (do not reopen)

- Phase 0.2; account ticket 11 resolved. Do not implement.
- Family is the independent main lineage workspace. Family Group is optional flat group within it. No self-leave main Family; admins may remove access while data/credits stay. Group exit removes that group's grants, but main Family/other groups stay. Visibility union/private rules remain.
- No legal/real names or email/social login. Local per-user invite+activation/passphrase/session; only user as sole Super Admin for now, protected last-active-admin; Viewer self-profile exception. Inactive blocks all access but retains everything.
- Additional Family creation is one successful creation per grant, grant doesn't auto-expire before use/revoke. Previously accepted Family member needs a grant even if never a creator. See latest ADRs for exact details.
- Zero budget, no paid libraries/services, no silent upgrades; at least 10 simultaneous editors in ONE board, mostly viewers normally. FigJam-like collaboration is intent, not permission to copy all features or choose libraries.
- Next human ticket is tree layout/navigation; media/Memory/Life Book and board semantics follow. Resolved research reports are snapshots, not proof install/build or zero-budget feasibility passed.

## Useful work queue

Complete in order, saving each document before continuing. Prepare Thai prose with exact source paths and citations. Label all proposed decisions as proposals, distinguish verified facts/confirmed rules/open questions, and do not invent user answers.

1. `12-tree-layout-proposal.md`: inspect ticket12, relevant ADRs and prototype tree/profile code. Map existing behavior vs requirements; propose minimal coherent UX for300/1000 members10generations on mobile; shared vs personal layout tradeoffs; fold/search/return viewport/list accessibility; tricky partners/parent subtypes; no library choices. Give first frontier questions with recommendations and dependent later questions. Avoid asking confirmed domain questions again.
2. `23-memory-media-life-book-proposal.md`: inspect ticket23/media research/prototype. Draft Memory/Media/Life Book entity relationships/lifecycles and visibility/reference decision matrix, including portrait family-wide vs private media and consent/reuse. All choices remain proposed.
3. `13-14-board-collaboration-proposal.md`: inspect tickets13/14, current research03 and prototype. Draft concrete scenario matrix for10editors+viewers: simultaneous edits/drag/text/delete/undo/offline/reconnect/revocation and independent metadata/profile changes. Explain what is merely localStorage mock. No final provider/library decision.
4. `15-18-module-frontiers.md`: prepare Story/Legacy/OnThisDay/Capsule question trees/scenarios and dependencies. Do not substitute your preferences for decisions. Respect sealed Capsule and zero-budget LINE quota facts with dates.
5. `19-21-handoff-gaps.md`: prepare API/ops/QA handoff gaps,58baseline requirementIDs+7AC mapping to tickets/proposal sections; source evidence vs genuinely unverified requirements. API architecture conventions may be proposals only; no coding conventions/library selection yet.
6. `zero-budget-realtime-audit.md`: if web tools available, check CURRENT OFFICIAL sources for at least10editors in one room plus spectators, free quotas/overage behavior, persistence/undo/revocation. Inspect Liveblocks and no-charge alternatives as research only. Cite direct URLs and access date; if browsing not available state unverified clearly, never invent facts. Do not sign up/authenticate/pay. Do not overwrite existing research03.
7. Independently review your own drafts for contradictions, duplicate user questions, incorrect scope, misleading tests/free claims; fix within proposal folder only. Produce `REVIEW.md` with checks actually executed and limits. No benchmark/build/E2E claims without execution (implementation is not authorized).

## Progress and stopping

Maintain `HANDOFF.md` in your output folder after each item: completed files, current item, blockers/questions for user, proposed next work, facts needing verification. Report session/model ID if visible.

Use the free allowance for useful project work. If the provider returns a usage/quota/rate-limit error, do not switch model/pay/retry indefinitely. Preserve exact observed error, timestamp and checkpoint in HANDOFF when possible; stop and report `LIMIT_REACHED` with evidence so coordinator can notify user and continue elsewhere.

If all useful independent preparation is complete before a limit, report `PREPARATION_COMPLETE` honestly with remaining HITL questions. Do not manufacture work or say quota is exhausted without an actual provider error. End-of-turn/token budget is not by itself proof of a provider quota limit.

At completion report concise file list, checks, exact blockers, and whether an actual quota error occurred. Do not commit; coordinator reviews first.
