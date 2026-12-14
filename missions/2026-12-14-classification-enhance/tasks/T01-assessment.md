# T01: S0 assessment and staged implementation plan

- **Persona:** coder2
- **Model tier:** frontier
- **Depends on:** —
- **Workspace:** branch docs/classification-assessment, worktree ~/dev/worktrees/arkiv-agent-classification-assessment (created by the orchestrator from main); push this branch only

## Inputs
- `missions/2026-12-14-classification-enhance/classification_enhance.md` (the owner's assignment; read all of it), BRIEF.md, PLAN.md (draft stages S1-S5).
- AGENTS.md. Decode code: packages/decode/src/{purpose,assemble,types,writers}.ts, packages/catalogue/src, packages/db/src, packages/indexer/src/attributes.ts, apps/arkiv-agent (filters, ARCHETYPE_COLOR, project detail, lib/project-groups.ts).
- Note: mission 2026-12-14-domain-unclear (coder) is changing apps/arkiv-agent/components/decode/project-panel.tsx and lib/project-groups.ts in parallel. Read only; don't plan edits that collide with it without saying so.

## Milestones
- [ ] Phase 1 trace written up: vocabulary, threshold, ties, confidence; evidence passed in; the stored contract and how it is persisted and versioned; writers and namespaces; preview bytes (the 256-byte limit) and attribute values per network; where and how often aggregation runs; UI and API consumers; existing tests. With file:line refs.
- [ ] Reference cases rechecked read-only on the current data (Canton Venues, Fairtown, Kallr, Strike/Bynomo, receipts): what the evidence looks like now and what the current classifier says. Sanitised, with no wallet addresses or free text.
- [ ] Staged plan: refine S1-S5 into tasks with persona, model tier, depends, acceptance and risks. Include the evidence and weighting model, sampling bounds, the contract change (with back-compat), cache and versioning, the benchmark method and the review sample. Say what can run in parallel.

## Acceptance criteria
- [ ] Docs only: ASSESSMENT.md plus this task file. No code changes.
- [ ] Indexes and data/ are read-only (e.g. sqlite3 -readonly). Running services are untouched.
- [ ] No session IDs, emails, home paths, wallet addresses or secrets in files or commits.
- [ ] No new dependencies (never axe-core). Arkiv friction goes in arkiv/arkiv-feedback.md if any.

## Progress log

## Handoff
