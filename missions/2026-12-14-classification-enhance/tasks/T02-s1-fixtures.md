# T02: S1a: sanitised classification fixtures and assembleDecode-level tests

- **Persona:** coder2
- **Model tier:** frontier
- **Depends on:** T01
- **Workspace:** branch test/classification-fixtures, worktree ~/dev/worktrees/arkiv-agent-classification-fixtures (created by the orchestrator from main); push this branch only

## Inputs
- ASSESSMENT.md §5 S1 (T-S1a), §3 reference cases, §7 limits; PLAN.md Amendments (owner decisions: betting is a NEW primary category).
- classification_enhance.md (Reference cases, Phase 6).

## Milestones
- [ ] Fixtures in packages/decode/test/fixtures/classification/: 5 reference cases, renamed Canton variant, truncated preview, single-kind sample, venue-booking negative, creator-with-unrelated-apps negative; each with datasets plus previews plus history as ASSESSMENT §4.1 inputs need; an expected-category manifest (Strike/Bynomo expected = the new betting category)
- [ ] assembleDecode-level tests pinning today's baseline (Canton Unclear etc.); replace the misleading vocabulary-only Canton case at decode.test.ts:50 (keep a note why)
- [ ] Tuning vs evaluation split recorded (ASSESSMENT §5 S3: tuning set = Canton, Fairtown, Kallr, negatives; evaluation includes Strike/Bynomo and receipts)

## Acceptance criteria
- [ ] No behaviour change; gate green (unit, typecheck, build)
- [ ] Fixtures carry no real project names, dataset IDs, wallets, keys or free text (synthetic, renamed)
- [ ] Indexes and data/ read-only; no new dependencies (never axe-core)
- [ ] No session IDs, emails or home paths; Arkiv friction logged if any

## Progress log

## Handoff
