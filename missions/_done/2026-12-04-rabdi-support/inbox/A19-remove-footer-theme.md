---
inbox_version: 1
from: Toby (in chat, filed by Orchestrator)
created: 2026-12-05T10:54:33Z
target: 2026-12-04-rabdi-support
kind: amend
status: done
alias: A19
updated: 2026-12-05T10:54:33Z
---

# amend · remove the footer theme switcher

## Instruction
"the theme switcher is duplicated. Remove it from the footer, the header is fine."

## Context
- 2026-12-05T10:54:33Z The footer "Theme" row (components/shell/theme-footer.tsx) came from design/09 "Footer" (T12). Below 400 px the header theme button is hidden (design/09), so after this change phones set the theme through the command palette (Search button / ⌘K: "Switch to dark/light theme", "Match system theme").

## Orchestrator response
- 2026-12-05T10:54:33Z Accepted. New row T17 (Coder, fast): remove the footer theme row at every width; header theme button unchanged; update e2e checks 7 and 8 and the design/09 Footer and "Below 400 px" notes to match. Changes: BOARD.md (T17 row), tasks/T17-remove-footer-theme.md, PLAN.md ## Amendments, MISSION_LOG.md, nudge to Coder.
