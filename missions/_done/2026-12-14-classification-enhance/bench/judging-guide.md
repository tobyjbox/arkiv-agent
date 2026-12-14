# Judging guide for blind samples (T09 round 2)

Written before the third sample was drawn, and committed with it. It applies to `blind3.json` and
to any later sample. Earlier samples (fresh40, blind45) keep the judgements they were committed with.

## What the judge sees

Only the evidence `blind-sample.ts` prints for each project: terms by source (name, field, value,
payload key, payload column, payload value, related, historical), content types, and how many
sampled previews could be read (`scanned/read`). No classifier output is shown or opened before
the judgements are committed.

## Expected and acceptable

- **expected**: the one category a careful reader would pick from that evidence.
- **acceptable**: other categories that reader would also accept as a fair reading of the same
  evidence (a neighbour reading, or a second purpose the project clearly has). Keep it short:
  at most three, and only readings the evidence actually supports.
- An answer outside expected and acceptable counts as wrong.

## When `unclear` is right

The owner's rule: Unclear only when a project has no readable evidence of purpose. So:

1. **No purpose words at all** (only short ids, structural words such as seq, root, nonce, head,
   or a project name that means nothing on its own): expected `unclear`.
2. **Any specific purpose word** (a domain word in a name, field, value or payload): expected is
   the category it points to, and `unclear` is **not** acceptable. Thin evidence gets a weak
   classification, not Unclear.
3. **Only generic words** (status, name, amount, count, type, data, test): expected `unclear`;
   `test` is acceptable only when the words are test, demo, sample, probe or load words.

## Projects whose payloads are all opaque

Opaque means every sampled preview was binary, hex or sealed (`0/n` in the previews column).
Opaque payloads alone say only that the data isn't readable here: encryption is used by apps of
every kind. So:

- **Opaque plus corroboration that it stores files**: expected `files`. Corroboration is any of: a
  media or document content type (image, video, audio, PDF); a file, blob, chunk, cid, manifest,
  folder, upload, mime, filename or bytes word in a name or field; or related projects (same
  creator and namespace) that are clearly files.
- **Opaque plus purpose words of another category**: judge by those words (rule 2); `files` is
  acceptable only if there is also corroboration as above.
- **Opaque and nothing else** (no purpose words, no corroboration): expected `unclear`; `files`
  is **not** acceptable.

## Ties and mixed purposes

- Hackathon, contest and judging apps: judge by what the records are (submissions and scores are
  `registry`; AI judges are `agents`), with the other reading acceptable.
- Monitoring of sites, services or devices (canaries, heartbeats, probes, observations): `telemetry`.
- Reports of scams or incidents: `registry`; `civic` acceptable when they are citizen reports.
- Disputes ruled by jurors or courts: `civic`.
- Agent-run work (agents, models, tools, episodes, evaluation runs): `agents`.

## Recording

Each entry: handle, network, `baseline: "unclear"`, expected, acceptable (if any), and a short
evidence line in plain words. No values that could be names, ids, addresses or free text.
