# T12 results: blind judgements vs classification

Judgements: `t12-judgements.json`, committed (6a908ab) before any output was seen. Outputs: `decodeAggregates()` (default options) from main dd3b76c on read-only `.backup` snapshots of the Rabdi and Tiramisu indexes taken 2026-12-14T16:11Z. Not read from the :3101 server itself; if :3101 runs a different build, re-run against it.

Pool: projects S3 left Unclear (blind-sample.ts, fallback off), so this measures the enhancement on former-Unclear projects, not the whole map.

| network | n | right | acceptable | wrong | right+acceptable |
|---|---|---|---|---|---|
| rabdi | 40 | 12 | 6 | 22 | 45% |
| tiramisu | 20 | 9 | 4 | 7 | 65% |
| all | 60 | 21 | 10 | 29 | 52% |

| strength | n | right | acceptable | wrong |
|---|---|---|---|---|
| strong | 0 | 0 | 0 | 0 |
| moderate | 0 | 0 | 0 | 0 |
| weak | 51 | 19 | 10 | 22 |
| none (unclear) | 9 | 2 | 0 | 7 |

Every non-Unclear answer in the sample was weak; no moderate or strong answers.

## Patterns in the wrong answers

- **Over-eager `files` (11 of 29 wrong).** Projects with only short ids (`ag nid rid`, `qd qk`), only name words, or opaque payloads with no file corroboration got `files`. The guide says expected `unclear` and `files` not acceptable. Also email threads and a key-migration project went to `files`.
- **Missed purpose words now left Unclear (7).** Payer/payee/amount usd, a charity registry with taxonomy, security findings, agent recall/mcp tool, signer-change detection, a savings circle. Rule 2 says these must not be Unclear.
- **Hackathon submissions read as `game` (3).** `arena battle` naming outweighed team/track/submitted/judge/scorecard.
- Other single misses: scanner/tracker monitoring as finance, trading orders as telemetry, job posting as agents, citation snapshots as agents, reviewer verdicts as identity, a permit/spender payment as identity.

Net: Unclear went from 60/60 to 9/60, but 7 of those 9 are wrong and 22 of the 51 labelled projects are wrong; 31/60 (52%) right or acceptable.

## Wrong ones

| handle | expected (+acceptable) | got | evidence |
|---|---|---|---|
| r-bc88723690 | unclear | files weak | only short ids and head |
| r-7ee04d44f7 | finance (+marketplace) | identity weak | amount, token, spender, permit, merchant, pending/executed |
| r-9f8291d701 | telemetry (+registry) | finance weak | scan, scanner, tracker, monitoring, hostname, verdict |
| r-885abe83b7 | registry (+agents) | game weak | team, track, project submitted; related judge scorecard |
| r-1cccd9af8b | registry (+agents) | game weak | team, track, project submitted; related judge scorecard |
| r-6dd356e2d7 | finance (+agents) | unclear  | payer, payee, amount usd, outcome, report |
| r-3c087de00e | finance (+test) | telemetry weak | trader, order, entry, sl/tp, usdc; probe name |
| r-2126403aee | unclear | files weak | name words only, no purpose |
| r-3aab8f80f9 | registry (+agents) | unclear  | security findings: severity, weakness, reentrancy, oracle; council/referee |
| r-72801c0974 | unclear | files weak | only short ids and head |
| r-47ddeb1c2a | registry (+civic) | unclear  | charity org registry with taxonomy, category, region |
| r-cc1bc6d79e | marketplace (+social) | agents weak | job posting with title, summary, tag |
| r-74f4424774 | finance (+agents) | unclear  | payer, payee, amount usd, outcome, report |
| r-3c91ce9fc8 | agents (+registry) | unclear  | agent recall, trust, mcp tool, severity, regulator |
| r-842e81021b | unclear | files weak | only short ids |
| r-6e8f801b2a | telemetry (+identity) | unclear  | signer change detected: delegate added/removed |
| r-fb24d54ec7 | files | registry weak | archive, backup, chash, iv |
| r-d9bc38b849 | unclear | files weak | name words only |
| r-7fe4184c9c | registry (+agents) | game weak | team, project, dossier, claim, transcript; related judge |
| r-d56d564820 | social (+agents) | files weak | email thread, sender, conversation |
| r-5a76cae520 | unclear | files weak | only short ids |
| r-378beba415 | identity (+registry) | files weak | post-quantum key scheme migration, rotated |
| t-3b66c84653 | registry (+files) | agents weak | citation snapshot diff of fetched pages |
| t-4497672fe1 | unclear (+test) | telemetry weak | opaque, only a probe name word |
| t-9d13f54f67 | unclear | files weak | opaque, short ids only |
| t-cd403d6a14 | registry (+civic) | identity weak | reviewer verdicts: corroborated, disputed, witness |
| t-13ab70e682 | finance (+civic) | unclear  | savings circle: member, pay, round, due, dispute |
| t-0b6d011c21 | test (+unclear) | files weak | opaque spike run with label |
| t-ad41ba75e5 | unclear | files weak | opaque, short ids only |

## Guide notes

Used as is. One gap: the guide has no rule for project-name-only evidence such as `history home` (treated as rule 1, unclear), or for `related` storage terms on a non-opaque user profile (took identity, files acceptable).
