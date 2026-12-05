# T37 — "Previously shown as" when a real label replaces an inferred name (A33)

- **Persona:** coder
- **Model tier:** fast
- **Depends on:** T34, T35 (same catalogue detail and Decode pane code)
- **Workspace:** branch feat/previously-shown-as, worktree ~/dev/worktrees/arkiv-agent-previously-shown-as (from main once dependencies are merged; never push)

## Inputs
- design/10-project-name-inferred.md "When a real label appears later" and QA check 14: for 7 days the project pane and catalogue detail say once, in the evidence area, "Now labelled 'lookout' by the project. Previously shown as ≈ Lookout (inferred)."
- T33 handoff (`tasks/T33-name-inferred-catalogue.md`, Handoff section, deviation 3): needs a stored previous inferred name per wallet
- T32 contract: `Attribution.inferred` (packages/catalogue), `lib/project-name.ts` in the app

## Milestones
- [x] Persist, per network and wallet, the last displayable inferred name and when it was last seen (small table in the index DB or a sidecar written by the build; survives restarts; written only when it changes)
- [x] When a wallet now has a real label and had an inferred name within 7 days, expose `previousInferred { name, until }` on the project and show the design/10 line in the catalogue detail and the Decode project pane
- [x] Tests: inferred → labelled within 7 days shows the line; after 7 days it doesn't; a wallet that was never inferred shows nothing; restart keeps it
- [x] Gate green; handoff (how to reproduce locally, e.g. a fixture or a test DB)

## Acceptance criteria
- [ ] The line never appears for a project that was always labelled; it is plain text (no tag), theme tokens only, light and dark
- [ ] Rebuilding an index from scratch does not invent "previously" lines
- [ ] pnpm test, typecheck, build green; e2e no worse than main
- [ ] No new dependencies (owner rule A15 and AGENTS.md)
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log
- 2026-12-05T19:33Z claimed (coder_claude-code_opus-5.5-med). Ledger in the index Aggregate table, written by the indexer's aggregates step; `previousInferred` on labelled projects (catalogue and Decode); line in catalogue detail and Decode pane.
- 2026-12-05T19:38Z review 3/3: candidate c8a8f3c, board ebc2954.
- **Notify:** intent: one review nudge to arkiv-agent_orchestrator_claude-code_opus-5.5-med via ak-nudge.sh (board ebc2954). Result: queued (watcher live), message 5FFC8B75; not a delivery receipt.

## Handoff

**What changed** (branch feat/previously-shown-as, worktree ~/dev/worktrees/arkiv-agent-previously-shown-as)
- `packages/catalogue/src/previous-names.ts` (new): the ledger `wallet -> { name, label?, labelledAt? }`, stored per network in that index's `Aggregate` table under `previous-names`. `nextLedger` (pure) records each wallet's displayed inferred name (at or above `DISPLAY_MIN`), marks `label` + `labelledAt` once when the wallet next appears writing under a real label, drops wallets whose records expired, and drops labelled entries after 7 days; it returns null when nothing changed, so nothing is written. `previousForLabel` / `withPreviousNames` set `project.previousInferred { name, until }` on labelled datasets.
- `packages/catalogue/src/track-names.ts` (new): `trackInferredNames(db)`, run by the indexer's aggregates step (every 30 s with --watch, and `pnpm aggregates`). `isCaughtUp` guard: only on a complete history and within 150 blocks of the head, so a rebuild from scratch (empty ledger, walking history) never invents a transition.
- `types.ts`: `Attribution.previousInferred`, `PreviousInferred`. `load.ts`: each build reads the ledger (one row) and applies it. Decode: `DecodeProject.previousInferred` (assemble.ts) for the pane.
- `packages/indexer`: calls the tracker first in `storeAggregates`; new workspace link `@arkiv-agent/catalogue` in its package.json (internal package, no third-party dependency; pnpm-lock updated for the link only).
- UI: `PreviouslyShownAs` in `components/ui/project-name.tsx`: plain caption, `text-text-tertiary`, no tag, `≈` aria-hidden, hidden once `until` passes. Shown under the attribution line on the catalogue detail and under the stats line in the Decode project pane, labelled projects only.
- Tests: `packages/catalogue/test/previous-names.test.ts` (7): record + no-op write; below threshold never recorded; label within 7 days shows; after 7 days hidden and dropped; always labelled or expired shows nothing; restart keeps it (round trip through `writeAggregates`/`readLedger`); `isCaughtUp`.

**Gate**: unit 828, typecheck, build green; e2e 55 passed, 2 skipped, the same 3 environment failures as main (financials calculator, price chart x2).

**How to reproduce locally** (no real label change needed): on a copy of an index, insert a ledger entry for an existing label, then refresh aggregates and open its dataset and Decode pane:
`sqlite3 data/arkiv-agent-rabdi.db "INSERT INTO Aggregate (key,value,indexedBlock,computedAtMs) VALUES ('previous-names','{\"0x…fix01\":{\"name\":\"Crossfare Demo\",\"label\":\"crossfare\",\"labelledAt\":<now ms>}}',0,<now ms>) ON CONFLICT(key) DO UPDATE SET value=excluded.value"`, then `pnpm aggregates --network rabdi`. Checked this way on Rabdi: `/catalogue/<crossfare-quote id>` and Decode → crossfare both read "Now labelled 'crossfare' by the project. Previously shown as ≈ Crossfare Demo (inferred)." (light theme; tokens only).

**Deviations, flagged**
1. The ledger starts empty on every existing index: the first line can appear only for a label that replaces a name after this ships (no backfill from history, by design: it would need guessing).
2. "Within 7 days" counts from the first aggregates run that sees the label (up to ~30 s after the sync), not from the block the label was written in.
3. Dark theme not checked in the browser for this line; it uses `text-text-tertiary` only, the same token the evidence caption uses.
