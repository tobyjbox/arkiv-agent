# T01: identity results that rest on vouching words

Recorded 2026-12-24 by coder2 on `feat/classification-identity`, on `sqlite3 .backup` copies of the three
indexes (sources opened read-only). Handles are the evaluation sets' hashes.

## Before any change (live classifier, version 5)

*Vouching words* say how a record is vouched for, not what it is about: attestation, attest, proof,
verifier, verified, issuer, issued, claim, seal, witness, grant, revoked, revocation, withdrawn, trust, ens.
A project is listed when every identity word of its own (label, names, fields, values, payload) is one of
these. Stage 1 is the name vote; stage 2 reads the rest of the data.

| Network | Projects | Identity | by stage 1 | by stage 2 | Rest only on vouching words | stage 1 | stage 2 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| rabdi | 616 | 48 | 8 | 40 | **23** | 6 | 17 |
| tiramisu | 159 | 21 | 3 | 18 | **16** | 2 | 14 |
| sorbet | 1 | 0 | 0 | 0 | **0** | 0 | 0 |

| Network | Handle | Stage | Strength | Deciding words | Best other reading | Earlier judges (acceptable) |
| --- | --- | ---: | --- | --- | --- | --- |
| rabdi | r-4dfd0ef4f6 | 1 | (vote) | proof, verifier | files (checkpoint) | agents(game,unclear,identity) |
| rabdi | r-57d1985faf | 1 | (vote) | attestation, claim, verifier | none | identity |
| rabdi | r-8ff6491513 | 1 | (vote) | proof, verifier | files (checkpoint) | - |
| rabdi | r-d33e10794d | 1 | (vote) | claim, proof | finance (receipt) | - |
| rabdi | r-eb2d19660b | 1 | (vote) | attestation, proof | finance (settlement) | - |
| rabdi | r-fea60afb61 | 1 | (vote) | proof, verifier | game (character) | - |
| rabdi | r-0e88b860ae | 2 | weak | trust, issuer, verifier | agents (agent, mcp) | - |
| rabdi | r-1c53cb400a | 2 | weak | trust, issuer, verifier | agents (agent, mcp) | - |
| rabdi | r-438689ab78 | 2 | moderate | trust, issuer, verifier | health (recall) | - |
| rabdi | r-46bb6198f7 | 2 | moderate | issued, witness | telemetry (tremor) | - |
| rabdi | r-785a96956e | 2 | weak | claim | telemetry (device) | - |
| rabdi | r-89e37c99ee | 2 | weak | trust, issuer, verifier | agents (agent, mcp) | - |
| rabdi | r-9244a29f78 | 2 | moderate | ens, revoked | files (sha) | registry |
| rabdi | r-958f948241 | 2 | weak | ens | files (swarm) | - |
| rabdi | r-9f31adf3a2 | 2 | moderate | ens, revoked | files (sha) | - |
| rabdi | r-a0948963ef | 2 | weak | attest | none | - |
| rabdi | r-a2f698839b | 2 | moderate | issued, issuer, revocation | health (batch) | identity(registry) |
| rabdi | r-bb42d581b0 | 2 | weak | proof | none | - |
| rabdi | r-d39837c53c | 2 | weak | revocation, revoked, trust | agents (memory, agent) | - |
| rabdi | r-d98c32aacf | 2 | weak | trust | registry () | registry(identity) |
| rabdi | r-dc47b191eb | 2 | weak | revocation, revoked, trust | agents (memory, agent) | - |
| rabdi | r-ee0a42545f | 2 | weak | grant, trust, issued, proof, verified, verifier | registry (doc, document, severity) | identity(unclear) |
| rabdi | r-f1bb48021c | 2 | weak | revocation, revoked, trust | agents (memory, agent) | - |
| tiramisu | t-257b1ec374 | 1 | (vote) | attestation, verifier, witness | registry (inspector, licence, notice) | civic(registry) |
| tiramisu | t-8493ad8d22 | 1 | (vote) | issuer, witness | social (mail) | telemetry(registry,identity) |
| tiramisu | t-39d07ddfc8 | 2 | weak | revocation | registry (severity) | registry(files,identity) |
| tiramisu | t-4b8e55ccd7 | 2 | moderate | attestation, verified, verifier | files (compiler) | identity(registry,files) |
| tiramisu | t-4ee9074cff | 2 | weak | issuer, revocation | files (release) | identity(registry) |
| tiramisu | t-63fe2f4746 | 2 | weak | revocation | registry (severity) | registry(files,identity) |
| tiramisu | t-70c69e47b2 | 2 | moderate | attestation, verified, verifier | files (compiler) | registry(identity) |
| tiramisu | t-74cab6665a | 2 | moderate | attestation, claim, verified | agents (verdict) | identity(registry,civic) |
| tiramisu | t-7aa395eb45 | 2 | weak | grant, withdrawn | betting (outcome) | registry |
| tiramisu | t-82dbf200a8 | 2 | moderate | attestation, verified, verifier | files (compiler) | - |
| tiramisu | t-a23322b7f1 | 2 | weak | claim | none | unclear |
| tiramisu | t-aaad16ac65 | 2 | weak | claim | social (channel) | registry(social,finance) |
| tiramisu | t-b6ff7df0e4 | 2 | weak | claim, trust | logistics (delivery, vehicle) | registry(civic,logistics) |
| tiramisu | t-bb1074227c | 2 | weak | revocation | registry (severity) | identity(test) |
| tiramisu | t-cee9c3244b | 2 | moderate | issuer, revocation, revoked | registry (notice) | - |
| tiramisu | t-e433dd51d7 | 2 | moderate | attestation, verified, verifier | agents (verdict) | identity(registry) |

## The change

`CLASSIFIER_VERSION` 6, `EVIDENCE_VERSION` 7. No project is named in the code; every change is a word or a rule.

| Change | Where |
| --- | --- |
| Vouching words give identity no vote unless a word for identity itself (credential, profile, consent, nullifier, ...) is there too | stage 1, `rankVotes` |
| Without such a word, each vouching word is 1 point for identity instead of 3 or 2, so it can still win only by agreement | stage 2, `contextScores` |
| In a weak pick the subject words choose first. Identity on vouching words alone is picked when no subject reading leads, when it scores more, or when it ties with more words | stage 2, `classifyContext` |
| A weak pick may also lead by twice the runner-up's score, as the 40% dataset cap can shrink a whole word's lead below one point | stage 2, `leads` |
| Rule `access-consent` (identity / consent): granted, refused or withdrawn, asker or access | keeps a real consent app whose other words are documents |
| Words: registry `malicious`, `researcher`, `disclosed`, `disclosure`; telemetry `canary` | the T02 misses had no readable subject word |

Tried and dropped: the word `passport` (it turned a treasure-hunt badge app from game to identity) and `spike` as a test
word (it moved a security project).

## Results

One snapshot for everything (Rabdi block 2361689, Tiramisu 3629864, Sorbet 2474231); `classify-bench.ts --candidate
context`, 0 mismatches against the stored decode on every run. "Live" is main's code on the same snapshot.

| Network | Unclear live | Unclear T01 | Identity live | Identity T01 | Changed category | Runtime added |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Rabdi | 85 / 616 | **84 / 616 (13.6%)** | 48 | 33 | 17 | 326 ms alone; 389 to 431 ms with other jobs running (budget 1.5 s) |
| Tiramisu | 26 / 159 | **26 / 159 (16.4%)** | 21 | 13 | 9 | 74 ms alone; 62 to 71 ms |
| Sorbet | 0 / 1 | 0 / 1 (registry) | 0 | 0 | 0 | ~0 |

Right / acceptable / wrong per set (Rabdi and Tiramisu together). None is blind for this task: followups T02's
misses are what it was built from, so its 58 of 60 is a tuning result.

| Set | Live | T01 |
| --- | --- | --- |
| blind3 | 29 / 7 / 7 | 31 / 6 / **6** |
| blind45 | 33 / 6 / 6 | 35 / 5 / **5** |
| eval-set-s3b | 52 / 7 / 3 | 52 / 7 / **3** |
| eval-set (with the reference cases) | 49 / 10 / 3 | 49 / 10 / **3** |
| fresh40 | 27 / 3 / 9 | 27 / 3 / **9** |
| t12-judgements | 41 / 16 / 3 | 40 / 16 / **4** |
| t15-judgements | 46 / 9 / 3 | 46 / 9 / **3** |
| followups t02-judgements | 47 / 6 / 7 | 50 / 8 / **2** |

**t12 is one worse, and the judges disagree on it.** t-bb1074227c (a revocation notice with a severity) is identity to
T12's judge. For its two sister projects, t-39d07ddfc8 and t-63fe2f4746, two other judges said registry (identity
acceptable). All three have nearly the same fields and now read registry: right for two, wrong for one.

## Every answer that changes to or from identity

Away from identity (24). Of the 10 with an earlier judgement, 9 are now right or acceptable (live: 5).

| Handle | Live | T01 | Earlier judges (acceptable) |
| --- | --- | --- | --- |
| r-d33e10794d | identity (vote): claim, proof | finance (weak): receipt | - |
| r-958f948241 | identity (weak): ens | files (weak): swarm | - |
| r-46bb6198f7 | identity (moderate): issued, witness | telemetry (weak): tremor | - |
| r-785a96956e | identity (weak): claim | telemetry (weak): device | - |
| r-9244a29f78 | identity (moderate): ens, revoked | registry (weak): malicious | registry |
| r-8ff6491513 | identity (vote): proof, verifier | files (weak): checkpoint | - |
| r-d39837c53c | identity (weak): revocation, revoked, trust | agents (weak): memory, agent, run | - |
| r-dc47b191eb | identity (weak): revocation, revoked, trust | agents (weak): memory, agent, run | - |
| r-4dfd0ef4f6 | identity (vote): proof, verifier | game (weak): character | agents(game,unclear,identity) |
| r-eb2d19660b | identity (vote): attestation, proof | finance (weak): settlement | - |
| r-9f31adf3a2 | identity (moderate): ens, revoked | registry (weak): malicious | - |
| r-f1bb48021c | identity (weak): revocation, revoked, trust | agents (weak): memory, agent, run | - |
| r-1c53cb400a | identity (weak): trust, issuer, verifier | agents (moderate): agent, mcp | - |
| r-0e88b860ae | identity (weak): trust, issuer, verifier | agents (moderate): agent, mcp | - |
| r-89e37c99ee | identity (weak): trust, issuer, verifier | agents (moderate): agent, mcp | - |
| r-fea60afb61 | identity (vote): proof, verifier | game (weak): character | - |
| t-257b1ec374 | identity (vote): attestation, verifier, witness | registry (weak): inspector, licence, notice, verified | civic(registry) |
| t-b6ff7df0e4 | identity (weak): claim, trust | logistics (weak): delivery, vehicle | registry(civic,logistics) |
| t-7aa395eb45 | identity (weak): grant, withdrawn | registry (weak): disclosed, researcher | registry |
| t-8493ad8d22 | identity (vote): issuer, witness | telemetry (weak): canary | telemetry(registry,identity) |
| t-aaad16ac65 | identity (weak): claim | social (weak): channel | registry(social,finance) |
| t-39d07ddfc8 | identity (weak): revocation | registry (weak): severity | registry(files,identity) |
| t-63fe2f4746 | identity (weak): revocation | registry (weak): severity | registry(files,identity) |
| t-bb1074227c | identity (weak): revocation | registry (weak): severity | identity(test) |

To identity (1):

| Handle | Live | T01 | Earlier judges (acceptable) |
| --- | --- | --- | --- |
| r-5976d2e87b | unclear | identity (weak): attestation | identity(registry,files) |

Not from or to identity, changed by the word `canary` (1):

| Handle | Live | T01 | Earlier judges (acceptable) |
| --- | --- | --- | --- |
| t-eb31d2d47d | social (moderate): mail, video | telemetry (weak): canary, heartbeat | telemetry(registry,identity) |

45 projects stay identity, 11 of them with a different strength (8 moderate to weak, 1 weak to moderate, 1 vote to weak, 1 vote to moderate). Attestation services with nothing else to read
(r-57d1985faf, t-4b8e55ccd7, t-e433dd51d7, t-74cab6665a) are among them, as their judges expected.

## Least certain changes, for the blind check

These rest on one thin word, and no judge has seen them: r-958f948241 (`swarm`), r-8ff6491513 (`checkpoint`),
r-785a96956e (`device`), r-d33e10794d (`receipt`; it may be a zero-knowledge proof app) and r-eb2d19660b
(`settlement`). All are weak.
