# T01: L2: validate seeded discriminator name

- **Persona:** coder2
- **Model tier:** fast
- **Depends on:** —
- **Workspace:** branch fix/seeded-name-validate, worktree ~/dev/worktrees/arkiv-agent-seeded-name-validate (created by the orchestrator from main); push this branch only

## Inputs
- PLAN: `missions/2026-12-11-sorbet-followups/PLAN.md` (T01 line). Source finding: `missions/_done/2026-12-10-sorbet-support/tasks/T07-sorbet-security.md` ## Handoff.

## Milestones
- [x] Name validated against the attribute-name grammar, value handled safely, live list skipped on mismatch (with on-screen note)
- [x] Tests (valid, crafted name, crafted value)

## Acceptance criteria
- [x] Gate green (unit, typecheck, build); Rabdi, Tiramisu and Sorbet behaviour unchanged except the fix
- [x] No new dependencies (never axe-core)
- [x] Arkiv friction in `arkiv/arkiv-feedback.md` (next free F<nn>) if any
- [x] No session IDs, emails or home paths in files or commits; use <session>
- [x] Don't touch the running indexers, the app on :3101 or `data/`
- [x] Never run `playwright install`

## Progress log
- 2026-12-11 claimed (4837c45).
- 2026-12-11T10:31:57Z implementation 5fd4a31; gate green; real Sorbet datasets checked on a scratch server. Handoff below.

## Handoff

**Status: review.** Branch `fix/seeded-name-validate`, implementation 5fd4a31.

### What changed
- `packages/core/src/query.ts`: `isQueryName(name)` is the SDK's `isValidAttributeName` (`^[A-Za-z][A-Za-z0-9._-]*$`, at most 32 bytes, `$` reserved). `strLiteral(value)` is the SDK's `str` check (no control characters, at most 128 UTF-8 bytes), rendered as `str('…')` with quotes doubled like the SDK's renderer, or null when the value isn't valid. Core already depends on the SDK, so nothing new is added.
- `apps/arkiv-agent/lib/seeded.ts`: `seededQueryFor` returns `{ query }` or `{ skip: "no discriminator" | "unsafe name" | "unsafe value" }`, and `seededQuery` stays as the string-or-null wrapper. `withSeededRecords` skips the node call on an unsafe name or value and marks the result `seededSkipped`. Both the dataset page and `/api/datasets/[id]` go through it.
- `app/catalogue/[id]/page.tsx`: when the read is skipped, the records section shows a warn-tinted note instead of the "read live from the node" caption: "ArkivAgent didn't read this dataset's records from the node: its grouping attribute has a name or value it can't put safely into a query."
- The value is now escaped rather than stripped: a quote is doubled, so a value with a quote matches its records instead of a changed string.

### Checks
- Unit 1002/1002. New tests:
  - Valid names (`kind`, `arkiv.schema`, `project_id`).
  - Crafted names are refused: `kind = str('code') OR $owner`, `kind) OR (1`, `$createdAt`, leading digit, empty, space, 33 characters, non-ASCII.
  - A crafted value `x') OR kind = str('y` stays inside one literal.
  - Values with a control character, DEL or over 128 bytes are refused.
  - The skip makes no node call.
- Typecheck clean in all packages and the app; `next build` exit 0.
- Real data (a scratch Sorbet index with a copy of the live seed profile, my own server on :3198, since stopped): sourcefile, verified_contract and code each still list 20 seeded records, and the page shows the normal "read live from the node" caption.
- Rabdi and Tiramisu are unchanged: this path runs only for seeded datasets.
- Arkiv feedback F28: the SDK exports the name and `str` rules, but the docs don't state them and the renderer isn't exported.

### Not done
- No browser screenshot of the skip note: no real dataset has an unsafe discriminator. The skip is covered by unit tests, and the note is a plain conditional in the page.

