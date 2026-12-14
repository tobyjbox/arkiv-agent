// classification-followups T01: the T15 blind-check error patterns, on hand-made evidence.
import { describe, expect, it } from "vitest";
import { classifyContext, firedRules, hasFileEvidence } from "../src/context.ts";
import type { EvidenceTerm, ProjectEvidence } from "../src/evidence.ts";
import { GENERIC } from "../src/evidence.ts";
import type { Purpose } from "../src/types.ts";

const ev = (terms: [term: string, source?: EvidenceTerm["source"], weight?: EvidenceTerm["weight"], dataset?: string][]): ProjectEvidence => ({
  project: "p",
  terms: terms.map(([term, source = "field", weight = GENERIC.has(term) ? "weak" : "strong", dataset = "d1"]) => ({ term, source, dataset, weight })),
  stats: { datasets: 1, previewsRead: 0, previewsScanned: 0, historySchemas: 0, relatedProjects: 0 },
});
const unclear: Purpose = { archetype: "unclear", confidence: 0, evidence: [], runnerUp: null };
const decide = (e: ProjectEvidence) => classifyContext({ evidence: e, baseline: unclear, margin: 0 });
const rulesOf = (e: ProjectEvidence) => firedRules(e).map((f) => f.rule.id);

describe("followups T01: the T15 error patterns", () => {
  it("reads watched DeFi sites as monitoring, not finance", () => {
    const e = ev([["observed"], ["status"], ["site", "field", "strong", "d2"], ["uniswap", "value"], ["aave", "value"], ["morpho", "value"], ["swap", "value"]]);
    expect(decide(e)).toMatchObject({ archetype: "telemetry", subcategory: "monitoring" });
  });

  it("still reads trading on those sites as finance", () => {
    expect(rulesOf(ev([["swap"], ["uniswap", "value"], ["aave", "value"], ["status"]]))).not.toContain("site-monitoring");
    expect(decide(ev([["swap"], ["uniswap", "value"], ["aave", "value"], ["status"]])).archetype).toBe("finance");
  });

  it("reads licensed or sponsored creator clips as a marketplace", () => {
    expect(decide(ev([["clip", "name"], ["license"], ["price"], ["creator", "field", "strong", "d2"]]))).toMatchObject({ archetype: "marketplace", subcategory: "creator-content" });
    expect(decide(ev([["clip"], ["sponsor"], ["human"], ["verified"], ["budget", "field", "strong", "d2"]]))).toMatchObject({ archetype: "marketplace" });
  });

  it("names worker episodes with verdicts as agents instead of Unclear", () => {
    expect(decide(ev([["worker"], ["episode"], ["verdict"], ["outcome"]])).archetype).toBe("agents");
  });

  it("reads relief camp pledges as civic and grain dispatch as logistics", () => {
    expect(decide(ev([["district"], ["pledge"], ["urgency"], ["lat"], ["lng"]])).archetype).toBe("civic");
    expect(decide(ev([["shop", "name"], ["dispatch"], ["driver"], ["district"], ["dispatched", "value"]])).archetype).toBe("logistics");
  });

  it("treats `sha` and `swarm` as generic: no Files reading from them alone", () => {
    const e = ev([["sha"], ["swarm"], ["capability"]]);
    expect(hasFileEvidence(e)).toBe(false);
    expect(decide(e).archetype).not.toBe("files");
  });
});
