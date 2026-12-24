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
