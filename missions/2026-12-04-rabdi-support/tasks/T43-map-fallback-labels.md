# T43 — Universe map: weak guess, then truncated UUID/wallet, never raw hex (A40)

- **Persona:** coder2
- **Model tier:** fast
- **Depends on:** T40 (same map code)
- **Workspace:** branch feat/map-fallback-labels, worktree ~/dev/worktrees/arkiv-agent-map-fallback-labels (from main once T40 is merged; never push)

## Inputs
- Owner (A40): on the planet (universe) view, labels stay visible; show the inferred name, never a non-human-readable name. Fallback order: inferred name (>= DISPLAY_MIN 0.5) → weak guess (below 0.5, still marked ≈) → truncated UUID / wallet (e.g. `7a00…71b5`, like `middle()` in lib/format).
- Code: `namedNodes` in apps/arkiv-agent/lib/decode-names.ts (map labels), `projectName` in lib/project-name.ts (do NOT change other screens: the weak guess is map-only), `isReadableLabel` in packages/catalogue/src/infer-name.ts.
- Rabdi counts at filing: 771 projects; 30 UUID labels with no guess; 102 linked bare wallets; 37 wallets with a guess below 0.5.

## Milestones
- [ ] Map label rule in namedNodes: inferred → weak guess (≈, marked inferred) → truncated UUID/hex label or wallet; a readable real label is unchanged
- [ ] Tooltip / pane keep the full key; search on the map still finds the full UUID and wallet
- [ ] Unit tests for each branch of the rule; gate green; handoff with Rabdi before/after counts of unreadable map labels (target 0 untruncated)

## Acceptance criteria
- [ ] No raw UUID or full hex on any map label on Rabdi or Tiramisu
- [ ] pnpm test, typecheck, build green; e2e no worse than main
- [ ] No new dependencies
- [ ] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [ ] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log

## Handoff
