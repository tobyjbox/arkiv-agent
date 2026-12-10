# BRIEF — 2026-12-10-history-progress-bar

## Owner's words (verbatim, chat, 2026-12-10)
> [screenshot of the header indicator "History loading · 6%"] I want this to have a progress bar too
> while its not 100%, then hide the progress bar

## Clarifying Q&A (orchestrator, 2026-12-10T11:34:32Z)
- Q: Where should the bar go? A: Thin bar under the label, inside the sync indicator (fits the 375 px short form too).
- Q: Who builds it? A: Coder + QA (Coder builds on its own branch; QA checks dark/light, 375 px, reduced motion; orchestrator merges).
- Read of "while its not 100%, then hide": the bar shows while history is loading (under 100%) and is gone once history is complete.
