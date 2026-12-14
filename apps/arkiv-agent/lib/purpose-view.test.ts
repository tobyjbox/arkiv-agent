import type { Purpose } from "@arkiv-agent/decode";
import { describe, expect, it } from "vitest";
import { purposeView } from "./purpose-view";

// An aggregate stored before classification-enhance S3 (decode:v1, no optional fields).
const OLD: Purpose = { archetype: "agents", confidence: 0.62, evidence: ["agent", "model"], runnerUp: "game" };

const STAGE2: Purpose = {
  archetype: "betting", confidence: 0.71, evidence: ["stake", "payout", "odds"], runnerUp: "finance",
  classifier: "context@1", subcategory: "price-predictions", strength: "strong",
  summary: "Records stakes, multipliers, outcomes and payouts: betting or predictions.",
  evidenceDetails: [
    { source: "name", term: "stake" }, { source: "field", term: "payout" }, { source: "attribute-value", term: "odds" },
    { source: "payload-field", term: "multiplier" }, { source: "payload-column", term: "multiplier" },
    { source: "related", term: "outcome" }, { source: "historical", term: "winner", dataset: "0xabc" },
  ],
  alternatives: [{ archetype: "finance", strength: "moderate" }, { archetype: "game", strength: "weak" }],
  baseline: { archetype: "finance", evidence: ["price"] },
};

describe("purposeView", () => {
  it("keeps today's text for an old decode:v1 aggregate", () => {
    expect(purposeView(OLD)).toEqual({
      label: "AI agents and compute", subcategory: null, measure: "62% of the evidence, then game or virtual world",
      summary: null, groups: [{ title: "Words in its names", terms: ["agent", "model"] }],
      empty: "Its names gave no clue.", alternatives: [], baseline: null,
    });
  });

  it("keeps today's text for a baseline@1 result and an Unclear without clues", () => {
    expect(purposeView({ ...OLD, classifier: "baseline@1" }).measure).toBe("62% of the evidence, then game or virtual world");
    const v = purposeView({ archetype: "unclear", confidence: 0, evidence: [], runnerUp: null });
    expect([v.measure, v.groups, v.empty]).toEqual([null, [], "Its names gave no clue."]);
  });

  it("shows a stage-2 result with a strength word and no percentage", () => {
    const v = purposeView(STAGE2);
    expect(v.label).toBe("Betting and predictions");
    expect(v.subcategory).toBe("price predictions");
    expect(v.measure).toBe("Strong evidence");
    expect(JSON.stringify(v)).not.toMatch(/%/);
    expect(v.summary).toBe(STAGE2.summary);
  });

  it("groups evidence by where it was found, once per term, without dataset ids", () => {
    expect(purposeView(STAGE2).groups).toEqual([
      { title: "In its names", terms: ["stake"] },
      { title: "In its field names", terms: ["payout"] },
      { title: "In its values", terms: ["odds"] },
      { title: "In its record contents", terms: ["multiplier"] },
      { title: "In related projects", terms: ["outcome"] },
      { title: "In its earlier records", terms: ["winner"] },
    ]);
    expect(JSON.stringify(purposeView(STAGE2))).not.toContain("0xabc");
  });

  it("lists alternatives and what the names alone suggested", () => {
    const v = purposeView(STAGE2);
    expect(v.alternatives).toEqual(["Finance (moderate)", "Game or virtual world (weak)"]);
    expect(v.baseline).toBe("Its names alone suggested finance.");
  });

  it("explains a stage-2 Unclear without a measure", () => {
    const v = purposeView({ archetype: "unclear", confidence: 0, evidence: [], runnerUp: "agents", classifier: "context@1", evidenceDetails: [], alternatives: [{ archetype: "agents", strength: "moderate" }], baseline: { archetype: "agents", evidence: ["model"] } });
    expect(v.measure).toBeNull();
    expect(v.empty).toBe("Its data points more than one way, so it stays unclear.");
    expect(v.alternatives).toEqual(["AI agents and compute (moderate)"]);
    expect(v.baseline).toBe("Its names alone suggested AI agents and compute.");
  });

  it("says nothing pointed anywhere for a stage-2 Unclear with no evidence and no rivals (most Unclear results)", () => {
    const v = purposeView({ archetype: "unclear", confidence: 0, evidence: [], runnerUp: null, classifier: "context@1", evidenceDetails: [] });
    expect([v.measure, v.groups, v.alternatives, v.baseline]).toEqual([null, [], [], null]);
    expect(v.empty).toBe("Nothing in its names, fields, values or records pointed to a purpose.");
  });
});
