# Sorbet browsable: acceptance checklist (Draft)

- **Status:** Draft (the owner decides; nothing here is accepted until he says so)
- **Mission / task:** 2026-12-10-sorbet-support, T10
- **Owner:** product_collab · **Role tags:** [Discovery] [Validation]
- **Review / promote by:** the owner, through the orchestrator
- **Used by:** QA (T04) runs it against the local stack; UX (T09) and the coders (T02, T03, T06) build to it
- **Next action:** QA runs sections 3 to 5 once T02, T03 and the summary copy are deployed locally

## 1. What the owner asked for

| Source | Words |
|---|---|
| Brief (owner, chat) | "we have a third env" … "determine what we need to support it in our platform" |
| Board note A52 | Must keep "ALL core features working, especially the Decode universe view" |
| Board note A51 | "can we store a compressed or summarised local copy"; "not the full copy of all of the smart contract code, but something smaller" |
| Board note A53 | Outcome is Sorbet browsable as a third network locally; "summary form or slower OK"; 5 GB or less is a design target, "not a gate" |

So **"Sorbet browsable" means:** a person picks Sorbet in the network chip and can use every screen
they use on Rabdi and Tiramisu. Numbers may be summaries or samples and pages may be slower, but
each screen says so, and nothing shows a number it can't stand behind.

## 2. What Sorbet is (facts the checks rely on)

All from `docs/sorbet-spike.md` (probed 2026-12-10, public endpoint). [Single-source]

- About 15.7 million records (15,712,156 at probe time). All but about 60 were **seeded at genesis**:
  Sourcify contract-verification records, one owner, never expiring, with no create event, no
  transaction and no fee.
- The only writes since genesis are one load generator (`arkiv-chain-indexer-baseload`), about 66
  creates per 1,000 blocks, each expiring 900 blocks later.
- Same node build as Tiramisu: same query rules (`NOT` works, 200 rows a page), SDK 0.8.1.
- Contract source payloads are not stored locally (A51); a page that needs one fetches it from the node.

## 3. The checklist

**How to run.** Local stack with the Sorbet index built and the app on the production build
(`pnpm build`, then `pnpm start`). Run every check on Sorbet. `Must` items fail the task; `Should`
items are reported but don't block. Record pass, fail or not testable, with a screenshot for a fail.

"Labelled" in a pass condition means the label wording in section 4 (or T09's final wording) is
visible on the same screen as the number, without hovering.

### 3.1 Network switching

| ID | Level | Check | Passes when |
|---|---|---|---|
| N1 | Must | Open the network chip (top left) | Sorbet is listed with Rabdi and Tiramisu |
| N2 | Must | Open ⌘K | "Switch to Sorbet" is offered |
| N3 | Must | Switch to Sorbet from each of the six screens | The page reloads on Sorbet; nothing from the previous network stays on screen |
| N4 | Must | Copy a Sorbet URL into a new tab | It opens on Sorbet (the URL carries the network) |
| N5 | Must | Open any URL with no network parameter | It still opens Rabdi (the default hasn't changed) |
| N6 | Must | On a Sorbet dataset page, switch to Rabdi | Lands on Rabdi's catalogue with no error (Rabdi has no such dataset) |
| N7 | Should | Run Sorbet with no Sorbet index built | The screen says how to build it, and the picker still works |

### 3.2 Sync indicator and freshness

| ID | Level | Check | Passes when |
|---|---|---|---|
| F1 | Must | Read the sync indicator on Sorbet with the indexer running | It shows a Sorbet block number and an age in seconds, with the green dot |
| F2 | Must | Stop the Sorbet indexer and wait | It changes to "index not updating" (amber), as on the other networks |
| F3 | Must | Look for when the seeded summary was taken | A date or block for the seeded copy is shown somewhere on the catalogue; the live sync time is not presented as the seeded data's freshness |

### 3.3 Data catalogue (`/catalogue`)

| ID | Level | Check | Passes when |
|---|---|---|---|
| C1 | Must | Open the catalogue | The Sourcify seeded data appears as one or more datasets under one project, not only the load generator |
| C2 | Must | Read the total records tile | It is in the order of 15.7 million and is labelled if it is a summary figure. A total near 124 thousand (events only) is a fail |
| C3 | Must | Leave "load generators" at its default | `arkiv-chain-indexer-baseload` is hidden; turning the control on shows it |
| C4 | Must | Read writers and ownership for the seeded datasets | One writer, shown as such; no invented writer count |
| C5 | Must | Read lifetime and last write for the seeded datasets | Lifetime reads as never expires (or equivalent); last write reads as seeded at genesis, not a recent time |
| C6 | Must | Search for a seeded dataset by name and apply each filter | Results narrow correctly; no error |
| C7 | Should | Time the first load of the catalogue | Under 5 s on the production build [Speculation: proposed threshold; Rabdi is the comparison] |

### 3.4 Dataset page (`/catalogue/<id>`)

| ID | Level | Check | Passes when |
|---|---|---|---|
| D1 | Must | Open a seeded Sourcify dataset | The schema lists attributes with types and examples (for example `chainid`, `address`, `compiler`, `compilerversion`) |
| D2 | Must | Read "how often each attribute is set" | A percentage is shown for each attribute and is labelled as sampled if it comes from a sample |
| D3 | Must | Read the live, writers, median life and payload tiles | Each shows a value or a plain "not available on seeded data" with the reason; none shows 0 where the truth is unknown |
| D4 | Must | Read the 7-day writes and expiries chart | It is empty or flat with a line saying seeded records have no write events; it doesn't draw invented activity |
| D5 | Must | Open the recent records list and one record | Rows appear. A record's payload loads from the node on demand, with a loading state, and a clear message plus Retry if the node times out |
| D6 | Must | Copy the SDK snippet and run it outside the app | It is SDK 0.8.1 code for Sorbet, labelled as such, and returns rows from that dataset |
| D7 | Must | Click "Ask about this dataset" | Ask opens scoped to that dataset on Sorbet |
| D8 | Should | Look at the Data Explorer action | It opens Sorbet's explorer on the same query, or is absent. It must never open another network's explorer |

### 3.5 Ask Arkiv (`/ask`)

| ID | Level | Check | Passes when |
|---|---|---|---|
| A1 | Must | Ask about a seeded dataset with one condition (for example a `chainid` value from the schema examples) | An editable chip with the right type, a live results table, and Query and TypeScript tabs |
| A2 | Must | Edit the chip's value and run again | Results change without re-asking |
| A3 | Must | Ask with a negative ("… not on chain 1") | It runs (Sorbet supports `NOT`); it isn't refused with Rabdi's reason |
| A4 | Must | Ask with a word that matches nothing | The word is listed under "Not used" |
| A5 | Must | Ask "show every record on Arkiv" | Refused with the reason |
| A6 | Must | Ask a broad question that makes the node time out | A plain timeout message with Retry within 15 s; no blank screen and no RPC URL in the error |
| A7 | Must | Switch network with a question typed | The question is kept and isn't run again until asked |
| A8 | Should | Ask a follow-up in the box under the results | It narrows the last answer |

### 3.6 Arkiv-Decode (`/decode`): the owner's priority

| ID | Level | Check | Passes when |
|---|---|---|---|
| U1 | Must | Open Decode on Sorbet | The 3D map draws. The Sourcify project is a planet with its datasets; the load generator follows the same hide rule as the catalogue |
| U2 | Must | Orbit, zoom and pan for 30 s | It stays responsive and record cards don't flicker (the Rabdi fixes still hold) |
| U3 | Must | Click the Sourcify project | The project panel opens with what the project appears to be for, and the evidence for that |
| U4 | Must | Click one of its datasets | Record cards or summaries appear. If they are a sample, the panel says how many are shown out of how many |
| U5 | Must | Open one record from the map | Its attributes show at once; the payload loads from the node on demand, with the same timeout message as D5 |
| U6 | Must | Use map search for a seeded dataset name | It finds and focuses the dataset |
| U7 | Must | Read the links between records | Links are drawn only where the summary really has them. If links can't be computed for seeded data, the map says so; it doesn't show "0 broken links" as a finding |
| U8 | Must | Open the patterns and personal-data sections | Both render for Sorbet. A section with nothing to show says why |
| U9 | Must | Use the refresh control | The map refreshes without a full reload and without losing the selection |
| U10 | Should | Time from opening Decode to an interactive map | Under 10 s [Speculation: proposed threshold; slower is allowed by A53, so report the time either way] |

### 3.7 Insights (`/insights`)

| ID | Level | Check | Passes when |
|---|---|---|---|
| I1 | Must | Open Insights at 7, 30 and 90 days | The page renders at each period with no error |
| I2 | Must | Read active wallets, active projects, writes and new projects with load generators hidden | Low or zero values are shown with a line explaining that Sorbet's real data was seeded at genesis and has no write events. The page doesn't look broken or empty without explanation |
| I3 | Must | Include load generators | The baseload writes appear, with the existing "load generators included" banner |
| I4 | Must | Read the retention chart | The seeded project isn't shown as a cohort that "first wrote" in some week; either it is absent with the reason or marked as seeded |

### 3.8 Financials (`/financials`)

| ID | Level | Check | Passes when |
|---|---|---|---|
| M1 | Must | Open Financials on Sorbet | The GLM price chart and the calculator work |
| M2 | Must | Read estimated spend by project | Seeded records carry no spend, and the page says why (no transaction, no fee). A spend figure for the Sourcify project is a fail |
| M3 | Must | Read what the fee model is fitted to | It names its sample source. If it isn't fitted to Sorbet receipts, it says which network's model is shown |

### 3.9 Nothing else broke

| ID | Level | Check | Passes when |
|---|---|---|---|
| R1 | Must | Run the existing e2e suite on Rabdi and Tiramisu | Green, unchanged |
| R2 | Must | Open each screen on Rabdi, then Tiramisu, after using Sorbet | No Sorbet data, label or count appears on either |
| R3 | Must | Check the size of the Sorbet index on disk | Reported in GB in the handoff. 5 GB or less is the target; over it is reported, not failed (A53) |
| R4 | Must | Check `.env` handling with keys set for all three networks | One network's key is never sent to another; no RPC URL appears in any error |

## 4. What may differ on Sorbet, and how the UI says so

These differences are acceptable. Each must be said in plain words where the number appears. The
wording below is a proposal; T09 owns the final copy.

| Difference | Why | Proposed wording |
|---|---|---|
| Counts and schema stats come from a summary | The local copy is summary-level (A52) | "Summary of seeded data, taken at block N" |
| Record lists and map cards are a sample | 15.7 million rows aren't stored row by row | "Showing 200 of about 15.7 million" |
| Payloads load on demand | Contract source isn't stored locally (A51) | "Loading from Sorbet…", then the payload or a timeout with Retry |
| No write history for seeded data | Seeded records have no create event | "Seeded at genesis. No write events." |
| No fees or spend for seeded data | No transaction, so no fee | "Seeded records cost nothing to write, so no spend is shown." |
| Never expires | Expiry is set to the maximum | "Never expires" |
| Slower pages | Allowed by A53 | A loading state within 1 s; "Arkiv reads can be slow. Still working." after 8 s, as today |
| Some broad or past-block queries time out | The gateway returns a 504 on them (spike, F22) | The existing timeout message with Retry |

## 5. What is not acceptable

Any one of these fails the task, whatever else passes:

1. A screen that errors, stays blank or spins forever on Sorbet.
2. A sampled or summarised number shown without its label.
3. An invented value: a fee, a writer count, a write time or a "0" standing in for "unknown".
4. Sorbet data appearing on Rabdi or Tiramisu, or the reverse.
5. Decode not drawing the Sourcify project, or drawing only the load generator.
6. A regression on Rabdi or Tiramisu.

## 6. Open questions and dependencies

- **Depends on T08:** how the summary copy is built decides what C2, D2, U4 and U7 can show. If T08's
  design can't provide record links for seeded data, U7 passes on the "says so" branch.
- **Depends on T09:** final label wording and where each label sits. Section 4 is a starting point.
- **Data Explorer for Sorbet (D8):** the spike found an explorer address answering, but not whether it
  runs a dataset query. [Low confidence] T03 to confirm; until then D8 stays `Should`.
- **Thresholds C7 and U10** are proposals with no measurement behind them. [Speculation] QA should
  report real times; the owner sets the bar if he wants one.
- **Fee model on Sorbet (M3):** not yet decided whether Sorbet gets its own fitted model from the
  load generator's receipts or shows another network's. Owner or orchestrator to decide.
- **Hackathon cohorts** are tracked on Rabdi only today (`packages/pulse/src/event-cohorts.json`); this checklist assumes that stays so.
