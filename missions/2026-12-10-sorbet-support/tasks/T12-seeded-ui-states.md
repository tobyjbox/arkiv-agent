# T12 — App: seeded/summary UI states on Sorbet (split from T06)

- **Persona:** coder (coder2)
- **Model tier:** fast
- **Depends on:** T05 (profile shape in `packages/indexer/src/seed/profile.ts`)
- **Workspace:** branch feat/seeded-ui, worktree ~/dev/worktrees/arkiv-agent-seeded-ui (created by the orchestrator from main); push this branch only

## Inputs
- Owner outcome (A53): Sorbet browsable locally, summary form OK.
- `design/11-sorbet-summary.md`; `docs/sorbet-acceptance.md`; your T03 handoff ("Not done here").
- **File ownership vs T06 (coder, in parallel):** T06 owns the profiler, profile file loading, catalogue data source, facet table and live record/dataset pages. You own shell, Insights, Financials, Ask copy and shared presentational pieces. Read the profile through one small typed accessor (e.g. `lib/seed-summary.ts` returning the T05 profile shape or null); agree its name with coder via the board Notes if you need to, and stub it until T06 wires it.

## Milestones
- [x] Strip states "summary built" / "importing" / "missing"; "How this works" popover; summary progress in the sync indicator (design/11 §5)
- [x] Insights genesis marker and caption; Financials "No fees on seeded data" note
- [x] Exact vs sampled tags (with sample size) and the "Seeded" tag as reusable components; real counts in the strip and Ask copy when a profile exists
- [x] Ask 504 second action ("Ask about the latest block instead"); tests

## Acceptance criteria
- [ ] Gate green (unit, typecheck, build); Rabdi and Tiramisu unchanged
- [ ] No new dependencies (never axe-core)
- [ ] Arkiv friction in `arkiv/arkiv-feedback.md` (next free F<nn>)
- [ ] No session IDs, emails or home paths in files or commits; use <session>
- [ ] Don't touch the running indexers, the app on :3101 or `data/`
- [ ] Never run `playwright install`

## Progress log
- 2026-12-10T18:19:56Z claimed (board f34f447 on feat/seeded-ui).
- 2026-12-10T18:25:19Z impl ff3b746; gate green: vitest 101 files / 961 tests, tsc, next build; e2e `network.e2e.ts` 12/12 (Chrome, sandbox on) against my own server on :3197 with scratch indexes, including T02's Sorbet scratch index. Nothing under `data/`, no indexer, no :3101 touched.

## Handoff
**Accessor for T06** (`apps/arkiv-agent/lib/seed-summary.ts`): `seedSummary(network): SeedSummary | null` is a stub returning null. T06 replaces its body only:
- `null`: no import started
- `{ state: "importing", done, total, asOfBlock }`: records summarised so far, total at the pinned block
- `{ state: "built", seeded, asOfBlock }`: exact seeded count (sum of the T05 `DatasetProfile.records`) and the pinned block

`seedView()` adds the exact written count (`COUNT(*)` of the events index's `Entity` rows: every written record, live or not; 123,074 on today's Sorbet) and reaches the client as `useNetwork().seed`. Per-dataset figures stay in T06's catalogue data and carry the T05 `Figure` tag.

**What changed** (impl ff3b746, branch feat/seeded-ui):
- **Source strip:** three states (design/11 §2, §5).
  - built: info tint, "Summary view. 15.7M records seeded at genesis … As of block N."
  - importing: warn, "Seeded data is loading: X of Y records summarised…"
  - missing: warn, now with the written count, e.g. "Only the 123k written records are shown."
  - Short forms at 375 px.
  - "How this works" popover on every state (the two kinds of data, the ~ rule, contract source read from the chain); Escape returns focus to the button.
- **Progress:** "Summary loading · N%" (rounded down) in the sync indicator's history slot, with the bar, after any events-history loading. The picker line reads "Live · summary loading · N%", "summary not built", or the index's own line once built.
- **Insights:** "Genesis · 15.7M records seeded" marker on the activity band when the chain's first day is in the period (dashed line at that day; the hatched "Before Sorbet" days stay, since they are days before the chain existed), and one caption under the tile row.
- **Financials:** "No fees on seeded data." note, info tint, above the spend section.
- **Ask:** the slow-run line and the 504 hint name the node's record count (seeded + written) once the summary is built, and no number before. A 504 on Load more (a pinned block) offers "Ask about the latest block instead" (a fresh run) in Retry's place, and its Retry path retries that page at its block. Other failures are unchanged.
- **Reusable pieces** (`components/ui/seeded.tsx`), ready for T06's pages and not used elsewhere yet:
  - `FigureValue`: "~" plus a sample-size tooltip/caption for sampled figures, plain for exact ones
  - `NotOnSeeded`: an em dash with the reason
  - `SeededTag`: with design/11's tooltip
- **Tests:** strip, picker, progress, Insights/Financials/Ask copy per state, figure formatting, accessor.

**Deviations / not done:**
- Visible in the browser today: only the "missing" state, since the accessor is a stub. The built and importing states are covered by unit tests on the copy and render through the same component; check them visually once T06 wires the profile.
- The strip's "missing" state doesn't name an import command: T06 defines it. Add it to `stripCopy` once it exists.
- design/11's "Base fee flat at 1 gwei" caption and the AI weekly card's "From load-generator writes only" caption aren't built. Sorbet has no sampled fees in my scratch data, and no weekly card runs without an API key, so neither could be checked.
- "So far" captions on tiles during import: Insights tiles already say "so far" while events history loads. Tiles fed by the seeded summary are T06's.

**Found in passing (not T12):** at 1024 px the top bar overflows horizontally when the sync indicator shows a long state. Tiramisu "History loading · 6%" + "index not updating" gives 1055 px; Sorbet with the "summary" tag and a stale index gives 1318 px. It happens on Tiramisu too, so it predates this task; worth a small shell fix (hide the block number or the tag below xl).

**How to verify:** `/insights?network=sorbet&period=90`: warn strip with the written count, "How this works" opens and closes on Escape, a caption under the tiles, "Genesis · records seeded" on the band. `/financials?network=sorbet`: the fees note. Tiramisu/Rabdi pages: none of these. Stub `seedSummary` to return `{ state: "built", seeded: 15712096, asOfBlock: 1881500 }` locally to see the built state (info strip, counts in the caption, marker and Ask copy) and `importing` for the progress slot.

**Notes:** no new dependencies; no new Arkiv friction.
