import type { Attribution, InferredName } from "@arkiv-agent/catalogue";
import { describe, expect, it } from "vitest";
import { compareNames, inferredOnly, labelSet, labelsFromKeys, nameRank, plainName, projectName } from "./project-name";

const W = "0x532c4f00000000000000000000000000000b047";
const inferred = (over: Partial<InferredName> = {}): InferredName =>
  ({ name: "Lookout", token: "lookout", from: "dataset-prefix", confidence: 0.85, examples: ["lookout.v0.alert"], agree: 3, of: 3, sharedWith: 0, ...over });
const creator = (i?: InferredName, wallet = W): Attribution =>
  ({ label: wallet, method: "creator", labelAttr: null, isPrefix: false, confidence: 0.6, conflictWallets: null, ...(i ? { inferred: i } : {}) });
const label = (l: string): Attribution => ({ label: l, method: "label", labelAttr: "project", isPrefix: false, confidence: 0.9, conflictWallets: null });

describe("projectName", () => {
  it("keeps labels and wallets as today", () => {
    expect(projectName(label("chainquest"))).toEqual({ kind: "label", key: "chainquest", text: "chainquest" });
    expect(projectName(creator())).toMatchObject({ kind: "wallet", key: W, text: "0x532c…b047" });
  });

  it("shows the wallet, never a weak guess, below the threshold (QA 15)", () => {
    expect(projectName(creator(inferred({ confidence: 0.4 }))).kind).toBe("wallet");
  });

  it("names an inferred project, keyed by its wallet", () => {
    const n = projectName(creator(inferred()));
    expect(n).toMatchObject({ kind: "inferred", key: W, text: "Lookout", suffix: null });
    expect(plainName(n)).toBe("≈ Lookout (inferred)");
    expect(plainName(n, true)).toBe("≈ Lookout");
  });

  it("adds a wallet suffix on a clash with a real label or another wallet (QA 13)", () => {
    expect(plainName(projectName(creator(inferred()), labelSet([label("Lookout")])), true)).toBe("≈ Lookout · 0x532c…");
    expect(projectName(creator(inferred({ sharedWith: 1 })))).toMatchObject({ kind: "inferred", suffix: "0x532c…" });
  });

  it("shows an unreadable label's inferred name marked, keyed by the label; a weak guess leaves the label (A34)", () => {
    const hex = "0x5f3a9c11d2";
    const n = projectName({ ...label(hex), inferred: inferred({ rawLabel: hex }) });
    expect(n).toMatchObject({ kind: "inferred", key: hex, text: "Lookout" });
    expect(plainName(n)).toBe("≈ Lookout (inferred)");
    expect(projectName({ ...label(hex), inferred: inferred({ rawLabel: hex, confidence: 0.4 }) })).toEqual({ kind: "label", key: hex, text: hex });
    expect(projectName({ ...label("axis"), inferred: inferred() })).toEqual({ kind: "label", key: "axis", text: "axis" });
  });
});

describe("nameRank (design/10 Search)", () => {
  const real = projectName(label("lookout"));
  const guess = projectName(creator(inferred()));
  it("ranks a real label above the same inferred name, prefixes and substrings after", () => {
    expect(nameRank(real, "Lookout")).toBe(0);
    expect(nameRank(guess, "lookout")).toBe(1);
    expect(nameRank(guess, "≈ look")).toBe(2);
    expect(nameRank(guess, "kou")).toBe(3);
    expect(nameRank(guess, "b047")).toBe(4);
  });
  it("matches the token and never the word inferred", () => {
    expect(nameRank(projectName(creator(inferred({ name: "Any%", token: "anypercent" }))), "anypercent")).toBe(1);
    expect(nameRank(guess, "inferred")).toBeNull();
  });
});

describe("compareNames", () => {
  it("sorts A–Z ignoring the ≈, wallets last (QA 12)", () => {
    const names = [projectName(creator(undefined, "0xaaaa00000000000000000000000000000000aaaa")), projectName(label("mergit")), projectName(creator(inferred())), projectName(label("axis"))];
    expect(names.sort(compareNames).map((n) => n.text)).toEqual(["axis", "Lookout", "mergit", "0xaaaa…aaaa"]);
  });
});

describe("stored aggregate rows (Insights, Financials)", () => {
  it("names a wallet row by its stored inferred name, keyed by the wallet, and leaves labels alone", () => {
    expect(inferredOnly({ project: W, isLabel: false, inferred: inferred() })).toMatchObject({ kind: "inferred", key: W, text: "Lookout" });
    expect(inferredOnly({ project: "alpha", isLabel: true, inferred: inferred() })).toBeNull();
    expect(inferredOnly({ project: "0x5f3a9c11d2", isLabel: true, inferred: inferred({ rawLabel: "0x5f3a9c11d2" }) })).toMatchObject({ kind: "inferred", key: "0x5f3a9c11d2" });
    expect(inferredOnly({ project: W, isLabel: false })).toBeNull();
    expect(inferredOnly({ project: W, isLabel: false, inferred: inferred({ confidence: 0.3 }) })).toBeNull();
  });
  it("takes real labels from project keys, skipping wallet keys, for the collision suffix", () => {
    const labels = labelsFromKeys(["Lookout", `0x${"ab".repeat(20)}`]);
    expect(labels).toEqual(new Set(["lookout"]));
    expect(inferredOnly({ project: W, isLabel: false, inferred: inferred() }, labels)?.suffix).toBe("0x532c…");
  });
});
