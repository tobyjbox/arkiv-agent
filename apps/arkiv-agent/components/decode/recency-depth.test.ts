import { describe, expect, it } from "vitest";
import { createRecencyDepthForce, writeDepth } from "./recency-depth";

const head = 1_000_000;
const week = 302_400;

describe("map depth by write recency", () => {
  it("gives recent writes more depth, with a bounded range", () => {
    expect(writeDepth(head, head)).toBe(120);
    expect(writeDepth(head, head + 1)).toBe(120);
    expect(writeDepth(head, head - 1_800)).toBeLessThan(120);
    expect(writeDepth(head, head - 1_800)).toBeGreaterThan(writeDepth(head, head - 43_200));
    expect(writeDepth(head, head - week)).toBe(-120);
    expect(writeDepth(head, head - 2 * week)).toBe(-120);
  });

  it("pulls datasets with their project and skips projects without recency", () => {
    const hub = { project: "recent", z: 20, vz: 0 };
    const dataset = { project: "recent", z: 20, vz: 0 };
    const older = { project: "old", z: 20, vz: 0 };
    const legacy = { project: "legacy", z: 20, vz: 0 };
    const force = createRecencyDepthForce();
    force.initialize([hub, dataset, older, legacy]);
    force.setTargets([
      { kind: "project", project: "recent", lastWriteBlock: head },
      { kind: "dataset", project: "recent", lastWriteBlock: head - week },
      { kind: "project", project: "old", lastWriteBlock: head - week },
      { kind: "project", project: "legacy" },
    ], head);
    force(0.5);
    expect(hub.vz).toBeGreaterThan(0);
    expect(dataset.vz).toBe(hub.vz);
    expect(older.vz).toBeLessThan(0);
    expect(legacy.vz).toBe(0);

    const velocities = [hub, dataset, older, legacy].map(({ vz }) => vz);
    force.setTargets([{ kind: "project", project: "recent" }], head);
    force(0.5);
    expect([hub, dataset, older, legacy].map(({ vz }) => vz)).toEqual(velocities);
  });
});
