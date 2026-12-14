# T13: S5b final security review

- **Persona:** security
- **Model tier:** alt-frontier
- **Depends on:** T09 (live 007e571)
- **Workspace:** branch sec/classification-final, worktree ~/dev/worktrees/arkiv-agent-sec-classification-final (from main); push this branch only

## Inputs
- T06 handoff (S6-M1, S6-L1 and "S3/S4 must keep"); classification_enhance.md Phase 4.
- Code on main: packages/decode/src/{terms,payload-keys,evidence,evidence-load,context,context-rules,decode}.ts, apps/arkiv-agent/lib/purpose-view.ts, components/decode/purpose-section.tsx.

## Milestones
- [x] Review evidence v3 (payload string values, plain-text previews, media signatures), the stored evidenceDetails and summaries, the API (/api/decode?project=) and the panel: can any address, hash, number, email, name, free text or secret reach storage, API, UI or logs? Cache/network isolation; resource bounds; untrusted input
- [x] Verify S6-M1/S6-L1 fixes hold live (read-only API calls on :3101 are fine). Findings with severity and repro

## Acceptance criteria
- [x] data/ read-only; running services untouched; no new deps; no session IDs, emails, home paths, wallet addresses or secrets in files or commits

## Progress log
- 2026-12-14T16:07:34Z reviewed main at 47dce29 (evidence v3, payload-keys, terms, context, purpose-view, purpose-section) and the live API on :3101 read-only (`/api/decode` and `?project=` for 150 projects on Rabdi and Tiramisu, plus Sorbet). Gate: vitest 115 files / 1140 passed; new repro adds 1 expected fail. Read-only on data/; no deps.

## Handoff
**Result: no confirmed vulnerability. S6-M1 and S6-L1 hold, in code and live. One low residual (names as payload keys) and two info notes.**

**Live check (read-only):** 251 purposes over 300 projects on Rabdi and Tiramisu (150 each), plus Sorbet. Every evidence term served is `[a-z]{2,24}` (178 distinct on Rabdi, 159 on Tiramisu), with none hex-shaped (`x?[a-f]{6,}`) and no email, address or number. Summaries are fixed strings (7 distinct on Rabdi, 4 on Tiramisu). `project=` with quotes/`<script>` or `__proto__` gives a plain JSON 404.

| ID | Severity | Confidence | Where | Finding | Repro | Minimal fix |
|---|---|---|---|---|---|---|
| S13-L1 | Low (privacy) | High | `evidence.ts` `previewTerms`, payload-key terms | Payload values, plain-text previews and content types now pass only `CONTEXT_VOCABULARY` words, but payload *keys* (and column headers) still pass any `[a-z]` word. A record keyed by people (`{"aliceSmith": …}`) gives `alice`, `smith` as evidence, stored in evidenceDetails and shown under "In its record contents". Not seen in the live sample; data is public on chain. | `packages/decode/test/evidence-security-final.test.ts` (`it.fails`) | Apply `known()` to payload-key and payload-column terms too (as for values), or require a key to recur across 2+ records/datasets before its words count. |
| S13-I1 | Info | High | `/api/decode?project=` evidenceDetails | Each detail carries `dataset` (an internal id; history ids are a truncated SHA-256 of creator + schema). The panel never shows it (`purpose-view` maps terms only). Ids are derived from public data, so no exposure; keep them out of the UI. | — | None needed; keep as is. |
| S13-I2 | Info | Medium | `terms.ts` `isIdentifierLike` | A letters-only random token (no digits, not hex) still passes as fragments. Not seen live; vocabulary filtering of keys (S13-L1 fix) would cover it. | — | Covered by the S13-L1 fix. |

**Holds (verified)**
- S6-M1: `isIdentifierLike` drops 0x/hex-8+/`@`/16+ mixed tokens whole before splitting; columns must be header-shaped (`SAFE_VALUE`, 32 chars); T06 repros now pass as normal tests.
- S6-L1: `payloadKeys` refuses input over 4,096 chars and keeps depth as a counter; deep-nesting repro passes.
- Values: people, identifier (`ID_FIELD`) and free-text fields give no values; payload string values only via `isValueField` + `SAFE_VALUE` + vocabulary.
- UI: `PurposeSection` renders terms as React text in `<code>`; no `dangerouslySetInnerHTML`; summaries are constants; no percentages leak values.
- Isolation and bounds: history cache per network and versioned; 32 previews per project, 6,000 per network, 400 terms per project, 24 payload-value words per dataset.
