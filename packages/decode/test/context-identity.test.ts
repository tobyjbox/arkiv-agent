// classification-identity T01: words for how a record is vouched for don't outvote what it is about. Hand-made evidence.
import { describe, expect, it } from "vitest";
import { classifyContext, firedRules } from "../src/context.ts";
import type { EvidenceTerm, ProjectEvidence } from "../src/evidence.ts";
import { GENERIC } from "../src/evidence.ts";
import { classifyPurpose, rankVotes, voteMargin } from "../src/purpose.ts";

type Row = [term: string, source?: EvidenceTerm["source"], dataset?: string];
const ev = (terms: Row[], datasets = 1): ProjectEvidence => ({
  project: "p",
  terms: terms.map(([term, source = "field", dataset = "d1"]) => ({ term, source, dataset, weight: GENERIC.has(term) ? "weak" : "strong" })),
  stats: { datasets, previewsRead: 0, previewsScanned: 0, historySchemas: 0, relatedProjects: 0 },
});
/** Both stages, as the decode runs them: names and fields vote first. */
const decide = (terms: Row[], datasets?: number) => {
  const ranked = rankVotes(terms.filter(([, s = "field"]) => s === "name" || s === "field").map(([t]) => t));
  return classifyContext({ evidence: ev(terms, datasets), baseline: classifyPurpose([], ranked), margin: voteMargin(ranked) });
};

describe("stage 1: vouching words alone are no vote for identity", () => {
  it("gives no identity vote to attestation, verifier and witness", () => {
    expect(rankVotes(["attestation", "verifier", "witness"])).toEqual([]);
    expect(classifyPurpose(["attestation", "verifier", "witness", "worker", "job"]).archetype).toBe("agents");
  });

  it("counts them next to a word for identity itself", () => {
    expect(classifyPurpose(["credential", "issuer", "proof"])).toMatchObject({ archetype: "identity", evidence: ["credential", "issuer", "proof"] });
  });
});

describe("stage 2: subject words decide over vouching words", () => {
  it("reads witnessed wage and ration inspections by their subject", () => {
    expect(decide([["witness", "name"], ["attestation", "name"], ["verifier", "name"], ["inspector"], ["licence", "value"], ["notice"]]).archetype).toBe("registry");
  });

  it("reads malicious-package reports and disclosure cases as registries", () => {
    expect(decide([["ens"], ["revoked"], ["malicious"], ["sha"]]).archetype).toBe("registry");
    expect(decide([["grant", "name"], ["withdrawn", "value"], ["researcher", "value"], ["disclosed", "value"]]).archetype).toBe("registry");
  });

  it("reads trusted agents as agents, and a claimed delivery incident as logistics", () => {
    expect(decide([["trust", "name"], ["issuer"], ["verifier"], ["agent", "name"], ["mcp", "value"]]).archetype).toBe("agents");
    expect(decide([["claim", "value"], ["trust", "name"], ["delivery", "value"], ["vehicle"]]).archetype).toBe("logistics");
  });

  it("reads a service canary as telemetry", () => {
    expect(decide([["witness", "name"], ["issuer", "name"], ["canary"]]).archetype).toBe("telemetry");
  });

  it("decides on a lone subject word even when the dataset cap shrinks its lead below a point", () => {
    expect(decide([["revocation", "name"], ["severity", "field", "d2"], ["sha", "field", "d3"]], 3).archetype).toBe("registry");
  });
});

describe("genuine identity stays identity", () => {
  it("keeps credentials, consent and nullifiers, with their vouching words at full weight", () => {
    expect(decide([["credential"], ["issuer"], ["revoked"], ["price"]])).toMatchObject({ archetype: "identity" });
    expect(decide([["nullifier"], ["claim", "name"], ["verified", "value"], ["ticket", "name"]]).archetype).toBe("identity");
  });

  it("names an attestation service identity, as weak, when nothing else is readable", () => {
    expect(decide([["attestation", "name"], ["claim"], ["verifier"]])).toMatchObject({ archetype: "identity", strength: "weak" });
    expect(decide([["claim", "name"]], 3)).toMatchObject({ archetype: "identity", strength: "weak" });
  });

  it("keeps several vouching words over one subject word that scores no more", () => {
    expect(decide([["attestation", "name"], ["claim", "name"], ["issued", "value"], ["verdict"]]).archetype).toBe("identity");
  });

  it("reads access granted and refused as consent, but not a grant alone", () => {
    const e: Row[] = [["grant"], ["refusal", "name"], ["asker", "field", "d2"], ["doc"], ["severity"], ["vault"]];
    expect(decide(e)).toMatchObject({ archetype: "identity", subcategory: "consent" });
    expect(firedRules(ev([["grant"], ["withdrawn", "value"], ["researcher", "value"]])).map((f) => f.rule.id)).not.toContain("access-consent");
  });

  it("is deterministic whatever the term order", () => {
    const rows: Row[] = [["trust", "name"], ["agent", "name"], ["claim"], ["mcp", "value"], ["severity"]];
    expect(decide([...rows].reverse())).toEqual(decide(rows));
  });
});
