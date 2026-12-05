import { describe, expect, it } from "vitest";
import { datasetPredicates } from "./snippet.ts";
import { rabdiSnippet } from "./snippet-rabdi.ts";

const project = { method: "label", labelAttr: "app", label: "notes", isPrefix: false } as never;

describe("rabdiSnippet", () => {
  it("writes SDK 1.0 code with the Rabdi chain, schema values and a 100-row cap", () => {
    const s = rabdiSnippet(datasetPredicates({ project, discriminator: { name: "kind", value: "note" }, shape: null, unqueryable: null }), [], 500);
    expect(s.typescript).toContain("// SDK 1.0 · Rabdi");
    expect(s.typescript).toContain('rabdi({ accessKey');
    expect(s.typescript).toContain('import { str } from "@arkiv-network/sdk/schema"');
    expect(s.typescript).toContain(".limit(100)");
    expect(s.typescript).toContain(".offset(0)");
    expect(s.query).toBe("app = str('notes') AND kind = str('note')");
  });
  it("explains instead of emitting NOT", () => {
    const s = rabdiSnippet(datasetPredicates({ project, discriminator: null, shape: { has: [], lacks: [{ name: "done", type: "u64" }] }, unqueryable: null }));
    expect(s.typescript).toMatch(/has no NOT/);
    expect(s.query).toBe("");
  });
  it("refuses a filter on an unindexed attribute", () => {
    const s = rabdiSnippet(datasetPredicates({ project, discriminator: { name: "kind", value: "note" }, shape: null, unqueryable: null }), ["kind"]);
    expect(s.typescript).toMatch(/can't filter on 'kind'/);
  });
});
