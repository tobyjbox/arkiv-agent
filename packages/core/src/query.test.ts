import { describe, expect, it } from "vitest";
import type { AnyArkivClient } from "./client.ts";
import { entityCount, getEntityRow, isQueryName, keysQuery, pagedQuery, queryAll, queryPage, selectFor, strLiteral } from "./query.ts";
import { decodeValue } from "./rows.ts";

type Call = { method: string; params: unknown[] };

/** A client whose `request` answers from a script, recording what was sent. */
function fakeClient(answer: (call: Call) => unknown) {
  const calls: Call[] = [];
  const client = {
    request: async (call: Call) => {
      calls.push(call);
      const a = answer(call);
      if (a instanceof Error) throw a;
      return a;
    },
  } as unknown as AnyArkivClient;
  return { client, calls };
}

const Q = "$expiresAt > u64(10)";
const row = (n: number) => ({ key: `0x${n.toString(16).padStart(64, "0")}` });

describe("selectFor", () => {
  it("drops payload and contentType on Rabdi, keeps them on Tiramisu", () => {
    expect(selectFor("rabdi", ["owner", "payload", "contentType", "attributes"])).toEqual({ key: true, owner: true, attributes: true });
    expect(selectFor("tiramisu", ["payload", "contentType"])).toEqual({ key: true, payload: true, contentType: true });
  });
});

describe("queryPage", () => {
  it("caps the page size at each network's maximum", async () => {
    const { client, calls } = fakeClient(() => ({ data: [], blockNumber: "0x10" }));
    await queryPage(client, "rabdi", Q, { limit: 500 });
    await queryPage(client, "tiramisu", Q, { limit: 500 });
    await queryPage(client, "tiramisu", Q);
    expect(calls.map((c) => (c.params[1] as { limit: string }).limit)).toEqual(["0x64", "0xc8", "0xc8"]);
  });

  it("pages Tiramisu with an opaque token that pins the block the first page read", async () => {
    const { client, calls } = fakeClient((c) => {
      const cursor = (c.params[1] as { cursor?: string }).cursor;
      return cursor ? { data: [row(3)], blockNumber: "0x20" } : { data: [row(1), row(2)], blockNumber: "0x20", cursor: "abc" };
    });
    const first = await queryPage(client, "tiramisu", Q, { limit: 2, fields: ["owner"] });
    if (!first.ok) throw new Error("first page failed");
    expect(first.value.block).toBe(32n);
    expect(first.value.next).toMatch(/^[\w-]+$/);
    const second = await queryPage(client, "tiramisu", Q, { limit: 2, fields: ["owner"], page: first.value.next });
    expect(calls[0]?.params[0]).toBe(Q);
    expect(calls[1]?.params[1]).toMatchObject({ cursor: "abc", atBlock: "0x20" });
    expect(second.ok && second.value.next).toBe(null);
  });

  it("pages Rabdi by offset over a stable key order, at the head", async () => {
    const { client, calls } = fakeClient((c) => {
      const offset = Number((c.params[1] as { offset?: string }).offset ?? 0);
      return { data: offset < 4 ? [row(offset + 1), row(offset + 2)] : [row(5)], blockNumber: offset ? "0x21" : "0x20" };
    });
    const keys: string[] = [];
    for await (const p of queryAll(client, "rabdi", Q, { limit: 2 })) if (p.ok) keys.push(...p.value.rows.map((r) => r.key));
    expect(keys).toHaveLength(5);
    expect(calls.map((c) => [c.params[0], c.params[1]])).toEqual([
      [`${Q} ORDER BY $key ASC`, { select: { key: true }, limit: "0x2" }],
      [`${Q} ORDER BY $key ASC`, { select: { key: true }, limit: "0x2", offset: "0x2" }],
      [`${Q} ORDER BY $key ASC`, { select: { key: true }, limit: "0x2", offset: "0x4" }],
    ]);
  });

  it("keeps a query's own ORDER BY", () => {
    expect(pagedQuery("rabdi", `${Q} order by priority desc`)).toBe(`${Q} order by priority desc`);
    expect(pagedQuery("tiramisu", Q)).toBe(Q);
  });

  it("refuses a token it did not make, or one made for another query, fields or limit", async () => {
    const { client, calls } = fakeClient(() => ({ data: [row(1), row(2)], blockNumber: "0x1", cursor: "abc" }));
    expect(await queryPage(client, "rabdi", Q, { page: "not-a-token" })).toMatchObject({ ok: false, error: { kind: "page" } });
    const first = await queryPage(client, "tiramisu", Q, { limit: 2 });
    const next = first.ok ? first.value.next : null;
    expect(next).not.toBeNull();
    for (const other of [{ q: "x = str('y')", limit: 2 }, { q: Q, limit: 3 }, { q: Q, limit: 2, fields: ["owner"] as const }]) {
      const r = await queryPage(client, "tiramisu", other.q, { limit: other.limit, ...("fields" in other && { fields: other.fields }), page: next });
      expect(r).toMatchObject({ ok: false, error: { kind: "page" } });
    }
    expect(await queryPage(client, "rabdi", Q, { limit: 2, page: next })).toMatchObject({ ok: false, error: { kind: "page" } });
    expect(calls).toHaveLength(1);
  });

  it("refuses a past-block read on Rabdi, which keeps no past state", async () => {
    const { client, calls } = fakeClient(() => ({ data: [], blockNumber: "0x1" }));
    expect(await queryPage(client, "rabdi", Q, { block: 5n })).toMatchObject({ ok: false, error: { kind: "page", message: expect.stringMatching(/Rabdi keeps no past state/) } });
    await queryPage(client, "tiramisu", Q, { block: 5n });
    expect(calls.map((c) => c.params[1])).toEqual([{ select: { key: true }, limit: "0xc8", atBlock: "0x5" }]);
  });

  it("decodes rows by declared type, lowercasing hex", async () => {
    const { client } = fakeClient(() => ({
      blockNumber: "0x5",
      data: [{
        key: "0xABCD", owner: "0xFF00", createdAt: "0x220", expiresAt: "0x784f08", creationFlags: { raw: 0, readonly: false },
        attributeSchema: [{ name: "body", type: "bytes", indexed: false }, { name: "app", type: "str" }],
        attributes: [{ name: "app", type: "str", value: "x" }, { name: "n", type: "u64", value: "0x78" }, { name: "v", type: "i32", value: -2 }, { name: "ok", type: "bool", value: true }, { name: "body", type: "bytes", value: "0xAB" }],
      }],
    }));
    const r = await queryPage(client, "rabdi", Q, { fields: ["owner", "attributes", "attributeSchema"] });
    if (!r.ok) throw new Error("page failed");
    expect(r.value.rows[0]).toEqual({
      key: "0xabcd", owner: "0xff00", createdAt: 0x220n, expiresAt: 0x784f08n, creationFlags: 0,
      attributeSchema: [{ name: "body", type: "bytes", indexed: false }, { name: "app", type: "str", indexed: null }],
      attributes: [{ name: "app", type: "str", value: "x" }, { name: "n", type: "u64", value: 120n }, { name: "v", type: "i32", value: -2 }, { name: "ok", type: "bool", value: true }, { name: "body", type: "bytes", value: "0xab" }],
    });
  });

  it("returns node query errors with their code, and a bad response as an rpc error", async () => {
    // Shaped like viem's RpcRequestError: the full message repeats URL and body; `details` is the node's.
    const nodeError = Object.assign(new Error("RPC Request failed.\n\nURL: https://rpc.example\nRequest body: {...}"), { code: -32002, details: "!= is not part of the query language", shortMessage: "RPC Request failed." });
    const a = await queryPage(fakeClient(() => nodeError).client, "tiramisu", Q);
    expect(a).toEqual({ ok: false, error: { kind: "query", code: -32002, message: "!= is not part of the query language", query: Q } });
    const wrapped = Object.assign(new Error("An internal error was received."), { code: -32603, cause: nodeError });
    expect(await queryPage(fakeClient(() => wrapped).client, "tiramisu", Q)).toMatchObject({ ok: false, error: { kind: "rpc", message: "!= is not part of the query language" } });
    const b = await queryPage(fakeClient(() => ({ nope: true })).client, "rabdi", Q);
    expect(b).toMatchObject({ ok: false, error: { kind: "rpc" } });
  });
});

describe("queryAll", () => {
  it("walks every page at one block and stops", async () => {
    const pages = [{ data: [row(1)], blockNumber: "0x9", cursor: "p2" }, { data: [row(2)], blockNumber: "0x9", cursor: "p3" }, { data: [], blockNumber: "0x9", cursor: "p4" }];
    let i = 0;
    const { client, calls } = fakeClient(() => pages[i++]);
    const keys: string[] = [];
    for await (const p of queryAll(client, "tiramisu", Q)) if (p.ok) keys.push(...p.value.rows.map((r) => r.key));
    expect(keys).toHaveLength(2);
    expect(calls).toHaveLength(3);
  });
});

describe("getEntityRow and entityCount", () => {
  it("reads one entity, null when gone, and the live count", async () => {
    const { client } = fakeClient((c) => (c.method === "arkiv_getEntityCount" ? 216779 : c.params[0] === "0x01" ? { key: "0x01", owner: "0xAA" } : null));
    expect(await getEntityRow(client, "0x01")).toEqual({ ok: true, value: { key: "0x01", owner: "0xaa" } });
    expect(await getEntityRow(client, "0x02")).toEqual({ ok: true, value: null });
    expect(await entityCount(client)).toEqual({ ok: true, value: 216779n });
  });
});

describe("decodeValue", () => {
  it("keeps an unknown type's text instead of failing", () => {
    expect(decodeValue("vector", [1, 2])).toBe("1,2");
    expect(decodeValue("bytes32", "0xAA")).toBe("0xaa");
    expect(decodeValue("bool", "true")).toBe(true);
  });
});

describe("keysQuery (T11: read records by key, no payloads)", () => {
  const k = (n: number) => `0x${n.toString(16).padStart(64, "0")}`;
  it("ORs typed key literals, deduplicated and lowercase, in the grammar the 0.8 nodes take", () => {
    expect(keysQuery([k(1), k(1).replace("0x", "0X").toUpperCase().replace("0X", "0x"), k(2)])).toBe(`$key = key(${k(1)}) OR $key = key(${k(2)})`);
  });
  it("drops anything that isn't a 32-byte key, and gives null when nothing is left", () => {
    expect(keysQuery(["0x12", "kind = str('x')", k(3)])).toBe(`$key = key(${k(3)})`);
    expect(keysQuery(["nope"])).toBeNull();
  });
});

describe("names and str literals from chain data (security T07 L2)", () => {
  it("accepts names in the SDK grammar and refuses the rest", () => {
    expect(["kind", "arkiv.schema", "project_id", "a-b"].every(isQueryName)).toBe(true);
    expect(["", "$owner", "1kind", "kind) OR (1", "a b", "k".repeat(33)].some(isQueryName)).toBe(false);
  });

  it("doubles quotes and refuses what a str can't hold", () => {
    expect(strLiteral("it's")).toBe("str('it''s')");
    expect(strLiteral("x') OR kind = str('y")).toBe("str('x'') OR kind = str(''y')");
    expect(strLiteral("a\nb")).toBeNull();
    expect(strLiteral("x".repeat(129))).toBeNull();
  });
});
