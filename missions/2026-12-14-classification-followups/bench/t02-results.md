# T02: fresh blind check of T01's classifier

**53 of 60 right or acceptable (88%): 47 right, 6 acceptable, 7 wrong.** Main's classifier (version 4)
scores 50 of 60 (83%) on the same projects and snapshots: 43 right, 7 acceptable, 10 wrong.
T01 fixes 3 of main's misses and makes no judged project worse.

| Network | Right | Acceptable | Wrong | Right or acceptable | Main |
|---|---|---|---|---|---|
| Rabdi (40) | 34 | 4 | 2 | 95% | 35 of 40 |
| Tiramisu (20) | 13 | 2 | 5 | 75% | 15 of 20 |

## By strength

| Network | Strength | Right | Acceptable | Wrong |
|---|---|---|---|---|
| rabdi | strong | 7 | 0 | 0 |
| rabdi | moderate | 17 | 3 | 2 |
| rabdi | weak | 7 | 1 | 0 |
| rabdi | unclear | 3 | 0 | 0 |
| tiramisu | moderate | 11 | 1 | 1 |
| tiramisu | weak | 1 | 1 | 4 |
| tiramisu | unclear | 1 | 0 | 0 |
| total | strong | 7 | 0 | 0 |
| total | moderate | 28 | 4 | 3 |
| total | weak | 8 | 2 | 4 |
| total | unclear | 4 | 0 | 0 |

Projects the first-stage word vote decides carry no strength; they are counted by the UI's
`baselineStrength` rule. No strong answer is wrong.

## The seven wrong ones (main gets all seven wrong the same way)

| Handle | Got | Expected | Strength | Evidence |
|---|---|---|---|---|
| r-53ffe39c6d | files | agents | moderate | Voted on file, checkpoint, sha, storage, swarm, mostly from related projects. Its own words are run, task, model, deliverable, coder. |
| r-9244a29f78 | identity | registry | moderate | Voted on ens and revoked. The records report malicious packages: artifact, package, malicious, reporter. |
| t-aaad16ac65 | identity | registry (social, finance ok) | weak | Voted on claim alone. The claims are statements recorded from channel messages. |
| t-257b1ec374 | identity | civic (registry ok) | moderate | First-stage vote on attestation, verifier, witness. The records are ration, meal and wage reports. |
| t-7aa395eb45 | identity | registry | weak | Voted on grant and withdrawn. The records are security cases: vendor, severity, researcher, disclosure outcome. |
| t-b6ff7df0e4 | identity | registry (civic, logistics ok) | weak | Voted on claim and trust. The records are gig-work incidents: platform, city, penalty, payout. |
| t-8cef831e7c | finance | registry (files ok) | weak | Voted on vault alone. The records are releases of stored evidence. |

**Pattern:** five of the seven are pulled to Identity by attestation words (claim, witness, grant,
revoked, trust, ens) that describe how a record is vouched for, not what it is about. T01 did not target this.

## What T01 changed in this sample

- Two spend-receipt projects: files to finance (wrong to right).
- One DeFi app monitor: finance to telemetry (wrong to right).
- One agent profile: identity to agents (acceptable to right).
- Unclear across the whole map on these snapshots: Rabdi 87 of 618 (main 89), Tiramisu 26 of 159 (main 26).
  All four sampled Unclear projects were judged Unclear.

## Limits

- 60 projects is a small sample: the rough 95% range for 53 of 60 is 78% to 94%. The gain over main
  rests on 3 projects, two of them from one app, so it shows direction, not size.
- Several projects are siblings of one app (three video-app subscriptions, three judging arenas, three
  coding-agent projects), so there are fewer than 60 independent cases.
- One judge. Before judging, the judge saw the task brief naming T01's three changes, and part of the
  first-stage word lists while looking up category names. No stage-2 rules or outputs were seen.
- The parent check's 80% came from another sample and another judge; compare with main's 83% here instead.

## Method

- Pool: the whole decode map except projects made only of load generators (Rabdi 618, Tiramisu 159), minus
  the handles in all the parent mission's sets (208 and 95 of them in the pools). First 40 and 20 by hash, seed
  `classification-followups/t02-blind5/2026-12-23`. Re-checked: no overlap with the 308 earlier handles.
- Judged from `t02-draw.ts` evidence and the parent mission's judging guide; committed in `09c4a95` before
  `t02-compare.ts` was run.
- Candidate: classifier code `438bdaa` (version 5). Main: `6d44a35` (version 4). Both ran on the same
  `sqlite3 .backup` copies, sources opened read-only (sha256 starts: Rabdi `473eb5679885`, Tiramisu
  `bc4cb72f4557`, taken after the runs).
- Per-project rows: `t02-results.json`.
