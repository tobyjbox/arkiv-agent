# T36 — Decode picker: domain headers read as headings (A32)

- **Persona:** coder2
- **Model tier:** fast
- **Depends on:** — (base: main, current tip; do after T31 if T31 is in progress)
- **Workspace:** branch fix/domain-header-style, worktree ~/dev/worktrees/arkiv-agent-domain-header-style (from main; never push)

## Inputs
- Owner (A32, `inbox/A32-domain-header-style.md`): five numbered changes to the By domain view's domain headers
- Code: apps/arkiv-agent/components/decode/project-panel.tsx, domain `<h3>` (~l.74), `PickRow`, "Show all N" button

## Milestones
- [x] Changes 1-5 exactly as the owner listed (no dot on headers; header text at the dots' left edge; 24 px + 1 px border.subtle rule above every header but the first, 8 px to the first row, row spacing unchanged; label style in text.tertiary with tabular right-aligned count; "Show all N" aligned with project names)
- [x] Gate green; handoff with measured offsets (header text x = row dot x; "Show all" x = row name x; gaps 24/8 px) in light and dark

## Acceptance criteria
- [x] Theme tokens only; light and dark; 375 px; existing picker e2e still green
- [x] pnpm test, typecheck, build green; e2e no worse than main
- [x] No new dependencies (owner rule A15 and AGENTS.md)
- [x] Any Arkiv friction, gap or suggestion found is appended to `arkiv/arkiv-feedback.md` (A07; format in that file)
- [x] do not write session IDs (local_*), emails or home paths into task files or commits; use <session>

## Progress log
- 2026-12-05 coder2: claimed (1303b58); changes 1-5 in c3bb713; measured in the browser, light and dark; gate green.

## Handoff
**Branch:** fix/domain-header-style (not pushed). **Implementation:** c3bb713. Only `components/decode/project-panel.tsx` (By domain view) and `e2e/project-picker.e2e.ts` changed.

**Changes 1-5 (A32)**
1. The domain header's dot is removed; project rows keep theirs.
2. The header keeps the rows' 8 px inset with no dot, so its text starts at the rows' dot edge. Names sit 16 px further in.
3. Every group but the first has a 1 px `border-border-subtle` rule. **Interpretation:** "24 px space and a 1 px rule" is 24 px in all, split around the rule: 12 px, rule, 12 px (`mt-3 border-t pt-3`). That's 25 px from the end of one group to the next header. If the owner meant 24 px of space plus the rule on top, change `mt-3` to `mt-6`. Header to first row: 8 px (`mt-2`). Row spacing unchanged (4 px).
4. Header is `label` in `text-text-tertiary` (was text-secondary). The count is right-aligned (`text-right tabular-nums`) and lines up with the rows' "N live" column.
5. "Show all N" / "Show fewer" has `pl-6`, so its text starts at the project names.

**Measured** (browser, Rabdi, 1440×900, picker in By domain; identical in light and dark)

| | Dark | Light |
|---|---|---|
| Header text x / row dot x | 977.5 / 977.5 | 977.5 / 977.5 |
| "Show all" text x / row name x | 993.5 / 993.5 | 993.5 / 993.5 |
| Header bottom → first row | 8 px | 8 px |
| Previous group end → next header | 25 px (12 + 1 + 12) | 25 px |
| Rule | 1 px #1f2737 (border.subtle) | 1 px #e9e6de (border.subtle) |
| Header colour | #8590a6 (text.tertiary) | #5f6672 (text.tertiary) |
| Gap between rows | 4 px (unchanged) | 4 px |

**Checks**
- New e2e "By domain headings read as headings, not rows (A32, dark/light)" asserts the measurements above: no header dot, header x = dot x, Show all x = name x, 8 px, first group without a rule and the second with 1 px, 25 px, count aligned and tabular, header colour = the text.tertiary token.
- The existing picker e2e and its 375 px test (44 px targets, no overflow) pass.
- vitest 794/794, typecheck and build green, e2e 58/58. A first full run, slowed by machine load, failed `decode.e2e.ts:52` and `network.e2e.ts:41`. Neither touches the picker, both passed 2 of 2 on re-run, and the second full run was clean.
- Theme tokens only. No new dependencies. No Arkiv friction.
