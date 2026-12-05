import { describe, expect, it } from "vitest";
import type { Dataset, Member } from "@arkiv-agent/catalogue";
import { classifyProjectContacts } from "./contacts.ts";

const wallet = "0x123";
const projects = new Map([[wallet, "demo-project"]]);
const sample = (kind: string, attributes: Record<string, string>) => {
  const dataset = {
    id: "d", isLoadGenerator: false, discriminator: { name: "arkiv.schema", value: kind },
    project: { label: "demo-project", method: "label", labelAttr: "project", isPrefix: false, confidence: 1, conflictWallets: null },
    schema: Object.keys(attributes).map((name) => ({ name, type: "str", presence: 1, examples: [] })),
  } satisfies Pick<Dataset, "id" | "project" | "discriminator" | "schema" | "isLoadGenerator">;
  const member = { owner: wallet, status: "live", attrs: new Map(Object.entries(attributes).map(([name, value]) => [name, { type: "str", value }])) } satisfies Pick<Member, "owner" | "status" | "attrs">;
  return { dataset, member };
};

describe("project contact classifier", () => {
  it.each([
    ["record", { project_contact_name: "Ada Lovelace", projectOwnerName: "Grace Hopper" }, "Ada", "contact"],
    ["project-maintainer-v1", { given_name: "Renée" }, "Renée", "maintainer"],
    ["project_profile", { role: "owner", name: "Jean-Luc Picard" }, "Jean-Luc", "owner"],
  ])("extracts the first name from %s", (kind, attributes, firstName, role) => {
    const { dataset, member } = sample(kind, attributes as Record<string, string>);
    expect(classifyProjectContacts([dataset], new Map([["d", [member]]]), projects).get("demo-project")).toEqual({ firstName, role });
  });

  it.each([
    ["file", { owner_name: "Ada Lovelace" }],
    ["project-contact", { first_name: "person@example.com" }],
    ["project-profile", { display_name: "The Project Team" }],
    ["project-contact", { first_name: "Grace", contactName: "Ada" }],
  ])("leaves %s blank when the evidence is unrelated, invalid or disputed", (kind, attributes) => {
    const { dataset, member } = sample(kind, attributes as Record<string, string>);
    expect(classifyProjectContacts([dataset], new Map([["d", [member]]]), projects).size).toBe(0);
  });
});
