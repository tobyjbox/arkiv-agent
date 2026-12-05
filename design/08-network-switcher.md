# 08 · Network switcher (Rabdi and Tiramisu)

Mission 2026-12-04-rabdi-support, T02. Spec, not code. It builds on 01 (tokens), 02 (sync
indicator, freshness), 03 (app shell), 04 (Ask), 05 and 06 (history pages) and 07 (decode
progress). Inputs: BRIEF (one app, switcher in the UI, Rabdi default), owner gate A06 (full parity:
tail plus block-and-receipt backfill), `docs/rabdi-spike.md` feature matrix.

## Principles

1. **One network at a time, always named.** Every page shows data from exactly one network, and the
   name of that network is visible on every page without opening anything.
2. **Never mix.** No number, record or chart from one network is ever shown under the other's
   name, not even for a frame during a switch.
3. **The URL is the truth.** A link opens the same network for everyone who opens it.
4. **Same app on both networks.** Pages and nav items are the same on both. Where one network
   can't do something, the page says so in place. Nothing is hidden or silently empty.
5. **Honest speed** (README rule): no invented ETAs, counts or progress. Rabdi's first index takes
   hours; the UI says what is done, not what we hope.

## 1 · Picker

### Placement and anatomy

Top bar, directly right of the ArkivAgent wordmark, before the nav. It is part of the app's
identity ("which Arkiv am I looking at"), so it sits with the wordmark, not with the tools on the
right.

```
◆ ArkivAgent  [ Rabdi testnet ▾ ]   Catalogue  Insights  Financials  Ask Arkiv  Arkiv-Decode      ⌘K  ● Synced 3 s ago
```

- A button styled as a neutral chip: `surface-raised` fill, `border-subtle` border, `text-primary`
  label, chevron in `text-secondary`. Height 32 px, 44 × 44 px hit area at every width.
- Label: network name in medium weight, then "testnet" in `text-secondary`. Example:
  **Rabdi** testnet.
- No colour per network. Colour stays reserved for meaning (teal action, violet AI, green live);
  a "Tiramisu orange" would read as a warning. The name carries the identity.
- Why a menu and not a segmented control: switching is rare, while seeing which network is
  current matters on every visit. A chip with the current name is quieter and fits at 375 px; a
  two-segment control would take 150 px of a row that already holds the wordmark, ⌘K and sync.

### Menu

Opens below the chip, aligned to its left edge, width 320 px (at 375 px:
`calc(100vw − 32px)`, still anchored under the chip). Elevation and radius per 01 (overlay).

```
┌───────────────────────────────────────────────┐
│ Network                                       │  caption, text-tertiary
│ ● Rabdi            testnet · default        ✓ │  row 1: name, tags, check on current
│   Live · block 1,508,331                      │  row 2: status (same words as the sync indicator)
│ ○ Tiramisu         testnet                    │
│   Live · block 2,776,040                      │
│ ───────────────────────────────────────────── │
│ About the networks ↗                          │  links to hub.arkiv.network
└───────────────────────────────────────────────┘
```

- Order: Rabdi first (the default and the one Arkiv's docs name), then Tiramisu. Fixed order, not
  "current first", so the list never moves under the pointer.
- "default" tag on Rabdi only, as a small neutral tag. Tiramisu gets no "legacy" or "old" tag:
  it is still live and nothing official says it is ending.
- Status line per network comes from that network's own index status, using the sync indicator
  vocabulary from 02 plus the states in section 2: "Live · block N", "History loading · 54%",
  "Index not built", "Can't reach node", "Rate limited". Every network stays selectable whatever its
  state; the target page explains the state.
- Choosing the current network closes the menu and does nothing else.

### Keyboard and screen readers

- Chip: `button`, `aria-haspopup="menu"`, `aria-expanded`, accessible name
  "Network: Rabdi testnet. Change network".
- Menu: `role="menu"` with two `menuitemradio` items (`aria-checked` on the current one). The
  divider and "About the networks" link come after them.
- Open with Enter, Space or ↓ (focus goes to the current network). ↑/↓ move, Home/End jump,
  Enter/Space choose, Esc or Tab close and return focus to the chip. Click outside closes.
- Command palette (⌘K) gets one command per other network: "Switch to Tiramisu" (or "Switch to
  Rabdi"). No global single-key shortcut: it would collide with typing in Ask.
- After a switch, a polite live region says "Now showing Tiramisu testnet." Focus stays on the chip.

### URL and persistence

- Query parameter `network`. Rabdi is the default, so Rabdi URLs carry no parameter
  (`/catalogue`). Tiramisu URLs always carry it (`/catalogue?network=tiramisu`).
  `?network=rabdi` is accepted and treated the same as no parameter (canonical form drops it).
- Every internal link, form, redirect, command palette target and API request on a Tiramisu page
  carries `network=tiramisu`. Losing it on one link silently moves the user to Rabdi, so this is
  an acceptance check, not a nicety.
- The URL is the only thing that decides which network a page shows. A deep link with no parameter
  is Rabdi for everyone, whatever they chose before.
- Remembering the last choice: a first-party cookie (`network`, one year), read in one place
  only, the bare entry `/`. `/` already redirects to `/catalogue`; with the cookie set to tiramisu
  it redirects to `/catalogue?network=tiramisu`. This gives returning Tiramisu users their network
  without making shared links ambiguous.
- Unknown value (`?network=foo`): don't guess and don't fall back silently. Render the page shell
  with a notice in place of the content: "ArkivAgent doesn't know a network called 'foo'. It reads
  Rabdi and Tiramisu." with two buttons, "Open on Rabdi" and "Open on Tiramisu" (same path). The
  value is never echoed unescaped and never used to build an RPC URL (the list of networks is fixed).
- Document title includes the network on both: "Catalogue · Rabdi · ArkivAgent". Two tabs side by
  side stay distinguishable.

### What a switch does

| On page | After switching |
| --- | --- |
| `/catalogue` | Same page, other network. Filters and search text kept. |
| `/catalogue/[id]` | Same dataset id on the other network if the other index has it, else `/catalogue` on the other network with a one-line notice: "That dataset isn't on Tiramisu. Showing the Tiramisu catalogue." |
| `/insights`, `/financials` | Same page and period, other network. Calculator inputs kept (they describe the user's app, not the network). |
| `/ask` | Question text kept, not re-run. Results cleared, with "Ask again on Tiramisu" as the primary button. Re-running costs live RPC calls on a rate-limited endpoint, so it is the user's choice. |
| `/decode` | Same page, other network. An open record dialog closes (the record belongs to the old network). |

Transition: content area swaps to the skeletons from 02 at once, then fills. Never keep the old
network's numbers on screen while the new ones load, and never animate a number "rolling" from
one network's value to the other's (the number roll in 02 is for real changes on one network
only). The sync indicator resets to "Checking" for the new network.

### 375 px

- Row 1 of the top bar: wordmark, chip, then ⌘K and sync on the right. The chip drops the word
  "testnet" (it stays in the accessible name and the menu): **Rabdi ▾**. If row 1 is still too
  tight, the wordmark drops its text and keeps the ◆ mark, never the chip.
- Nav keeps its own scrolling row (unchanged from today).
- Menu: anchored under the chip, full width minus the 16 px gutters, rows at least 44 px tall.

## 2 · Per-network states

### Links that differ by network

| Where | Rabdi | Tiramisu |
| --- | --- | --- |
| Footer "Block explorer" | `https://rabdi.explorer.arkiv.network/` | `https://tiramisu.explorer.arkiv.network/` |
| Footer "Data explorer" | `https://data.arkiv.network/activity?chain=rabdi` | `https://data.arkiv.network/activity?chain=tiramisu` |
| Insights source links (block and data explorer) | as above, Rabdi | as above, Tiramisu |
| Catalogue detail "Open in data explorer" | data explorer query link with the Rabdi chain | same with the Tiramisu chain |
| Ask "Open in data explorer" (`explorerUrl`) | Rabdi chain | Tiramisu chain |
| Decode record dialog explorer links | Rabdi block explorer | Tiramisu block explorer |
| Picker "About the networks" | `https://hub.arkiv.network/` (faucet, keys, endpoints) | same |

- Coder checks that the data explorer accepts the Rabdi chain value. If it doesn't, that link is
  left out on Rabdi (no dead link, no placeholder), and the gap is noted in the handoff.
- Every link shows the network in its accessible name where the text alone is ambiguous:
  "Block explorer (Rabdi)". Visible text can stay short.
- Footer copy: "ArkivAgent reads Arkiv's public testnets, Rabdi and Tiramisu. Now showing Rabdi.
  Read-only. Not affiliated with Golem." (Footer wording is still the owner's open point from T02
  of the first mission; only the network part is new.)

### Network-specific copy

Text that names Tiramisu today must name the current network, or say both where it is a
comparison. Inventory from the current app, so none is missed:

| Where | Today | On Rabdi |
| --- | --- | --- |
| Insights tile delta with no previous period | "first period on Tiramisu" | "first period on Rabdi" |
| Insights footnote | "From the ArkivAgent index of Tiramisu since …" | "… of Rabdi since …" |
| Pulse activity band (Insights, Decode) | "Before Tiramisu …" | the history band rules below |
| Financials intro | "from fees observed on Tiramisu" | "from fees observed on Rabdi" |
| Financials finding (lifetime doesn't change fee) | states it for "today's Tiramisu" | shown only if Rabdi's own sample supports it, with Rabdi's numbers; otherwise left out, not copied |
| Cost calculator summary and caption | "(Tiramisu testnet)" | "(Rabdi testnet)"; lifetime caption follows the finding above |
| `lib/format` block-time assumption | 2 s on Tiramisu | 2 s on Rabdi too (spike); keep per network, not hard-coded |
| Catalogue code snippet | SDK 0.8.1 | SDK 1.0 code (`rabdi({ accessKey })`, `schema` imports, limit at most 100, `offset`), with a caption "SDK 1.0 · Rabdi" so a copied snippet can't be mistaken for the Tiramisu one |

Any finding or stat derived from one network's data is labelled with that network. Never reuse a
Tiramisu finding as a statement about Arkiv in general on the Rabdi view.

### Pattern: "Not on this network"

For the few things that exist on some networks only (today: hackathon cohorts, which
`event-cohorts.json` records per network; later anything else the coder finds).

- Inline notice in the place the feature would be, same size as the feature's empty state so the
  layout doesn't jump: `info` tint (01), icon `Info`, title and one line.
- Shown only on a network with no cohorts, naming the networks that have them (A24). Copy, today on
  Tiramisu: **"Hackathon cohorts aren't tracked on Tiramisu."** "ArkivAgent has cohort data for
  Rabdi only." Then a text button "View on Rabdi" (switches network and keeps the page and scroll
  target). A network with cohorts shows them in the Retention cohort list, with no notice.
- Nav items, tabs and page sections never disappear per network. The notice is the answer.

### Pattern: Ask query limits on Rabdi

Rabdi's query language has no `NOT`, and filters on attributes that aren't indexed return nothing.
Per A06 these must be refused clearly, never run as a silent 0 rows.

- In the interpretation chips (04), a condition Rabdi can't run gets the `warn` chip style with a
  warning icon, and the run button is disabled with the reason next to it, not only in a tooltip.
- `ne` / "and not": "Rabdi can't filter on 'not equal to' yet: its query language has no NOT.
  Remove this condition, or ask on Tiramisu."
- Non-indexed attribute: "'colour' isn't an indexed attribute on Rabdi, so Arkiv can't filter on
  it. Remove it, or filter on an indexed one: type, project, …" (list the indexed attributes the
  index knows for that dataset, at most 5).
- Each message has two actions: "Remove condition" (edits the interpretation) and "Ask on
  Tiramisu" (switches, keeps the question).
- Rabdi returns at most 100 rows per page. Results say "Showing 100 · Load more" where 04 says 200;
  never imply the count is the total unless the reader knows it.

### Network still indexing (Rabdi's first backfill)

The first Rabdi index walks about 1.5M blocks and takes hours (spike). Pages that read current
state work early; pages that need history are incomplete until it ends.

- **Sync indicator** (02) gets one more state, above "Index behind chain" in priority:
  `warn` dot, static, text "History loading · 54%". The percentage is blocks walked over the chain
  head at the last check, from the indexer's real cursor, rounded down; no ETA unless the indexer
  reports a measured rate, and then per the 07 rules (ranges, "about", no fake precision). At
  375 px: "History 54%".
- **History banner** on Insights, Financials (observed spend and fee charts) and the pulse charts on Decode: one line
  under the page header, `info` tint, not dismissable while it is true: "Rabdi history is still
  loading: blocks 1 to 812,400 of 1,508,000 indexed. Charts before 30 Oct are incomplete." The block
  range is the real one; if the walk runs newest-first, say which end is done.
- **Charts** draw what exists. The missing range is the hatched band from 05, labelled "Not indexed
  yet" (not "Before ArkivAgent started tracking", which would be untrue here). Tiles that sum a
  period show "so far" in their caption until the period is fully indexed.
- **Catalogue and Decode** follow 07: the decode progress bar already covers "records still
  decoding". Datasets appear as they are found. The empty state (03) must not say "No datasets found
  on Arkiv yet" while history is loading; it says "No datasets found yet · history 54% loaded".
- **Index not built** for the chosen network: today `IndexNotBuilt` replaces the whole app,
  including the top bar. With two networks that would trap the user on the empty one. Change: keep
  the top bar (with the picker) and footer, and put the "not built" panel in the content area,
  naming the network and the command for it:
  "The Rabdi index isn't built yet." … `pnpm index --network rabdi --watch` … "The first Rabdi
  run walks every block through the public endpoint and takes several hours. Pages work as soon as
  it has started." The time sentence is per network (Tiramisu keeps "about 4 minutes" only if that
  is still measured true).
- The other network is never shown as a fallback. A user who picked Rabdi sees Rabdi's state.

### Network unreachable or rate limited

Rabdi's public endpoint is "heavily rate limited". Rate limiting and an outage are different
problems with different fixes, so they get different words.

| State | Sync indicator | Where else | What still works |
| --- | --- | --- | --- |
| Rate limited (HTTP 429 or the node's rate-limit error) | `warn`, static: "Rate limited · retrying in 20 s" (real back-off, counts down) | Ask: if a live run is refused, the result area says "Rabdi's public endpoint is rate limiting requests. Try again in 20 s." with a Retry button that unlocks when the wait ends | Every page reading the index, with "as of" freshness from 02 |
| Unreachable (timeouts, connection errors) over the 2 min threshold of 02 | `danger`: "Can't reach Rabdi · Retry" | Ask live runs: "Can't reach Rabdi's node right now." with Retry | Index pages, marked stale per 02 |
| Indexer stopped (no progress, node fine) | 02's "Index N blocks behind" | none | Everything, stale |

- Name the network in every error ("Can't reach Rabdi"), since the user may have switched minutes
  ago and forgotten.
- Never switch networks automatically, and never suggest the other network as the fix for an
  outage, except in Ask where the user can choose "Ask on Tiramisu".
- Errors never show the RPC URL. Rabdi's access key travels in the URL path, so a URL in an error,
  toast, tooltip or console line can leak it (T07 checks this; the UI rule is: no URLs, ever).

## 3 · Acceptance checks

Coder builds against these; QA (T06) verifies them. "Both" means run on Rabdi and on Tiramisu.

**Picker and URL**
1. With no `network` parameter and no cookie, every page shows Rabdi, and the chip reads "Rabdi
   testnet".
2. On every page (`/catalogue`, `/catalogue/[id]`, `/insights`, `/financials`, `/ask`, `/decode`),
   the chip shows the current network, and the document title includes it.
3. Choosing Tiramisu from the menu loads the same page with `?network=tiramisu`; choosing Rabdi
   removes the parameter. Behaviour per page matches the "What a switch does" table.
4. On a Tiramisu page, every internal link, nav item, command palette target, form submission and
   API request carries `network=tiramisu` (QA: crawl links and watch network requests on each page).
5. A shared link opens the network in its URL regardless of the opener's cookie. The cookie only
   affects `/`.
6. `?network=foo` shows the unknown-network notice with both buttons; the value is escaped; no
   request goes to any host derived from it.
7. Keyboard only: open, move, choose, Esc closes and returns focus to the chip; screen reader
   announces the chip name, checked item and "Now showing …" after a switch.
8. Command palette offers "Switch to <other network>" and it behaves like the menu.
9. At 375 px: the chip is on row 1, reads the network name, has a 44 × 44 px hit area, nothing
   overflows horizontally, the menu fits within the gutters.

**No mixing**
10. During a switch, no element shows the previous network's numbers (QA: throttle network, take
    screenshots during the load; only skeletons appear).
11. Grep of rendered pages on Rabdi finds "Tiramisu" only in the picker menu, the footer's
    "Rabdi and Tiramisu" sentence and "on Tiramisu" switch actions. Same the other way round.

**Per-network links and copy**
12. Footer, Insights, catalogue detail, Ask and decode dialog links point to the current network's
    explorers per the links table (both).
13. The catalogue snippet is SDK 1.0 on Rabdi and SDK 0.8.1 on Tiramisu, each captioned.
14. The Financials lifetime finding appears on Rabdi only if computed from Rabdi data.

**Gaps and limits**
15. The "Hackathon cohorts aren't tracked on <network>" notice shows only on a network with no event
    cohorts, names the networks that have them, and "View on <network>" lands on the same section.
    Today (A24): Rabdi Insights lists the ETHGlobal Mumbai cohort with no notice; Tiramisu shows the
    notice pointing to Rabdi.
16. On Rabdi, an Ask that compiles to `ne`/NOT, or that filters on a non-indexed attribute, can't be
    run: the chip is marked, the reason is shown next to the run button, and both actions work. No
    such query reaches the node (QA: check requests).
17. Rabdi Ask results page in 100s with "Load more".

**Indexing and errors**
18. With the Rabdi index partly backfilled: sync indicator shows "History loading · N%", the history
    banner shows the real block range on Insights, Financials and Decode's pulse charts, missing chart ranges are
    labelled "Not indexed yet", and the catalogue empty state does not claim Arkiv has no datasets.
19. With the Rabdi index missing and Tiramisu built: the Rabdi view shows the top bar, the picker and
    the "Rabdi index isn't built yet" panel with the `--network rabdi` command; switching to
    Tiramisu works.
20. With Rabdi's endpoint returning 429: sync shows "Rate limited · retrying in N s" with a real
    countdown; Ask shows the rate-limit message and a Retry that unlocks after the wait; index pages
    keep working.
21. With the endpoint unreachable: "Can't reach Rabdi · Retry" after the 02 threshold; no RPC URL or
    key appears in the UI, toasts or console.
22. Tiramisu regression: with `?network=tiramisu`, every page matches today's main except the
    picker, the title suffix and the footer sentence.

## Open points

- Data explorer support for `chain=rabdi` is unverified (links table, Coder checks).
- Order of the Rabdi backfill walk (oldest-first or newest-first) changes the banner wording; T04
  decides, the banner follows.
- Whether Tiramisu's "about 4 minutes" first-index estimate still holds on today's longer chain.
- Footer wording is still the owner's call (carried over).
