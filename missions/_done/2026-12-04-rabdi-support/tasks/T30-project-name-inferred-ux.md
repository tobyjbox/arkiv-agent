# T30 — UX spec: showing "Project Name Inferred" (A23)

- **Persona:** ux_designer
- **Model tier:** fast
- **Depends on:** — (base: main, current tip; runs alongside T29)
- **Workspace:** branch spec/name-inferred-ux, worktree ~/dev/worktrees/arkiv-agent-name-inferred-ux (from main; never push). Output: design/10-project-name-inferred.md

## Inputs
- Owner (A23): infer a name for unnamed projects and use it throughout the app as "Project Name Inferred"
- Today unnamed projects show a shortened wallet (0x532c…b047) in: Catalogue, Insights (retention, project lists), Financials, Ask results, Decode picker / By domain / map labels / project pane, search (map-search, command palette)
- Existing design docs in design/ (e.g. 08 network switcher, 09 light theme) for format and tokens

## Milestones
- [x] Inventory every place a project name or wallet stands in for one (file + screen), with screenshots described
- [x] Spec the inferred-name treatment: visual marker (e.g. italic + "inferred" chip or ≈ prefix), tooltip/pane copy showing the evidence and the wallet, how search matches it, sorting, what happens when a real label appears later, accessibility wording
- [x] Numbered checks a QA run can tick (light and dark, 375 px, screen reader)
- [x] Handoff

## Acceptance criteria
- [x] An inferred name can never be mistaken for a real label anywhere
- [x] Theme tokens only; contrast via the existing token tests (no axe-core, A15)
- [x] No code changes
- [x] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [x] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log
- 2026-12-05T15:44:14Z claimed (6671c47), in-progress (b0f96d7). Inventory from source (23 places, files named; screens described in words, no screenshots taken). Spec design/10-project-name-inferred.md + README row: candidate 56322d8. M1 to M4 done. No new Arkiv finding (missing project identifiers already F13). Local branch only (never push).
- 2026-12-05T15:44:14Z notify intent: key 2026-12-04-rabdi-support:T30@56322d8618f1097697b83837fa55b764e336d09d:review; recipient arkiv-agent_orchestrator_claude-code_opus-5.5-med (verified via ak-orch.sh get); route ak-nudge.sh (board notify=nudge); attempt 1.
- 2026-12-05T15:44:21Z notify result: route returned no-watcher (recorded, watcher none), message AB15E7EF-48F4-4DBF-BDEA-0461E7F179F3, board bb275b3 on local spec/name-inferred-ux. Delivery uncertain; no resend; board pickup pending.

## Handoff
- **Candidate:** 56322d8 on spec/name-inferred-ux (local, not pushed). Files: design/10-project-name-inferred.md, design/README.md.
- **Marker:** `≈` prefix (always, every medium, never truncated away) + neutral `inferred` tag where there is room; plain-text form `≈ Lookout (inferred)` for titles, canvas, palette, Ask context. No italic (fonts are upright only; canvas labels), no colour of its own, not `ai` unless T29 uses a model. Screen readers: "Lookout, inferred name".
- **Evidence:** tooltip on the tag (signal, up to 3 example values, confidence, wallet); inline in the Decode pane and catalogue detail with copy-wallet.
- **Inventory:** 23 places with file and today vs inferred treatment; 3 unchanged on purpose (record owner, Ask result keys, record dialog wallet fields, which gets a project line).
- **Behaviour:** identity and links always by wallet; search ranks a real label above an inferred match; A–Z sorts by name ignoring `≈`, wallets last; collisions never merged in the UI, wallet suffix; a real label replaces the inferred name in place, with a 7-day "Previously shown as" line; below T29's threshold show the wallet.
- **Checks:** 18 numbered QA checks (dark and light, both networks, 375 px, VoiceOver, A15 token tests).
- **Needs from T29:** per project `inferredName`, `inferredFrom` (signal + up to 3 examples), `confidence`, threshold decision; field names follow T29.
- **Next owner:** Orchestrator review, alongside T29; build rows after owner approval.
