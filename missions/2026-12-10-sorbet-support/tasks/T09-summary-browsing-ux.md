# T09 — UX: browsing Sorbet in summary form (switcher, catalogue, Decode universe view)

- **Persona:** ux_designer
- **Model tier:** fast
- **Depends on:** —
- **Workspace:** branch design/sorbet-summary, worktree ~/dev/worktrees/arkiv-agent-sorbet-ux (created by the orchestrator from main); push this branch only

## Inputs
- Owner outcome (A53): "I expect to see sorbet as a third environment I can browse. Albeit slower, or in summary form."
- `docs/sorbet-spike.md`: 15.7M genesis-seeded Sourcify records (one owner, never expire, no events/fees) + a small load-generator event stream. Local copy will be summary-level (T08, in progress); payloads (contract source) read from the chain on demand.
- Existing designs: `design/08-network-switcher.md`, `design/README.md`; app `apps/arkiv-agent` (catalogue, history, financials, Ask, Decode universe view `components/decode/graph-3d.tsx`).

## Milestones
- [ ] Switcher with three networks; how Sorbet is labelled (summary data, seeded at genesis)
- [ ] Each core page in summary mode: catalogue, dataset page, history, financials (no fees on seeded data), Ask, Decode universe view: what shows, what is honest about being a summary or sample
- [ ] On-demand payload fetch from chain: loading, slow and failure states
- [ ] Design note `design/11-sorbet-summary.md` with clear guidance for the coders (no code)

## Acceptance criteria
- [ ] Guidance only, no code; consistent with existing designs and theme tokens
- [ ] No session IDs, emails or home paths in files or commits; use <session>

## Progress log

## Handoff
