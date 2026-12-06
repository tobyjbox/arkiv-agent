# T14 — Catalogue full build: index live records by project base; incremental on by default (A45)

- **Persona:** coder2
- **Model tier:** frontier
- **Depends on:** T08 (merged 5b1e00e)
- **Workspace:** branch perf/catalogue-full-build, worktree ~/dev/worktrees/arkiv-agent-catalogue-full-build (from main when claimed; never push)

## Inputs
- Owner (A45): implement T08's follow-ups. T08 handoff: `readBack` filters every live record per shape-named dataset, about 4.9 s of the 5.5 s `buildDatasets` on Rabdi; the first build per process (cold start) is still about 10–12 s.
- Owner turned the incremental refresh on ("Merge, turn it on").

## Milestones
- [ ] Index live records by project base once per build; `readBack` reads only its base's records. Output identical to today's full build (reuse T08's equivalence harness on `.backup` copies of both networks)
- [ ] Incremental refresh on by default: `CATALOGUE_INCREMENTAL=0` turns it off; update the comment in load.ts and any docs that name the flag
- [ ] Timings before and after: full build (cold and warm) and refresh, Rabdi and Tiramisu
- [ ] Gate green (unit, typecheck, build, `pnpm deps:audit`)

## Acceptance criteria
- [ ] No new dependencies
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (next free F<nn>; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>
- [ ] Never run `playwright install`; never touch the running :3140 build or the live indexes in place (copy the SQLite DB with `sqlite3 .backup` for experiments)

## Progress log

## Handoff
