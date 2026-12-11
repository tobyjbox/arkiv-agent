# ArkivAgent

A live map of what is stored on [Arkiv](https://arkiv.network): which projects write data, what their
datasets look like, who owns them, and how fresh they are. Ask questions in plain English and get the
query, the results and the SDK code.

![ArkivAgent data catalogue: stat tiles, filters and a live list of datasets on Arkiv's Tiramisu testnet](docs/screenshots/catalogue.png)

A tour of every screen is under [Screens](#screens).

## What it is

Arkiv is Golem's queryable data layer: apps write records (entities) with typed attributes, a payload
and an expiry. Golem's Block Explorer and Data Explorer show blocks, wallets and single records. ArkivAgent
shows the level above that: **projects and datasets**.

- **Data catalogue.** Groups records into datasets by project label and record kind, infers each schema
  (types, examples, how often each attribute is set), and shows live counts, writers, ownership (app,
  user or mixed), lifetimes and recent activity. It flags labels used by unrelated wallets, and hides
  Arkiv's own load generators by default. Each dataset page has the SDK code to read it back and a
  Data Explorer link that runs the same query.
- **Ask Arkiv.** Turns a question ("tideland parcels with x greater than 20") into a typed Arkiv query
  from the catalogue's schema, runs it live, and shows the query, the results, the TypeScript and a Data
  Explorer link. Each condition is a chip you can edit or remove without asking again.
  - **No guessing.** Words it couldn't use are listed as "Not used". Questions it can't ground ("every
    record on Arkiv") are refused with the reason.
  - **No unchecked queries.** Every query is validated and built with the SDK's own builders before it runs.
- **Insights.** Active wallets, active projects, writes and new projects over time, retention by
  cohort (week of first write), and the most active projects, with load generators left out unless you
  include them.
- **Arkiv-Decode.** A 3D map of projects, their datasets and the links between records, with what each
  project appears to be for (and the evidence), patterns shared between projects, broken links, and
  datasets whose attribute names suggest personal data. All inferred from names, types and record keys.
- **Financials.** What writing to Arkiv costs: a fee model fitted to sampled transaction receipts, a
  calculator for writes × payload × lifetime with its error range, and estimated GLM spend per project.
  Amounts are in GLM, with a dollar figure from the mainnet GLM price (see [Outbound calls](#outbound-calls)).
- **Feels live.** A local indexer follows the chain head and the UI updates within seconds, without a
  refresh. A sync indicator always says how fresh the data is ("Synced 3 s ago · block 1,188,342"), and
  says so when the index stops moving.
- **Two networks.** Arkiv's public testnets, Rabdi (the default) and Tiramisu, each with its own index.
  A picker in the top bar switches between them; see [Networks](#networks).
- **Read-only.** ArkivAgent holds no wallet and writes nothing to Arkiv. It runs on your machine against
  Arkiv's public testnets.

| Feature | Status |
|---|---|
| Data catalogue | Built |
| Ask Arkiv | Built |
| Insights | Built (stretch; differences from `design/05-pulse.md` under [Known gaps](#known-gaps)) |
| Arkiv-Decode | MVP (`/decode`; no design doc or e2e test yet) |
| Financials | Built (stretch; needs `pnpm fees`; differences from `design/06-cost.md` under [Known gaps](#known-gaps)) |

## Networks

ArkivAgent reads Rabdi and Tiramisu, one at a time, and never mixes them on a page.

- **Picking one.** The chip at the top left names the network and opens the picker; the command
  palette (⌘K) has "Switch to …" too. A switch reloads the page, so nothing from the other network
  stays on screen. Ask keeps your question but doesn't run it again until you say so; a dataset page
  goes to the other network's catalogue when that network hasn't got the dataset.
- **URLs.** No `network` parameter means Rabdi; Tiramisu pages carry `?network=tiramisu`, so a shared
  link always opens the network it was copied from. Your last choice is remembered only for `/`.
- **Indexes.** Each network has its own index, built with `pnpm index --network rabdi --watch` (or
  `--network tiramisu`, `--network sorbet`, or `both` for Rabdi and Tiramisu). A network without one shows how to build it, with the picker still there.
  Rabdi's first run walks every block (about an hour with an access key, longer on the public
  endpoint); until it ends, the sync indicator says "History loading · N%" and the history pages say which blocks are in.
- **What differs on Rabdi.** Rabdi's query language has no `NOT` (so no "is not"), only filters on
  indexed attributes return anything, and a page holds at most 100 rows. Ask refuses such conditions
  with the reason instead of returning nothing. Dataset snippets are SDK 1.0 code on Rabdi
  (`rabdi({ accessKey })`) and SDK 0.8.1 on Tiramisu, each labelled. Hackathon cohorts are tracked on
  Tiramisu only, and the Data Explorer links appear only on Tiramisu (it has no Rabdi view yet).
- **Keys.** Each network has its own settings (below), and one network's key is never sent to the
  other. Rabdi's access key travels in the RPC URL path, so ArkivAgent never shows RPC URLs in errors.

## Screens

The four screens in the top bar, plus the page for a single dataset. Captured on 5 Dec 2026 from a
local index of the Tiramisu testnet, at 1280 px in dark mode.

### Data catalogue (`/catalogue`)

![Data catalogue: tiles for datasets, live records, projects and writes in the last 24 hours; the decode progress bar; search and filters; and the dataset list with project, live count, writers, lifetime and last write](docs/screenshots/catalogue.png)

Every dataset on Arkiv, grouped by project label and record kind, with its live count, writers,
ownership, typical lifetime and last write. This is the view Golem's explorers don't have: what is
stored and who writes it, without opening single records. The decode bar shows how far the indexer
is with new records, and the sync indicator in the top bar says how fresh everything is.

### Dataset page (`/catalogue/<id>`)

![Dataset page for tideland / structure: actions to ask, copy an SDK snippet or open Data Explorer; live, writers, median life and payload tiles; the inferred schema with types, examples and how often each attribute is set; and a 7-day chart of writes and expiries](docs/screenshots/dataset.png)

One dataset in full: the schema inferred from its records (each attribute's type, examples and how
often it is set), live stats, and a 7-day chart of writes against expiries. Weak attribution is
flagged (here, a label also used by unrelated wallets), and one click copies SDK code to read the data
back or opens the same query in Data Explorer.

### Ask Arkiv (`/ask`)

![Ask Arkiv answering "tideland parcels with x greater than 20": interpreted as the tideland parcel dataset with an editable x > 20 chip, then a live results table with tabs for the query and the TypeScript](docs/screenshots/ask.png)

A plain-English question becomes a typed Arkiv query built from the catalogue's schema, then runs
live. Each condition is a chip you can edit, and the query, the TypeScript and a Data Explorer link
sit one tab away, so you can check the answer before trusting it. This one ran on catalogue rules
alone; add `ANTHROPIC_API_KEY` to have Claude read the question.

### Insights (`/insights`)

![Insights over 30 days: tiles for active wallets, active projects, writes, new projects and estimated GLM spent; a retention chart for one weekly cohort with its projects; and writes over time](docs/screenshots/insights.png)

Who is building on Arkiv, and who keeps building: active wallets and projects, writes, new projects
and estimated spend over 7, 30 or 90 days, retention by the week a project first wrote, and activity
over time. Arkiv's own load generators are left out by default, so the numbers reflect real apps.

### Financials (`/financials`)

![Financials: the GLM/USD price over 30 days; the cost calculator with writes per day, payload size and lifetime giving a 30-day fee estimate, its range and what drives it; and estimated spend across all projects for the last 30 days](docs/screenshots/financials.png)

What writing to Arkiv costs. The calculator turns writes per day, payload size and lifetime into a
30-day fee with its range and what drives it, using a fee model fitted to sampled Tiramisu receipts.
The GLM price chart and the spend figures put that in dollars and show what projects actually spend.

## Run it locally

Needs Node 22.10+, pnpm 11 (`corepack enable`), and about 1 GB of disk for the index. No keys.

```bash
cp .env.example .env
pnpm install
```

Then start everything with one command: the indexer, which keeps following the chain, and the app at
http://localhost:3101. Ctrl-C stops both.

```bash
pnpm live
```

Or run the two parts yourself. In one terminal, build the index and keep it following the chain:

```bash
pnpm index --watch
```

In a second terminal, start the app at http://localhost:3101:

```bash
pnpm dev
```

The first run replays Arkiv from block 1 (about 4 minutes), then decodes every live record's attributes
(about 2 hours on the public RPC). The catalogue fills in as decoding progresses, and says how many
records are still waiting. Stop the indexer whenever you like: it resumes where it left off.

The Financials page and the Insights page's GLM tile need fees, which the index doesn't hold. Once the replay
from block 1 has finished, sample them from transaction receipts (1,500 by default, about 10 minutes
beside the indexer; safe to re-run):

```bash
pnpm fees
```

The Insights and Financials pages show results the indexer works out and stores: after `pnpm index`,
every 30 seconds with `--watch`, and after `pnpm fees` (which refits the fee model). The pages only
read them, so they load in milliseconds whatever the size of the index. Until the indexer has stored
them once, the pages say so.

`pnpm index` without `--watch` syncs once and exits. The app still works, and the sync indicator says
"index not updating" until the indexer runs again.

The indexer prints a status snapshot every 30 seconds and appends the same metrics to
`data/logs/rabdi-YYYY-MM-DD.jsonl` or `data/logs/tiramisu-YYYY-MM-DD.jsonl`. Each snapshot includes
the chain head, indexed block, decode queue, successful writes per minute, reused transaction inputs,
and RPC wait. Files use UTC dates and keep today plus the previous six days for each network.
One-off runs also write a final snapshot. The terminal continues reporting if file logging fails.

For a production build: `pnpm build`, then `pnpm start`.

The footer shows the production build number and links it to the GitHub commit captured at build time.
The build counter lives in `~/.arkiv-agent-builds` across local checkouts. Set `ARKIV_AGENT_BUILD_DIR`
to use a separate or shared persistent counter, or `GITHUB_SHA` to supply the revision for a source archive.

### Running the indexers long term

On a machine that serves the app all day, each network gets its own indexer process, in watch mode,
started in the background from the repository's main checkout:

```bash
cd packages/indexer
nohup ./node_modules/.bin/tsx --env-file-if-exists=../../.env src/cli.ts --network rabdi --watch \
  > ../../data/logs/indexer-$(git rev-parse --short HEAD)-rabdi.log 2>&1 < /dev/null &
nohup ./node_modules/.bin/tsx --env-file-if-exists=../../.env src/cli.ts --network tiramisu --watch \
  > ../../data/logs/indexer-$(git rev-parse --short HEAD)-tiramisu.log 2>&1 < /dev/null &
nohup ./node_modules/.bin/tsx --env-file-if-exists=../../.env src/cli.ts --network sorbet --watch \
  > ../../data/logs/indexer-$(git rev-parse --short HEAD)-sorbet.log 2>&1 < /dev/null &
```

Sorbet's indexer reads only its written records (the load generator's, through `eth_getLogs` like
Tiramisu): a first run from block 1 took about 17 s on 2026-12-10 (1.88M blocks, 123k events, a 57 MB index). The records seeded at genesis have no events, so they never reach
this index; the summary import loads those. `--network both` stays Rabdi and Tiramisu, so an existing
`both` setup doesn't start a Sorbet indexer by surprise.

This is the same command as `pnpm index --network <name> --watch`, without pnpm staying in between.

- **One process per network.** Each indexer writes only its own network's SQLite file in `data/`. A
  lock file next to it (`data/<index>.db.indexer.lock`, holding the process ID) stops a second
  indexer on the same file. An indexer that was stopped leaves its lock behind, and the next one
  takes it over once that process ID is no longer running.
- **What they do.** They follow the chain head (staying two blocks behind for confirmations), decode
  new records, and every 30 seconds store the Insights, Financials and Arkiv-Decode results that
  the app reads. The app never writes to the indexes; it only reads them.
- **Logs.** The terminal output goes to `data/logs/indexer-<commit>-<network>.log`, named after the
  commit the indexer was started from. The daily metrics go to the JSONL files described above.
  Check a log's last `head … · indexed …` line to see that it is keeping up.
- **Packages load at start.** A running indexer keeps the code and packages it started with. After
  a pull that changes indexer, db or core code, or any dependency, restart both indexers:
  1. Stop them with a normal `kill <pid>` (SIGTERM), and wait for the processes to exit. Find them
     with `pgrep -fl "src/cli.ts --network"`.
  2. With both stopped, run `pnpm install --frozen-lockfile` in the main checkout. Don't reinstall
     while an indexer is running; it loads files from `node_modules`.
  3. Start them again with the commands above. They resume from their saved cursors. Any new
     migration is applied when an indexer starts.
- **The served app runs from its own folder.** The production app is built and started from a
  separate worktree of `main`, with `DATABASE_URL` and `DATABASE_URL_RABDI` set to absolute
  `file:` paths of the main checkout's indexes. Rebuilding it there leaves the indexers and their
  `node_modules` alone. Build and smoke-test a new version on a spare port before switching.

## Settings

All optional. ArkivAgent runs with the `.env.example` defaults.

The `ARKIV_*_RPC_URL` overrides must not embed credentials (no `user:pass@`, no key in the path or query): error messages can quote the URL, and only the `*_API_KEY` and `*_ACCESS_KEY` values are redacted. Put keys in those variables.

| Variable | What it does |
|---|---|
| `ANTHROPIC_API_KEY` | Switches on Claude. Ask Arkiv reads questions with Claude (still checked against the catalogue) instead of the built-in rules, and each dataset page gets a short AI summary, cached per schema. `pnpm describe --limit 20` writes summaries ahead of time. Without the key, every feature works; dataset pages say "No AI summary yet". |
| `ARKIV_RPC_URL` | Tiramisu RPC endpoint (default in `.env.example`). |
| `ARKIV_API_KEY` | Tiramisu: Arkiv Hub access key (hub.arkiv.network/api-keys). Raises the public RPC limits, so the first decode is much faster. |
| `ARKIV_RABDI_RPC_URL` | Rabdi RPC endpoint; leave empty for the default public one. |
| `ARKIV_SORBET_RPC_URL` | Sorbet RPC endpoint; leave empty for the default public one. |
| `ARKIV_RABDI_ACCESS_KEY` | Rabdi: access key (hub.arkiv.network/access-keys), sent as the last segment of the RPC URL path and never logged. Without it Rabdi uses the public, heavily rate-limited endpoint. |
| `ARKIV_RPS` | Indexer decode rate in requests per second (default 8, or 25 with `ARKIV_API_KEY`). |
| `GLM_PRICE` | `off` stops the GLM/USD price lookups (see [Outbound calls](#outbound-calls)); the Financials page then shows GLM only. |
| `ARKIV_FEE_RPS` | `pnpm fees` rate in requests per second (default 3, to leave the indexer its budget). |
| `DATABASE_URL` | Where the Tiramisu index lives (default `file:./data/arkiv-agent.db`, the path it always had). |
| `DATABASE_URL_RABDI` | Where the Rabdi index lives (default `file:./data/arkiv-agent-rabdi.db`). |
| `ARKIV_RABDI_KEYED_RPS`, `ARKIV_RABDI_PUBLIC_RPS` | Rabdi indexer budgets in calls per second, run in parallel (default 400 with `ARKIV_RABDI_ACCESS_KEY`, and 150 on the public endpoint). |
| `PORT` | App port (default 3101). |
| `ARKIV_AGENT_HOST`, `ARKIV_AGENT_ALLOWED_HOSTS` | Shell variables, not `.env`. ArkivAgent listens on 127.0.0.1 and answers to localhost names only. To open it to your network: `ARKIV_AGENT_HOST=0.0.0.0 ARKIV_AGENT_ALLOWED_HOSTS=my-laptop.local pnpm start`. |

## Commands

| Command | What it does |
|---|---|
| `pnpm live` | The indexer in watch mode and the app together (`pnpm live --start` serves the production build). |
| `pnpm index` / `pnpm index --watch` | Sync the index once / keep following the chain. `--network rabdi\|tiramisu\|sorbet\|both` picks the network (`both` is Rabdi and Tiramisu; default `ARKIV_NETWORK`, else Rabdi). The first Rabdi run walks every block (about an hour with an access key) and resumes where it stopped. |
| `pnpm fees [--limit N]` | Sample fees from the receipts of N recent writes (default 1,500) for the Financials page. Skips transactions it already has. |
| `pnpm aggregates` | Work out and store the Insights, Financials and Arkiv-Decode results now, without syncing. The indexer does this itself; this is for when it isn't running. |
| `pnpm index:verify --attrs 20` | Compare the index with the chain: live count, plus names, types and values of 20 random records. |
| `pnpm dev` | App with hot reload on http://localhost:3101. |
| `pnpm build`, `pnpm start` | Production build and server. |
| `pnpm test` | Unit tests and the Ask Arkiv question sets (no network, no keys). |
| `pnpm test:e2e` | Browser smoke tests. Run `pnpm build` first, and leave the port free: Playwright starts its own server and refuses to test one it didn't start (`E2E_REUSE_SERVER=1` overrides). The first time, run `pnpm --filter arkiv-agent exec playwright install chromium`. |
| `pnpm deps:audit` | Install from the lockfile exactly (`--frozen-lockfile`), then `pnpm audit --prod`. Part of the gate for any dependency change. |
| `pnpm describe --limit 20` | Pre-generate AI summaries (needs `ANTHROPIC_API_KEY`). |

## How Ask Arkiv reads a question

Without a key, rules read the question against the catalogue:

- **Dataset.** The project label and record kind it names, then the stored values it mentions. Values are
  looked up in the whole index, not just the three examples per attribute the catalogue shows.
- **Conditions.** Comparisons ("over", "between", "at least"), units ("3 hours" against a `duration_min`
  attribute), yes/no attributes ("is false", "not historical"), presence ("without a parent_key"), places
  ("in Pune"), time windows on a dataset's own timestamp, expiry windows, and owner or creator addresses.
- **Anything else** is listed as "Not used" instead of dropped.

With `ANTHROPIC_API_KEY`, Claude does the reading. In both cases the attribute types come from the
catalogue, and the plan is validated and compiled with the SDK's query builders before anything runs.

Arkiv's query language has limits that Ask states rather than hides:

- Values are exact and case-sensitive.
- Creation time can't be filtered.
- There is no sort ("latest" is reported as not applied) and no count.
- On Rabdi there is no `NOT` at all, and a filter on an attribute stored unindexed matches nothing, so Ask
  marks those conditions and won't run them: remove the condition, or ask on Tiramisu.
- There is no `EXISTS` or `!=` on Tiramisu yet. "Has x" is written as `x STARTSWITH ''` (text) or `x >= 0`
  (numbers), and "is not" as `NOT x = …`. Datasets told apart only by other attribute types would be
  browse-only, with the reason on their page.
- Across all datasets, only owner, creator or key lookups run.

Accuracy is measured by the question sets in `packages/ask/test` (`pnpm test` prints the scores). Blind
checks by a separate reviewer are in the mission records (`missions/2026-10-28-arkiv-agent/tasks/T06…`, `T15…`).

## Known gaps

Insights and Financials were built as stretch work. Compared with their designs:

- **Cost (`design/06-cost.md`):**
  - Observed spend has no period selector (it's fixed at 30 days).
  - The load-generator control is a link, not the always-visible toggle.
  - There's no stacked area chart of spend by project, and there are three tiles, not six.
  - The fee model shows gas against calldata only (not fee against lifetime and payload), and lifetime has no
    slider.
  - Spend is estimated from the fee model and each write's payload size, not summed from receipts.
- **Pulse (`design/05-pulse.md`):**
  - With load generators included there's one banner, not a chip by each affected number.
  - Cohort marks use "–" where the design has "·".
  - Under 768 px, tables scroll inside a container instead of becoming cards.
  - Cohorts come from data (first-write week), because no hackathon project list exists.
  - There's no GLM-from-receipts total and no weekly AI summary.
- **Tests:** browser tests are reliable on the production build (`pnpm build`, then `pnpm test:e2e`, the default).
  Against `pnpm dev` they're timing-sensitive.

## Safety

- **Read-only:** a public client with no wallet. The run API accepts a validated plan, never a query string.
- **Local by default:** binds 127.0.0.1. The APIs refuse cross-site and non-JSON requests, and every route
  refuses host names that aren't local (DNS rebinding).
- **On-chain text is data.** Names and values written by third parties are clipped before they reach the
  model. Links and addresses are removed from model output before it is shown. The model gets no keys
  and no wallet access.
- **Public data.** ArkivAgent shows records exactly as Arkiv stores them, attributes plus a 120-character
  payload preview. It adds nothing that isn't public on the chain.

### Outbound calls

Besides the Arkiv RPC (and Claude, only with `ANTHROPIC_API_KEY`), the server makes one other kind of
call: for the Financials page's dollar figures it fetches the mainnet GLM/USD price from CoinGecko
(`api.coingecko.com`), falling back to Binance's GLM/USDT ticker (`api.binance.com`). Tiramisu's testnet
GLM has no value of its own, so this only puts a real-world scale on the fees. The requests carry no
data from your index or your questions, but the providers see your IP address. A price is reused for
10 minutes, so there's at most one lookup every 10 minutes while you use the Financials page (one a minute
while both sources are down). Pages never wait for it: until a price arrives, and whenever neither source
answers, amounts are shown in GLM only.

The GLM/USD chart on the same page loads its history from the same two providers: Binance's GLMUSDT klines
(daily, or 4-hourly for 7 days), falling back to CoinGecko's market chart. The first view fetches the whole
range (90 days of daily closes cover the 30 and 90 day views); after that only the latest candle is
refreshed, at most every 10 minutes. Candles are kept in `glm-prices.db` next to the index, so the chart
still has its history after a restart or while the providers are down. `GLM_PRICE=off` turns off both
the price and the history lookups.

### Dependencies

Installs follow a supply-chain policy set in `pnpm-workspace.yaml`:
- new versions wait 3 days before pnpm installs them;
- only listed packages may run install scripts, and an unlisted one fails the install;
- trust downgrades and git or tarball sub-dependencies are refused;
- Prisma and the Arkiv SDK are pinned to exact versions.

The rules for changing dependencies are in [AGENTS.md](AGENTS.md#dependencies). `pnpm deps:audit` checks the lockfile and the production dependencies.

## Project layout

| Path | What it holds |
|---|---|
| `apps/arkiv-agent` | Next.js app: catalogue, dataset pages, Ask Arkiv, pulse, cost, APIs, Playwright tests. |
| `packages/core` | Arkiv client (retries, optional access key, abortable reads). |
| `packages/db` | Prisma schema and migrations for the SQLite index. |
| `packages/indexer` | Event sync, attribute decoding, change feed, stored Insights and Financials results, `index:verify`, `pnpm fees`. |
| `packages/catalogue` | Dataset inference, schemas, ownership, SDK snippets, AI summaries, index value lookup. |
| `packages/ask` | Question to query: rules, Claude path, compiler, live runner, question sets. |
| `packages/projects` | Which project each wallet writes for, and which wallets are load generators. |
| `packages/pulse` | Daily activity, retention cohorts and most active projects, from the index. |
| `packages/cost` | Fee model (fit, hold-out range, calculator) and estimated spend. |
| `arkiv/schema.md`, `arkiv/friction.md`, `arkiv/arkiv-feedback.md` | What ArkivAgent reads from Arkiv, what was hard (October report), and the running feedback log. |
| `docs/PLAN.md`, `design/` | Technical design and UX specs. |
| `docs/demo.md` | A 3-minute demo script. |

ArkivAgent reads Arkiv's public testnet. Not affiliated with Golem.

## License

[MIT](LICENSE) © 2026 Digital 7 Ltd.
