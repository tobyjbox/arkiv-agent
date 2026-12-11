# T15: Dataset page record payload on demand (QA T04 D5)

- **Persona:** coder (coder2)
- **Model tier:** fast
- **Depends on:** T13 (merged)
- **Workspace:** branch feat/sorbet-record-payload, worktree ~/dev/worktrees/arkiv-agent-sorbet-record-payload (created by the orchestrator from main); push this branch only

## Inputs
- `docs/sorbet-acceptance.md` D5 (Must): "Open the recent records list and one record: rows appear. A record's payload loads from the node on demand, with a loading state, and a clear message plus Retry if the node times out."
- QA T04 re-test: the dataset page's records list shows attribute rows but has no per-record payload view; payload on demand works only from Decode (U5).
- Reuse what T13 built: `components/decode/seeded-payload.tsx`, `/api/records/[key]?part=payload`, `lib/payload-copy.ts`. You own those files; the dataset page records list is the only new surface.

## Milestones
- [ ] Opening a record from the dataset page's recent records list (Sorbet seeded datasets) shows its attributes and loads the payload on demand with the same states as U5 (loading, still reading, timeout with Retry, cancelled, binary, too large)
- [ ] Rabdi/Tiramisu dataset pages unchanged unless the same view is a strict improvement there; say which
- [ ] Tests; checked in a browser on a scratch stack

## Acceptance criteria
- [ ] Gate green (unit, typecheck, build); Rabdi and Tiramisu unchanged
- [ ] No new dependencies (never axe-core)
- [ ] Arkiv friction in `arkiv/arkiv-feedback.md` (next free F<nn>)
- [ ] No session IDs, emails or home paths in files or commits; use <session>
- [ ] Don't touch the running indexers, the app on :3101 or `data/` (read the live Sorbet profile read-only via ARKIV_SEED_DIR if you need real data)
- [ ] Never run `playwright install`

## Progress log

## Handoff
