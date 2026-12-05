# T38 — Use the inferred name whenever a project's name isn't human-readable (A34)

- **Persona:** coder2
- **Model tier:** fast
- **Depends on:** — (base: main, current tip; T32-T37 merged)
- **Workspace:** branch feat/inferred-when-unreadable, worktree ~/dev/worktrees/arkiv-agent-inferred-when-unreadable (from main; never push)

## Inputs
- Owner (A34): "Use inferred name of project name is not humans readable."
- Part A, Decode map: today projects with only an inferred name are hidden until "Unlabelled wallets" is on (decode-view `findOnMap`, graph filter). T34 handoff (`tasks/T34-name-inferred-decode-ask.md`, Handoff section) measured the cost: up to 467 more hubs on Rabdi by default
- Part B, unreadable labels: packages/catalogue/src/infer-name.ts (`inferProjectName`, `DISPLAY_MIN`), `Attribution.inferred` (creator projects only today), `lib/project-name.ts` naming rule, design/10 marker rules
- T31 measurement recipe (`tasks/T28-universe-perf-spike.md`, Handoff section)

## Milestones
- [x] Part A: a project with a displayable inferred name counts as named for the map's default view and the "Unlabelled wallets" filter; re-measure Rabdi idle/drag/select (normal and 4× CPU) and report before/after
- [x] Part B: define "not human-readable" for a real label (hex 0x…, UUID, long hash-like or random tokens; list the rule and count matches per network with examples); for those, compute an inferred name from the project's datasets and show it marked ≈ everywhere the T33-T35 helpers show inferred names; the raw label shows in the evidence ("label: 0x…") and stays the identity for queries, filters, URLs, cohorts
- [x] Unit tests for the readability rule (readable labels like "axis", "lookout-arkiv", "crossfare" never flagged) and for Part A filtering
- [x] Gate green; handoff with counts, before/after frame rates and any project whose display name changed (sample)

## Acceptance criteria
- [x] A readable real label is never replaced; an inferred name is never shown bare
- [x] Map at rest on Rabdi stays usable: if idle fps under 4× CPU drops by more than ~20% vs T31, say so plainly in the handoff with numbers
- [x] pnpm test, typecheck, build green; e2e no worse than main
- [x] No new dependencies (owner rule A15 and AGENTS.md)
- [x] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [x] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Amendments
- 2026-12-05T20:02:21Z A37 (owner): on the universe map (3D labels, node/link tooltips, map search rows) show an inferred name without the hex wallet suffix ("≈ AXIS", not "≈ AXIS · 0xe7…"), including for name collisions and unreadable labels from Part B; the wallet stays in the project pane, evidence and title attribute. Other pages keep design/10's suffix. Add a unit test and say it in the handoff.

## Amendments
- 2026-12-05T20:02:21Z A37 (owner): on the universe map (3D labels, node/link tooltips, map search rows) show an inferred name without the hex wallet suffix ("≈ AXIS", not "≈ AXIS · 0xe7…"), including for name collisions and unreadable labels from Part B; the wallet stays in the project pane, evidence and title attribute. Other pages keep design/10's suffix. Add a unit test and say it in the handoff.

## Progress log
- 2026-12-05T19:51Z claimed; baseline measured on main code (Rabdi, normal and 4× CPU).
- 2026-12-05T20:05Z Part B, Part A and the A37 amendment implemented; unit, typecheck, build green; e2e 58/60 (2 Ask tests hit Arkiv HTTP 429); after-measurement done.

## Handoff
**Readability rule (Part B)**: `isReadableLabel` in `packages/catalogue/src/infer-name.ts`. A label is unreadable if it is any of the following:
- `0x` plus 6 or more hex digits
- 12 or more bare hex digits
- a UUID (with or without dashes)
- one run of 20 or more letters and digits that contains 3 or more digits (hashes, base58 ids)

Words with separators, short tokens and versions always read as names ("axis", "lookout-arkiv", "crossfare", "arkiv-graph-social-v3", "kinetic_v2", "web3" are tested).

**Counts**:
- Tiramisu: 0 of 106 labels are unreadable.
- Rabdi: 30 of 141 are, all UUIDs (e.g. `7a001269-…`), and all 30 now show "≈ Battle Arena" (85%, from dataset names, `sharedWith` 30).
- Sample display change: `7a001269-ebe0-4a8f-9916-47fe190671b5` became "≈ Battle Arena · 7a0012…" in the catalogue and "≈ Battle Arena" on the map.

**How it works**:
- `withInferredNames` also infers for unreadable labels, once per label, with `InferredName.rawLabel`.
- `projectName` shows the inferred name, marked, only when the label is unreadable and the confidence is at or above `DISPLAY_MIN`. A readable label is never replaced, whatever is stored.
- The label stays the key for URLs, filters and cohorts. Evidence shows "Label 7a0012…71b5" and "Links use the label"; the copy button reads "Copy label".
- The Insights and Financials tables check the inferred name first.
  - `inferredByWallet` adds `label:<label>` keys; pulse and cost look them up.
  - Aggregates must be rebuilt to pick these up.
- Decode `assemble` passes `inferred` for labels too. The project pane drops the duplicate `?q=` catalogue link and uses `?project=<label>`.
- The Ask prompt sends `Name (inferred name; label <label>)`.
- `withPreviousNames` skips a label already shown with its own inferred name.

**Part A**:
- `mapProjects` in `lib/decode-names.ts`: a wallet with a displayable inferred name counts as named for the map's default view.
- "Unlabelled wallets" now only adds bare or weakly named wallets; its tooltip says so.
- Unit tests cover the default view, linked wallets and the toggle.

**A37**: `namedNodes` drops the wallet suffix, so 3D labels, tooltips and map search rows show "≈ AXIS". The picker, pane, evidence and other pages keep the design/10 suffix. A unit test asserts "Kinetic" with no suffix on a clash.

**Measurements**: Rabdi, T28 recipe, fps, before (main, e63e5f0) then after.

| Phase | Normal: before → after | 4× CPU: before → after |
|---|---|---|
| idle | 59.8 → 59.8 | **26.9 → 16.9; re-run 18.4** |
| drag | 59.7 → 59.6 | 32.8 → 17.9 |
| zoom | 59.9 → 59.6 | 34.7 → 17.2 |
| select | 17.4 → 58.9 | 26.0 → 12.1 |
| fly | 59.4 → 59.7 | 57.9 → 55.0 |

- **Idle at 4× CPU drops 32–37%, past the ~20% line.**
  - Default hubs grow: draw calls per frame go from 4,524 to 6,169.
  - At 4×, idle now shows long tasks (86 tasks, 4.9 s), which points to CPU per frame (labels, rings, simulation) rather than GPU.
  - At normal speed everything stays at about 60 fps.
- The normal-speed select gain: the measured selects no longer trigger the one-time "Unlabelled wallets" reveal (the T34 cost).
- Options if 4× matters:
  - draw inferred-wallet hubs without labels until hover or zoom;
  - cap default hubs by live records;
  - or keep Part A off by default on Rabdi.
- JSON is in the session scratchpad (not durable).

**Gate**:
- vitest 835/835; typecheck green; build green.
- e2e 58/60. The 2 failures are `ask.e2e.ts:16` and `:74`, and both show Arkiv's "free query budget is used up (HTTP 429)" after repeated live runs.
  - `:74` also has a test bug: its `.or()` locator matches both the sr-only and the visible copy of the 429 message (strict mode). Follow-up, not fixed here.
  - `decode.e2e:52` and `map-search.e2e:34` flaked once under load and passed on re-run.

**Other**:
- Arkiv feedback F16: UUID project labels.
- No new dependencies.
- Browser-checked on Rabdi: catalogue filter, dataset page evidence, map search.
