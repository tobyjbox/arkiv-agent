# T34 — Project Name Inferred B3: Decode and Ask (A31)

- **Persona:** coder2
- **Model tier:** fast
- **Depends on:** T32, T31, T36 (T36 also edits project-panel.tsx)
- **Workspace:** branch feat/name-inferred-decode-ask, worktree ~/dev/worktrees/arkiv-agent-name-inferred-decode-ask (from main once dependencies are merged; never push)

## Inputs
- T29 spike (`tasks/T29-project-name-inference-spike.md`, Handoff section): rules, thresholds, data contract, collision policy, "Every place that would use it"; prototype on local branch spike/name-inference (packages/catalogue/spike/, reference only)
- T30 spec `design/10-project-name-inferred.md`: marker (≈ prefix + neutral "inferred" tag; plain-text form `≈ Name (inferred)`), evidence tooltip/pane, search ranking, sorting, collisions (never merged; wallet suffix), real-label replacement, the 23-place inventory and the 18 QA checks
- Owner (A31): build B1-B4 as proposed
- Scope: packages/decode/src/assemble.ts carries `inferred`; Decode picker, By domain, 3D map labels (plain-text form on canvas), project pane, record summary, patterns; Ask scope picker and results; per design/10. Start from main after T31 (universe speed-ups) merged, since both touch graph-3d/graph-scene.

## Milestones
- [x] assemble carries `inferred`; Decode places marked per design/10, incl. canvas labels
- [x] Ask scope picker and results marked; queries still use the wallet
- [x] design/10 QA checks for these places pass (list which); gate green; handoff

## Acceptance criteria
- [x] An inferred name is never shown bare; map-search ranks real labels first
- [x] No regression of T31 frame rates (quick re-run of the Rabdi select measurement)
- [x] pnpm test, typecheck, build green; e2e no worse than main
- [x] No new dependencies (owner rule A15 and AGENTS.md)
- [x] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [x] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log
- 2026-12-05 coder2: claimed (d15dc99); Decode and Ask places in c60d845; local aggregates rebuilt; browser-checked on Rabdi (light and dark); T31 select measurement re-run; gate green.

## Handoff
**Branch:** feat/name-inferred-decode-ask (not pushed). **Implementation:** c60d845. Built on T33's `lib/project-name.ts` and `components/ui/project-name.tsx`, so Decode and Ask use the catalogue's naming rule, threshold and collision suffix.

**What changed**
- **Data:** `packages/decode` `DecodeProject.inferred` comes from the catalogue attribution, unlabelled projects only. `GraphNode.inferred?` is an optional flag the app sets. The aggregate key stays `decode:v1`. An aggregate stored before this change has no `inferred`, so it shows wallets as before until its next refresh.
- **One map:** new `lib/decode-names.ts` (`decodeNames`, `namedNodes`, `decodeText`). Decode-view builds the names once and passes them to the picker, pane, map, search and sections.
- **Inventory rows**
  - **13 Picker (list and By domain):** `≈ Name` in sans with the `inferred` tag from 400 px; below that the `≈` and the accessible ", inferred name" stay. The `title` holds the plain form plus the wallet. By domain sorts names (labels and inferred) by size, then wallets (`groupByDomain(…, isWallet)`).
  - **14 Project pane:** the header uses `ProjectNameText` with the tag button (evidence tooltip). Below it: the wallet line with "Copy wallet address", the evidence inline with the fixed note, and "Open in the catalogue" to `/catalogue?project=<wallet>`.
  - **15 Data model mentions and dataset caption:** plain `≈ Name`.
  - **16 Map labels:** `≈ Name`. The ≈ leads, so the 22-character cut trims the name, never the glyph.
  - **17 Map tooltips** (node, link from → to, "Click to go to"): `≈ Name (inferred)`, or `≈ Name` inside compound strings.
  - **18 Map search:** nodes carry `inferred`, so T33's marker and ranking apply (real label first).
  - **19 Patterns:** names go through the map. Patterns are computed from labelled projects only today (`patternInput`), so no inferred name appears there yet.
  - **20 Privacy radar:** `ProjectNameText` with the text tag.
  - **21 Record summary:** a new "Project" row, `≈ Name (inferred)`, under Creator when the project is inferred. The wallet fields are unchanged.
  - **23 Tab title:** with a project selected the tab reads `≈ Dheet (inferred) · Arkiv-Decode · …`, or the label or short wallet otherwise.
  - **9 Ask scope list:** `≈ Hooktax / hooktax.v1.pool`. Option values stay dataset ids.
  - **10 Interpretation card:** `brief()` gives `≈ Hooktax` for the project part, with the collision suffix from the network's labels.
  - **11 Model context** (`packages/ask` `catalogueInput`): `Lookout (inferred name, not a label)` at or above `DISPLAY_MIN`, else "(unlabelled wallet)" as before.
- Queries, `?project=` filters, links and the picker's select keep the wallet or project id.

**design/10 QA checks covered here** (Decode and Ask places)
- 1 (≈ everywhere listed): picker, pane, mentions, map labels and tooltips, search, privacy, record summary, title, Ask scope and card.
- 2 (tag from 400 px, `≈` and accessible name below).
- 3 (labels unchanged): unit test and browser check.
- 4 (map labels `≈`, cut after the glyph).
- 5 (model context wording): unit test. I didn't run a live Claude answer; there's no key in this checkout.
- 8 (pane evidence inline, copy wallet).
- 9 (wallet one step away: pane line, `title`, tooltip).
- 10 (links use the wallet).
- 11 (map search: a real label above the same inferred name, T33's ranking on these nodes).
- 13 (collision suffix, e.g. `≈ AXIS · 0xe7ac…`, `≈ Kinetic · 0xea30…` in the unit test).
- 15 (below threshold → wallet).
- 18 (375 px no overflow in the picker).
- Not covered here, owned by T33 and T35: 6, 7 (the T33 tag component), 12, 14, 16 (VoiceOver not run), 17.

**Measured: T31 frame rates.** Rabdi, same script as T28 and T31 (temp file, deleted), 1440×900 at DPR 2, production build.

| Scenario | fps (p95) | long tasks | live textures |
|---|---|---|---|
| Idle / drag | 59.9 / 59.8 | 0 | — |
| 10 selects of labelled projects (the T31 set) | 59.0 (16.8 ms) | 359 ms | 24 → 24 |
| 10 selects of inferred projects, "Unlabelled wallets" already on | 58.8 (16.8 ms) | 565 ms | 41 → 41 |
| 10 selects of inferred projects, from the default map | 46.0 (66.6 ms) | 6,551 ms | 24 → 41 |

So **T31 holds**: no regression for labelled projects, or for inferred ones once their hubs are on the map. The last row is a one-time reveal that predates T34. Choosing a hidden unlabelled project in map search turns "Unlabelled wallets" on (decode-view `findOnMap`). That adds those hubs and their labels and re-heats the layout. Inferred names make that path common, because the picker and search now show these projects as names.

**Question for the owner (follow-up, not built):** should a project with an inferred name count as named for the map's "Unlabelled wallets" filter? Then it would show by default like a label. On Rabdi that adds up to 467 hubs to the default map. That costs frame rate at rest (T31's draw-call numbers would rise), and the first-search jank would go. As things stand, they stay hidden until asked for, as before.

**Checks**
- New unit tests:
  - `lib/decode-names.test.ts` (4): kinds, collision suffix, map nodes, text form.
  - `project-groups.test.ts` (+1): wallets last.
  - `packages/decode` (+1): assemble carries `inferred`, never on a label.
  - `packages/ask` (+1): model context wording and threshold.
- New e2e `name-inferred-decode.e2e.ts` (2):
  - Picker row: ≈, tag and accessible name.
  - Pane: evidence button, inline note, copy wallet, catalogue link by wallet, tab title.
  - 375 px: tag hidden, ≈ kept, no overflow.
  - It expands every domain group and skips if the index has no inferred names. It passes on Tiramisu (Arkify, Asli) and on Rabdi.
- vitest 817/817, typecheck and build green, e2e 60/60 (Tiramisu default).
- Browser on Rabdi:
  - Picker: Hooktax, Chainkiv, `≈ AXIS · 0xe7ac…` with tags.
  - Pane for Hooktax, in light and dark.
  - Map label `≈ AXIS · 0xe7…`.
  - Map search "dheet": project and its 5 datasets marked.
  - Record summary "Project ≈ Dheet (inferred)", and the tab title.
  - Ask: scope list and the card's `≈ Hooktax`.
- Local index note: the decode aggregates in this worktree's `data/` were rebuilt with `pnpm aggregates` (Rabdi: 796 projects, 467 with a shown inferred name; Tiramisu: 14).
- Theme tokens only (T33 components). No new dependencies. No Arkiv friction (app-side).
