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
- [x] Switcher with three networks; how Sorbet is labelled (summary data, seeded at genesis)
- [x] Each core page in summary mode: catalogue, dataset page, history, financials (no fees on seeded data), Ask, Decode universe view: what shows, what is honest about being a summary or sample
- [x] On-demand payload fetch from chain: loading, slow and failure states
- [x] Design note `design/11-sorbet-summary.md` with clear guidance for the coders (no code)

## Acceptance criteria
- [ ] Guidance only, no code; consistent with existing designs and theme tokens
- [ ] No session IDs, emails or home paths in files or commits; use <session>

## Progress log
- 2026-12-10T18:02:01Z Claimed (arkiv-agent_ux_designer_claude-code_opus-5.5-med) on design/sorbet-summary.
- 2026-12-10T18:04:23Z All 4 milestones done: design/11-sorbet-summary.md, candidate 8d88469. -> review.
- 2026-12-10T18:04:23Z Notify intent: T09 review, candidate 8d884697c58af654a4477df24e45adaa8efdbe68, recipient arkiv-agent_orchestrator_claude-code_opus-5.5-med (ak-orch.sh thread arkiv-agent), route ak-nudge.sh --kind review; one attempt, result below.
- 2026-12-10T18:04:50Z Nudge result: queued (watcher live), message 8F4BB04F-DB8F-4421-9157-4CA5AFC1AA0C. Not proof of receipt; board 4c8e41e is the handoff.

## Handoff
- **What changed:** new `design/11-sorbet-summary.md` (guidance only, no code) and a row in `design/README.md`. Candidate 8d884697c58af654a4477df24e45adaa8efdbe68 on branch `design/sorbet-summary` (worktree `~/dev/worktrees/arkiv-agent-sorbet-ux`).
- **Covers:** switcher with three networks (Sorbet labelled "summary", menu status, URL, footer); exact vs sampled figure rule and the "Seeded" tag; catalogue list, dataset page, Insights, Financials, Ask (incl. the gateway 504 state) and the Decode universe view (input-by-input table: what the summary must feed each `GraphNode`/`GraphLink` field); contract source on demand (where it loads, 8 states); summary missing/importing states; 15 acceptance checks for T03/T04.
- **How to verify:** read the note against 08 (switcher) and 03 (catalogue); every new state names Sorbet and shows no RPC URL; tokens are existing ones only (`info`, `warn`, neutral tag).
- **Deviations / dependencies (flagged):** (1) The data layer must tag each summary figure `exact` or `sampled` with sample size; the UI never guesses (T08/T06). (2) Dataset/project grouping of the seeded set and whether `ref` links are traced on the sample are left to T08; the note gives copy for both outcomes. (3) Data explorer `chain=sorbet` unverified (Coder checks).
- **Arkiv feedback:** nothing new; the 504 behaviour is already F22.
