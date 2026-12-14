# T13: S5b final security review

- **Persona:** security
- **Model tier:** alt-frontier
- **Depends on:** T09 (live 007e571)
- **Workspace:** branch sec/classification-final, worktree ~/dev/worktrees/arkiv-agent-sec-classification-final (from main); push this branch only

## Inputs
- T06 handoff (S6-M1, S6-L1 and "S3/S4 must keep"); classification_enhance.md Phase 4.
- Code on main: packages/decode/src/{terms,payload-keys,evidence,evidence-load,context,context-rules,decode}.ts, apps/arkiv-agent/lib/purpose-view.ts, components/decode/purpose-section.tsx.

## Milestones
- [ ] Review evidence v3 (payload string values, plain-text previews, media signatures), the stored evidenceDetails and summaries, the API (/api/decode?project=) and the panel: can any address, hash, number, email, name, free text or secret reach storage, API, UI or logs? Cache/network isolation; resource bounds; untrusted input
- [ ] Verify S6-M1/S6-L1 fixes hold live (read-only API calls on :3101 are fine). Findings with severity and repro

## Acceptance criteria
- [ ] data/ read-only; running services untouched; no new deps; no session IDs, emails, home paths, wallet addresses or secrets in files or commits

## Progress log

## Handoff
