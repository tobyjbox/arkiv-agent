import { and, render } from "@arkiv-network/sdk/query";
import type { Predicate } from "./snippet.ts";

/** Rabdi pages hold at most 100 rows (SDK 1.0 MAX_LIMIT; docs/rabdi-spike.md). */
export const RABDI_PAGE_LIMIT = 100;

const QUERY_FNS = ["and", "or", "eq", "gt", "gte", "lt", "lte", "startsWith"];
const VALUE_FNS = ["str", "addr", "i32", "u64", "u256", "dec", "key"];

/**
 * The same predicates as SDK 1.0 code for Rabdi: `rabdi({ accessKey })`, values from `schema`,
 * `limit` at most 100 and `offset` paging. Rabdi has no NOT, and a filter on an attribute some
 * records carry unindexed matches nothing, so either one gets an explanation instead of code.
 * The query string is the one Tiramisu's SDK renders: Rabdi parses it the same (spike, all but NOT).
 */
export function rabdiSnippet(preds: Predicate[], unindexed: readonly string[] = [], limit = 50): { typescript: string; query: string } {
  if (!preds.length) return { typescript: "// This dataset has no queryable attributes.", query: "" };
  if (preds.some((p) => /(^|[^\w$])not\(/.test(p.code))) {
    return { typescript: "// Rabdi can't read this dataset back with one query yet: it is picked out by attributes its records lack, and Rabdi's query language has no NOT.", query: "" };
  }
  const blocked = unindexed.filter((n) => preds.some((p) => p.code.includes(`${JSON.stringify(n)},`)));
  if (blocked.length) {
    return { typescript: `// Rabdi can't filter on ${blocked.map((n) => `'${n.replace(/\s+/g, " ")}'`).join(", ")}: some records carry it unindexed, so the query would match nothing.`, query: "" };
  }
  const query = render(preds.length === 1 ? preds[0]!.expr : and(preds.map((p) => p.expr)));
  const where = preds.length === 1 ? preds[0]!.code : `and(\n      ${preds.map((p) => p.code).join(",\n      ")},\n    )`;
  const uses = (f: string) => new RegExp(`(^|[^\\w$])${f}\\(`).test(where);
  const valueFns = VALUE_FNS.filter(uses);
  const typescript = `// SDK 1.0 · Rabdi
import { createPublicClient } from "@arkiv-network/sdk";
import { rabdi } from "@arkiv-network/sdk/chains";
import { ${["asc", ...QUERY_FNS.filter(uses)].join(", ")} } from "@arkiv-network/sdk/query";
${valueFns.length ? `import { ${valueFns.join(", ")} } from "@arkiv-network/sdk/schema";\n` : ""}import { http } from "viem";

// Rabdi's public endpoint takes an access key (hub.arkiv.network); keep it out of source control.
const client = createPublicClient({ chain: rabdi({ accessKey: process.env.ARKIV_RABDI_ACCESS_KEY! }), transport: http() });

// At most ${RABDI_PAGE_LIMIT} rows a page; sort by $key so offset pages line up.
const page = await client
  .select({ $key: true, $owner: true })
  .where(${where})
  .orderBy(asc("$key"))
  .limit(${Math.min(limit, RABDI_PAGE_LIMIT)})
  .offset(0)
  .fetch();

console.log(page.entities.length, "records");
`;
  return { typescript, query };
}
