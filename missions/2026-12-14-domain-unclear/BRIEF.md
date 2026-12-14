# BRIEF — 2026-12-14-domain-unclear

## Owner's words (verbatim, chat, 2026-12-14)
> in this view the categiry "Unclear" is not shown. It should be.

Screenshot: Decode, "Pick a project", By domain mode. Groups shown: Files and storage, Finance, AI agents and compute, Marketplace, Registry and records, Game or virtual world, Messaging and social, Identity and consent, Devices and telemetry. No Unclear.

## Context (orchestrator, 2026-12-14T13:36:27Z)
- Inbox item A56. Cause: `apps/arkiv-agent/components/decode/project-panel.tsx` Overview filters `archetype !== "unclear"` (line ~68) and `lib/project-groups.ts` groupByDomain skips "unclear" (line ~28).
