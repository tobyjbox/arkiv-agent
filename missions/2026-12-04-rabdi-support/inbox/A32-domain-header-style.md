---
inbox_version: 1
from: Toby (in chat, pasted UX feedback, filed by Orchestrator)
created: 2026-12-05T19:06:00Z
target: 2026-12-04-rabdi-support
kind: amend
status: done
alias: A32
updated: 2026-12-05T19:06:00Z
---

# amend · Decode picker: domain headers read as list items

## Instruction (owner's pasted UX feedback, verbatim points)
Problem: each domain header ("AI AGENTS AND COMPUTE 32") has the same coloured dot, left edge and spacing as the project rows under it, so it reads as one more list item, not a heading. Where: apps/arkiv-agent/components/decode/project-panel.tsx, the domain h3 (~l.74).
1. Remove the dot from the domain header; keep the dots on project rows.
2. Outdent the header: header text starts at the dots' left edge; rows keep the dot, so names sit indented under the heading.
3. Separate the groups: 24 px space and a 1 px border.subtle rule above every domain header except the first; 8 px between header and first row; row spacing unchanged.
4. Keep the header quiet: label style in text.tertiary (today text.secondary); count right-aligned in tabular figures.
5. Align "Show all N" with the project names, not the dots.

## Orchestrator response
- 2026-12-05T19:06:00Z Accepted. New row T36 (Coder2, fast). T34 (also project-panel.tsx) now also depends on T36. Changes: BOARD.md, tasks/T36-domain-header-style.md, tasks/T34 depends line, PLAN.md ## Amendments, MISSION_LOG.md, nudge to Coder2.
