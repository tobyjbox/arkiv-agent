# T07 — Security: Sorbet endpoint, on-demand payloads, gzip limits

- **Persona:** security-whitehat
- **Model tier:** alt-frontier
- **Depends on:** T02 (pass 1 now on main); T06 (pass 2: payload fetch, gzip, profile loading)
- **Workspace:** branch sec/sorbet, worktree ~/dev/worktrees/arkiv-agent-sorbet-security (created by the orchestrator from main when released); push this branch only

## Inputs
- Owner outcome (A53): Sorbet browsable as a third network locally; summary form or slower is fine; all core features incl. the Decode universe view; <= 5 GB local.
- Design: `docs/sorbet-spike.md`, `docs/sorbet-size-spike.md` (D + E, task table), `design/11-sorbet-summary.md` (UX, exact vs sampled tags, states), `docs/sorbet-acceptance.md` (checklist).

## Milestones
- [x] Endpoint allowlist and env handling for Sorbet (no arbitrary URLs, key redaction)
- [x] On-demand payload fetch: gzip decompression limits, size caps, content-type handling, XSS on rendered source
- [x] Profile file loading: integrity and path handling
- [x] Findings with severity in the handoff

## Acceptance criteria
- [x] Gate green (unit, typecheck, build); Rabdi and Tiramisu behaviour unchanged
- [x] No new dependencies (never axe-core); propose any you need instead
- [x] Arkiv friction in `arkiv/arkiv-feedback.md` (next free F<nn>)
- [x] No session IDs, emails or home paths in files or commits; use <session>
- [x] Don't touch the running indexers, the app on :3101 or `data/`; scratch DATABASE_URL only
- [x] Never run `playwright install`

## Progress log
- 2026-12-10T19:36:52Z pass 1 (T01 network/allowlist, T02 indexer, T11 records route, T12, Ask errors). No confirmed vulnerabilities.
  - OK: network ids are an allowlist (`parseNetwork`); RPC URL only from registry or server env, never from a request; Sorbet key goes in X-API-KEY, never the URL; `redactKeys` covers all three networks' keys; records route reads owner + attributes only (no payloads), keys filtered to `0x` + 64 hex before the query, generic 502 text, 15 s abort; per-network DB paths fixed in code.
  - L1 (low, high confidence, fixed on sec/sorbet): `/api/decode/records/[id]` looked up `examples[id]` on a plain object, so `constructor` / `__proto__` reached Object.prototype and threw (500). Latent today (`loadSeededInput` returns null until T06). Fix: `Object.hasOwn` guard.
  - I1 (info, pre-existing): `packages/ask/src/run.ts:117` returns the first line of a raw error without `redactKeys`. viem's first line holds no URL, and keys never reach viem, so no exploit path; wrap it in `redactKeys` for defence in depth. Secrets embedded in an `ARKIV_*_RPC_URL` override (userinfo or query token) are not redacted anywhere: document that overrides must not carry credentials.
  - Gate not run yet: no pnpm on this machine's PATH and no node_modules in the worktree; installing is a dependency action, so waiting on Toby.
  - Pass 2 waits on T06 (payload fetch, gzip limits, profile loading).

- 2026-12-10T23:42:15Z pass 2 (T06 at 73e958f: lib/seeded.ts payload fetch + gunzip, /api/seed/contracts, /api/records/[key] seeded path, seed profile + facet loading). No confirmed vulnerabilities. Gate green on sec/sorbet: typecheck, vitest 104 files / 983 tests, next build. Arkiv F26 logged.

## Handoff
**Result: no confirmed vulnerabilities; nothing blocks merge.** Branch sec/sorbet: one code change (L1 guard) plus this file and F26.

| ID | Severity | Confidence | Where | Finding | Fix |
|---|---|---|---|---|---|
| L1 | Low | High | `app/api/decode/records/[id]/route.ts` | `examples[id]` on a plain object: `constructor` / `__proto__` hit Object.prototype and threw (500). Live now that T06 loads the profile. | Fixed here: `Object.hasOwn` guard. |
| L2 | Low | Medium | `lib/seeded.ts` `seededQuery` | Discriminator name is put into the node query unvalidated, and the value only has quotes stripped. Both come from chain data via the profile, so a crafted attribute name could change which records a seeded dataset page lists. Read-only; no key, write or server impact. | Validate the name against the attribute-name grammar (unknown, F26) and skip the live list when it doesn't match. Non-blocking. |
| I1 | Info | High | `packages/ask/src/run.ts:117` (pre-existing) | First line of a raw error returned without `redactKeys`. No exploit path (keys never reach viem). | Wrap in `redactKeys`; document that `ARKIV_*_RPC_URL` overrides must not embed credentials. |

Checked and fine: gunzip capped at 2 MB in / 8 MB out (`maxOutputLength`), invalid UTF-8 shown as size only, preview 4,000 chars; payloads rendered as React text (no `dangerouslySetInnerHTML` anywhere in the app); record route checks the key format before any node call; contracts route uses bound SQL parameters, filters capped at 200 chars, offset clamped to 1,000, facet DB opened `query_only`; profile and facet paths are fixed filenames under the allowlisted network id; network ids, endpoints and keys as in pass 1.
