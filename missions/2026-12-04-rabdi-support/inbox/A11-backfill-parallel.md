---
status: accepted
alias: A11
kind: amendment
target: 2026-12-04-rabdi-support
from: owner (in chat, filed by Orchestrator)
created: 2026-12-04T17:18:12Z
---

## Request
Owner's answer to "For the Rabdi backfill in T04, keyed only or keyed plus public in parallel?": "both in parallel".

## Decision
Accepted. T04 backfills over both endpoints at once: keyed at 400 calls/s and public at 150 calls/s, 20-call batches, honouring Retry-After on each and backing off per endpoint (docs/rabdi-rate-spike.md, about 55 min). Owner was told about the Terms of Use §3.5/§14.2 risk.
