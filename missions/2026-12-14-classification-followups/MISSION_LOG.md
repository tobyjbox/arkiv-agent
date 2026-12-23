# MISSION_LOG — 2026-12-14-classification-followups

- 2026-12-14T17:23:09Z START from A58 (owner "Yes, follow up"). Scaffolded BRIEF, PLAN, BOARD, T01-T03.
- 2026-12-14T17:23:09Z PREFLIGHT: grant=standing; notify=nudge to arkiv-agent_orchestrator_claude-code_opus-5.5-med; wakeup=event; recovery=Reconcile-all. Classifier go-live needs a fresh blind check and owner OK.
- 2026-12-14T17:23:09Z RELEASE T01 -> coder2; T03 -> coder
- 2026-12-14T17:29:54Z HANDOFF T03@6384986 accepted; integrated c594f3b (test-only); project-picker on live: sorbet 4 pass/3 skip, rabdi 7/7. T03 surfaced full-suite failures (rabdi 5, sorbet 25) outside scope -> T04 coder (triage).
- 2026-12-14T17:36:11Z HANDOFF T01@64ba166 accepted pending T02 + owner OK: Unclear Rabdi 84/617 (13.6%), Tiramisu 26/163, Sorbet registry; t15 wrong 12->2 (tuning set), others equal or better except fresh40 +1. T02 released (fresh blind session needed).
- 2026-12-14T17:41:07Z HANDOFF T04@42356bc accepted; integrated d5f8d42 (test-only; no app bugs, all network/data-shape assumptions). Full e2e on live: rabdi 78 pass/1 skip; sorbet run 1: 57/21/1 fail (flaky, unnamed), run 2: 58 pass/21 skip/0 fail. Follow-ups noted: pnpm fees --network sorbet (4 skipped tests); Ask has no examples on networks without labelled datasets (product question).
- 2026-12-23T14:25:57Z HANDOFF T02@b7c10fb (QA4) detected, adjudicated: accepted. Judgements 09c4a95 before outputs, unchanged after. 53/60 right or acceptable (Rabdi 38/40, Tiramisu 15/20), 7 wrong; live classifier 50/60 on the same sample; none worse. Caveat: judge had seen part of the first-stage word lists. T01 branch re-run: 1159/1159, merges cleanly. 5 of 7 misses: attestation words pull to identity (not started). Asked owner for go-live OK.
- 2026-12-23T15:18:36Z OWNER OK (chat, verbatim): "Yes, go live"
- 2026-12-23T15:18:36Z INTEGRATED T01 41dea71, T02 f311cf0; gate typecheck OK, unit 1159/1159, build OK
- 2026-12-23T15:18:36Z GO-LIVE: app + indexers restarted. First indexer start failed on the lock: the wait covered only pnpm wrapper pids, and the old rabdi/tiramisu indexers (grandchildren) outlived them. TERMed those two, started again, clean. Rabdi/Tiramisu indexing paused under a minute, no data written meanwhile. Next restart: wait for the pids in data/*.indexer.lock.
- 2026-12-23T15:18:36Z LIVE: Rabdi 86/618 Unclear (13.9%), Tiramisu 26/159 (16.4%; same 26, fewer projects), Sorbet 0/1 (registry)
- 2026-12-23T15:18:36Z e2e full suite on live: tiramisu 79/79; sorbet 58 pass/21 skip; rabdi 77 pass/1 skip/1 fail (map-labels, intermittent). -> T05 coder
