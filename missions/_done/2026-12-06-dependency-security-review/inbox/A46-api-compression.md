---
inbox_version: 1
from: Toby (in chat, filed by Orchestrator)
created: 2026-12-06T21:33:46Z
target: 2026-12-06-dependency-security-review
kind: amend
status: done
alias: A46
updated: 2026-12-06T21:33:46Z
---

# amend · Bring back compressed API responses

## Instruction
"well yes, we should have api compression shouldnt we ???" then "why was it removed".

## Context
- 2026-12-06T21:33:46Z T03 (c0cf155) made `lib/json.ts` send plain JSON because Next 15.5.29 strips `Content-Encoding` from route-handler responses, so our self-gzipped bodies arrived undecodable. Its comment assumes `next start` compresses API output; it doesn't. Measured on :3140: `/catalogue` page gzip 69 KB, `/api/catalogue` plain 1.7 MB (with Accept-Encoding: gzip, br). QA (T05) flagged Rabdi `/api/catalogue` 2.06 MB vs 203 KB gzipped before.

## Orchestrator response
- 2026-12-06T21:33:46Z Accepted. New row T16 (Coder2, frontier). Changes: BOARD.md, tasks/T16-api-compression.md, PLAN.md ## Amendments, MISSION_LOG.md.
