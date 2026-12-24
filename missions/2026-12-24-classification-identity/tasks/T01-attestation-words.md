# T01: attestation words must not outvote subject words

- **Persona:** coder2
- **Model tier:** frontier
- **Depends on:** —
- **Workspace:** branch feat/classification-identity, worktree ~/dev/worktrees/arkiv-agent-classification-identity (from main); push this branch only. Never pnpm install in the worktree; set up per-package node_modules as in your T11 note

## Inputs
- missions/_done/2026-12-14-classification-followups/bench/t02-results.md (+ .json, t02-judgements.json), missions/_done/2026-12-14-classification-followups/bench/followups.md, missions/_done/2026-12-14-classification-enhance/SCORING.md and judging-guide.md

## Finding
Five of QA4's seven misses are read as identity from claim, witness, attestation, verifier, grant, revoked, withdrawn, trust or ens, while the records are package reports, channel statements, ration and wage reports, security cases and gig-work incidents. One was decided by the first-stage vote (attestation, verifier, witness), so a stage-2 fix alone is not enough.

## Milestones
- [ ] List every project whose identity result rests only on such words (count per network, by stage) in bench/identity.md, before changing rules
- [ ] Fix by rule, not by project: such words support identity only next to real identity evidence (e.g. DID, credential, profile, KYC, passport, account ownership); otherwise the subject words decide, or a weak result, or Unclear when nothing else is readable
- [ ] Re-bench all three networks: Unclear, every existing set, reference cases, runtime, and the full list of answers that change to or from identity (hashed handles). Update SCORING.md; bump the versions

## Acceptance criteria
- [ ] Unclear count not above live on the same snapshot; no existing set worse; genuine identity projects kept; Sorbet stays registry
- [ ] Deterministic; privacy rules (T06/T13) and runtime budget kept; gate green (unit, typecheck, build); indexes read-only; running services untouched; no new deps; no session IDs, emails or home paths

## Progress log

## Handoff
