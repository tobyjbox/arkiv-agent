# T22 — Spike: Mumbai DevConn hackathon cohort on Rabdi

- **Persona:** qa
- **Model tier:** fast
- **Depends on:** —
- **Workspace:** read-only; findings in this file (branch review/mumbai-spike if you commit)

## Inputs
- A22 (owner): "the Mumbai hackathon was done on rabdi afaik" / "yes adda spike for Mumbai DevConn cohort task"
- Event cohorts are a hand-curated list with a public source per event: `packages/pulse/src/event-cohorts.json` (currently `[]`), type `EventCohort = { id, label, day, source, projects: string[] }` in `packages/pulse/src/aggregate.ts`. It has no network field. `apps/arkiv-agent/app/insights/page.tsx:99` shows "cohort data for Tiramisu only" off Tiramisu (wrong today)
- Rabdi is being backfilled locally (main checkout `data/arkiv-agent-rabdi.db`); project labels and wallets are queryable read-only there. "devcon-spots" already appears as a Rabdi project

## Milestones
- [x] Sources: public, citable pages for the event (official name, dates, city, which Arkiv network was used, list of participating or winning projects). Quote at most short facts; record URLs
- [x] Matching: which Rabdi project labels or wallets correspond to those projects; confidence per match; what can't be matched and why
- [x] Proposal: per-network event cohort data shape (e.g. add `network`), the notice fix, and the build task's acceptance criteria; findings in Handoff for the Orchestrator

## Acceptance criteria
- [x] Every claim has a cited public source; no personal data beyond what projects publish themselves
- [x] No code changes
- [x] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [x] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log
- 2026-12-05T11:11:36Z M1-M3 done (QA_claude-code_opus-5.5-low). Sources from Arkiv's own pages (ethglobal.com returned 403 to automated fetches). Matching against a full local Rabdi index (T06 QA worktree, backfilled 2026-12-05, 1889 datasets), read-only.
- 2026-12-05T11:11:44Z notify intent: key 2026-12-04-rabdi-support:T22@60f3f6f3ce6185ef8807bad028d917ffc86d0fc0:review, to arkiv-agent_orchestrator_claude-code_opus-5.5-med via ak-nudge.

## Handoff
- **Outcome:** review. 3/3. No code changes. Local branch review/mumbai-spike.
- **Event naming:** no public page names a "Mumbai DevConn" event. Arkiv's hub labels the cohort **"ETHGlobal Mumbai · Nov 2026 · Rabdi"** (https://hub.arkiv.network/ecosystem, filter winners: https://hub.arkiv.network/ecosystem?winners=1). Arkiv's blog places Devcon 8 in Mumbai on 3–6 Nov 2026, with an Arkiv booth (https://arkiv.network/blog/arkiv-web3-database-tour-road-to-devcon-mumbai). ETHGlobal's own pages weren't readable (HTTP 403), so the official name, dates and venue come only from the hub label and on-chain timing. Not the same event: Arkiv's Devfolio "Global Tour Stop" (9–18 Oct 2026, online, **Tiramisu**, https://arkiv.devfolio.co/overview; gallery showed 0 projects).
- **Network:** Rabdi, per the hub label, and confirmed on-chain: every matched project first wrote to Rabdi on 3–7 Nov 2026 (dates estimated from block numbers at 2 s per block back from the head).

### Matches (hub project → Rabdi index)
Winners (12 per the hub):
| Project (hub) | Rabdi datasets | Wallets | First–last write | Confidence |
|---|---|---|---|---|
| AXIS | axis.* (12) | 3, incl. 0xe7ac45525b… (also in its demo URL) | 11-06 to 11-07 | high |
| GraphPay | label `graphpay` (13) | 3 | 11-05 to 11-07 | high |
| Any% | anypercent.run, anypercent.stamp | 3 | 11-05 to 11-07 | high |
| Bid3 | bid3.* (5) | 2 | 11-06 to 11-07 | high |
| GPU Pool | gpupool.model | 1 | 11-06 | high |
| Lookout-Arkiv! | lookout.v0.* (5) | 2 | 11-06 to 11-07 | high |
| Stryde | stryde_route_archive, stryde_segment | 7 | 11-03 to 11-07 | high (existing project) |
| Mergit | mergit.routing_decision | 1 | 11-06 to 11-25 | medium (existing project) |
| Haven | haven* (97 datasets, 29 wallets) | many | 11-06 to 12-04 | low: prefix too generic; needs the repo's dataset names |
| Charter, chainroll, HunterVerse | none found | — | — | unmatched: no dataset name contains the project name; needs each repo's attribute or kind names |

Entries (first 24 of the hub's Rabdi builds; list incomplete): AskOnly (askonly.*, high), Atlas (atlas.* / signature-atlas.*, medium: two candidate projects share the name), AutoNex (autonex.*, high), bagseven (bagseven_grants, high), Baton (baton.content.v2, high), BlackBox (blackbox.*, medium: 2 wallets with different shapes), Blast radius (blast-radius.*, high), Blind Report (blind-report.*, high); Argos, arkivector, ATLAS-Omiiii, Blocklab unmatched.

- **What can't be matched and why:** most Rabdi projects have no label attribute, so the catalogue groups them by creator wallet (confidence 0.55). Hub pages publish repos and demos, not wallets or attribute names. For a hand-curated cohort, use the dataset-name prefixes above plus wallets checked against each repo.

### Proposal
- **Data shape:** `EventCohort = { id, label, day, source, network: NetworkId, projects: string[] }`, where `projects` lists catalogue project labels **or lowercase creator wallets** (on Rabdi most projects are wallets). Existing Tiramisu entries get `network: "tiramisu"`. `event-cohorts.json` is currently `[]`, so this is a one-shot schema change with no migration.
- **First entry:** `{ id: "ethglobal-mumbai-2026", label: "ETHGlobal Mumbai", day: "2026-11-05", source: "https://hub.arkiv.network/ecosystem", network: "rabdi", projects: [<wallets of the high-confidence matches>] }`. Day is an estimate: first writes start 11-03, most fall on 11-05/06. The owner confirms the label and day.
- **Notice fix:** `apps/arkiv-agent/app/insights/page.tsx:99` shows `NotOnNetwork` only when no cohort exists for the current network. Its copy names the networks that have cohorts, not a hard-coded "Tiramisu". `Retention` gets the cohorts filtered by `network`.
- **Build task acceptance:** (1) a pulse unit test with a cohort on each network shows each network only its own cohort; (2) Rabdi Insights shows the ETHGlobal Mumbai cohort row with at least the 7 high-confidence winners, with no "aren't tracked" notice; (3) Tiramisu Insights is unchanged (regression); (4) a wallet in `projects` matches a creator-grouped project; (5) design/08 check 15 updated: the notice appears only for a network with no cohorts.
- **Arkiv feedback (A07):** F13 added. The hub lists builds and winners per event but publishes no wallet, label or dataset name, so external tools can't link a build to its on-chain data.
- **Next owner:** Orchestrator: confirm the event name/day with the owner, then open the build row.

