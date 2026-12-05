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
- [ ] Part A: a project with a displayable inferred name counts as named for the map's default view and the "Unlabelled wallets" filter; re-measure Rabdi idle/drag/select (normal and 4× CPU) and report before/after
- [ ] Part B: define "not human-readable" for a real label (hex 0x…, UUID, long hash-like or random tokens; list the rule and count matches per network with examples); for those, compute an inferred name from the project's datasets and show it marked ≈ everywhere the T33-T35 helpers show inferred names; the raw label shows in the evidence ("label: 0x…") and stays the identity for queries, filters, URLs, cohorts
- [ ] Unit tests for the readability rule (readable labels like "axis", "lookout-arkiv", "crossfare" never flagged) and for Part A filtering
- [ ] Gate green; handoff with counts, before/after frame rates and any project whose display name changed (sample)

## Acceptance criteria
- [ ] A readable real label is never replaced; an inferred name is never shown bare
- [ ] Map at rest on Rabdi stays usable: if idle fps under 4× CPU drops by more than ~20% vs T31, say so plainly in the handoff with numbers
- [ ] pnpm test, typecheck, build green; e2e no worse than main
- [ ] No new dependencies (owner rule A15 and AGENTS.md)
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Amendments
- 2026-12-05T20:02:21Z A37 (owner): on the universe map (3D labels, node/link tooltips, map search rows) show an inferred name without the hex wallet suffix ("≈ AXIS", not "≈ AXIS · 0xe7…"), including for name collisions and unreadable labels from Part B; the wallet stays in the project pane, evidence and title attribute. Other pages keep design/10's suffix. Add a unit test and say it in the handoff.

## Progress log

## Handoff
