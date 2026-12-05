# T29 — Spike: Project Name Inferred, inference rules (A23)

- **Persona:** coder
- **Model tier:** frontier
- **Depends on:** — (base: main, current tip; starts after T26)
- **Workspace:** branch spike/name-inference, worktree ~/dev/worktrees/arkiv-agent-name-inference (from main; never push). Prototype code allowed in the branch; it is not merged as-is.

## Inputs
- Owner (A23, missions/_inbox/20261205T111726Z-project-name-inferred.md): for projects with no human-readable name, infer one from their data; use it throughout the app as "Project Name Inferred"
- Where unnamed projects come from: catalogue groups unlabelled writers by creator wallet (shown as 0x532c…b047); most Rabdi projects are like this (T22 spike)
- Signals to try: dataset name prefixes (axis.*, bid3.*, lookout.v0.*), `project`/`app`-like attribute values, schema or kind names, content-type and payload keys, shared prefixes across a wallet's datasets; T22's hand matches as ground truth
- Related code: catalogue grouping (packages/catalogue), decode `assembleDecode`, `ARCHETYPES` (packages/decode/src/purpose.ts), map-search

## Milestones
- [x] Count unnamed projects per network and show 20 sample vocabularies
- [x] Design the inference rules (ordered signals, normalisation e.g. "lookout.v0.alert" → "Lookout", confidence, and when to give up and keep the wallet); prototype and run on both indexes
- [x] Evaluate: coverage (share of unnamed projects that get a name), precision against T22's matches plus a hand-checked sample of 40, collisions (two wallets, same inferred name: merge or disambiguate?)
- [x] Propose the data contract (where the name is computed and stored, field names e.g. `inferredName`, `inferredFrom`, `confidence`), and every place in the app that would use it; build rows split by size
- [x] Handoff

## Acceptance criteria
- [ ] Numbers per network; examples of good, wrong and refused names
- [ ] Inferred names are never presented as real labels in the proposal; align marking with T30
- [ ] No new dependencies proposed without saying so plainly (owner OK needed; never axe-core, A15)
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log
- 2026-12-05T15:48Z claimed (board 5037a97). Data: copies of the 15:32 Rabdi and Tiramisu snapshots (main's live indexes were being rebuilt by other work, 19 MB, so not used). Prototype in packages/catalogue/spike/ (dump.ts, infer-name.ts, run.ts); not for merge.
- 2026-12-05T15:50Z counted. Unnamed (creator-grouped, load generators excluded): **Rabdi 655 of 796 projects (82%), 1,449 of 1,885 datasets; Tiramisu 62 of 168 (37%), 108 of 466 datasets.** Rabdi dataset names come from a kind/type value for 1,244 of the 1,449 (they read like `trenches.trench`, `resona.payment`, `lookout.v0.alert`); 205 are named by their attributes (`ag.h · ag.kind · ag.nid`). Tiramisu leans the other way: plain words (`branch`, `repo`, `revision`) and attribute names. `arkiv.schema` values repeat the dataset names (no new signal). Sample vocabularies (20, wallet shortened): trenches.{trench,entry,lb}; shankh.report; resona.{payment,ticket}; rwacomply-offering; paypilot.payment_episodes; blind-report.denuncia; receipts-ethglobal-mumbai.{receipt,card}.v2; ceasenet.{ack,loadout}; rpc.{counter,agreement,lb_listing}; ethpc.pc-sellers.v1; ag.* (attribute-named); asli.{batch,custody,registry}; arkify.{attestation,source,verifier}; branch/repo/decision/milestone; qd · qk · qp; revision (app_id intrnet-arkive-v1); organizer_grant/community; x1df8feea602643f8ca56ab07; dur_s · gate_chain · gate_epoch.
- 2026-12-05T15:58Z rules prototyped and run on both indexes (three iterations; each fix came from a measured miss, below).
- 2026-12-05T16:05Z evaluated (coverage, T22 ground truth, hand sample of 40, collisions); contract and build rows drafted. F15 added to arkiv/arkiv-feedback.md.

## Handoff
- **Outcome:** spike done, 5/5. Branch spike/name-inference (prototype under packages/catalogue/spike/, not for merge; the data dumps it writes stay untracked). Recommendation: build it, conservatively (rules below), behind a clear "inferred" mark.

### Rules (ordered; first usable signal wins)
1. **Dataset-name prefix.** For each dataset named from a kind/type value, take the part before the first `.` (version parts like `v0` dropped); for names without a dot, the part before the first `_`/`-`. The most common usable head across the wallet's datasets wins. Confidence: all of 2+ datasets agree 0.85; 60%+ of 2+ agree 0.7; one dotted dataset 0.6; a lone `_`/`-` head is used only when it is the project's only dataset (0.4).
2. **ENS parent** shared by 2+ `ens`-like values (`*.prananet.eth`): 0.5.
3. **App id attribute** (`app_id`, `app_name`, `namespace`, `ns`) with one value: 0.5.
4. **Refuse** (keep the wallet) when: datasets are attribute-named only; the head is generic (`app`, `data`, `test`, `idx`, `receipt`, `branch`… list in infer-name.ts), shorter than 3, hex-like or numeric; or it names an event (`ethglobal-2026`, `*-mumbai*`, a year).
- **Normalisation:** split on `-`/`_`, drop trailing stage words (`poc`, `demo`, `test`, `app`, `mvp`, `beta`) and versions, title-case: `dutube-poc` → "Dutube", `blind-report` → "Blind Report", `lookout.v0.alert` → "Lookout". The owner's spelling is lost (AXIS → "Axis", Any% → "Anypercent", AutoNex → "Autonex"): a small curated override map (T23's named members already are one) fixes known projects.
- **Display threshold:** show names at confidence ≥ 0.5; 0.4 names are hints only (detail page "possibly …"), never a heading.

### Results (final rules)
| | Rabdi | Tiramisu |
| --- | --- | --- |
| Unnamed projects | 655 | 62 |
| Named (any confidence) | 504 (77%) | 18 (29%) |
| Displayable (≥ 0.5) | 467 wallets, 162 distinct names | 14 wallets, 3 distinct names |
| Refused | 151: attribute-named 84, generic or event prefix 67 | 44: mostly attribute-named or one plain word |
| Same name on 2+ wallets | 64 names over 390 wallets | 4 names over 16 wallets |
| Inferred name equal to a real label | 0 | 1 (`remix`) |

- **T22 ground truth (Rabdi):** winner wallets AXIS ×3, Any% ×3, Bid3 ×2, GPU Pool, Lookout ×2 get the right name: 11 of the 13 winner wallets present as unnamed in this snapshot (2 more, one GPU Pool and one Lookout, are not in it as unnamed). The other 2, both Stryde, are **refused**, not misnamed (first try named them "Idx" from `idx_event`; fixed by treating `idx` as generic and not trusting a lone `_` head). Hub entries AskOnly, AutoNex, bagseven, Baton, BlackBox, Blast radius, Blind Report, Mergit, Haven (28 wallets), Atlas: all named (spelling aside). Wrong: 0.
- **Hand-checked sample, 40 distinct displayable names (37 Rabdi, all 3 Tiramisu):** 34 good (e.g. Safe Whistle, Presign, Ira, Sableye, Chainwall, Lookout, Boscon, Battle Arena, Redress, Autonex, Darktrace, Paykit, Saathi, Chainkiv; Tiramisu Arkify, Asli, Intrnet from `app_id intrnet-arkive-v1`); 6 doubtful: Strike and Herd (the wallet writes two prefixes: `strike.*` + `bynomo.*`, `herd.*` + `leash.*`), Mandate and Bound (plain words that may be the name), Blank (`blank-demo.*`: the stage-word rule ate half the name) and "Arkiv Nlq Demo A" (a demo build). 0 clearly wrong. Precision ≈ 85% good, 100% not-wrong on this sample.
- **Examples of refused (keeps the wallet):** `ag.h · ag.kind · ag.nid` (attribute-named, 76 wallets), `ethglobal-2026.{quote,delivery,listing,agent}` (event), `receipts-ethglobal-mumbai.*` (event), `golem_blog_post_v1` (generic), `idx_event + stryde_route_archive + follow` (no shared prefix).
- **Fixes made during the spike, each from a measured miss:** (1) first draft refused prefixes used by 8+ wallets as "frameworks": wrong, they are multi-wallet projects (haven 27, resona 17, dutube-poc 61); dropped, coverage 50% → 85%; (2) Stryde → "Idx" (above); (3) stage words and event names (coverage 83% → 77%, all removed names were event names or wallet-weighted duplicates).

### Collisions: merge or disambiguate?
Do **not** merge projects by inferred name. Of the 64 Rabdi names on 2+ wallets, 38 share dataset names (clearly one app), but 26 don't, and those include real single projects (AXIS: 3 wallets, 2 disjoint vocabularies; Haven 28 wallets, 4) as well as possible strangers (BlackBox: T22 saw 2 wallets with different shapes). Merging needs evidence the rules can't give. Each wallet project keeps its identity and its wallet; the UI shows the inferred name with a "same name on N other wallets" link (catalogue search on the prefix). Curated groups (T23 `{ name, wallets }`) remain the way to truly merge. An inferred name never replaces or merges with a real label of the same text (Tiramisu `remix`); it stays marked.

### Data contract
- **Where computed:** a pure `inferProjectName(datasets)` in packages/catalogue/src/infer-name.ts (from the prototype), run in the catalogue build (`load.ts` `build`, after `buildDatasets`) once per creator-grouped project. Cost: one pass over dataset names, measured 2.3 ms for all 655 Rabdi projects. No storage needed for the catalogue; the build is cached.
- **Fields:** on `Attribution` (types.ts), only when `method === "creator"`: `inferred?: { name: string; from: "dataset-prefix" | "ens" | "app-attr"; confidence: number; evidence: string; token: string; sharedWith: number }`. `label` stays the wallet, `labelAttr` stays null: queries, snippets (`ownedBy`), URLs and cohort matching keep using the wallet. Nothing writes the inferred name into a field that elsewhere means "real label".
- **Pulse (Insights, Financials):** aggregates are computed by the indexer job, which doesn't load the catalogue. Either store `inferredName`/`inferredFrom`/`inferredConfidence` on the stored project rows by running the same function on each wallet's distinct kind values (one GROUP BY query), or let the app join pulse rows to the catalogue's `inferred` by wallet at render (no schema change, but Insights then waits on the catalogue build: see T26, ~10 s on Rabdi). Recommend the stored columns.
- **Marking (align with T30):** never shown bare. Proposal for T30 to settle: the name plus an "inferred" marker (e.g. italic or a small "inferred" tag) with a tooltip naming `evidence` and the wallet; detail pages show "Name inferred from dataset names (lookout.*), not set by the project".
- **Every place that would use it:** Catalogue rows and project filter (dataset-row.tsx, catalogue-view.tsx); dataset page header and breadcrumb (catalogue/[id]/page.tsx); search: command palette and map-search (match on inferred name, ranked below real labels); Ask scope picker and results (ask/page.tsx, ask-view.tsx); Decode: assemble (packages/decode/src/assemble.ts), picker, By domain, map labels, project pane, record dialog, patterns (decode components); Insights retention and project lists and Financials project rows (packages/pulse aggregate.ts, pulse.ts; packages/projects/src/projects.ts).

### Proposed build rows (split by size)
1. **B1 (fast, S): inference module + catalogue field.** Move the prototype to src/infer-name.ts with unit tests from this spike's cases (Stryde refused, dutube-poc → Dutube, event refused, lone `_` head, ENS, app id), add `inferred` to creator Attributions, plus an override map for known spellings (AXIS, Any%, AutoNex). No UI. Depends on nothing.
2. **B2 (fast, M): Catalogue and search.** Show the marked name in catalogue rows, dataset page, project filter, command palette, map-search. Depends on B1 and T30.
3. **B3 (fast, M): Decode and Ask.** assemble carries `inferred`; picker, By domain, map labels, project pane, record dialog, Ask scope and results. Depends on B1 and T30.
4. **B4 (fast, M): Insights and Financials.** Stored inferred columns in pulse aggregates (migration plus `pnpm aggregates` per network), shown marked in retention and project lists. Depends on B1 and T30.
- **Risks:** names lose the owner's spelling (override map); a lone dataset name may be a feature, not the app (0.6 confidence covers it, the mark makes it honest); Tiramisu benefits little (29%).
- **Dependencies:** none new. **Arkiv feedback:** F15 (no convention for naming the writing app).
- **Next owner:** Orchestrator: review; owner decides on build rows B1–B4 and T30's marking.

- **Notify:** intent: one review nudge to arkiv-agent_orchestrator_claude-code_opus-5.5-med via ak-nudge.sh (board 524fc22).
- **Notify result:** queued, watcher live, message CB29F85C-0438-4E78-8539-D6F3F4C961A3.
