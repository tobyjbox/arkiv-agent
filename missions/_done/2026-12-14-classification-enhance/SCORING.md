# How ArkivAgent decides what a project is for

Written for T11 (S5a), 2026-12-14, updated for T14 (the T12 error patterns, owner: "Fix patterns") and
for classification-followups T01 (the T15 misses) and classification-identity T01 (vouching words). It
describes the classifier on branch `feat/classification-identity` (`CLASSIFIER_VERSION` 6,
`EVIDENCE_VERSION` 7). Code: `packages/decode/src/purpose.ts`
(stage 1), `evidence.ts` and `evidence-load.ts` (what is read), `context.ts` and `context-rules.ts`
(stage 2). Every number below is a constant in that code; change the code and this file together.

## In one paragraph

Each project gets a category (an *archetype*, such as Finance or Files and storage), sometimes a
subcategory (such as Finance / market data), a strength word (strong, moderate or weak), the words
that decided it and up to two alternatives. It is a deterministic word vote over structural words
from the project's own data, not a model. Stage 1 votes on names only. Stage 2 reads more of the data
and can overrule stage 1 when stage 1 is thin, generic or contradicted. A result is a reading of the
evidence, not a fact about the project: the panel shows the words, so a reader can check them.

## Stage 1: the name vote (baseline)

- **Reads:** the project label (for label projects), dataset names and attribute (field) names.
- **Scores:** every word that belongs to an archetype's list (`ARCHETYPES` in purpose.ts) gives that
  archetype a vote. Most votes wins; `runnerUp` is second.
- **Vouching words** (since classification-identity T01: attestation, attest, proof, verifier, verified,
  issuer, issued, claim, seal, witness, grant, revoked, revocation, withdrawn, trust, ens) say how a record
  is vouched for, not what it is about. They vote for identity only if a word for identity itself
  (credential, profile, consent, ...) is there too.
- **Unclear:** no archetype word at all, or a tie it can't break.
- **Kept as:** `baseline` on every stage-2 result that changed the category, so the panel can show
  "what the names alone suggested".

## What stage 2 reads (evidence)

All of it is cut down to *terms*: lowercase words of 2 to 24 letters (`terms.ts`). A term carries
where it was found, which dataset it came from and a weight. No raw values, ids, addresses or
previews are kept or shown.

| Source | What | Bounds (per run, per network) |
| --- | --- | --- |
| name | project label, dataset names | all |
| field | attribute names | all |
| value | recurring attribute values that look like words | 8 fields per dataset, 16 values per field, 64 distinct values, 32 chars; a value must cover 2+ records or 5% of the dataset. Fields that can hold people or free text (`author`, `name`, `comment`, ...) and identifier fields (`...Id`, `...Hash`, `...Ref`) never give values |
| payload key / column | words of JSON payload keys and CSV headers that the classifier knows (vocabulary or a rule); a key named after a person gives nothing (T13 S13-L1) | 4 previews per dataset and record kind, 32 per project, 6,000 per network; first 256 bytes; keys to depth 3, 24 per dataset |
| payload value | known vocabulary words found in payload values, plain-text previews and content types | 24 per dataset |
| related | strong terms of other projects with the same creator and namespace | counted as supporting |
| historical | schema tags and field names of records gone before the 7-day window | refreshed at most every 15 minutes, after the aggregate is stored |

**Weights.** A *generic* word (`price`, `pool`, `call`, `asset`, `model`, `run`, `contract`, ... see
`GENERIC` in evidence.ts; `anchor` since T14, as a lone anchor marks id-only apps) is **weak** wherever it is found. Related and historical words, and words
in a project label, are **supporting**. Everything else is **strong**. **Reference words** (`sha`,
`swarm`, since followups T01) are strong but count 1 point: they point at content held elsewhere in
apps of every kind, so any domain word outweighs them, yet alone they still name Files.

## How stage 2 scores

Per archetype, each distinct term counts once, at its best occurrence:

| Term | Points |
| --- | ---: |
| strong, from a name, field or value | 3 |
| strong, from a payload key, column or value | 2, and only when 2 or more payload words agree |
| supporting (related, historical, label) | 1 |
| reference word (`sha`, `swarm`), strong | 1 |
| vouching word, for identity, when the project has no own word for identity itself | at most 1 |
| weak (generic) | 0.5 |

Related words count only if the archetype also has an own strong word. With 3 or more datasets, one
dataset can give at most 40% of an archetype's score, so one big dataset can't decide alone.

## Combined-signal rules

Some words are only telling together. A rule names 4 or 5 *families* of interchangeable words and
fires when enough families are present (usually 3), from at least 2 different sources or datasets,
with at least one own strong word. Related or historical words alone never fire a rule.

| Rule | Category | Families (examples) |
| --- | --- | --- |
| market-data | Finance / market data | quote, execution or venue, bps or spread, liquidity or usd. "venue" alone never fires it |
| commodity-auction | Marketplace | lot, seller or bid, clearing or reserve |
| insurance | Finance / insurance | policy, premium, beneficiary, payout or claim |
| betting | Betting / price predictions | stake, multiplier or odds, outcome, payout |
| securities | Finance / securities | invoice or bond, coupon or face, maturity, redemption |
| trading-signals | Finance / trading signals | caller or signal, side or entry, stop-loss or target |
| agents | AI agents | agent, inference, model, prompt or tool |
| shipping | Logistics | vessel, cargo, arrival, port |
| mev-analysis | Finance / MEV analysis | searcher, victim, extracted, slippage, bonded |
| contract-verification (T11) | Registry | verified or sourcify, compiler or solidity, abi hash or code hash, compilation or source file |
| payments (T14) | Finance / payments | payer, payee or spender, with amount, usd or allowance (both needed) |
| security-findings (T14) | Registry / security findings | finding or weakness, severity, reentrancy or exploit |
| agent-tools (T14) | AI agents | agent, mcp or tool, recall or memory |
| savings-circle (T14) | Finance / savings circle | circle, member, pay or due, round |
| judged-competition (T14) | AI agents / judging | submission, team, track, judge or panel (all four; outweighs arena or battle naming) |
| site-monitoring (followups T01) | Telemetry / monitoring | observed, monitor, probe or watcher; status, change or alert; site, domain, script or url (outweighs the watched sites' finance names) |
| creator-content (followups T01) | Marketplace / creator content | clip or video; licence, sponsor or campaign; price, budget or payout; creator or artist |
| expense-receipts (followups T01) | Finance / expenses | receipt or invoice; spend or cost; digest, period, signer or team |
| access-consent (identity T01) | Identity / consent | grant or consent; refusal, denied, withdrawn or revoked; asker, requester or access (all three) |

## The decision, in order

1. **No evidence read:** the stage-1 result stands.
2. **Does stage 2 get a say?** Only if stage 1 is Unclear, won by one word or less, rests on fewer
   than 2 non-generic words, or a rule names a different category. Otherwise stage 1 stands.
3. **A rule wins** (more families than any rival rule, or a score at least 1.5 times the rival's):
   its category, with the rule's fixed summary. **Strong** if 4 or more families are present, or no
   rival rule and its score is at least twice the next category's; otherwise **moderate**.
4. **A clear score:** the top category has a score of 6 or more, 2 or more non-generic words, and at
   least 1.5 times the second's score (and no rule conflict). **Moderate**, or **weak** if it is less
   than twice the second.
5. **Stage 1 stands** if it was supported and nothing contradicted it.
6. **Weak picks (S3b, the owner's "Unclear near zero", tightened in T14):**
   - the best reading, if it leads by a whole point (or has twice the runner-up's score) with at least one own strong word (a project-name
     word alone is not enough; one value word is, since T14). A Files reading also needs file evidence
     (below). Ties go to more non-generic words, then the better source (name
     before field before payload before value), then the word that recurs more, then a domain over
     infrastructure (identity, registry, files, test). Never when two categories' rules both fired.
     Identity on vouching words alone stands aside: the other readings pick first, and it is chosen only if
     none leads, if it scores more, or if it ties with more words;
   - else, with no own word at all, what its related projects clearly are, with a fixed summary;
   - else, when every sampled payload is opaque binary **and** there is file evidence, **Files and
     storage**, with a fixed summary.
7. **Unclear:** none of the above. Unclear means "no readable evidence of a purpose", not "unsure".

**File evidence (T14).** A file signature or media content type in a payload (both read as `blob`), or
a word of the Files vocabulary (file, chunk, manifest, upload, mime, release, repo, compiler, ...),
the project's own or a related project's. Short ids, project-name words or opaque payloads alone
are not file evidence: such a project stays Unclear.

Every stage-2 result carries `classifier: "context@1"`, the deciding words (up to 8), where each was
found (up to 12), alternatives (up to 2, any category scoring at least half the winner's) and, if the
category changed, the stage-1 result.

## What the panel shows

"Appears to be" shows the category and subcategory, the strength word (never a percentage), the
rule's or fallback's summary, the words grouped by where they were found (names, field names, values,
record contents, related projects, earlier records), the alternatives with their strength, and what
the names alone suggested. A project stored by an older aggregate (no stage-2 fields) shows the
stage-1 result as before.

## How to challenge a result

1. **Read the words.** If the deciding words are about something else (a field called `match` in a
   contract verifier is not a game), the result is wrong for that reason.
2. **Check the strength.** Weak means "best reading of thin evidence": its alternatives are often as
   plausible. Treat it as a hint.
3. **Check the alternatives and the names-alone result.** A disagreement between them is where the
   classifier was least sure.
4. **Reproduce it offline.** `pnpm bench:classify --network <net> --candidate context --source-dir
   <data dir> --out <scratch>` classifies a read-only snapshot copy exactly as the live decode does
   (0 mismatches is checked on every run). Add a sanitised fixture under
   `packages/decode/test/fixtures/classification/` for a case that should change.
5. **Fix by evidence, not by project.** A change goes into the vocabulary or a rule, applies to every
   project with the same words, and bumps `CLASSIFIER_VERSION` so every cached result is redone.

## Known limits

- **Weak picks are still sometimes wrong.** On the held-out blind samples about 1 in 6 judged results
  disagree with the judge after T14 (`bench/final.md`). T15's fresh sample scored 80% right or acceptable;
  followups T01 fixed its patterns (`../../2026-12-14-classification-followups/bench/followups.md`), and a
  new fresh sample is that mission's T02.
- **Judges disagree on some families.** The team spend-receipts app is social to one judge and registry
  to another; a DeFi-site watcher is finance to one and telemetry to another. Each choice loses one set.
- **Vouching words alone still name identity, as weak**, when nothing else is readable
  (`../../2026-12-24-classification-identity/bench/identity.md`). For a lone `claim` a judge said Unclear.
- **Unclear is about 14-16% per network** (T14; Rabdi 13.6% after followups T01), above S3b's 5%: the owner accepted around 10% for
  fewer wrong answers. Most of it is apps with no purpose words at all (short ids, a lone anchor, a
  custom content type).
- **Words, not meaning.** `match`, `face`, `policy`, `stake` mean different things in different apps.
  Rules and the generic list reduce this; they don't remove it.
- **Thin projects.** A project with no readable words stays Unclear. Many of these are per-wallet
  copies of one app (16 `quire` projects on Tiramisu); each copy is classified on its own.
- **Bounded reading.** Previews are sampled and cut at 256 bytes, values are capped, so a rare but
  telling word can be missed.
- **Sorbet is mostly seeded.** Its one project comes from the genesis seed profile (field names and
  top values), with no payload previews.
- **Vocabulary came from data.** S3b words were taken from tuning projects (blind sets held out), so
  results on the blind sets are the fair measure; results on the tuning sets are not.
