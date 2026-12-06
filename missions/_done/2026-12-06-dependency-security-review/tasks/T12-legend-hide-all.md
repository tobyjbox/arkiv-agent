# T12 — Decode map colour key: Hide all / Show all toggle (A44)

- **Persona:** coder
- **Model tier:** fast
- **Depends on:** T01 (Coder's queue). T07 (Coder2) also edits decode-view.tsx: if T07 merges first, branch from that main
- **Workspace:** branch feat/legend-hide-all, worktree ~/dev/worktrees/arkiv-agent-legend-hide-all (from main when claimed; never push)

## Inputs
- Owner (A44): "add a hide all toggle to here", meaning the colour key at the bottom of the Decode map (components/decode/decode-view.tsx, the `ul` "Show or hide by colour", `off` set, `toggle`, existing "Show all" link shown only when something is off).

## Milestones
- [x] One toggle at the start or end of the key: "Hide all" when any colour is shown, "Show all" when all are hidden (it replaces today's conditional "Show all"; when some but not all are hidden, offer "Show all" as today plus "Hide all"; keep it to the fewest controls that read clearly). Works for both Colour by purpose and Colour by privacy flags
- [x] Hide all covers every project colour; the "Mostly broken links" line switch keeps its own state (say so in the button title)
- [x] With everything hidden, clicking one colour shows only that colour (the reason for the feature); the map, search and selection behave as when colours are hidden one by one
- [x] Keyboard and screen reader: a real button with aria-pressed or a clear label; same caption style as the key
- [x] The full Guide's "colour key" entry mentions Hide all
- [x] Unit or e2e check; gate green

## Acceptance criteria
- [ ] No new dependencies
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (next free F<nn>; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>
- [ ] Never run `playwright install`

## Progress log
- 2026-12-06T12:47Z claimed (coder_claude-code_opus-5.5-med); branch fast-forwarded to main after T07 merged (a04917a).
- 2026-12-06T12:58Z implementation 7b9fca2; gate green.
- 2026-12-06T12:50Z review 3/3: candidate 7b9fca2, board 23d282a.
- **Notify:** intent: one review nudge to arkiv-agent_orchestrator_claude-code_opus-5.5-med via ak-nudge.sh (board 23d282a). Result: queued live 8300BF39, watcher , message ; pickup via the board.

## Handoff

**What changed** (branch feat/legend-hide-all, commit 7b9fca2)
- `apps/arkiv-agent/lib/colour-key.ts` (new) with `keyState`, `hideColours` and `showColours`. They act on the project colours of the current Colour by mode only; the `broken` switch keeps its state. Tests: `lib/colour-key.test.ts` (4).
- `components/decode/decode-view.tsx`: the key's old conditional "Show all" is replaced by:
  - **Hide all**, shown while any colour is shown;
  - **Show all**, shown while any colour is hidden.
  With some hidden, both appear. Both are real buttons in the key's caption style, with titles that say Mostly broken links keeps its own setting. After Hide all, clicking one colour shows only that colour: the existing toggle, so the map, search and selection behave as before.
- `components/decode/map-guide.tsx`: the colour key entry mentions Hide all and Show all, and that neither changes the Mostly broken links switch.
- `e2e/colour-key.e2e.ts` (new, one test per Colour by mode):
  - Hide all hides every colour (0 projects) and leaves the broken-links switch off;
  - one click shows only that colour;
  - both controls appear;
  - Show all restores every colour, broken-links still off.

**Gate:** unit 881, typecheck and build green. E2e full run: 68 passed, 2 failed (decode first-run, price chart). Both also fail on main (the T03 baseline run).

**Deviation, flagged:** Show all used to also switch Mostly broken links back on. It now leaves that switch alone, matching Hide all, so both controls act on colours only.
