# 11 · Sorbet in summary form (third network)

Mission 2026-12-10-sorbet-support, T09. Spec, not code. Builds on 01 (tokens), 02 (sync indicator,
skeletons, freshness), 03 (catalogue), 04 (Ask), 05 and 06 (history pages), 07 (decode progress),
08 (network switcher) and 10 (inferred names). Inputs: owner outcome A53 ("Sorbet as a third
environment I can browse, albeit slower, or in summary form"), `docs/sorbet-spike.md`, T08 design
target (summary-level local copy, contract source read from the chain on demand).

## What is different about Sorbet

Sorbet holds two kinds of data, and the UI has to keep them apart:

| | Seeded at genesis | Written since |
| --- | --- | --- |
| What | ~15.7M Sourcify contract-verification records, one owner, never expire | ~124k load-generator records (`arkiv-chain-indexer-baseload`), expire after 900 blocks |
| Events, transactions, fees | none | yes, like Tiramisu |
| Stored locally | a **summary**: counts, field stats, a sample of records (T08 decides sizes) | in full, like the other networks |
| Payload (gzip contract source) | not stored; read from the chain when asked | stored as today |

Words used everywhere: **"seeded at genesis"** for the first kind, **"written"** for the second.
Never call seeded records "created", "new" or "quiet": they were never written by a transaction.

## Principles

1. **Say what kind of number it is.** Every figure from the summary is either an exact count or a
   figure from a sample, and the UI says which (rule in section 2). No sampled figure is shown as if
   it covered every record.
2. **No empty charts that look like facts.** Seeded data has no history. A flat zero line would say
   "nothing happened", which is false; show a plain statement instead.
3. **Same app, same pages** (08 principle 4). Nothing is hidden on Sorbet. Where a page can't do
   something with seeded data, it says so in place.
4. **Slow is fine, silent waiting is not.** Anything read live from Sorbet's node shows a loading
   state at once, a "still reading" state when slow, and a failure state with Retry, naming Sorbet.

## 1 · Switcher

Extends 08. Everything in 08 still applies; only the changes are listed.

- **Order:** Rabdi, Tiramisu, Sorbet. Fixed, newest addition last.
- **Chip:** **Sorbet** testnet, plus a small neutral tag "summary" after it (same tag style as
  "default" in the menu, `surface-raised`, `text-secondary`). It is the only network whose pages
  aren't full data, so it is said on every page without opening anything. No colour.
  Accessible name: "Network: Sorbet testnet, summary data. Change network".
  At 375 px the chip reads **Sorbet ▾**; the tag drops like "testnet" does.
- **Menu row:**

```
│ ○ Sorbet           testnet · summary            │
│   Live · block 1,881,500 · seeded set summarised│
```

  Row 2 states during import: "Live · summary loading · 42%" (real progress from the importer, per
  08's "History loading" rule), "Live · summary not built", or the 08 error states.
- **URL:** `?network=sorbet`. Every rule from 08 "URL and persistence" applies (links, cookie on `/`
  only, document title "Catalogue · Sorbet · ArkivAgent").
- **Unknown network notice:** now names three networks and has three buttons, in menu order.
- **Command palette:** "Switch to Sorbet" joins the other two "Switch to" commands.
- **Footer:** "ArkivAgent reads Arkiv's public testnets, Rabdi, Tiramisu and Sorbet. Now showing
  Sorbet." Explorer links: `https://sorbet.explorer.arkiv.network/`; the data explorer link only if
  the coder confirms it accepts `chain=sorbet` (else left out, per 08).
- **What a switch does:** as 08. A dataset id missing on the target network uses the 08 notice.

## 2 · Summary vocabulary (all pages)

### Source strip

One line under the page header on every page that reads the index (Catalogue, dataset page,
Insights, Financials, Decode), `info` tint, icon `Info`, not dismissable. Sorbet only:

> **Summary view.** 15.7M records seeded at genesis are shown as counts, field stats and a sample.
> 124k records written since are shown in full. As of block 1,881,500. **How this works**

- Numbers are real, from the index, formatted per 01 (compact "15.7M" is fine here).
- "How this works" opens a popover (not a page): the two-kinds table above in 3 lines, plus "Contract
  source isn't stored locally. ArkivAgent reads it from Sorbet when you open a record."
- At 375 px: "Summary view · 15.7M seeded, 124k written · How this works".
- Ask has no strip: it queries the node live and sees every record (section 3, Ask).

### Exact and sampled figures

T08 decides which figures the summary holds exactly. The UI rule is the same whatever it decides:

| Kind | How it's shown | Example |
| --- | --- | --- |
| Exact count | plain number, as on other networks | "Live 1,204,331" |
| From a sample | "~" before the value, and the sample size in a caption or tooltip | "~98%" with "From 2,000 sampled records" |
| Not available on seeded data | an em dash with a tooltip saying why, never 0 | "—" with "Seeded records have no write history" |

- The data the app gets for each summary figure must carry `exact` or `sampled` plus the sample
  size. The UI never guesses which it is (coder note for T02/T03/T06).
- Never mix: a figure that adds an exact seeded count to an exact written count is exact; one that
  adds a sampled figure to anything is sampled.

### Seeded tag

A neutral tag "Seeded" (`text-secondary` on `surface-raised`, no icon) marks seeded
datasets and records wherever a status dot or "Active"/"Quiet" chip would go. Tooltip: "Placed in
the chain's first block. No transaction, never expires."

## 3 · Pages in summary mode

### Catalogue list (`/catalogue?network=sorbet`)

- Sourcify datasets appear as rows; grouping into datasets and projects is the catalogue's usual
  rule applied to the summary (T08/T06 decide). One owner means one project: that is a true fact
  about Sorbet, so show it, don't split it artificially.
- **Stat tiles:** Live records = exact total, caption "15.7M seeded · 124k written". Writers and
  dataset tiles as usual. Delta chips and sparklines: only for written data; seeded counts never
  show a delta (they don't change).
- **Row for a seeded dataset:**

| Column | Line 1 | Line 2 |
| --- | --- | --- |
| Dataset | "Seeded" tag + name | AI description, type chips (from the summary schema) |
| Project | project name (inferred-name rules from 10 apply) | attribution method + confidence |
| Live | exact count | no sparkline; text "seeded" in `text-tertiary` |
| Writers | 1 | ownership chip |
| Lifetime | "Never expires" | — |
| Last write | "At genesis" | nothing; **no** `warn` "Quiet N d" (it would read as a dead project) |

- **"Hide load generators"** stays on by default (03). On Sorbet that hides the only written data,
  which is right for a first look; the active filter chip already says so.
- **Sort "Most active"** puts written datasets first, then seeded ones by record count. Seeded data
  isn't inactive, it just has no writes to rank by.
- **Search** covers seeded datasets' names, attribute keys and AI descriptions as usual.

### Dataset page, seeded dataset (`/catalogue/[id]?network=sorbet`)

Same layout as 03; per section:

1. **Header:** "Seeded" tag instead of the status chip. Attribution line adds "seeded at genesis".
   "Copy SDK snippet" stays primary.
2. **AI summary:** works from the summary schema and sampled records. Caption names the inputs
   truthfully: "Generated by Claude Haiku from the schema and 5 sampled records."
3. **Stats:** Live (exact), Writers 1, Median life "Never expires", Payload "~4.1 KB gzip" (sampled,
   tooltip with sample size) or "—" if the summary has no payload sizes.
4. **Schema table:** attribute and type from the summary. EXAMPLES and PRESENT come from the sample:
   header reads "PRESENT (sample of 2,000)", values with "~". If T08 stores exact presence, drop the
   "~" and the sample note.
5. **Activity:** no chart. In its place, same height as the chart's empty state so the page doesn't
   jump, `info` tint: **"Seeded at genesis."** "These 1,204,331 records were placed in Sorbet's first
   block, with no transactions, so there's no write history to chart." A mixed dataset (seeded plus
   written rows) shows the chart for written rows with a caption "Written records only. 1.2M seeded
   records aren't shown as writes."
6. **Recent records → "Sample records":** title changes, because order means nothing for seeded data.
   Up to 20 from the stored sample, or read live (section 4, same states). Caption: "A sample, not the
   latest. Seeded records have no write order." Each row as 03 minus "created" (shows "At genesis")
   and "expires" (shows "Never"). Payload: not shown in the list; see section 4.
7. **Read this dataset:** SDK 0.8.1 with a Sorbet `defineChain`, caption "SDK 0.8.1 · Sorbet" (08 rule
   so a copied snippet can't be mistaken for another network's). "Ask Arkiv about this dataset" stays:
   Ask covers every seeded record.

A written dataset (the load generator) uses the normal 03 page with no changes.

### Insights (history)

- Charts and tiles count **written** records only. Seeded records are not writes and never appear as
  a spike at block 0.
- Pulse activity band (05): before block ~6,000 the band shows a labelled marker, not the hatched
  "not indexed" band: **"Genesis · 15.7M records seeded"**. It is a fact about the chain, not a gap.
- Tile captions on Sorbet: "Written records only. 15.7M seeded at genesis aren't counted as
  creates." Shown once, under the tile row, not on every tile.
- Hackathon cohorts: the 08 "Not on this network" notice ("Hackathon cohorts aren't tracked on
  Sorbet."). Applies as-is.
- The written data is all one load generator. If the AI weekly summary card (05) runs on Sorbet, its
  input is that data, and the card must not describe it as ecosystem activity; caption names it:
  "From load-generator writes only."

### Financials

- Observed spend and fee charts: load-generator writes only, which is everything that paid a fee.
- Inline note at the top of observed spend, `info` tint: **"No fees on seeded data."** "Sorbet's
  15.7M seeded records were placed at genesis without transactions, so they cost nothing and aren't
  in these charts."
- Base fee is flat at 1 gwei (spike). Show it as it is; the chart is a flat line, and that is a true
  result. The caption says so ("Base fee flat at 1 gwei over this period") so it isn't read as missing
  data.
- Lifetime finding: shown only if Sorbet's own written sample supports it (08 rule). Load-generator
  records all live 900 blocks, so the sample can't show a lifetime effect: expect it to be left out.
- Calculator: unchanged, "(Sorbet testnet)" in summary and caption.

### Ask

Ask queries the node live, so it sees all ~15.7M records; nothing is summarised.

- Rules as Tiramisu (same build, SDK 0.8.1): `NOT` allowed, 200 per page with "Load more", never
  imply a total.
- **Gateway timeout** (HTTP 504 on broad or historical queries, spike F22) is a new state, distinct
  from "unreachable": result area, `warn` tint: **"Sorbet's node timed out on this query."** "It
  searches 15.7M records. Add a filter on an indexed number, such as chainid or blocknumber, and try
  again." Actions: "Edit question" (focus input) and "Retry". Never retried automatically.
- **Slow run:** after 3 s, the result skeleton gets a line "Still searching Sorbet's 15.7M records…".
  No progress bar or ETA (the node gives none).
- **atBlock / "as of" questions** over written rows 500+ blocks back can 504 (F22): same message,
  with "Ask about the latest block instead" as the second action.
- Results for seeded records show "At genesis" for created and "Never" for expires. Payloads: as
  section 4 (Ask can select payloads, but keep results light: payload on demand).

### Decode universe view (`/decode?network=sorbet`)

What the map needs per entity, and where it comes from on Sorbet:

| Map input (`GraphNode` / `GraphLink`) | Source on Sorbet | If the summary lacks it |
| --- | --- | --- |
| Project node: `live`, `label`, `inferred` | exact counts and the label rules from the summary | n/a (required) |
| Dataset node: `live`, `project` | exact per-dataset counts | n/a (required) |
| `archetype` (purpose colour) | attribute names and types: the summary schema is enough | n/a |
| `flags` (privacy colour) | field names from the summary schema | n/a |
| `lastWriteBlock` (recency depth) | 0 for seeded; real block for written | n/a |
| `member` links | dataset → project from the summary | n/a |
| `ref` links (record links) | need record-level scans; only from the sample, or not at all | show "not traced" (below) |
| `shape` and `builder` links | schemas and the one owner: from the summary | n/a |

- **Shape of the map.** One very large Sourcify hub (one owner) with its datasets in orbit, plus the
  small load-generator hub. That is Sorbet's real shape; don't spread it out or invent sub-projects
  to make it look busy. Hub size uses the existing log scale, so 15.7M records stays on screen.
- **Recency depth.** Seeded nodes sit at the "oldest" depth. Their hover label says "seeded at
  genesis" in place of the last-write time, so depth isn't read as "abandoned".
- **Hover label for seeded nodes:** "dataset · 1,204,331 records · seeded at genesis" (and the
  project's "the whole project · N datasets · 15.7M records in all", no "live" wording change needed
  since they never expire).
- **Start-up steps (intro HUD):** "Tracing record links" shows a real count if refs come from the
  sample, captioned "from a sample"; if refs aren't traced on seeded data, the step reads "Record
  links · not traced on seeded data" and completes, never "0 links" (zero would be a claim).
- **Record cloud (click a dataset):** the 10 cards come from the stored sample, or are read live from
  Sorbet (no payloads) when the sample has none. Use the existing cloud states: `loading` with a
  caption "Reading 10 records from Sorbet…", `failed` with "Couldn't read records from Sorbet ·
  Retry", `empty` only when the dataset truly has none. Caption when shown: "10 sample records".
  Hold and dissolve timing unchanged; a slow live read must not shorten the hold.
- **Map guide / legend:** one extra line on Sorbet only, under the existing guide: "Seeded data is
  drawn from a summary. Record links aren't traced on it." (drop the second sentence if refs are
  traced).
- **Selection panel (project panel):** traits use the seeded words ("Seeded at genesis · never
  expires · one owner"). Writer groups: one writer, shown as is.
- Performance: the map draws hubs and datasets, not records, so the node count stays the same order
  as Tiramisu's. If T08's dataset grouping yields far more datasets than other networks, flag it to
  me before building; don't drop datasets silently.

## 4 · Contract source from the chain (payload on demand)

Payloads (gzip contract source) aren't stored. ArkivAgent reads one record's payload from Sorbet when
the user asks for it.

**Where it loads**

| Place | Trigger | Why |
| --- | --- | --- |
| Record dialog (Decode, catalogue sample row opened) | automatically on open | one record, clear intent |
| Lists (sample records, Ask results, record cloud cards) | never; the row shows "Contract source · load in record view" | N live reads per list would be slow and pointless |

**States, in the payload area of the record dialog**

| State | When | What the user sees |
| --- | --- | --- |
| Loading | at once | 4-line skeleton (02) and caption "Reading contract source from Sorbet…" |
| Slow | after 3 s | caption changes to "Still reading from Sorbet's node. Large records can take a while." and a "Cancel" text button |
| Loaded | done | caption "Contract source · 12.3 KB (gzip, shown decompressed) · read from Sorbet just now"; first 120 characters (03 privacy rule), then "Show all" expanding a scroll box (max height 60vh, mono, copy button) |
| Cancelled | user cancels | "Not loaded." with "Load contract source" button |
| Failed | error, or no answer in 15 s | `warn` tint: "Couldn't read this record's contract source from Sorbet." with Retry. Rest of the dialog stays usable. |
| Gone | entity not found | "This record isn't on Sorbet any more." (rare: seeded records never expire) |
| Can't decompress | content type says gzip but it isn't | "The payload isn't valid gzip, so ArkivAgent can't show it as text." plus size and a "Download raw" link |
| Rate limited / unreachable | 08 states | 08 words, naming Sorbet |

- Name Sorbet in every message, never show the RPC URL (08).
- A loaded payload is kept for the session; reopening the record shows it at once with "read from
  Sorbet 4 min ago".
- Screen readers: the payload area is a polite live region; announce "Contract source loaded" or the
  failure line, not the source itself.
- Motion: skeleton per 02; no spinners beyond it; `prefers-reduced-motion` drops the shimmer.

## 5 · Summary not built or still importing

The events index and the summary import are separate (T02 and T06). Each can be missing alone.

- **Events index missing:** 08's "index isn't built yet" panel, naming Sorbet and its command.
- **Summary missing, events present:** pages work on written data, and the source strip changes to
  `warn` tint: **"Seeded data isn't loaded yet."** "Only the 124k written records are shown. The 15.7M
  records seeded at genesis appear once the summary import has run." Plus the command T06 defines.
  The catalogue empty state must not say "No datasets found on Arkiv yet".
- **Summary importing:** sync indicator uses 08's history-loading slot with "Summary loading · 42%"
  (real progress, rounded down, no ETA unless measured, per 07). The strip says "Seeded data is
  loading: 6.6M of 15.7M records summarised. Counts and samples will change until it finishes."
  Tiles that depend on it show "so far" in their caption.

## 6 · Acceptance checks

Coder builds against these; QA (T04) verifies them. All on `?network=sorbet` unless stated.

**Switcher**
1. The menu lists Rabdi, Tiramisu, Sorbet in that order; Sorbet's row shows "testnet · summary" and
   its status line.
2. The chip reads "Sorbet testnet" with the "summary" tag (desktop) and "Sorbet ▾" at 375 px with a
   44 × 44 px hit area; accessible name includes "summary data".
3. Every 08 URL check (links carry `network=sorbet`, cookie only on `/`, title suffix, unknown
   network notice now with three buttons) passes for Sorbet.

**Honest summary**
4. The source strip shows on Catalogue, dataset page, Insights, Financials and Decode, with real
   counts and block; it doesn't show on Ask or on Rabdi or Tiramisu.
5. Every sampled figure has "~" and a sample size in its caption or tooltip; no "~" appears on exact
   counts (QA: compare a few against the summary data's `exact`/`sampled` tag).
6. No seeded dataset shows "Quiet", a `warn` last-write, a zero sparkline, a delta chip or an empty
   activity chart; it shows "Seeded", "At genesis", "Never expires" and the seeded-at-genesis panel.
7. Insights and Financials count written records only and show their notes; no spike at block 0; the
   pulse band shows the "Genesis · 15.7M records seeded" marker.

**Live reads**
8. Opening a seeded record's dialog loads its contract source: skeleton at once, "Still reading" after
   3 s (QA: throttle), Cancel works, failure after 15 s shows Retry, and no RPC URL appears anywhere.
9. Lists never fetch payloads (QA: watch requests while scrolling sample records and Ask results).
10. Ask: a query the gateway times out on shows the 504 message with both actions; no automatic
    retry.

**Decode**
11. The map shows the Sourcify hub and the load-generator hub with real counts; seeded nodes' hover
    says "seeded at genesis"; colour by purpose and privacy both work.
12. If record links aren't traced, the intro step reads "not traced on seeded data" (never "0
    links") and the guide line shows.
13. Clicking a seeded dataset shows up to 10 sample cards with loading and failed states as above.

**Import states**
14. With the summary missing, pages show written data and the "Seeded data isn't loaded yet" strip;
    with it importing, "Summary loading · N%" and "so far" captions.
15. Rabdi and Tiramisu regression: no page on either network changes except the picker's third row,
    the footer sentence and the three-button unknown-network notice.

## Open points

- Dataset and project grouping of the seeded set, and which figures the summary stores exactly
  (T08 / T06). The UI rules above hold either way; the `exact`/`sampled` tag is required.
- Whether record links (`ref`) are traced on the sample (T08). Changes only the intro step and guide
  copy.
- Whether the data explorer accepts `chain=sorbet` (Coder checks, as 08).
- The import command name and the measured import time for the "not built" panel (T06).
