// classification-followups T01: the T15 blind-check error patterns, on hand-made evidence.
import { describe, expect, it } from "vitest";
import { classifyContext, firedRules } from "../src/context.ts";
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

  it("doesn't call an app monitoring for a related project's probe and a status field", () => {
    expect(rulesOf(ev([["probe", "related", "supporting", "x"], ["status"], ["app", "field", "strong", "d2"], ["trader"]]))).not.toContain("site-monitoring");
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

  it("reads a team's spend receipts and digests as expenses", () => {
    expect(decide(ev([["receipt", "name"], ["spend"], ["digest", "field", "strong", "d2"], ["caption"], ["sha"], ["swarm"]]))).toMatchObject({ archetype: "finance", subcategory: "expenses" });
  });

  it("reads relief camp pledges as civic and grain dispatch as logistics", () => {
    expect(decide(ev([["district"], ["pledge"], ["urgency"], ["lat"], ["lng"]])).archetype).toBe("civic");
    expect(decide(ev([["shop", "name"], ["dispatch"], ["driver"], ["district"], ["dispatched", "value"]])).archetype).toBe("logistics");
  });

  it("lets any domain word outweigh `sha` and `swarm`, which still name Files when nothing else does", () => {
    expect(decide(ev([["sha"], ["swarm"], ["capability"]])).archetype).toBe("agents");
    expect(decide(ev([["sha"], ["swarm"]])).archetype).toBe("files");
  });
});
