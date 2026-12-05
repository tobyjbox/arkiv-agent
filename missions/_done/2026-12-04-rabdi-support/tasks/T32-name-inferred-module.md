# T32 — Project Name Inferred B1: naming module and catalogue field (A31)

- **Persona:** coder
- **Model tier:** fast
- **Depends on:** —
- **Workspace:** branch feat/name-inferred-module, worktree ~/dev/worktrees/arkiv-agent-name-inferred-module (from main once dependencies are merged; never push)

## Inputs
- T29 spike (`tasks/T29-project-name-inference-spike.md`, Handoff section): rules, thresholds, data contract, collision policy, "Every place that would use it"; prototype on local branch spike/name-inference (packages/catalogue/spike/, reference only)
- T30 spec `design/10-project-name-inferred.md`: marker (≈ prefix + neutral "inferred" tag; plain-text form `≈ Name (inferred)`), evidence tooltip/pane, search ranking, sorting, collisions (never merged; wallet suffix), real-label replacement, the 23-place inventory and the 18 QA checks
- Owner (A31): build B1-B4 as proposed
- Scope: packages/catalogue/src/infer-name.ts (pure `inferProjectName`), `inferred` on creator Attributions in types.ts, run once per creator-grouped project in load.ts `build`; override map for known spellings (AXIS, Any%, AutoNex, plus T23 named members). No UI.

## Milestones
- [x] Module and override map, ported from the prototype
- [x] `inferred` field on creator Attributions in the catalogue build; label/labelAttr unchanged
- [x] Unit tests from T29 cases: Stryde refused, dutube-poc → Dutube, event names refused, lone `_` head, ENS parent, app id, generic heads, threshold 0.5 vs 0.4 hint, `sharedWith`
- [x] Gate green; handoff with Rabdi and Tiramisu counts re-run

## Acceptance criteria
- [ ] Counts match T29 within a few percent on the current indexes (say why if not)
- [ ] Nothing that means "real label" (label, labelAttr, cohort matching, URLs) carries the inferred name
- [ ] pnpm test, typecheck, build green; e2e no worse than main
- [ ] No new dependencies (owner rule A15 and AGENTS.md)
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log
- 2026-12-05T15:55Z claimed (board 9aad648).
- 2026-12-05T15:56Z module ported: packages/catalogue/src/infer-name.ts (`inferProjectName`, `withInferredNames`, `displayName`, `DISPLAY_MIN` 0.5), `InferredName` and `Attribution.inferred?` in types.ts, one call in load.ts `build` after `buildDatasets`. 8 unit tests (test/infer-name.test.ts).
- 2026-12-05T16:00Z counts re-run through the real build on the current indexes (see Handoff: both indexes are partial right now). Gate: unit 794, typecheck, build green; e2e 53/56 (the same 3 environment failures as main: financials calculator, price chart x2). Implementation 2ee9d64, board 34ca7f6 at 3/4.

## Handoff
- **Candidate:** branch feat/name-inferred-module, implementation 2ee9d64.
- **Contract (for T33-T35):** `Attribution.inferred?: InferredName` on creator-grouped projects only: `{ name, token, from: "dataset-prefix" | "ens" | "app-attr", confidence, examples (up to 3), agree, of, sharedWith }`. Show as a name only when `confidence >= DISPLAY_MIN` (0.5); below it, show the wallet (0.4 = a lone `_` head, a hint). `token` is the lowercase search key; `sharedWith` = other wallets with the same token (never merged; design/10 wallet suffix). The design/10 evidence line maps to `from` + `examples` + `agree`/`of`; the confidence word to `confidence`. Exported from `@arkiv-agent/catalogue`.
- **Label safety:** `label` (wallet), `labelAttr` (null), `isPrefix`, `confidence`, cohort matching, snippets and URLs are unchanged; the build never sets `inferred` on a labelled project (checked by a unit test and on both indexes: 0 cases).
- **Counts (current indexes, 16:00Z), and why they don't match T29:**

  | | Rabdi now | Rabdi T29 (15:32 snapshot) | Tiramisu now | Tiramisu T29 |
  | --- | --- | --- | --- | --- |
  | Projects | 70 | 796 | 67 | 168 |
  | Unnamed | 57 | 655 | 23 | 62 |
  | Named | 24 (42%) | 504 (77%) | 2 (9%) | 18 (29%) |
  | Displayable (≥ 0.5) | 21 (15 distinct) | 467 (162 distinct) | 1 | 14 (3 distinct) |

  main's live indexes are being rebuilt by other work (Rabdi 25,596 entities, 30 MB, against 467,388 at 15:32; Tiramisu shows 67 projects in the 7-day window against 168). The spike's snapshots went with its worktree, so the T29 numbers can't be re-run on the same data. The rules are the T29 rules unchanged (the 8 tests cover each T29 case), so the counts should return to T29's within a few percent once the rebuild finishes; re-run with the same one-off script (loadCatalogue per network, count `project.inferred`) at review or before T33.
- **Override map:** spellings only, by token (AXIS, Any%, AutoNex, AskOnly, BlackBox, Bid3, GPU Pool, Lookout-Arkiv!, Stryde, Mergit, GraphPay). T23's member wallet lists live in packages/pulse (catalogue doesn't depend on pulse), so they are not copied: Stryde's wallets stay refused, as in T29.
- **Deviations:** none from the brief. No new dependencies. No Arkiv friction beyond F15 (T29).
- **Notify:** intent: one review nudge to arkiv-agent_orchestrator_claude-code_opus-5.5-med via ak-nudge.sh (board f6d8441).
