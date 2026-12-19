# Coordinator review notes — OpenCode preparation

2026-12-19. These are review findings, not new product decisions. Apply corrections to OpenCode proposal drafts before importing/committing them as reusable preparation.

## Tree draft first pass

- In `12-tree-layout-proposal.md`, relationship table row `unknown` must distinguish **a known Parent-Child edge with subtype unknown** (valid, stored per ADR-0003) from **no known parent** (no edge and no blank Member). Do not map the unknown subtype to “ไม่มี edge”.
- Export-tree **Should** and destination covering all Should documentation are already established. Do not ask whether it is in scope again; ask which export behavior/format/scope to support, and keep delivery priority Should.
- Server/client layout computation is a technical proposal needing feasibility evidence, not a forced library/coding-conventions decision for the user now. First-round user questions should describe behavior and tradeoffs in plain language.
- HANDOFF Current item should advance with the status table, not continue describing item1 after item2 is in progress.

## Board draft first pass

- `13-14-board-collaboration-proposal.md` asks whether to show real names vs nicknames in presence. Real names are already excluded by ADR-0002/current requirements. Ask only nickname/alias display detail if needed, not whether to reintroduce real names.
- Distinguish field-level merge of a whole text string from simultaneous character-level collaboration. Do not imply field-level LWW merges two text edits without loss; the chosen text/conflict UX is still a human decision.

## Module/API/traceability first pass

- In module frontier drafts, do not reopen the already-confirmed rule that Admin cannot open sealed Capsule before time. Ask only operational handling/audit/recovery details that remain open.
- In `19-21-handoff-gaps.md`, separate already-confirmed 401/403/404 authorization semantics from proposed API conventions; those semantics are not awaiting a fresh user choice.
- Exact FR-ID mapping needs a second source check, not just presence of58labels: UX-01 is audience/Thai/mobile; UX-02 contains type size/targets/contrast/200%; UX-03 gesture alternatives (bottom nav belongs UX-04). OPS-01 includes DB/media backup/RPO/RTO/restore AND export; OPS-02 covers environments/migration/logging/monitoring/budget. Keep baseline ID meaning plus explicit overrides, avoid shifting requirements to a different ID silently.
- Ensure every stable decision is excluded from user question frontiers even when an older ticket body still lists it as a question. Some closed ticket Question/Progress content is historical.

## Realtime audit and handoff review

- User already confirmed private family-only use, no charging and zero budget. Do not put commercial/personal status, budget flexibility or provider/library preference in the current HITL question frontier. A vendor wording conflict is a research gap, not grounds to reopen those answers. Provider/library discussion waits until the documented pre-implementation gate.
- Do not ask the user to reduce confirmed ten-editor scope as a default next step; report candidate feasibility and unverified constraints, keep confirmed requirements intact.
- Ably fan-out arithmetic: if 10 subscribers already include each publisher, inbound 10 + deliveries 100 = 110, not 120. Do not count echo twice. State whether sender delivery is included; recompute all dependent duration estimates consistently and label estimates, not runtime evidence.
- HANDOFF phrase 'no provider calls beyond public documentation fetches' confuses research provider with OpenCode model usage: actual free model calls are ongoing. Record 'No OpenCode model quota/rate-limit error observed' separately from 'No realtime service account/API runtime calls or benchmark'.
- Keep research language conditional where viewer count/monthly activity remains unknown. Do not claim all zero-budget architectures impossible because one hosted tier fails a scenario.

No draft imported yet. Official-source claims and remaining files still need review. No quota exhaustion observed at this checkpoint.
