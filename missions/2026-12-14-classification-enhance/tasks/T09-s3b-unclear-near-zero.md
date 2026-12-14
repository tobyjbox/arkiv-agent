# T09: S3b: drive Unclear to near zero

- **Persona:** coder2
- **Model tier:** frontier
- **Depends on:** T05 (merged 6b26790)
- **Workspace:** branch feat/classification-coverage, worktree ~/dev/worktrees/arkiv-agent-classification-coverage (created by the orchestrator from main); push this branch only

## Objective (owner, verbatim)
> ok just to be clear the objective here is to REDUCE the number of projects classified as Unclear to near zero. Please ensure that objective is achieved.

Operating definition (PLAN Amendments): per network Unclear ≤ 5% of projects (Rabdi ≤ 31/617, Tiramisu ≤ 8/164); Unclear only when a project has no readable evidence at all. Thin evidence → a classification with strength **weak**, not Unclear.

## Milestones
- [ ] Analyse the remaining Unclear on Rabdi (394) and Tiramisu (106) from snapshot copies: bucket them (no matching word; one word; generic-only; conflicting rules; only binary/hex payloads; no payload; test/load/demo data; undecoded). Write bench/unclear-analysis.md with counts and sanitised examples per bucket and the plan per bucket
- [ ] Widen evidence and decision: e.g. a fallback that takes the best-scoring archetype on any non-generic evidence as **weak** (with runner-up as alternative); much broader stage-2 vocabulary per archetype; dataset/namespace name tokens; content types; structural shape signals (coordinates, timestamps+metrics, key-value config, file/CID refs); creator-level context (same creator + namespace); if the evidence supports it, a new honest primary archetype for test/benchmark/demo data rather than forcing a domain (raise it with the orchestrator before adding: owner approves new primaries). Keep name/ID/wallet overrides forbidden
- [ ] Accuracy guard: the S3 evaluation set re-judged blind of the new outputs (record method), plus a fresh sample of 40 former-Unclear projects judged before seeing results; wrong ≤ 10% on each; report weak/moderate/strong split
- [ ] Harness: before/after per network (vs baseline and vs S3), transition tables; runtime within budget (S2+S3+S3b added ≤1.5 s on Rabdi every run)

- [ ] 2026-12-14T14:57:13Z OWNER DECISION ("Extend evidence first"): option (c). Extend S2 evidence (e.g. wider categorical value sample, payload content beyond keys within the T06 allow-list, schema descriptions/content types), then re-tune on the tuning data only; draw a NEW blind sample (≥40 former-Unclear, judged from evidence before outputs are seen, committed first). Both bars must hold: Unclear ≤5% per network AND wrong ≤10% on the new blind sample and the S3 set. Re-check privacy (T06 rules) for any new evidence source; keep the runtime budget

- [ ] 2026-12-14T15:14:51Z OWNER DECISION ("Another round"): round 2. Draw and judge a THIRD blind sample (≥45 former-Unclear, new seed, excluding fresh40/blind45/eval sets) and commit it before any round-2 code; write the judging guide first (incl. how opaque-binary-only projects are judged) and commit it with the sample. Tune only on non-blind data (fresh40 and blind45 may now be used for tuning). Focus: the opaque->files rule (require corroboration, e.g. file signatures, media content types, file/blob/chunk/CID-shaped names, or related files projects) and the misread patterns from blind45. Both bars must hold on the third sample: Unclear ≤5% per network AND wrong ≤10%; S3 set still ≤10%; runtime and privacy rules kept

## Acceptance criteria
- [ ] Unclear ≤ 5% on Rabdi and Tiramisu (Sorbet reported); any project left Unclear listed by bucket with why it has no readable evidence
- [ ] Reference cases and negatives from S1/S3 still pass; deterministic under row order; T06 privacy rules kept (terms only, allow-list)
- [ ] Gate green (unit, typecheck, build); indexes read-only; running services untouched; no RPC; no new deps (never axe-core); no session IDs, emails, home paths; Arkiv friction logged if any
- [ ] Coordinate with T07 (coder, S4 UI): keep the Purpose contract from S3 (add fields only if needed and tell the orchestrator)

## Progress log

## Handoff
