# T03 — App: Sorbet as a third network (switcher, Ask, snippet, copy)

- **Persona:** coder (coder2)
- **Model tier:** fast
- **Depends on:** T01
- **Workspace:** branch feat/sorbet-app, worktree ~/dev/worktrees/arkiv-agent-sorbet-app (created by the orchestrator from main when released); push this branch only

## Inputs
- Owner outcome (A53): Sorbet browsable as a third network locally; summary form or slower is fine; all core features incl. the Decode universe view; <= 5 GB local.
- Design: `docs/sorbet-spike.md`, `docs/sorbet-size-spike.md` (D + E, task table), `design/11-sorbet-summary.md` (UX, exact vs sampled tags, states), `docs/sorbet-acceptance.md` (checklist).

## Milestones
- [x] Three-way switcher and network-scoped routes per design/08 and design/11
- [x] Ask on Sorbet (0.8 runner, Tiramisu rules), SDK snippet, financials rule, first-run and page copy by flags
- [x] Exact vs sampled tags and the summary/seeded labels from design/11 wired where data exists today
- [x] e2e for the switcher on three networks (no `playwright install`)

## Acceptance criteria
- [ ] Gate green (unit, typecheck, build); Rabdi and Tiramisu behaviour unchanged
- [ ] No new dependencies (never axe-core); propose any you need instead
- [ ] Arkiv friction in `arkiv/arkiv-feedback.md` (next free F<nn>)
- [ ] No session IDs, emails or home paths in files or commits; use <session>
- [ ] Don't touch the running indexers, the app on :3101 or `data/`; scratch DATABASE_URL only
- [ ] Never run `playwright install`

## Progress log
- 2026-12-10T18:08:47Z claimed (board 16c5552 on feat/sorbet-app).
- 2026-12-10T18:15:17Z impl 97a5562; gate green: vitest 98 files / 945 tests, tsc on every package, next build; e2e `network.e2e.ts` 12/12 in Chrome (sandbox on) against my own server on :3197 with scratch indexes (E2E_NETWORK=tiramisu). Nothing under `data/`, no indexer, no :3101 touched.

## Handoff
**What changed** (impl 97a5562, branch feat/sorbet-app):
- **Switcher (design/11 §1):** order Rabdi, Tiramisu, Sorbet (from `NETWORK_IDS`). On a genesis-seeded network the chip has a neutral "summary" tag (hidden at 375 px like "testnet") and the accessible name "Network: Sorbet testnet, summary data. Change network"; the menu row reads "testnet · summary". Row 2 reads "Live · summary not built" while the index is live (other events-index states, such as not built, history loading or errors, pass through unchanged). `NetworkInfo` gained `isSummary`. The palette's "Switch to Sorbet" and URL/title/cookie rules came for free from the existing loops.
- **Footer and unknown-network notice:** "Rabdi, Tiramisu and Sorbet" (`networkList()`), three "Open on" buttons in menu order.
- **Source strip (design/11 §5, "summary missing"):** `components/shell/seeded-strip.tsx`, warn tint, under the header on Catalogue, dataset page, Insights, Financials and Decode, only when `genesisSeeded`. The catalogue's empty state on a summary network says seeded records aren't loaded instead of "the indexer is still reading Arkiv".
- **Ask (design/11 Ask):** Sorbet runs through its own 0.8.1 client (T01). New `gateway-timeout` run kind: an HTTP 504 aborts at once (no transport retry) and shows "Sorbet's node timed out on this query." with a narrowing hint, **Edit question** (focuses the input) and **Retry**, never retried automatically; no RPC URL in the message. Slow run on a summary network: "Still searching all of Sorbet's records…" from 3 s (other networks keep their 8 s line). Result rows: `createdAt` 0 reads "At genesis", `expiresAt` ≥ 2^63 reads "Never".
- **SDK snippet and Ask TypeScript tab:** on a 0.8 network without an SDK chain (Sorbet) the code `defineChain`s it from the registry (id 7706815, Sorbet RPC). Tiramisu's snippet is byte-identical to before (test), and Rabdi keeps its own 1.0 snippet.
- **Financials rule:** already by sample for any network but Tiramisu since T01; Sorbet gets no lifetime finding unless its own sample supports it. Calculator copy already names the network.
- **First-run copy:** Sorbet says the first run replays written records in minutes, and that seeded records aren't in this index.
- **Tests:** `lib/summary-copy.test.ts`, `lib/record-times.test.ts`, the Sorbet snippet plus an unchanged-Tiramisu snippet test, a `runAsk` 504 test, and e2e: menu order + summary tag + switch to `?network=sorbet` + footer, palette offers every other network, unknown notice with three buttons; the keyboard test now steps to the next network in menu order.

**Deviations / not done, flagged:**
- **No invented counts.** design/11's strip and Ask copy quote "15.7M" and "124k"; no summary exists yet and the index holds neither, so the copy names no numbers ("Only records written since genesis are shown", "all of Sorbet's records"). T06 can add real counts when the summary lands.
- **Exact/sampled tags and the Seeded tag aren't built:** no summary figure or seeded row exists in today's data, so there's nothing to tag. The seeded-record wording that does reach the UI today is Ask's "At genesis" / "Never". T06 should carry `exact | sampled` + sample size in its data, as design/11 asks.
- **Not done here (T06 per docs/sorbet-size-spike.md):** Insights genesis marker and caption, Financials "No fees on seeded data" note, the strip's "summary built" and "importing" states, the "How this works" popover, summary progress in the sync indicator.
- **Ask "as of" 504 second action** ("Ask about the latest block instead") isn't built; the 504 state shows Edit question and Retry for every query.
- **Data explorer:** left absent on Sorbet (`dataExplorerUrl: null`); I didn't confirm that it accepts `chain=sorbet` (D8 "or is absent" holds).
- `snippetChain()` keeps one name check (`id === "tiramisu"`): the SDK ships a chain only for Tiramisu, and keeping its import leaves Tiramisu's snippet unchanged.
- The Ask TypeScript tab shows the Sorbet chain after a run (the run route compiles with the chain); before the first run, the interpretation's code still imports `tiramisu`. Threading the chain into interpretation is small if QA wants it.

**How to verify:** switch to Sorbet: chip "Sorbet testnet summary", menu row 2 "Live · summary not built", warn strip on Catalogue, dataset page, Insights, Financials and Decode, none on Rabdi or Tiramisu. Dataset page snippet on Sorbet: `defineChain({ id: 7706815 … })`. Ask on Sorbet: rows "At genesis" / "Never"; a broad historical query that 504s shows the timeout state. `PORT=<own> E2E_REUSE_SERVER=1 E2E_NETWORK=tiramisu playwright test e2e/network.e2e.ts`.

**Notes:** no new dependencies; no new Arkiv friction (F21 covers the missing `sorbet` chain, F22 the 504). The gate ran on the main checkout's installed packages with this worktree's own `@arkiv-agent/*` links (pnpm isn't installed on this account); nothing of that is committed.
