# T33 — Project Name Inferred B2: Catalogue and search (A31)

- **Persona:** coder
- **Model tier:** fast
- **Depends on:** T32
- **Workspace:** branch feat/name-inferred-catalogue, worktree ~/dev/worktrees/arkiv-agent-name-inferred-catalogue (from main once dependencies are merged; never push)

## Inputs
- T29 spike (`tasks/T29-project-name-inference-spike.md`, Handoff section): rules, thresholds, data contract, collision policy, "Every place that would use it"; prototype on local branch spike/name-inference (packages/catalogue/spike/, reference only)
- T30 spec `design/10-project-name-inferred.md`: marker (≈ prefix + neutral "inferred" tag; plain-text form `≈ Name (inferred)`), evidence tooltip/pane, search ranking, sorting, collisions (never merged; wallet suffix), real-label replacement, the 23-place inventory and the 18 QA checks
- Owner (A31): build B1-B4 as proposed
- Scope: catalogue rows and project filter (dataset-row.tsx, catalogue-view.tsx), dataset page header and breadcrumb (catalogue/[id]/page.tsx), command palette and map-search (inferred names ranked below real labels), per design/10.

## Milestones
- [x] Marked name in every catalogue place listed in design/10 for this area, with evidence tooltip and "same name on N other wallets" link
- [x] Search matches inferred names, ranked below real labels; A–Z sort ignores the ≈
- [x] design/10 QA checks for these places pass (list which); gate green; handoff

## Acceptance criteria
- [ ] An inferred name is never shown bare (marker everywhere, screen reader "Name, inferred name")
- [ ] Light and dark, 375 px
- [ ] pnpm test, typecheck, build green; e2e no worse than main
- [ ] No new dependencies (owner rule A15 and AGENTS.md)
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log
- 2026-12-05T19:05Z claimed (coder_claude-code_opus-5.5-med, respawned from -extra). Built lib/project-name.ts (one naming rule: label / inferred above DISPLAY_MIN / wallet, collision suffix, A–Z compare, search rank) and components/ui/project-name.tsx (marker, sr text, evidence tag button + inline evidence); wired catalogue row, project filter and chips, catalogue search, detail header/breadcrumb/title, command palette ranking, map-search ranking and marker. Unit tests added; full gate running.
- 2026-12-05T19:12Z review 3/3: candidate dc0092d, board 80a32a8.
- **Notify:** intent: one review nudge to arkiv-agent_orchestrator_claude-code_opus-5.5-med via ak-nudge.sh (board 80a32a8).

## Handoff

**What changed** (branch feat/name-inferred-catalogue, worktree ~/dev/worktrees/arkiv-agent-name-inferred-catalogue)
- `apps/arkiv-agent/lib/project-name.ts` (new): the one naming rule for the app. `projectName(attr, labels)` gives label / inferred (only at or above T32's `DISPLAY_MIN`) / wallet, keyed by `attr.label` (label or wallet, never the inferred name); wallet suffix `· 0x532c…` when the name equals a real label or `sharedWith > 0`; `plainName` (`≈ Name (inferred)` / `≈ Name`); `compareNames` (A–Z, ≈ ignored, wallets last); `nameRank` (0 exact label, 1 exact inferred, 2 prefix, 3 substring, 4 wallet; matches token too, never the word "inferred"); evidence wording helpers.
- `apps/arkiv-agent/components/ui/project-name.tsx` (new): `ProjectNameText` (≈ aria-hidden, sr-only ", inferred name", tag as evidence button / plain tag / none) and `InferredEvidence` (signal, up to 3 examples, agreement, confidence word + %, wallet, "Same name on N other wallets" link to `/catalogue?q=<token>`, fixed sentence). The tag button opens on hover, focus and tap; Esc closes and keeps focus; tooltip is viewport-fixed and clamped to a 16 px gutter so the table's scroll box can't clip it.
- Inventory rows done: 1 catalogue row (marker + tag, caption "inferred name · from dataset names · 85%", wallet line); 2 project filter (options marked, ties A–Z by name, wallets last; chip "Project: ≈ Name"; URL stays the wallet); 3 catalogue search (`matchesQuery` matches inferred name, token and wallet, ≈ in the query ignored); 4 detail header (marked name + tag, wallet line with Copy wallet address, "name inferred from dataset names · 85% confidence", evidence inline) and breadcrumb; 22 command palette (marked secondary text, results ranked per design/10); 23 detail document title `≈ Ecm (inferred) · <dataset>`; 18 map search: `lib/map-search.ts` ranks a real label above the same inferred name and marks `isInferred` on projects and datasets under them, `map-search.tsx` renders ≈ + tag / `≈ Parent`.
- `packages/catalogue/package.json`: subpath export `./infer-name` so client code can import `DISPLAY_MIN` without pulling the fs-backed package index.
- Tests: `lib/project-name.test.ts`, `lib/catalogue-filter.test.ts` (new), `lib/map-search.test.ts` (+2).

**How to verify**: Rabdi catalogue (`/catalogue?q=resona`, `?q=ecm`): marked rows, Resona rows show the wallet suffix (16 other wallets), tag tooltip; pick Ecm in Project filter (URL `project=0x9388…`); open a row (title, breadcrumb, inline evidence); ⌘K "ecm".

**Gate**: unit 805 passed (80 files), typecheck and build green. E2e: full run 47/56 on a cold server (page-load timeouts while the 1.5 GB Rabdi index builds); rerun of the 8 failed specs warm: 39/42, leaving the same 3 environment failures as main (financials calculator, price chart x2: GLM price data). Catalogue and map-search e2e pass.

**Checked in the browser** (Rabdi, current main indexes, 1,040 of 1,868 rows inferred): light 1280 px and dark 375 px for rows, tooltip, filter, chip, detail, palette. QA checks passed for these places: 1, 2, 3, 7 (hover, tap, Tab focus; Esc closes, focus stays), 8 (catalogue detail half), 9, 10 (filter URL uses wallet), 11 (catalogue, palette; map search by unit test), 12 (unit test; filter ties), 13, 15 (unit test), 17 (no new colours, tokens only), 18 (catalogue rows at 375). 16: sr text and aria-hidden ≈ / tag in place, not run with VoiceOver.

**Deviations, flagged**
1. Map search: ranking and marker are in place, but Decode's map nodes don't set `inferred` yet, so the map shows no marks until T34 (Decode) feeds `inferred: true` and the inferred name as the project node's `label`.
2. Catalogue list keeps the chosen sort when searching (search filters, it doesn't reorder); ranking applies where results are a ranked list (palette, map search).
3. QA 14 "Now labelled … Previously shown as ≈ Name" (7 days) is not built: it needs a stored previous inferred name per wallet, which T32's contract doesn't keep. Proposed as a follow-up (catalogue package + detail/pane).
4. Filter options show the tag as a small "inferred" box rather than the literal text "(inferred)"; the accessible name is "Name, inferred name".
5. Tiramisu not checked in the browser (Rabdi only); the unit tests are network-independent.
