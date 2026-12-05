---
status: accepted
alias: A08
kind: amendment
target: 2026-12-04-rabdi-support
from: owner (in chat, filed by Orchestrator)
created: 2026-12-04T17:06:34Z
---

## Request
"I want full history. I also have an access key so lets do another spike please to test my rabdi acess key in the .env, but also to test its rate limits. Then, do another test to test concurrent calls : one to the public rpc and a second call using the api access key end point. If 2 calls can be made in parallel this should speed up the backloading."

## Decision
Accepted. "Full history" restates A06 (option 1). New row T08 (spike, QA, runs now in parallel with T03; Coder is busy on T03). T04's backfill design takes T08's numbers, so T04 now also depends on T08.
