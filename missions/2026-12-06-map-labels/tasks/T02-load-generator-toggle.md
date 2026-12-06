# T02 — Catalogue: Hide load generators as a real toggle (A48)

- **Persona:** coder2
- **Model tier:** fast
- **Depends on:** —
- **Workspace:** branch feat/load-generator-toggle, worktree ~/dev/worktrees/arkiv-agent-load-generator-toggle (from main when claimed; never push)

## Inputs
- Owner (A48): once the "Hide load generators" filter chip is removed there is no way to turn it back on; make it a toggle.
- `apps/arkiv-agent/components/catalogue/catalogue-view.tsx:86` (chip shown only while hidden), `lib/catalogue-filter.ts` (`showLoadGen`, URL `lg=1`, default hidden).

## Milestones
- [x] A visible control that switches load generators hidden/shown in both directions, always present (e.g. a toggle beside the filter buttons or in the filter row), labelled clearly with its state and the count it hides; default stays hidden; URL `lg=1` unchanged so shared links keep working
- [x] Decide whether the active-filter chip stays (it can, as long as the toggle can undo its removal); keep the fewest controls that read clearly, matching the existing filter button style; keyboard and screen reader (aria-pressed or a switch role)
- [x] Count shown ("1,578 datasets") and paging update both ways; works on both networks
- [x] Unit test on the view/URL round trip; e2e or browser check of hide → show → hide; screenshot
- [x] Gate green (unit, typecheck, build, `pnpm deps:audit`)

## Acceptance criteria
- [x] No new dependencies
- [x] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (next free F<nn>; format in that file)
- [x] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>
- [x] Never run `playwright install`; never touch the running :3140 build or the live indexes in place

## Progress log
- 2026-12-06 coder2: claimed (7b981d4). Built the toggle, a load-generator count and tests. Checked on a local build with `.backup` copies of both networks. Gate green.

## Handoff

**Done: "Hide load generators" is now a checkbox that's always in the filter row**, checked by default. Unchecking it shows them (`lg=1`); checking it again hides them. URLs and shared links are unchanged.

### Design
- **One control.** A native checkbox in a bordered label, styled like the filter buttons beside it: accent border when on. It's the same kind of control as Insights' "Exclude load generators", so it works with the keyboard and screen readers as a checkbox (no ARIA needed). Its title explains what a load generator is.
- **The chip is gone.** The checkbox shows the state and undoes itself, so a chip would be a second control for one state. "Active filters:" now appears only when there are filters to list; the default view showed it alone and empty.
- **Count:** the label shows how many load-generator datasets match the other filters ("Hide load generators · 3" on Rabdi now). Nothing is appended when there are none, as on Tiramisu today. `CataloguePageData.loadGenerators` carries it from `cataloguePage`.
- **Instant state:** the checkbox flips at once and then follows the URL (the search box works the same way). Without that it waited for the server render: Playwright reported "did not change its state", and the lag was visible on Rabdi.
- Paging resets to page 1 and the dataset count updates both ways, because any view change replaces the URL without `page`.

### Files
- `components/catalogue/catalogue-view.tsx`: the checkbox, optimistic state, chip removed, empty "Active filters:" label hidden.
- `lib/catalogue.ts`: `loadGenerators` count.
- `lib/catalogue-filter.test.ts`: URL round trip (default hidden, `lg=1` shown, both directions) and the count under other filters.
- `e2e/catalogue.e2e.ts`: new "hide → show → hide" test: checkbox state, URL `lg=1` on and off, and the dataset count rising by exactly the label's count, then back. The first test now checks the checkbox instead of the chip text.

### Checks
- e2e in real Chrome, on fresh `.backup` copies of the live indexes:
  - Tiramisu, full suite: 70 passed, 2 skipped, 2 failed. The failures, `decode.e2e.ts:52` and `price-chart.e2e.ts:30`, already fail on main.
  - Rabdi, `catalogue.e2e.ts`: all pass. Rabdi has one busy wallet now, so the count really changes: 1,575 ↔ 1,578.
- Screenshots (Rabdi, 1280 px, 2x, dark): `missions/2026-12-06-map-labels/screenshots/T02-load-generators-hidden.png` and `T02-load-generators-shown.png`.
- At 1280 px on Rabdi the longer label wraps Sort onto a second line (flex-wrap; nothing overlaps).
- `docs/screenshots/catalogue.png` is not re-taken. A static copy shows "index not updating" in the header, so re-take it from :3140 after merge if you want the README to show the checkbox.
- No new dependencies; no Arkiv friction, so no feedback entry. :3140 and the live indexes untouched (`.backup` copies only).
- Gate: `pnpm -r typecheck` clean; `pnpm test` 91 files and 907 tests; `pnpm build` compiles; `pnpm deps:audit` reports no known vulnerabilities.
