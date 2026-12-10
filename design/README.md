# ArkivAgent design specs

Dark by default, with a switchable light theme (09). Specs, not code: Coder lifts the token tables into the theme config.

| File | What it covers |
| --- | --- |
| [01-visual-system.md](01-visual-system.md) | Direction, colour, type, spacing, radius, elevation, motion, icons, accessibility baseline |
| [02-feels-live.md](02-feels-live.md) | Sync indicator, skeletons, number roll, row transitions, streaming/optimistic UI, update announcements, freshness |
| [03-catalogue.md](03-catalogue.md) | App shell, `/catalogue`, `/catalogue/[id]`, all states, responsive |
| [04-ask-arkiv.md](04-ask-arkiv.md) | Ask Arkiv flow, interpretation chips, results tabs, all states, responsive |
| [05-pulse.md](05-pulse.md) | Stretch (T09): ecosystem pulse, hackathon retention, activity, states, responsive |
| [06-cost.md](06-cost.md) | Stretch (T09): cost calculator, observed spend, fee model charts, states, responsive |
| [07-decode-progress.md](07-decode-progress.md) | T25: catalogue decode progress bar (replaces the amber banner), states, data needs, motion, 375 px, a11y |
| [08-network-switcher.md](08-network-switcher.md) | Rabdi mission T02: network picker, URL and persistence, per-network links and copy, gaps, indexing, rate limits, acceptance checks |
| [09-light-theme.md](09-light-theme.md) | Rabdi mission T10: light theme from the arkiv.network palette, light token table with contrast ratios, theme switch (dark default), persistence without flash, acceptance checks |
| [10-project-name-inferred.md](10-project-name-inferred.md) | Rabdi mission T30: how an inferred project name is marked (≈ + tag), evidence, inventory of every place a project shows, links, search, sorting, collisions, QA checks |
| [11-sorbet-summary.md](11-sorbet-summary.md) | Sorbet mission T09: Sorbet as a third network in summary form: switcher, exact vs sampled figures, each page with seeded data, Decode universe inputs, contract source on demand, import states, acceptance checks |

## Rationale in brief

- **Stunning through restraint.** Deep ink surfaces, one hero glow, colour reserved for meaning
  (teal = action, violet = AI, green = live). Motion is the hero, so the rest stays calm.
- **Fast, but honest.** Real deltas animate where they happen; a counting "synced N s ago" and a
  pulsing dot show the data is being checked. No invented or extrapolated numbers: ArkivAgent pitches
  trustworthy data, so its own UI must be trustworthy.
- **Show the machinery.** Attribution method and confidence, AI model and inputs, the exact query,
  index vs live source. Developers trust what they can inspect.
- **Arkiv-specific truths are features.** Type-strict filters, expiring records and label
  collisions are surfaced in the UI, not hidden. They are also findings for Golem.

## Open points for Coder / Orchestrator
- Update transport (poll every 5 s vs SSE) is Coder's call after T01/T03; UI behaviour is the same either way.
- Indexer lag threshold for the "Index N blocks behind" state: Coder picks it from T01 timings.
- Footer copy says "Not affiliated with Golem". The owner may want different wording.
