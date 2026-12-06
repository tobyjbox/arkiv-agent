import { describe, expect, it } from "vitest";
import { namedHubs } from "./hub-labels.ts";

const hub = (id: string, live: number) => ({ id, kind: "project", live });

describe("named hubs (A47)", () => {
  it("names the largest shown hubs, whatever their size", () => {
    const shown = [hub("a", 348), hub("b", 12), hub("c", 90), { id: "d1", kind: "dataset", live: 5000 }];
    expect([...namedHubs(shown, 30)].sort()).toEqual(["a", "b", "c"]);
    expect([...namedHubs(shown, 2)].sort()).toEqual(["a", "c"]);
  });
  it("ignores datasets, however large", () => {
    expect([...namedHubs([hub("a", 1), { id: "d", kind: "dataset", live: 9e6 }], 1)]).toEqual(["a"]);
  });
  it("breaks ties by id, so the set is the same whatever the input order", () => {
    const shown = [hub("z", 10), hub("m", 10), hub("a", 10), hub("big", 50)];
    expect([...namedHubs(shown, 2)].sort()).toEqual(["a", "big"]);
    expect([...namedHubs([...shown].reverse(), 2)].sort()).toEqual(["a", "big"]);
  });
  it("names none when max is 0 and does not change its input", () => {
    const shown = [hub("b", 1), hub("a", 2)];
    expect(namedHubs(shown, 0).size).toBe(0);
    expect(shown.map((n) => n.id)).toEqual(["b", "a"]);
  });
});
