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
- [ ] Persist, per network and wallet, the last displayable inferred name and when it was last seen (small table in the index DB or a sidecar written by the build; survives restarts; written only when it changes)
- [ ] When a wallet now has a real label and had an inferred name within 7 days, expose `previousInferred { name, until }` on the project and show the design/10 line in the catalogue detail and the Decode project pane
- [ ] Tests: inferred → labelled within 7 days shows the line; after 7 days it doesn't; a wallet that was never inferred shows nothing; restart keeps it
- [ ] Gate green; handoff (how to reproduce locally, e.g. a fixture or a test DB)

## Acceptance criteria
- [ ] The line never appears for a project that was always labelled; it is plain text (no tag), theme tokens only, light and dark
- [ ] Rebuilding an index from scratch does not invent "previously" lines
- [ ] pnpm test, typecheck, build green; e2e no worse than main
- [ ] No new dependencies (owner rule A15 and AGENTS.md)
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log

## Handoff
