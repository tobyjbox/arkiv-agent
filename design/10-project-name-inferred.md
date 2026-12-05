# 10 · Project Name Inferred

Mission 2026-12-04-rabdi-support, T30, from owner request A23: projects with no human-readable
name get a name inferred from their data, used throughout the app as "Project Name Inferred",
always clearly marked. Spec, not code. T29 (coder) designs the inference rules and the data
contract; this spec says how an inferred name looks and behaves wherever a project appears. Tokens
from 01 and 09 only.

## The rule

**An inferred name is our guess, and the UI must say so every time, in every medium.** A real label
is something the project wrote on chain. An inferred name is something ArkivAgent made up from that
data. Arkiv users trust ArkivAgent because it shows its machinery (README rationale), so a guess
dressed as a label would break the main promise.

A project is shown in one of three ways:

| Kind | Where the name comes from | Example | Primary text | Marked |
| --- | --- | --- | --- | --- |
| **Label** | The project's own `project`-like attribute (today's `method: "label"`) | `chainquest` | the label | no (as today) |
| **Inferred** | T29's rules, above T29's confidence threshold | ≈ Lookout | the inferred name | **always** |
| **Wallet** | Nothing better: no label, and inference gave up or is below threshold | `0x532c…b047` | shortened wallet, mono | no (a wallet is self-evidently not a name) |

Below T29's threshold we show the wallet, not a weak guess. No name is better than a wrong name
that looks right.

## 1 · The marker

### Visual

```
≈ Lookout  inferred
```

- **`≈` prefix**, in `text.tertiary`, a thin space after it. It means "about" in plain maths, so
  even without the tag it reads as "approximately this". It survives every medium: HTML, canvas map
  labels, tooltips, `title` attributes, copied text and the AI prompt context.
- **The name** in Inter (sans, not mono: it is a name, not an identifier), same weight and colour
  as a label in that place would have. The glyph and the tag carry the difference, not dimmed text,
  so it stays readable.
- **`inferred` tag** where there is room: the small neutral tag used for "default" in 08 (caption
  size, `text.tertiary`, 1 px `border.default`, radius-sm). Neutral, not `ai` (violet / Arkiv blue):
  `ai` means model-generated, and T29's rules are heuristics. If T29 ends up using a model, the tag
  switches to the `ai` tint, and the copy says so ("inferred by AI").
- **No italic.** The app self-hosts Inter and JetBrains Mono upright only, so italic would be a
  browser-faked slant. It also can't be drawn reliably in the map's canvas labels. And italic alone
  is easy to miss.
- **No colour of its own** and no `warn`. An inferred name is not a problem, just a guess. Colour is
  never the only signal (01).

### Plain-text form

Where only text can go (`title` attributes, canvas sprites, command palette secondary text, CSV or
copy, the Ask model context, document titles): `≈ Lookout (inferred)`. Where even that is too long
(map labels at 22 characters): `≈ Lookout`, truncating the name, never the `≈`.

### Screen readers

- The `≈` is `aria-hidden` (screen readers say "almost equal to", which is noise).
- The accessible name is "Lookout, inferred name". The visible tag is `aria-hidden` when this
  hidden text is present, so it isn't read twice.
- In tables, the cell reads "Lookout, inferred name". The wallet stays reachable through the
  tooltip button below.

### Evidence (tooltip and pane)

Every inferred name offers its evidence in one step:

- **Hover or focus** the tag (or the name where there is no tag): a tooltip (overlay token, max
  320 px):

  > **Inferred name**, not a label set by the project.
  > From dataset names: `lookout.v0.alert`, `lookout.v0.feed`, `lookout.v0.user` (3 of 3 share
  > "lookout").
  > Confidence: high · Wallet `0x532c…b047`

  The evidence line is T29's `inferredFrom`, in words: which signal (dataset name prefix,
  attribute value, schema name, …) and up to 3 example values in mono. Confidence is a word (high,
  medium) with the percentage, as the existing attribution caption does ("· 82%").
- The tag is a `button` with `aria-describedby` pointing at the tooltip, so keyboard and touch users
  get it too (tap to open on touch, Esc closes).
- **Project pane (Decode) and catalogue detail** show the same evidence inline, not in a tooltip,
  under the name (section 2), with a "Copy wallet address" button.
- Fixed sentence wherever the evidence is shown: "Inferred names can change as the project writes
  more data. Links use the wallet, so they keep working."

## 2 · Where it shows (inventory)

Every place a project name, or a wallet standing in for one, is shown today. Files are under
`apps/arkiv-agent/`. "Wallet line" means the full or shortened wallet shown as secondary text, so
the inferred name never hides which wallet it belongs to.

| # | Screen | Where (file) | Today for an unnamed project | With an inferred name |
| --- | --- | --- | --- | --- |
| 1 | Catalogue list row | `components/catalogue/dataset-row.tsx` | Mono `0x532c…b047`; caption "creator wallet · 60%" | `≈ Lookout` + tag; caption "inferred name · from dataset names · 82%" then wallet line `0x532c…b047` |
| 2 | Catalogue Project filter (popover options, active chips) | `components/catalogue/catalogue-view.tsx`, `lib/catalogue-filter.ts` | Option text is the wallet | Option `≈ Lookout (inferred)`; chip "Project: ≈ Lookout". The filter value in the URL stays the wallet (see Links) |
| 3 | Catalogue search | `lib/catalogue-filter.ts` | Matches the wallet | Matches the inferred name and the wallet (Search) |
| 4 | Dataset detail header | `app/catalogue/[id]/page.tsx` | Mono wallet, copy button, "attributed by creator wallet · 60% confidence" | `≈ Lookout` + tag, wallet line with copy button, attribution line "name inferred from dataset names · 82% confidence", evidence inline |
| 5 | Dataset live records (owner column) | `components/dataset/dataset-live.tsx` | "owner 0x…": a record owner, not a project | **Unchanged.** It's a record's owner, not a project name |
| 6 | Insights: most active projects table | `app/insights/page.tsx` | Shortened wallet, `title` "A wallet without a project label" | `≈ Lookout` + tag, link to the catalogue filtered by the wallet; wallet line below at sm+, in tooltip at 375 px |
| 7 | Insights: retention cohort list | `components/pulse/retention.tsx` | Project text (label or wallet) | `≈ Lookout` (tag hidden below sm, plain-text form in `title`) |
| 8 | Financials: spend table | `components/cost/spend-table.tsx` | Label as link, wallet as plain text | `≈ Lookout` + tag, linked like a label, keyed by wallet |
| 9 | Ask: dataset picker / context list | `app/ask/page.tsx` | `0x532c4f…/ dataset` | `≈ Lookout / dataset` |
| 10 | Ask: interpretation card dataset link | `components/ask/interpretation-card.tsx` | Dataset name | Unchanged (dataset name); the project part, if shown, uses the marker |
| 11 | Ask: model context | `lib/ask.ts` | `0x532c4f…b047` | `Lookout (inferred name, not a label)`. The model must not present it as the project's own name. Answers that name it get the marker when rendered |
| 12 | Ask: results | `components/ask/results.tsx` | Record keys only | Unchanged (record keys, not projects) |
| 13 | Decode: project picker, list and By domain | `components/decode/project-panel.tsx` (`PickRow`) | Mono shortened wallet | `≈ Lookout` + tag at 400 px and wider, `≈ Lookout` only below. Sorting per Sorting |
| 14 | Decode: project pane header | `components/decode/project-panel.tsx` | Wallet name; no "Open in catalogue" (labels only) | `≈ Lookout` + tag, wallet line with copy, evidence block inline, "Open in catalogue" shown (filtered by wallet) |
| 15 | Decode: data model "(project)" and "(from project)" mentions | `project-panel.tsx` | `name(...)`: wallet | `≈ Lookout` (plain form) |
| 16 | Decode: 3D map project labels | `components/decode/graph-scene.ts` | Label sprite, 22 characters | `≈ Lookout`, truncated after the glyph |
| 17 | Decode: map tooltips (node, link "from → to") | `components/decode/graph-3d.tsx` | Label or wallet | Plain-text form `≈ Lookout (inferred)` |
| 18 | Decode: map search results | `components/decode/map-search.tsx`, `lib/map-search.ts` | Project label or wallet | `≈ Lookout` + tag; dataset hits show the parent as `≈ Lookout` |
| 19 | Decode: patterns section | `components/decode/patterns-section.tsx` | `creator:` ids shown as shortened wallet | `≈ Lookout` |
| 20 | Decode: privacy section table | `components/decode/privacy-section.tsx` | Project button text | `≈ Lookout` + tag |
| 21 | Decode: record dialog "Creator" / "Sent by" | `components/decode/record-dialog.tsx` | Full wallet | **Unchanged** (a wallet field). Add one line under it: "Project: ≈ Lookout (inferred)" when the record's project is inferred |
| 22 | Command palette | `components/shell/command-palette.tsx` | Dataset name + project label (wallet) as secondary text | Secondary text `≈ Lookout (inferred)`; searchable by name and wallet |
| 23 | Document titles | catalogue detail, Decode with a project selected | Wallet | `≈ Lookout (inferred) · …` |

What the owner sees today, so it can be compared after the build: in the Decode picker's By domain
view on Rabdi, most rows under each domain are shortened wallets (`0x532c…b047`, `0xea30…bb2c`)
with "N live" counts, between a few real labels such as `kinetic`. In the catalogue, the same
projects show as mono wallets with the caption "creator wallet · NN%". After the build, the domain
lists read as names. Inferred ones carry `≈` and the tag, real labels look as they do now, and
wallets remain only where inference gave up.

Where a row is too narrow for the tag (375 px lists, map, retention list), the `≈` alone marks it,
and the plain-text form goes into `title` or the accessible name. **The `≈` is never dropped.**

## 3 · Behaviour

### Links and identity

- The project's identity is always its wallet (or its label for labelled projects), never the
  inferred name. URLs, filters (`?project=`), catalogue search links from Insights and Financials,
  and command palette targets use the wallet. Inferred names can change, so links built on them
  would break.
- The wallet stays one step away everywhere: wallet line or tooltip, with a copy button in the pane
  and detail.

### Search (catalogue, map search, command palette)

- Matches the inferred name (case-insensitive, also without the `≈`) and the wallet, as today.
- Ranking, highest first: exact label match, exact inferred-name match, prefix match on either,
  substring match, wallet match. A real `lookout` label ranks above an inferred "≈ Lookout".
- Results show the marker. A query never matches the word "inferred" itself.

### Sorting

- A–Z sorts by the display name, ignoring `≈`. Inferred names sit among labels at their letter, so
  someone looking for "Lookout" finds it under L. Wallet-only projects sort after all names, as now.
- Sorting by counts (live records, writes, spend) is unchanged.
- In the Decode By domain view, within each domain: labels and inferred names by count as today,
  wallets after them.

### Collisions

- **Inferred name equals a real label** (another wallet labels itself "Lookout"): never merge. The
  inferred one gets a wallet suffix: `≈ Lookout · 0x532c…`. The real label is untouched.
- **Two wallets get the same inferred name**: never merge in the UI (T29 may propose merging in the
  data; if it does, the evidence says "2 wallets"). Both show a wallet suffix.
- The existing "label used by N unrelated wallets" warning (catalogue) stays as it is, for labels
  only.

### When a real label appears later

- The label replaces the inferred name at the next index refresh. The row updates in place with the
  normal transition from 02 (no special animation). Links keep working because they use the wallet.
- The project pane and catalogue detail say once, for 7 days, in the evidence area: "Now labelled
  'lookout' by the project. Previously shown as ≈ Lookout (inferred)." This explains the change
  for someone who remembers the old name.
- If the inferred name itself changes (more data, new rule), it just changes. There is no history
  line: it was always a guess.

### Loading and states

- While inference hasn't run yet for a project (new wallet, fresh index), show the wallet. Never
  show a placeholder like "Inferring…" in a name slot; names are not where we show progress.
- Inferred names don't count as labels in any statistic (for example "N labelled projects" in
  Insights). If a count of inferred names is wanted, it is its own number, worded "with an inferred
  name".

## 4 · Tokens and contrast

Only existing tokens, in both themes (01 dark, 09 light). Pairs used, for the token contrast tests
(A15, no axe):

| Part | Token | On |
| --- | --- | --- |
| `≈` glyph, tag text, wallet line, evidence body | `text.tertiary` | `surface`, `raised`, `overlay` |
| Name | `text.primary` (or the place's existing name colour) | same |
| Tag border | `border.default` | decorative (the tag's text carries the meaning) |
| Evidence values | `text.secondary`, mono | `overlay` |
| Focus ring on tag button | `focus` | as 01 / 09 |

The map's canvas labels stay in the dark 3D panel's own label colour (09 keeps that panel dark).

## 5 · QA checks

Run each in dark and light (09), on Rabdi and Tiramisu (08), at 1280 px and 375 px. "An inferred
project" is any project T29 named; "a labelled project" has a real label.

**Never mistaken for a label**
1. In every place in the inventory (rows 1 to 23), an inferred project shows `≈` before its name.
   Rows 5 and 12 are unchanged, and row 21 adds the project line.
2. At 400 px and wider, the `inferred` tag shows wherever the inventory says so. At 375 px, wherever
   the tag is dropped, the `≈` is still there and the plain-text form is in `title` or the
   accessible name.
3. Labelled projects show no `≈` and no tag anywhere. Wallet-only projects show the mono wallet as
   today.
4. The map labels show `≈ Name`, truncated after the glyph when long.
5. In Ask, a question about an inferred project gets an answer that doesn't present the name as the
   project's own label. The model context contains "(inferred name, not a label)".
6. No statistic counts inferred names as labels.

**Evidence and wallet**
7. Hover, focus and tap on the tag each open the evidence tooltip with signal, examples, confidence
   and wallet. Esc closes it and focus returns to the tag.
8. The Decode project pane and the catalogue detail show the evidence inline, with a working "Copy
   wallet address".
9. The wallet of an inferred project is visible or one step away in every place in the inventory.

**Links, search, sorting**
10. Every link, filter and URL for an inferred project uses the wallet. Changing the inferred name
    (QA: edit the fixture) leaves existing links working.
11. Search for the inferred name finds the project in the catalogue, map search and command
    palette, and so does a search for the wallet. A real label with the same text ranks above it.
12. A–Z sort places `≈ Lookout` among the Ls, with wallets last.
13. An inferred name that equals a real label, and two wallets with the same inferred name, each
    show a wallet suffix and stay separate.
14. When a fixture gives an inferred project a real label, the label replaces the name in place. The
    pane shows the "Previously shown as" line, and links keep working.
15. Projects below T29's threshold show the wallet, never a name.

**Accessibility and tokens**
16. Screen reader (VoiceOver): the name reads "Lookout, inferred name". The `≈` isn't announced and
    the tag isn't read twice. The tag button is reachable with Tab and announces its description.
17. The token contrast tests (A15) pass for the pairs in section 4 in both themes. No new colour
    values are added.
18. At 375 px, nothing overflows in the catalogue rows, the Decode picker, the Insights tables or the
    command palette with a 22-character inferred name.

## Open points (for T29 and the Orchestrator)

- T29's data contract should give, per project: the name, the signal kind, up to 3 example values,
  confidence (0 to 1) and a threshold decision. This spec reads those as `inferredName`,
  `inferredFrom` and `confidence`; field names follow T29.
- If T29 uses a model for any name, the tag becomes `ai`-tinted and the copy says "inferred by AI"
  (section 1).
- The name shown is T29's normalised form ("Lookout" from `lookout.v0.alert`). Casing rules are
  T29's; the UI never changes them.
