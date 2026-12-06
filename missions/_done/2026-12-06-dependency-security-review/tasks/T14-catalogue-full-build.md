# T14 — Catalogue full build: index live records by project base; incremental on by default (A45)

- **Persona:** coder2
- **Model tier:** frontier
- **Depends on:** T08 (merged 5b1e00e)
- **Workspace:** branch perf/catalogue-full-build, worktree ~/dev/worktrees/arkiv-agent-catalogue-full-build (from main when claimed; never push)

## Inputs
- Owner (A45): implement T08's follow-ups. T08 handoff: `readBack` filters every live record per shape-named dataset, about 4.9 s of the 5.5 s `buildDatasets` on Rabdi; the first build per process (cold start) is still about 10–12 s.
- Owner turned the incremental refresh on ("Merge, turn it on").

## Milestones
- [x] Index live records by project base once per build; `readBack` reads only its base's records. Output identical to today's full build (reuse T08's equivalence harness on `.backup` copies of both networks)
- [x] Incremental refresh on by default: `CATALOGUE_INCREMENTAL=0` turns it off; update the comment in load.ts and any docs that name the flag
- [x] Timings before and after: full build (cold and warm) and refresh, Rabdi and Tiramisu
- [x] Gate green (unit, typecheck, build, `pnpm deps:audit`)

## Acceptance criteria
- [x] No new dependencies
- [x] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (next free F<nn>; format in that file)
- [x] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>
- [x] Never run `playwright install`; never touch the running :3140 build or the live indexes in place (copy the SQLite DB with `sqlite3 .backup` for experiments)

## Progress log
- 2026-12-06 coder2: claimed (f20ad1d) in the worktree the Orchestrator had made from 7c00d82. Built the live base index and made the refresh on by default. Timed and compared against a detached worktree of main (7c00d82), now removed, on `.backup` copies of both networks. Gate green.

## Handoff

**Done.** On Rabdi a full build now takes 4.2–7.2 s instead of 10.2–13.1 s, with byte-identical output on both networks. The incremental refresh is on unless `CATALOGUE_INCREMENTAL=0`.

### Changes
- `packages/catalogue/src/build.ts`: new `liveBases(live)`, built once per `buildDatasets`:
  - live records grouped by lower-cased owner (creator bases) and, built on first use per label attribute, by its string value (label bases);
  - prefix labels merge the matching value groups back into index order;
  - results cached per base.
- `readBack` gets its base's records instead of every live record. It still applies `inBase` itself, and its signature is unchanged.
- `packages/catalogue/src/load.ts`: `isIncremental` is now `CATALOGUE_INCREMENTAL !== "0"`, with the comment updated. The db helper comment is updated too. No docs or `.env.example` name the flag.
- `packages/catalogue/test/incremental.test.ts`: runs with the flag unset (the default), plus a new test that `=0` gives full builds only.

### Equivalence
Main (7c00d82) and this branch each built the catalogue from the same `.backup` copies. Builds were serialised (Maps and Sets expanded, `syncedAt` dropped) and compared with `cmp`:
- before and after an hour of churn (300 creates, 20 expiries, head +1,800);
- byte-identical on Rabdi and Tiramisu.

In both trees the refresh after the churn equals a fresh full build. The 10 equivalence tests and the existing `readBack` unit tests pass.

### Timings (ms, copied DBs, same machine, back to back)
| | Rabdi main | Rabdi T14 | Tiramisu main | Tiramisu T14 |
|---|---|---|---|---|
| Full build, cold (first in process) | 10,241 | 4,212 | 1,241 | 1,110 |
| Full build, warm (two runs) | 12,229 / 13,070 | 5,743 / 7,209 | 1,271 / 1,195 | 1,193 / 1,096 |
| Full build after the hour | 10,830 | 5,911 | 1,222 | 1,200 |
| Refresh, no change | 1,309 | 1,535 | 163 | 159 |
| Refresh, after the hour | 1,422 | 1,922 | 223 | 190 |

- Warm builds run slower than cold here because the harness keeps several catalogues alive at once (GC pressure). The server keeps one.
- The refresh barely changes: it already reused most read-backs. The difference between the two trees is run-to-run noise (T08 measured 1.3–2.4 s).
- What remains in a Rabdi full build is mostly reading and grouping attributes (about 2.7–3.6 s in T08's profile).

### Checks
- No new dependencies; lockfile untouched.
- No Arkiv friction found, so no feedback entry.
- No :3140 or live index touched. Temporary scripts, copies and the baseline worktree are deleted.
- Gate: `pnpm -r typecheck` clean; `pnpm test` 89 files and 890 tests; `pnpm build` compiles; `pnpm deps:audit` reports no known vulnerabilities.
