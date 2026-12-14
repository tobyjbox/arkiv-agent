# S3b: why projects stay Unclear, and what S3b changes (T09)

All numbers come from snapshot copies of the indexes (`pnpm bench:classify --candidate context`, outside the repo), never from `data/`. Rabdi has 617 projects and Tiramisu 164; Sorbet has 1 project, which stays classified. Terms are allow-listed structural words (terms.ts), so this file holds no values, ids or previews. Tool: `packages/indexer/src/classify-unclear.ts`.

## 1. Buckets after S3 (before S3b)

| Bucket | Rabdi | Tiramisu | What it means | S3b plan |
| --- | ---: | ---: | --- | --- |
| no known word | 72 | 30 | Has evidence, but no word in the stage-2 vocabulary | Wider vocabulary; opaque-payload reading; related-only reading |
| one word | 121 | 21 | One strong or supporting word | Weak pick when it comes from a name, field or payload |
| weak words only | 21 | 6 | Only generic words (`score`, `source`, `test`) | Stays Unclear: a generic word never decides |
| conflict | 118 | 32 | Two readings within a factor of 1.5 | Weak pick of the leader, rivals as alternatives; tie-breaks |
| below threshold | 64 | 17 | One reading, under the S3 bar | Weak pick |
| **Unclear** | **396** | **106** | (bench row count 394 and 106) | |

No project had no evidence at all, and none was load-generator-only. The largest clusters were per-owner entries of single apps: a git-over-Arkiv app (about 47 Rabdi projects with packs, manifests, peers, hash-keyed refs and binary payloads), an encrypted file-sharing app on Swarm (about 25), an AI judging/battle app (about 30), an agent app with loadouts (about 25), Tiramisu's `quire` app (16 projects, opaque binary payloads under 4 short keys), and a DeFi dapp tracker (11 label projects, one per protocol, whose related projects are finance).

## 2. What S3b changes (CLASSIFIER_VERSION 2; the Purpose contract is unchanged)

- **Weak fallback.** When S3 would answer Unclear, the best-scoring reading becomes `weak`, with its rivals as alternatives. That needs at least two strong or supporting words, or one found in a name, field or payload; a lone categorical value is not enough. The reading must lead by a whole point, so a generic word (0.5) never decides.
- **Ties** (equal score) go by: more strong or supporting words, then the best word's source (name, field, payload, value), then how often the words recur in the project's own data, then a domain reading over an infrastructure one (identity, registry, files, test). A reading still level with another gets no pick. If two categories' rules both fire, the result stays Unclear, as in S3.
- **Opaque payloads.** When every sampled preview was read and none could be scanned, the result is `files` (weak), with a fixed summary.
- **Related-only.** With no own word, the result is what the related projects (same creator and namespace) clearly are: S3 thresholds, weak, a fixed summary, and evidence shown as "related".
- **Vocabulary.** About 70 stage-2 words were added (context-rules.ts, marked S3b), taken from former-Unclear projects. Over-broad ones were dropped: `battle`, `fight`, `loadout` and `gzip`. `venue` and `seat` also vote marketplace now, and `callee`, `voicemail` and `answered` vote social.

## 3. Results (bench block: Rabdi 1936,6xx; Tiramisu 3204,7xx)

| | Rabdi Unclear | Tiramisu Unclear |
| --- | ---: | ---: |
| Baseline | 421 (68%) | 118 (72%) |
| S3 | 394 (64%) | 106 (65%) |
| **S3b** | **42 (6.8%)** | **17 (10.4%)** |
| Target | ≤ 31 (5%) | ≤ 8 (5%) |

Where S3's Unclear went on Rabdi: files 157, agents 58, finance 32, registry 24, marketplace 24, identity 16, social 12, game 11, telemetry 9, civic 4, logistics 3, health 2, betting 1; 41 still Unclear. On Tiramisu: files 32, registry 16, civic 13, identity 13, finance 4, telemetry 3, others 1 to 2 each; 17 still Unclear.

**Files is the largest receiver** (git app, Swarm app, opaque payloads). It reads correctly for those apps, but the domain filter will show many small Files projects.

Buckets still Unclear: Rabdi has 7 with no known word, 8 one-word (a value only), 9 weak words only, 13 full ties or rule conflicts, and 3 below threshold. Tiramisu has 7, 2, 1, 4 and 3.

Runtime: on Rabdi the aggregate step with S2+S3+S3b takes 644 ms, against 300 ms for the baseline only, so 344 ms are added (budget 1.5 s). The history refresh (1.08 s, cold) stays outside the aggregate step, as in S3.

## 4. Accuracy guard

- **S3 evaluation set, re-judged** (`eval-set-s3b.json`). Only the 14 entries that were Unclear under the S3 definition were re-judged, from their evidence column. 4 of them had their S3b output shown in a bench report first; they are flagged `outputSeenBeforeRejudge`. Result: Rabdi 3/42 wrong (7%), Tiramisu 1/20 (5%), the reference case right.
- **Fresh 40** (`fresh40.json`, committed in 28d3957 before any S3b code). These are 40 projects that were Unclear after S3, judged from their term lists only. Result: Rabdi 4/30 wrong, Tiramisu 3/10 wrong, so **7/40 (17.5%), over the 10% limit**. The wrong ones are: an AI judging app read as files; a Swarm file app read as marketplace; an activity tracker read as logistics; an encrypted backup app read as registry; a profile/review app read as registry; a load test read as files; and an AI billing app left Unclear.
- **Strength split** of the S3b picks: every fallback, opaque and related pick is `weak` by construction. Moderate and strong come only from S3's own paths.

## 5. The trade-off (needs a decision)

With the evidence S2 gathers, the two acceptance bars pull against each other:

| Setting | Rabdi Unclear | Tiramisu Unclear | S3 set wrong | Fresh 40 wrong |
| --- | ---: | ---: | ---: | ---: |
| A: current (value-only guard on) | 42 (6.8%) | 17 (10.4%) | 4/62 | 7/40 |
| B: value-only guard off | 32 (5.2%) | 15 (9.1%) | 9/62 | not measured |

The fresh 40 have now been seen, so tuning more words against them would spoil them as a blind check. Getting Tiramisu to ≤ 8 needs either readings with even less evidence, which costs accuracy, or new evidence that S2 does not collect: a wider value sample, payload content beyond keys, or schema descriptions.
