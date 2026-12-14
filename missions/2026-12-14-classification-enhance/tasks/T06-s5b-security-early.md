# T06: S5b (early): security review of the S2 evidence layer

- **Persona:** security
- **Model tier:** alt-frontier
- **Depends on:** T04 (merged f5674e9)
- **Workspace:** branch sec/classification-evidence, worktree ~/dev/worktrees/arkiv-agent-sec-classification (created by the orchestrator from main); push this branch only

## Inputs
- ASSESSMENT.md §4.5, §4.9; classification_enhance.md Phase 4 (privacy, untrusted input).
- Code on main: packages/decode/src/{terms,payload-keys,evidence,evidence-load}.ts, packages/db/src/schema-history.ts, packages/decode/test/fixtures/classification/.

## Milestones
- [x] Review: untrusted preview handling (scanner bounds, no eval/parse of payload as code, pathological inputs: deep nesting, huge key counts, unicode tricks, instruction-like text), term allow-list (can any address, hash, number, email, free text or PII reach a term, evidenceDetails, log or fixture?), categorical-value exclusions, history summary (values never read), network isolation of caches, resource bounds (CPU/memory per run)
- [x] Findings with severity and a concrete repro each (add failing tests on your branch where useful); note what S3/S4 must keep (e.g. evidenceDetails display)

## Acceptance criteria
- [x] Read-only on data/ and indexes; running services untouched; no new deps
- [x] No session IDs, emails, home paths, wallet addresses or secrets in files or commits

## Progress log
- 2026-12-14T14:11:45Z reviewed f5674e9 (terms, payload-keys, evidence, evidence-load, schema-history). Repros in packages/decode/test/evidence-security.test.ts (`it.fails` = current gap). Gate: typecheck, vitest 113 files / 1090 passed + 5 expected fail. Read-only on data/; no deps.

## Handoff
**Result: no exploitable vulnerability (no code execution, no key or cross-network leak). One allow-list gap to fix before S3/S4 store or show evidence, one bound to harden.**

| ID | Severity | Confidence | Where | Finding | Repro | Minimal fix |
|---|---|---|---|---|---|---|
| S6-M1 | Medium (privacy) | High | `terms.ts` `pieces`/`isSafe`, used by every source | The allow-list checks *fragments* after splitting on digits and punctuation, so identifiers pass in pieces: `0xdeadbeefcafe1234abcd` gives `xdeadbeefcafe`, `abcd`; a CID gives 14 fragments; `alice.smith@acme.com` gives alice, smith, acme. Payload keys and `columns` items are never filtered by `NO_VALUE_FIELDS`, so a column header like `John Smith` or an email becomes evidence. This breaks the §4.9 claim "no addresses, hashes or PII". Data is public on chain, so this is exposure via ArkivAgent's own evidence/explanations, not a breach. | `terms("0xdeadbeefcafe1234abcd")`; `previewTerms("d", ['{"columns":["alice.smith@acme.com"]}'])`; tests S6-M1 | Reject the *whole* source string before splitting when it looks like an identifier or contact: `/0x[0-9a-f]{4,}/i`, a hex run of 8+ (digits included), `@`, any token of 16+ chars mixing letters and digits (CIDs, bech32, base58). For payload columns, also apply `SAFE_VALUE` and `maxValueChars`, and drop items with whitespace (free text / names). |
| S6-L1 | Low | High | `payload-keys.ts` `objectDepth()` | Depth is recomputed by filtering the whole stack on every key, so cost is O(n x depth). 25 k chars of `{` then keys took ~300 ms. Today input is the indexer's 256-byte `payloadPreview`, so not reachable; it becomes a CPU DoS if anyone feeds a full payload or a longer preview. | test S6-L1 (`it.fails`) | Track object depth as a counter on push/pop, and refuse input over e.g. 4 KB at the top of `payloadKeys`. |

**Checked and fine**
- No eval, JSON.parse or regex on payload as code; scanner is a single forward pass, stops on a mismatched closer, keeps no values except column items; depth 3, 64 keys, 32 columns, 32 previews per project, 6,000 per network, 400 terms per project.
- Unicode: `pieces` lowercases then splits on anything not `[a-z]`, so fullwidth, homoglyph and combining tricks yield nothing or plain ASCII fragments; instruction-like text can only yield single `[a-z]{2,24}` words.
- Categorical values: `SAFE_VALUE` (letter first, no `@`/space), 32 chars, recurrence threshold, personal/free-text fields and privacy-flagged fields excluded. Residual: a value like `user:alice` passes; covered by the M1 fix if applied to values too.
- History: `schemaHistory` reads names plus the `arkiv.schema` tag only (bound parameter), values never; creator addresses stay in memory and are hashed into `historyDatasetId`, never terms.
- Cache isolation: `historyCaches` keyed by `activeNetwork()`, version-checked, clock-skew guarded; previews and catalogue read from the active network's own DB.

**S3/S4 must keep**
- Show `evidenceDetails` as plain text (React escaping), terms only; never the preview, the key/column source string, a creator address or a schema value beyond its terms.
- Keep evidence per network (no cross-network cache key), and re-run M1's tests as normal tests once fixed.
