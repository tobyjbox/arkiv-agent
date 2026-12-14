# T07: S4: explanation UI (evidence panel, strength word, alternatives, fallback)

- **Persona:** coder2
- **Model tier:** standard
- **Depends on:** T05 (merged 6b26790; not live yet: owner chose to go live together with S4)
- **Workspace:** branch feat/classification-explain, worktree ~/dev/worktrees/arkiv-agent-classification-explain (created by the orchestrator from main); push this branch only

## Inputs
- ASSESSMENT.md §4.7, §5 S4; PLAN.md Amendments (owner: strength word strong/moderate/weak, **no percentage** for stage-2 results; betting new primary).
- T06 "S3/S4 must keep": evidenceDetails as plain escaped text, terms only; never the preview, source string, creator address or schema values beyond terms.
- bench/context.md findings (weak results worth showing as weak).

## Milestones
- [x] decodeProjectDetails passes the new Purpose fields through; project panel shows archetype (+ subcategory), strength word, the fixed summary sentence, evidence grouped by source (current: names/fields/values/payload; related; historical, labelled), alternatives; no % for stage-2 results; baseline-only results keep today's text
- [x] Fallback: an old decode:v1 aggregate without the new fields renders as today (fixture test); map-guide.tsx copy updated (purpose is no longer only from names); Betting shows correctly in By domain, list and catalogue filter
- [ ] Tests: unit for the panel mapping; e2e for the project panel (stage-2 project shows strength word and evidence, no %; old aggregate fallback), run against a :3102 preview built from the branch with scratch index copies that have S3 aggregates (run the aggregates on the copies, never on data/)

## Acceptance criteria
- [ ] Gate green (unit, typecheck, build) and the touched e2e specs pass; existing filters, colours, URLs unchanged
- [ ] Accessibility in line with the existing panel (headings, sr-only text); no new dependencies (never axe-core)
- [ ] data/, live indexes, :3101 and running indexers untouched; stop your :3102 preview when done
- [ ] No session IDs, emails, home paths; Arkiv friction logged if any

## Progress log
- 2026-12-14T14:39Z M1+M2: purpose-view.ts (pure mapping) + purpose-section.tsx; decodeProjectDetails already passes the whole Purpose, no change needed; old decode:v1 and baseline@1 keep today's text (unit); map-guide copy; Betting covered by filter and By domain tests (ARCHETYPES-driven, no hard-coded lists).

## Handoff
