// Stage 2 (classification-enhance S3): the contextual classifier on the S1 fixtures and on hand-made evidence.
import { withNetwork } from "@arkiv-agent/db";
import { afterEach, describe, expect, it } from "vitest";
import { classifyContext, contextKey, contextScores, firedRules } from "../src/context.ts";
import { contextClassifier } from "../src/decode.ts";
import { EVIDENCE_VERSION, type EvidenceTerm, type ProjectEvidence } from "../src/evidence.ts";
import { clearHistoryCache, currentHistory, HISTORY_KEY, HISTORY_TTL_MS, refreshHistory } from "../src/evidence-load.ts";
import { classifyPurpose, rankVotes, voteMargin } from "../src/purpose.ts";
import type { Purpose } from "../src/types.ts";
import { contextDecodeOf, evidenceOf, expand, fixtureFiles, projectFor, readFixture, wallet } from "./fixtures/classification/load.ts";

const fixture = (id: string) => expand(readFixture(`${id}.json`));
const purposeOf = (id: string, match: { owner: number } | { label: string }) => projectFor(contextDecodeOf(fixture(id)).projects, match)!.purpose;

const ev = (terms: [term: string, source?: EvidenceTerm["source"], weight?: EvidenceTerm["weight"], dataset?: string][], datasets = 1): ProjectEvidence => ({
  project: "p",
  terms: terms.map(([term, source = "field", weight = "strong", dataset = "d1"]) => ({ term, source, dataset, weight })),
  stats: { datasets, previewsRead: 0, previewsScanned: 0, historySchemas: 0, relatedProjects: 0 },
});
const unclear: Purpose = { archetype: "unclear", confidence: 0, evidence: [], runnerUp: null };
const decide = (e: ProjectEvidence, baseline: Purpose = unclear, margin = 0) => classifyContext({ evidence: e, baseline, margin });

describe("classifyContext on the S1 fixtures", () => {
  for (const file of fixtureFiles()) {
    const fx = readFixture(file);
    for (const p of fx.projects) {
      it(`${fx.id} ${JSON.stringify(p.match)} (${fx.set}) → ${p.expected.archetype}${p.expected.subcategory ? `/${p.expected.subcategory}` : ""}`, () => {
        const got = purposeOf(fx.id, p.match);
        expect([p.expected.archetype, ...(p.expected.acceptable ?? [])]).toContain(got.archetype);
        expect(p.expected.mustNot ?? []).not.toContain(got.archetype);
        if (got.archetype === p.expected.archetype && p.expected.subcategory && !p.expected.acceptable?.includes(got.archetype)) expect(got.subcategory).toBe(p.expected.subcategory);
      });
    }
  }

  it("gives the renamed market-data case the same answer: the name doesn't decide", () => {
    const a = purposeOf("market-data-venues", { owner: 1 });
    const b = purposeOf("market-data-renamed", { owner: 2 });
    expect([b.archetype, b.subcategory, b.strength]).toEqual([a.archetype, a.subcategory, a.strength]);
  });

  it("makes the trading-call entries agree without merging them", () => {
    const projects = contextDecodeOf(fixture("trading-calls")).projects;
    const ids = [20, 21, 22].map((n) => projectFor(projects, { owner: n })!);
    expect(new Set(ids.map((p) => p.id)).size).toBe(3);
    for (const p of ids) expect([p.purpose.archetype, p.purpose.subcategory]).toEqual(["finance", "trading-signals"]);
    // The creator's own call log decides through related trade evidence, shown as related.
    expect(ids[0]!.purpose.evidenceDetails?.some((d) => d.source === "related")).toBe(true);
  });

  it("lets nothing leak between one creator's unrelated apps", () => {
    const ring = purposeOf("creator-unrelated-apps", { label: "ringlog" });
    expect(ring.archetype).not.toBe("finance");
    expect(ring.evidenceDetails?.filter((d) => d.source === "related") ?? []).toEqual([]);
  });

  it("explains a contextual decision: strength word, fixed summary, safe terms, the overridden baseline", () => {
    const p = purposeOf("price-betting", { owner: 50 });
    expect(p).toMatchObject({ archetype: "betting", classifier: "context@1", strength: "strong", baseline: { archetype: "finance" } });
    expect(p.summary).toMatch(/^Records stakes/);
    expect(p.evidenceDetails!.length).toBeLessThanOrEqual(12);
    for (const d of p.evidenceDetails!) expect(d.term).toMatch(/^[a-z]{2,24}$/);
  });

  it("gives the same result whatever the record order", () => {
    for (const file of fixtureFiles()) {
      const l = expand(readFixture(file));
      const run = (members: typeof l.current) => JSON.stringify(contextDecodeOf(l, members).projects.map((p) => [p.id, p.purpose]).sort());
      expect(run([...l.current].reverse()), file).toBe(run(l.current));
      expect(run([...l.current].sort((a, b) => (a.key.slice(9) < b.key.slice(9) ? -1 : 1))), file).toBe(run(l.current));
    }
  });
});

describe("classifyContext rules and fallbacks", () => {
  it("never classifies from generic words alone", () => {
    const e = ev([["price", "field", "weak"], ["pool", "field", "weak"], ["asset", "field", "weak"], ["call", "field", "weak"], ["model", "field", "weak"]]);
    expect(decide(e).archetype).toBe("unclear");
    // A baseline that rests on generic words alone is reconsidered, and falls to Unclear.
    const generic = classifyPurpose(["asset", "price"]);
    expect(generic.archetype).toBe("finance");
    expect(decide(e, generic, voteMargin(rankVotes(["asset", "price"])))).toMatchObject({ archetype: "unclear", baseline: { archetype: "finance" } });
  });

  it("doesn't fire market data on venue words alone", () => {
    const e = ev([["venue"], ["booking"], ["seat"], ["date", "field", "weak"]]);
    expect(firedRules(e)).toEqual([]);
    expect(decide(e).archetype).not.toBe("finance");
  });

  it("leaves Unclear when two rules of different categories tie", () => {
    const e = ev([["stake", "field", "strong", "a"], ["multiplier", "field", "strong", "b"], ["outcome"], ["policy", "field", "strong", "a"], ["premium", "field", "strong", "b"], ["beneficiary"]]);
    expect(firedRules(e).map((f) => f.rule.archetype).sort()).toEqual(["betting", "finance"]);
    const p = decide(e);
    expect(p.archetype).toBe("unclear");
    expect(p.alternatives?.length).toBeGreaterThan(0);
  });

  it("reads verified contract sources as a registry, not files, though compiler words also vote files (S5 Sorbet)", () => {
    const e = ev([["verified", "name", "strong", "a"], ["compilation", "name", "strong", "b"], ["blob", "name", "strong", "c"], ["compiler", "field", "strong", "a"], ["abihash"],
      ["upload", "value", "strong", "b"], ["solidity", "value", "strong", "a"], ["payloadsha"]], 5);
    expect(contextScores(e)[0]!.archetype).toBe("files");
    const registry = classifyPurpose(["compilation", "verified"]);
    expect(decide(e, registry, 1)).toMatchObject({ archetype: "registry", strength: "strong", summary: expect.stringContaining("contract verification") });
    // Compiler words without a verification or source word stay files' evidence: a deploy pipeline isn't a registry.
    expect(firedRules(ev([["compiler"], ["solidity", "value"], ["abihash"], ["upload", "value"]])).map((f) => f.rule.id)).not.toContain("contract-verification");
  });

  it("needs an own strong term: related or historical evidence never fires a rule alone", () => {
    const e = ev([["stake", "related", "supporting", "x"], ["multiplier", "historical", "supporting", "h1"], ["payout", "related", "supporting", "x"]]);
    expect(firedRules(e)).toEqual([]);
  });

  it("counts payload keys only in combination", () => {
    expect(contextScores(ev([["victim", "payload-key"]]))).toEqual([]);
    expect(contextScores(ev([["victim", "payload-key"], ["searcher", "payload-key"]]))[0]).toMatchObject({ archetype: "finance", score: 4 });
  });

  it("caps one dataset at 40% of the score when a project has 3 or more", () => {
    const one = ev([["loan", "field", "strong", "a"], ["lender", "field", "strong", "a"], ["borrower", "field", "strong", "a"], ["repay", "field", "strong", "a"]], 3);
    expect(contextScores(one)[0]!.score).toBeCloseTo(0.4 * 12);
  });

  it("keeps a confident baseline no rule contradicts, and adds a same-category rule's subcategory", () => {
    const baseline = classifyPurpose(["player", "score", "level", "quest"]);
    expect(decide(ev([["player"], ["quest"]]), baseline, 4)).toBe(baseline);
    const finance = classifyPurpose(["searcher", "victim", "pool", "slippage"]);
    const e = ev([["searcher"], ["victim"], ["extracted", "payload-key", "strong", "d2"], ["slippage", "payload-key", "strong", "d2"]]);
    expect(decide(e, finance, 2)).toMatchObject({ archetype: "finance", subcategory: "mev-analysis", classifier: "context@1" });
  });

  it("keys its cache on the evidence, baseline and versions", () => {
    const e = ev([["stake"], ["multiplier"], ["payout"]]);
    const k = contextKey({ evidence: e, baseline: unclear, margin: 0 });
    expect(contextKey({ evidence: ev([["stake"], ["multiplier"], ["payout"]]), baseline: unclear, margin: 0 })).toBe(k);
    expect(contextKey({ evidence: ev([["stake"], ["multiplier"]]), baseline: unclear, margin: 0 })).not.toBe(k);
    const first = contextClassifier(new Map([["p", e]]));
    const a = first.classify("p", ["stake"]);
    expect(contextClassifier(new Map([["p", e]]), first.next).classify("p", ["stake"])).toBe(a);
    expect(contextClassifier(new Map([["p", ev([["stake"]])]]), first.next).classify("p", ["stake"])).not.toBe(a);
  });

  it("returns the baseline untouched when a project has no evidence", () => {
    const baseline = classifyPurpose(["loan", "lender"]);
    expect(classifyContext({ evidence: undefined, baseline, margin: 2 })).toBe(baseline);
  });
});

describe("history off the aggregate step", () => {
  afterEach(clearHistoryCache);
  const h = (schema: string) => [{ creator: wallet(1), schema, fields: ["a"], records: 1 }];
  it("never reads the index for a run: memory, else the stored summary, else none", () => {
    withNetwork("rabdi", () => {
      expect(currentHistory(() => null)).toEqual([]);
      expect(currentHistory(() => ({ at: 0, version: EVIDENCE_VERSION, value: h("stored") }))).toEqual(h("stored"));
      expect(currentHistory(() => { throw new Error("not read again"); })).toEqual(h("stored"));
    });
  });
  it("refreshes after the store when missing or older than 15 minutes, and hands back the entry to store", () => {
    withNetwork("tiramisu", () => {
      let reads = 0;
      const read = () => (reads++, h(`r${reads}`));
      clearHistoryCache();
      const none = () => null;
      const first = refreshHistory(1_000, read, none);
      expect(first?.[0]).toBe(HISTORY_KEY);
      expect(refreshHistory(1_000 + HISTORY_TTL_MS - 1, read, none)).toBeNull();
      expect(refreshHistory(1_000 + HISTORY_TTL_MS, read, none)?.[1].value).toEqual(h("r2"));
      expect(reads).toBe(2);
    });
  });
});

it("evidenceOf helper is shared with the evidence tests", () => expect(evidenceOf(fixture("price-betting")).size).toBeGreaterThan(0));

describe("T14: the T12 error patterns", () => {
  const opaque = (e: ProjectEvidence): ProjectEvidence => ({ ...e, stats: { ...e.stats, previewsRead: 4, previewsScanned: 0 } });

  it("reads an opaque project as Files only with file evidence", () => {
    expect(decide(opaque(ev([["nid", "field"], ["rid", "field"]]))).archetype).toBe("unclear");
    expect(decide(opaque(ev([["blob", "payload-value"]])))).toMatchObject({ archetype: "files", strength: "weak" });
    expect(decide(opaque(ev([["file", "related", "supporting", "x"]])))).toMatchObject({ archetype: "files" });
  });

  it("makes no weak pick from a project-name word or a lone anchor", () => {
    expect(decide(opaque(ev([["probe", "name", "supporting", "label"]]))).archetype).toBe("unclear");
    expect(decide(opaque(ev([["anchor", "value", "weak"]]))).archetype).toBe("unclear");
  });

  it("picks from one value word now that the one-value guard is gone", () => {
    expect(decide(ev([["detected", "value"]]))).toMatchObject({ archetype: "telemetry", strength: "weak" });
  });

  it("reads payers, payees and amounts as payments, but receipts alone are not", () => {
    expect(decide(ev([["payer"], ["payee"], ["amount", "field", "weak"], ["usd", "value", "strong", "d2"]]))).toMatchObject({ archetype: "finance", subcategory: "payments" });
    expect(firedRules(ev([["receipt"], ["usd", "value", "strong", "d2"], ["review"]])).map((f) => f.rule.id)).not.toContain("payments");
  });

  it("reads security findings as a registry, and agent tools as agents", () => {
    expect(decide(ev([["finding"], ["severity"], ["reentrancy", "value", "strong", "d2"], ["loan", "value"]]))).toMatchObject({ archetype: "registry", subcategory: "security-findings" });
    expect(decide(ev([["agent", "name"], ["mcp", "value", "strong", "d2"], ["recall"], ["issuer"], ["verifier"], ["trust"]]))).toMatchObject({ archetype: "agents" });
  });

  it("reads a savings circle as finance", () => {
    expect(decide(ev([["circle", "name"], ["member"], ["pay"], ["round", "field", "strong", "d2"]]))).toMatchObject({ archetype: "finance", subcategory: "savings-circle" });
  });

  it("lets judged team submissions outweigh arena naming, but not a racing game's teams and tracks", () => {
    const e = ev([["arena", "name"], ["battle", "name"], ["submitted"], ["team"], ["track"], ["judge", "related", "supporting", "x"], ["tournament", "related", "supporting", "x"]]);
    expect(decide(e)).toMatchObject({ archetype: "agents", subcategory: "judging" });
    expect(firedRules(ev([["kart", "name"], ["team"], ["track"], ["lap", "field", "strong", "d2"]])).map((f) => f.rule.id)).not.toContain("judged-competition");
  });
});
