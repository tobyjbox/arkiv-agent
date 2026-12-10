**Mission progress:** 12 tasks · 8 merged · 1 in-progress (T06) · 3 draft (T11, T04, T07) · updated 2026-12-10T18:25:54Z
**Monitoring:** notify=nudge; mode=event · declared 2026-12-10T17:52:53Z

| ID | Task | Persona | Model tier | Status | Progress | Claimed-by (identity) | Depends | Updated |
|---|---|---|---|---|---|---|---|---|
| T01 | Network layer: sorbet entry + capability flags | coder2 | fast | merged 8b7b831 | 4/4 | arkiv-agent_coder2_claude-code_opus-5.5-med | — | 2026-12-10T18:08:33Z |
| T02 | Indexer: Sorbet events on the logs path | coder2 | fast | merged 0a8fa72 | 4/4 | arkiv-agent_coder2_claude-code_opus-5.5-med | T01 | 2026-12-10T18:19:42Z |
| T03 | App: Sorbet third network (switcher, Ask, copy) | coder2 | fast | merged f4a1d89 | 4/4 | arkiv-agent_coder2_claude-code_opus-5.5-med | T01 | 2026-12-10T18:16:08Z |
| T04 | QA: acceptance checklist + three-network regression | qa | fast | draft | 0/3 | — | T02, T06, T11 | 2026-12-10T18:06:26Z |
| T07 | Security: endpoint, on-demand payloads, gzip limits | security | alt-frontier | draft | 0/4 | — | T02, T06 | 2026-12-10T18:06:26Z |
| T05 | Seed profiler trial: one partition, parallel rate | coder | frontier | merged 4455309 | 3/3 | arkiv-agent_coder_claude-code_opus-5.5-med | T01 | 2026-12-10T18:18:11Z |
| T06 | Seed profiler + Sorbet views (D + E, live pages) | coder | frontier | in-progress | 0/4 | arkiv-agent_coder_claude-code_opus-5.5-med | T05, T03 | 2026-12-10T18:18:24Z |
| T08 | Spike: Sorbet seeded data without ~31 GB locally (A50) | coder | frontier | merged 3e576dd | 4/4 | arkiv-agent_coder_claude-code_opus-5.5-med | — | 2026-12-10T18:06:26Z |
| T09 | UX: browsing Sorbet in summary form | ux_designer | fast | merged e819ccc | 4/4 | arkiv-agent_ux_designer_claude-code_opus-5.5-med | — | 2026-12-10T18:05:10Z |
| T10 | Product: Sorbet browsable acceptance checklist | product_collab | fast | merged 78fa84f | 3/3 | arkiv-agent_Product-Collab_claude-code_fable-5.2-med | — | 2026-12-10T18:04:28Z |
| T11 | Decode universe view from the profile | coder2 | fast | draft | 0/4 | — | T06 | 2026-12-10T18:06:26Z |
| T12 | App: seeded/summary UI states (split from T06) | coder2 | fast | merged 32a5caf | 4/4 | arkiv-agent_coder2_claude-code_opus-5.5-med | T05 | 2026-12-10T18:25:54Z |

**Notes:** 2026-12-10T17:57:03Z T08 (A51, owner): "can we store a compressed or summarised local copy". Measure those two first: (a) compressed full copy, e.g. compact encoding / compressed DB pages or columns; (b) summarised copy, e.g. per-dataset aggregates and samples instead of rows. Give size, import time and what still works for each.
**Notes:** 2026-12-10T17:57:22Z T08 (A51 follow-up, owner): "so not the full copy of all of the smart contract code, but something smaller". Assume no payloads (gzip contract source) stored locally; fetch on demand from the node if a page needs one. Size the attribute rows and the summaries on that basis.
**Notes:** 2026-12-10T18:00:12Z T08 (A52, owner go-ahead): design target = summary-level local copy for the seeded set + payloads from the chain on the fly. Must keep ALL core features working, especially the Decode universe view (packages/decode, components/decode/graph-3d.tsx): say exactly what it needs per entity and how the summary feeds it. Budget: a few GB for Sorbet (target <= 5 GB). If your design meets it, end the handoff with the implementation task list; Toby has pre-approved building and deploying it locally.
**Notes:** 2026-12-10T18:00:37Z T08 (A53, owner): approval is now unconditional. Outcome = Sorbet browsable as a third network locally, summary form or slower OK; keep core features incl. Decode universe view; <= 5 GB is the design target, not a gate. Finish the spike fast with the implementation task list; build follows straight after.
**Notes:** 2026-12-10T18:05:10Z T08 F08-01: design/11-sorbet-summary.md (merged e819ccc) has an input-by-input table of what the Decode universe view needs per GraphNode/GraphLink; use it. It also asks the data layer to tag each summary figure exact or sampled (with sample size).
**Notes:** 2026-12-10T18:08:33Z coder: take T05 first (critical path T05 -> T06 -> T11 -> T04), then T02. coder2: T03 now; T11 after T06. Gate on main after T01: typecheck, 935 tests, build green. pnpm lives in data/run/bin (add it to PATH).
**Notes:** 2026-12-10T18:16:08Z T02 reassigned coder -> coder2 (coder stays on T05 -> T06). T03's deferred items (Insights genesis marker, Financials no-fees note, strip built/importing states, exact/sampled tags, real counts) belong to T06.
**Notes:** 2026-12-10T18:18:11Z T06: continue on feat/seed-profiler (worktree arkiv-agent-seed-profiler-trial, now at main). Run the full profile with parallel readers (no payloads), output to a scratch dir, not data/; the orchestrator moves it into the live stack at deploy. Owner accepts slower: a 2-3 h run is fine.
**Notes:** 2026-12-10T18:19:42Z T06 scope trimmed: the T03-deferred UI states move to T12 (coder2). T06 keeps profiler, profile loading, catalogue source, facets, live record/dataset pages. T12 reads the profile via one typed accessor; coordinate its name here.
**Notes:** 2026-12-10T18:25:54Z T06: T12 merged (32a5caf). Wire the profile into `apps/arkiv-agent/lib/seed-summary.ts` (replace the stub body only; contract in T12's handoff), use `components/ui/seeded.tsx` (FigureValue, NotOnSeeded, SeededTag) on your pages, and add your import command to `stripCopy`. Live stack: Sorbet events indexer already runs (60 live, at head).
