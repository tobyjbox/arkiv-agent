import { describe, expect, it } from "vitest";
import { DISPLAY_MIN, displayName, inferProjectName, isReadableLabel, withInferredNames } from "../src/infer-name.ts";
import type { Dataset, SchemaField } from "../src/types.ts";

const ds = (name: string, schema: SchemaField[] = [], nameSource: Dataset["nameSource"] = "discriminator") => ({ name, nameSource, schema });
const str = (name: string, examples: string[]): SchemaField => ({ name, type: "str", presence: 1, examples });
const nameOf = (r: ReturnType<typeof inferProjectName>) => ("name" in r ? r.name : null);

describe("inferProjectName (T29 rules)", () => {
  it("names a project from the prefix its datasets share, versions dropped", () => {
    const r = inferProjectName([ds("lookout.v0.alert"), ds("lookout.v0.bounty"), ds("lookout.v0.stake")]);
    expect(r).toMatchObject({ token: "lookout", from: "dataset-prefix", confidence: 0.85, agree: 3, of: 3 });
    expect("name" in r && r.examples).toEqual(["lookout.v0.alert", "lookout.v0.bounty", "lookout.v0.stake"]);
  });

  it("drops stage words and keeps known spellings", () => {
    expect(nameOf(inferProjectName([ds("dutube-poc.ratings.v1"), ds("dutube-poc.comments.v1")]))).toBe("Dutube");
    expect(nameOf(inferProjectName([ds("blind-report.denuncia")]))).toBe("Blind Report");
    expect(displayName("axis")).toBe("AXIS");
    expect(displayName("anypercent")).toBe("Any%");
    expect(displayName("autonex")).toBe("AutoNex");
  });

  it("refuses Stryde's wallet rather than naming it after idx_ (T29 miss)", () => {
    expect(nameOf(inferProjectName([ds("idx_event"), ds("stryde_route_archive"), ds("follow"), ds("idx_checkpoint"), ds("post")]))).toBeNull();
  });

  it("trusts a lone _ head only when it is the project's only dataset, and then as a hint", () => {
    expect(nameOf(inferProjectName([ds("season_contribution"), ds("club_record")]))).toBeNull();
    const only = inferProjectName([ds("bagseven_grants")]);
    expect(only).toMatchObject({ name: "Bagseven", confidence: 0.4 });
    expect("confidence" in only && only.confidence < DISPLAY_MIN).toBe(true);
    expect(inferProjectName([ds("paypilot.payment_episodes")])).toMatchObject({ name: "Paypilot", confidence: 0.6 });
  });

  it("refuses event names and generic heads", () => {
    expect(inferProjectName([ds("ethglobal-2026.quote"), ds("ethglobal-2026.listing")])).toEqual({ reason: "prefix ethglobal-2026 is generic or names an event" });
    expect(nameOf(inferProjectName([ds("receipts-ethglobal-mumbai.receipt.v2")]))).toBeNull();
    expect(nameOf(inferProjectName([ds("golem_blog_post_v1"), ds("golem_blog_site_v1")]))).toBeNull();
    expect(nameOf(inferProjectName([ds("app.config"), ds("app.user")]))).toBeNull();
  });

  it("ignores attribute-named datasets", () => {
    expect(inferProjectName([ds("ag.h · ag.kind · ag.nid", [], "schema")])).toEqual({ reason: "datasets are named by their attributes only" });
  });

  it("falls back to a shared ENS parent, then to one app id", () => {
    const ens = inferProjectName([ds("node", [str("ens", ["bkc-01.prananet.eth", "andheri-01.prananet.eth"])], "schema")]);
    expect(ens).toMatchObject({ name: "Prananet", from: "ens", confidence: 0.5 });
    const app = inferProjectName([ds("revision", [str("app_id", ["intrnet-arkive-v1", "intrnet-arkive-v1"])])]);
    expect(app).toMatchObject({ name: "Intrnet", from: "app-attr", confidence: 0.5, examples: ["intrnet-arkive-v1"] });
  });
});

describe("withInferredNames", () => {
  const project = (label: string, method: "label" | "creator") => ({ label, method, labelAttr: method === "label" ? "project" : null, isPrefix: false, confidence: 0.55, conflictWallets: null });
  const dataset = (name: string, p: ReturnType<typeof project>) => ({ ...ds(name), project: p }) as unknown as Dataset;
  const a = "0x" + "a".repeat(40), b = "0x" + "b".repeat(40), c = "0x" + "c".repeat(40);

  it("names each wallet once, counts wallets sharing the name, and leaves label and labels alone", () => {
    const out = withInferredNames([
      dataset("haven.file", project(a, "creator")), dataset("haven.roster", project(a, "creator")),
      dataset("haven.keycopy", project(b, "creator")),
      dataset("ag.h · ag.kind", project(c, "creator")),
      dataset("haven.file", project("haven", "label")),
    ]);
    expect(out.map((d) => d.project.inferred?.name ?? null)).toEqual(["Haven", "Haven", "Haven", null, null]);
    expect(out[0]!.project.inferred).toMatchObject({ sharedWith: 1, agree: 2, of: 2, confidence: 0.85 });
    expect(out[2]!.project.inferred).toMatchObject({ sharedWith: 1, confidence: 0.6 });
    expect(out.map((d) => d.project.label)).toEqual([a, a, b, c, "haven"]);
    expect(out[4]!.project.inferred).toBeUndefined();
  });

  it("names an unreadable label once per label (A34), keeps the raw label and identity, never a readable one", () => {
    const hex = "0x5f3a9c11d2", uuid = "3f2b8c1e-9a4d-4e2b-8f6a-1c2d3e4f5a6b";
    const out = withInferredNames([
      dataset("lookout.alert", project(hex, "label")), dataset("lookout.signal", project(hex, "label")),
      dataset("haven.file", project(uuid, "label")),
      dataset("lookout.alert", project("axis", "label")),
    ]);
    expect(out.map((d) => d.project.inferred?.token ?? null)).toEqual(["lookout", "lookout", "haven", null]);
    expect(out[0]!.project.inferred).toMatchObject({ rawLabel: hex, sharedWith: 0, agree: 2, of: 2 });
    expect(out[2]!.project.inferred).toMatchObject({ rawLabel: uuid });
    expect(out.map((d) => d.project.label)).toEqual([hex, hex, uuid, "axis"]);
  });
});

describe("isReadableLabel (A34)", () => {
  it("keeps names, words with separators, versions and short tokens readable", () => {
    for (const l of ["axis", "lookout-arkiv", "crossfare", "Lookout", "arkiv-graph-social-v3", "r_0_*", "haven", "ens.eth", "deadbeef", "my-app-2024-12-01", "kinetic_v2", "web3"])
      expect(isReadableLabel(l), l).toBe(true);
  });
  it("flags addresses, hex, UUIDs and long hash-like tokens", () => {
    for (const l of ["0x5f3a9c", "0x" + "a".repeat(40), "a1b2c3d4e5f6", "3f2b8c1e-9a4d-4e2b-8f6a-1c2d3e4f5a6b", "3f2b8c1e9a4d4e2b8f6a1c2d3e4f5a6b", "QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG"])
      expect(isReadableLabel(l), l).toBe(false);
  });
});
