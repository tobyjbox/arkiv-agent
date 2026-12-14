# T06: S5b (early): security review of the S2 evidence layer

- **Persona:** security
- **Model tier:** alt-frontier
- **Depends on:** T04 (merged f5674e9)
- **Workspace:** branch sec/classification-evidence, worktree ~/dev/worktrees/arkiv-agent-sec-classification (created by the orchestrator from main); push this branch only

## Inputs
- ASSESSMENT.md §4.5, §4.9; classification_enhance.md Phase 4 (privacy, untrusted input).
- Code on main: packages/decode/src/{terms,payload-keys,evidence,evidence-load}.ts, packages/db/src/schema-history.ts, packages/decode/test/fixtures/classification/.

## Milestones
- [ ] Review: untrusted preview handling (scanner bounds, no eval/parse of payload as code, pathological inputs: deep nesting, huge key counts, unicode tricks, instruction-like text), term allow-list (can any address, hash, number, email, free text or PII reach a term, evidenceDetails, log or fixture?), categorical-value exclusions, history summary (values never read), network isolation of caches, resource bounds (CPU/memory per run)
- [ ] Findings with severity and a concrete repro each (add failing tests on your branch where useful); note what S3/S4 must keep (e.g. evidenceDetails display)

## Acceptance criteria
- [ ] Read-only on data/ and indexes; running services untouched; no new deps
- [ ] No session IDs, emails, home paths, wallet addresses or secrets in files or commits

## Progress log

## Handoff
