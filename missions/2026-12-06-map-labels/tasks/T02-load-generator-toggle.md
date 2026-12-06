# T02 — Catalogue: Hide load generators as a real toggle (A48)

- **Persona:** coder2
- **Model tier:** fast
- **Depends on:** —
- **Workspace:** branch feat/load-generator-toggle, worktree ~/dev/worktrees/arkiv-agent-load-generator-toggle (from main when claimed; never push)

## Inputs
- Owner (A48): once the "Hide load generators" filter chip is removed there is no way to turn it back on; make it a toggle.
- `apps/arkiv-agent/components/catalogue/catalogue-view.tsx:86` (chip shown only while hidden), `lib/catalogue-filter.ts` (`showLoadGen`, URL `lg=1`, default hidden).

## Milestones
- [ ] A visible control that switches load generators hidden/shown in both directions, always present (e.g. a toggle beside the filter buttons or in the filter row), labelled clearly with its state and the count it hides; default stays hidden; URL `lg=1` unchanged so shared links keep working
- [ ] Decide whether the active-filter chip stays (it can, as long as the toggle can undo its removal); keep the fewest controls that read clearly, matching the existing filter button style; keyboard and screen reader (aria-pressed or a switch role)
- [ ] Count shown ("1,578 datasets") and paging update both ways; works on both networks
- [ ] Unit test on the view/URL round trip; e2e or browser check of hide → show → hide; screenshot
- [ ] Gate green (unit, typecheck, build, `pnpm deps:audit`)

## Acceptance criteria
- [ ] No new dependencies
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (next free F<nn>; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>
- [ ] Never run `playwright install`; never touch the running :3140 build or the live indexes in place

## Progress log

## Handoff
