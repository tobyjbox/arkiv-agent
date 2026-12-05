# T02 — Network switcher UX spec

- **Persona:** ux_designer
- **Model tier:** fast
- **Depends on:** T01 + owner gate
- **Workspace:** spec as `design/NN-network-switcher.md` on branch feat/rabdi-ux (worktree created at release; never push)

## Inputs
- Owner gate (A06): full parity, option 1 in docs/rabdi-spike.md; follow its SDK strategy, feature matrix and effort notes
- BRIEF.md (switcher in the UI, Rabdi default), T01 `docs/rabdi-spike.md` feature matrix, existing `design/` specs and header in `apps/arkiv-agent/app/layout.tsx`

## Milestones
- [x] Picker: placement, labels (Rabdi / Tiramisu, which is default, "testnet"), 375 px, keyboard, how the choice persists and shows in the URL
- [x] Per-network states: explorer and data-explorer links, a feature not available on one network, network still indexing, network unreachable or rate limited
- [x] Spec written with acceptance checks the coder and QA can verify

## Acceptance criteria
- [x] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07, added after claim; Orchestrator at merge: no new Arkiv finding in this spec)
- [x] Spec covers every page in the app; no code
- [x] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log
- 2026-12-04T17:01:28Z claimed (cda937b), in-progress (1ba9200). Spec written: design/08-network-switcher.md + README row, candidate 5d9797c. M1 to M3 done; row -> review (e2fad37, committed before this log entry by mistake). Local branch only (task says never push).
- 2026-12-04T17:01:38Z notify intent: key 2026-12-04-rabdi-support:T02@5d9797c664297fa3dce1854c0c862478655b1d11:review; recipient arkiv-agent_orchestrator_claude-code_opus-5.5-med (verified via ak-orch.sh get); route ak-nudge.sh (board notify=nudge); attempt 1.
- 2026-12-04T17:01:44Z notify result: queued (watcher live), message 2CA01CAA-391B-422B-A7CC-4EE8FCE13BD3, board e6fe73b on local feat/rabdi-ux. Delivery not confirmed; no resend.
## Handoff
- **Candidate:** 5d9797c on feat/rabdi-ux (local, not pushed). Files: design/08-network-switcher.md, design/README.md.
- **What it covers:** every page (/, /catalogue, /catalogue/[id], /insights, /financials, /ask, /decode), the shell, footer, command palette, decode record dialog and the index-not-built screen. Section 1 picker (top bar chip after the wordmark, menu with per-network status, keyboard, 375 px); URL = `?network=tiramisu`, Rabdi has no parameter; cookie only for `/`; unknown value notice; switch behaviour per page; no mixing during a switch. Section 2 per-network link table, copy inventory of every hard-coded "Tiramisu", "Not on this network" pattern (cohorts), Ask refusal for NOT and non-indexed attributes (A06), backfill states (new sync state "History loading · N%", history banner, "Not indexed yet" band), index-not-built keeps the top bar, rate limited vs unreachable. Section 3: 22 acceptance checks for Coder and QA.
- **Decisions for the Orchestrator to confirm:** (1) query parameter, not a path prefix: fewer route changes for T05, but every internal link must carry it (check 4). (2) `IndexNotBuilt` no longer replaces the whole app, so the picker stays reachable. (3) Ask on switch keeps the question but does not re-run (rate-limited endpoint).
- **Open points:** data explorer support for `chain=rabdi` is unverified (Coder checks, link omitted if unsupported); backfill walk order (T04) changes the banner wording; whether Tiramisu's "about 4 minutes" first-index estimate is still true; footer wording still the owner's call.
- **Next owner:** Orchestrator review; then T05 (coder) builds against it, T06 (QA) verifies the checks.

