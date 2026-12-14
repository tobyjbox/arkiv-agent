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
- [x] Phase 1 trace written up: vocabulary, threshold, ties, confidence; evidence passed in; the stored contract and how it is persisted and versioned; writers and namespaces; preview bytes (the 256-byte limit) and attribute values per network; where and how often aggregation runs; UI and API consumers; existing tests. With file:line refs.
- [x] Reference cases rechecked read-only on the current data (Canton Venues, Fairtown, Kallr, Strike/Bynomo, receipts): what the evidence looks like now and what the current classifier says. Sanitised, with no wallet addresses or free text.
- [x] Staged plan: refine S1-S5 into tasks with persona, model tier, depends, acceptance and risks. Include the evidence and weighting model, sampling bounds, the contract change (with back-compat), cache and versioning, the benchmark method and the review sample. Say what can run in parallel.

## Acceptance criteria
- [x] Docs only: ASSESSMENT.md plus this task file. No code changes.
- [x] Indexes and data/ are read-only (e.g. sqlite3 -readonly). Running services are untouched.
- [x] No session IDs, emails, home paths, wallet addresses or secrets in files or commits.
- [x] No new dependencies (never axe-core). Arkiv friction goes in arkiv/arkiv-feedback.md if any.

## Progress log
- 2026-12-14 coder2: claimed (4d8bf10). Traced purpose/assemble/catalogue/db/indexer/app consumers; rechecked the five reference cases read-only on Rabdi (block 1,934,567), plus preview coverage on all three networks; wrote ASSESSMENT.md.

## Handoff
- **Deliverable:** `missions/2026-12-14-classification-enhance/ASSESSMENT.md`. Docs only; no code, dependency or feedback-log changes (no Arkiv friction found).
- **Key finding:** Canton Venues is Unclear because `arkiv.schema` takes the single discriminator slot (`catalogue/src/infer.ts:15`), so its `kind` values (quotecheck, execution) never reach `classifyPurpose`. The vocabulary is only the label, discriminator and field names (`decode/src/assemble.ts:68`).
  - The existing unit test (`decode/test/decode.test.ts:50`) passes those words in by hand, so it hides the gap.
- **Evidence without RPC:**
  - 256-byte payload previews on Rabdi and Tiramisu (Canton's carry `edge_net_bps`, `min_pool_usd`, `venues`). They're cheap to read (about 0.1 s for all live records on Rabdi), but the classifier doesn't use them today.
  - Expired schemas outside the 7-day catalogue window are still in `Attribute`. Reading them takes about 1.6 s on Rabdi, so they need a cached history summary.
  - Sorbet's seeded data has profile values only.
- **Current results:**
  - Fairtown is Finance only on an alphabetical tie-break against Marketplace.
  - Strike and Bynomo is Finance on the generic words asset and price.
  - Kallr is split between AI agents (creator) and Finance (the trades' new owners).
  - Rabdi has 421 of 617 projects Unclear.
- **Plan:** S1 fixtures and harness, S2 evidence, S3 contextual scoring, S4 contract and UI (after domain-unclear merges), S5 benchmark and security review. It includes the weights, bounds, a back-compatible `Purpose` extension, cache and versioning, and held-out evaluation.
- **Open questions for Toby (ASSESSMENT §6):** betting as a subcategory or a primary archetype; replacing % with a strength word; the history refresh interval; flagged or direct rollout.
- **Not done:** no runtime measurement of the aggregate (it isn't in current telemetry; S1 measures it).
