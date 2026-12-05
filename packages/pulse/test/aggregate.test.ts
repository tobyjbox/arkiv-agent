import { describe, expect, it } from "vitest";
import { type ActivityRow, aggregatePulse, cohortsOn, type EventCohort } from "../src/aggregate.ts";

const day0 = 20_000;
const row = (d: number, wallet: string, writes = 1): ActivityRow => ({ day: day0 + d, wallet, writes });
const iso = (d: number) => new Date((day0 + d) * 86_400_000).toISOString().slice(0, 10);
const base = {
  projectOf: new Map([["0xa", "alpha"], ["0xb", "beta"], ["0xc", "gamma"]]),
  loadWallets: new Set(["0xload"]),
  includeLoad: false,
  firstDay: day0,
};

describe("aggregatePulse", () => {
  const rows = [row(0, "0xa", 3), row(8, "0xa"), row(1, "0xb"), row(2, "0xc"), row(16, "0xc"), row(5, "0xload", 1000), row(9, "0xanon", 2)];

  it("leaves load generators out unless asked, and counts labelled projects only", () => {
    const p = aggregatePulse({ ...base, rows, period: 30, today: day0 + 20 });
    expect(p.totals).toEqual({ writes: 3 + 1 + 1 + 1 + 1 + 2, wallets: 4, projects: 3, newProjects: 3 });
    expect(aggregatePulse({ ...base, rows, includeLoad: true, period: 30, today: day0 + 20 }).totals.writes).toBe(1009);
    expect(p.projects.map((x) => x.project)).toContain("0xanon");
  });

  it("marks each window wrote / didn't / not closed, and counts retention over closed windows only", () => {
    const p = aggregatePulse({ ...base, rows, period: 30, today: day0 + 20 });
    const cohort = p.cohorts[0]!;
    const marks = Object.fromEntries(cohort.projects.map((x) => [x.project, x.marks]));
    expect(marks.alpha).toEqual({ d7: true, d14: null, d30: null });
    expect(marks.beta).toEqual({ d7: false, d14: null, d30: null });
    expect(marks.gamma).toEqual({ d7: false, d14: true, d30: null });
    // D7 closed for all three (day 20 > day0+13+2); D14 closed for none: gamma's write is not counted yet.
    expect(cohort.retention.d7).toEqual({ wrote: 1, reached: 3 });
    expect(cohort.retention.d14).toEqual({ wrote: 0, reached: 0 });
  });

  it("reports days before the chain started and no previous period", () => {
    const p = aggregatePulse({ ...base, rows, period: 30, today: day0 + 20 });
    expect(p.missingDays).toBe(9);
    expect(p.days).toHaveLength(21);
    expect(p.previous).toBeNull();
    expect(aggregatePulse({ ...base, rows, period: 7, today: day0 + 20 }).previous).not.toBeNull();
  });

  it("scores event cohorts from the event day, with silent projects as not writing", () => {
    const p = aggregatePulse({ ...base, rows, period: 30, today: day0 + 20, events: [{ id: "e", label: "Event", day: iso(0), source: "test", network: "tiramisu", projects: ["alpha", "nobody"] }] });
    expect(p.events[0]!.retention.d7).toEqual({ wrote: 1, reached: 2 });
  });

  it("shows each network only its own event cohorts", () => {
    const all: EventCohort[] = [
      { id: "t", label: "On Tiramisu", day: iso(0), source: "test", network: "tiramisu", projects: ["alpha"] },
      { id: "r", label: "On Rabdi", day: iso(0), source: "test", network: "rabdi", projects: ["beta"] },
    ];
    const ids = (network: string) => aggregatePulse({ ...base, rows, period: 30, today: day0 + 20, events: cohortsOn(all, network) }).events.map((e) => e.id);
    expect(ids("tiramisu")).toEqual(["t"]);
    expect(ids("rabdi")).toEqual(["r"]);
  });

  it("matches a wallet member to its creator-grouped project, and a named member to all its wallets", () => {
    const creator = `0x${"d".repeat(40)}`;
    const p = aggregatePulse({ ...base, rows: [...rows, row(9, creator)], period: 30, today: day0 + 20, events: [{
      id: "e", label: "Event", day: iso(2), source: "test", network: "rabdi",
      // The creator wallet has no label (a creator-grouped project), written in any case; "Team" is
      // two labelled wallets (beta, gamma) under one name.
      projects: [creator.toUpperCase().replace("0X", "0x"), { name: "Team", wallets: ["0xb", "0xc"], search: "team." }],
    }] });
    const [solo, team] = p.events[0]!.projects;
    expect(solo).toMatchObject({ firstDay: day0 + 9, marks: { d7: true, d14: null } });
    // Team's days are 1 (0xb), 2 and 16 (0xc): D7 (days 9-15 after day 2) had no write, D14 has one.
    expect(team).toMatchObject({ project: "Team", search: "team.", firstDay: day0 + 1, marks: { d7: false, d14: true } });
  });

  it("carries a wallet project's inferred name for display, keeping the wallet as its key and the counts unchanged", () => {
    const wallet = "0x" + "ab".repeat(20);
    const name = { name: "Lookout", token: "lookout", from: "dataset-prefix" as const, confidence: 0.85, examples: [], agree: 2, of: 2, sharedWith: 0 };
    const rows = [row(1, wallet, 5), row(2, "0xa")];
    const inferredOf = new Map([[wallet, name], ["0xa", name]]);
    const named = aggregatePulse({ ...base, rows, inferredOf, period: 30, today: day0 + 20,
      events: [{ id: "e", label: "Event", day: iso(0), source: "test", network: "tiramisu", projects: [wallet, "alpha"] }] });
    const plain = aggregatePulse({ ...base, rows, period: 30, today: day0 + 20,
      events: [{ id: "e", label: "Event", day: iso(0), source: "test", network: "tiramisu", projects: [wallet, "alpha"] }] });
    expect(named.projects.find((p) => p.project === wallet)).toMatchObject({ isLabel: false, inferred: name });
    expect(named.projects.find((p) => p.isLabel)?.inferred).toBeUndefined();
    expect(named.events[0]!.projects.map((p) => p.inferred?.name ?? null)).toEqual(["Lookout", null]);
    expect({ ...named.totals, cohorts: named.cohorts }).toEqual({ ...plain.totals, cohorts: plain.cohorts });
    expect(named.events[0]!.retention).toEqual(plain.events[0]!.retention);
  });

  it("carries an unreadable label's inferred name under label:<label> (A34), keyed by the label", () => {
    const name = { name: "Lookout", token: "lookout", from: "dataset-prefix" as const, confidence: 0.85, examples: [], agree: 2, of: 2, sharedWith: 0, rawLabel: "alpha" };
    const out = aggregatePulse({ ...base, rows: [row(2, "0xa")], inferredOf: new Map([["label:alpha", name]]), period: 30, today: day0 + 20 });
    expect(out.projects.find((p) => p.isLabel)).toMatchObject({ project: "alpha", inferred: name });
  });
});
