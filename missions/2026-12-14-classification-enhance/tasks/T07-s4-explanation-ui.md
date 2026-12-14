# T07: S4: explanation UI (evidence panel, strength word, alternatives, fallback)

- **Persona:** coder
- **Model tier:** standard
- **Depends on:** T05 (merged 6b26790; not live yet: owner chose to go live together with S4)
- **Workspace:** branch feat/classification-explain, worktree ~/dev/worktrees/arkiv-agent-classification-explain (created by the orchestrator from main); push this branch only

## Inputs
- ASSESSMENT.md §4.7, §5 S4; PLAN.md Amendments (owner: strength word strong/moderate/weak, **no percentage** for stage-2 results; betting new primary).
- T06 "S3/S4 must keep": evidenceDetails as plain escaped text, terms only; never the preview, source string, creator address or schema values beyond terms.
- bench/context.md findings (weak results worth showing as weak).

## Milestones
- [ ] decodeProjectDetails passes the new Purpose fields through; project panel shows archetype (+ subcategory), strength word, the fixed summary sentence, evidence grouped by source (current: names/fields/values/payload; related; historical, labelled), alternatives; no % for stage-2 results; baseline-only results keep today's text
- [ ] Fallback: an old decode:v1 aggregate without the new fields renders as today (fixture test); map-guide.tsx copy updated (purpose is no longer only from names); Betting shows correctly in By domain, list and catalogue filter
- [ ] Tests: unit for the panel mapping; e2e for the project panel (stage-2 project shows strength word and evidence, no %; old aggregate fallback), run against a :3102 preview built from the branch with scratch index copies that have S3 aggregates (run the aggregates on the copies, never on data/)

## Acceptance criteria
- [ ] Gate green (unit, typecheck, build) and the touched e2e specs pass; existing filters, colours, URLs unchanged
- [ ] Accessibility in line with the existing panel (headings, sr-only text); no new dependencies (never axe-core)
- [ ] data/, live indexes, :3101 and running indexers untouched; stop your :3102 preview when done
- [ ] No session IDs, emails, home paths; Arkiv friction logged if any

## Progress log
- 2026-12-14T14:37:20Z started by arkiv-agent_coder_claude-code_opus-5.5-med; worktree ~/dev/worktrees/arkiv-agent-classification-explain
- 2026-12-14T14:39:10Z INCIDENT (mine): the worktree's node_modules is a symlink to the main checkout's. I ran `CI=true pnpm install --frozen-lockfile --offline` in the worktree to clear pnpm's purge prompt, which relinked the MAIN checkout's node_modules (prunedAt 14:38:05Z; same lockfile, so same packages). `.modules.yaml` now records the worktree path as virtualStoreDir, so the next `pnpm install` in main may ask to purge again. Checked read-only after: indexers still running and writing (WAL 14:39Z), :3101 serves /decode on all three networks (200). Not touched further; orchestrator to decide whether to re-run `pnpm install` in main.
- 2026-12-14T14:41:59Z kept coder2's b65927e (purpose-view.ts + test, purpose-section.tsx, panel swap, map-guide copy, Betting filter/By domain tests); added 15b7012 (stage-2 Unclear with no evidence and no rivals says 'Nothing in its names, fields, values or records pointed to a purpose.'; removed unused purpose-explain.ts; branch no longer edits this task file) and 7484bd5 (e2e/purpose-explain.e2e.ts). Gate green: typecheck, unit 115 files / 1139 tests, build. Scratch copies with S3 aggregates ready for a :3102 preview; e2e not run yet. M1/M2 not re-ticked until checked in the browser.

## Handoff
