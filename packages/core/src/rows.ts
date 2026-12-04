// Decoding `arkiv_query` / `arkiv_getEntity` rows from either node into one shape, checked at the
// boundary with zod. Values follow the declared type, never the value's shape.
import { z } from "zod";

export type Hex = `0x${string}`;
export type Field = "owner" | "creator" | "createdAt" | "updatedAt" | "expiresAt" | "creationFlags" | "attributes" | "attributeSchema" | "payload" | "contentType";

/** A decoded attribute value: `str`/`dec` text, `i32` number, `u64`/`u256` bigint, `bool`, and lowercase hex for `addr`, `key`, `bytes`. */
export type AttrValue = string | number | bigint | boolean;
export type Attr = { name: string; type: string; value: AttrValue };
/** `indexed` is null where the node does not say (Tiramisu indexes every attribute). */
export type SchemaEntry = { name: string; type: string; indexed: boolean | null };

export type EntityRow = {
  key: Hex;
  owner?: Hex; creator?: Hex;
  createdAt?: bigint; updatedAt?: bigint; expiresAt?: bigint;
  creationFlags?: number;
  attributes?: Attr[]; attributeSchema?: SchemaEntry[];
  /** Tiramisu only. Rabdi has no payload field (payloads are `bytes` attributes), so it stays undefined there. */
  payload?: Hex | null; contentType?: string | null;
};

const hex = z.string().regex(/^0x[0-9a-fA-F]*$/);
const quantity = hex.transform((v) => BigInt(v));
export const RpcEntity = z.object({
  key: hex, owner: hex.optional(), creator: hex.optional(),
  createdAt: quantity.optional(), updatedAt: quantity.optional(), expiresAt: quantity.optional(),
  creationFlags: z.union([z.number(), z.object({ raw: z.number() }).transform((f) => f.raw)]).optional(),
  attributes: z.array(z.object({ name: z.string(), type: z.string(), value: z.unknown() })).optional(),
  attributeSchema: z.array(z.object({ name: z.string(), type: z.string(), indexed: z.boolean().optional() })).optional(),
  payload: hex.nullable().optional(), contentType: z.string().nullable().optional(),
});
export const RpcPage = z.object({ data: z.array(RpcEntity), blockNumber: quantity, cursor: z.string().optional() });

/** Decodes a node value by its declared type. An unknown type keeps its text, so a new node type never fails a read. */
export function decodeValue(type: string, value: unknown): AttrValue {
  switch (type) {
    case "i32": return Number(value);
    case "u64": case "u256": return BigInt(value as string | number);
    case "bool": return value === true || value === "true";
    case "addr": case "key": case "bytes32": case "bytes": return String(value).toLowerCase();
    default: return String(value);
  }
}

export function toRow(e: z.infer<typeof RpcEntity>): EntityRow {
  const { attributes, attributeSchema, key, owner, creator, ...rest } = e;
  return {
    ...rest, key: key.toLowerCase() as Hex,
    ...(owner && { owner: owner.toLowerCase() as Hex }), ...(creator && { creator: creator.toLowerCase() as Hex }),
    ...(attributes && { attributes: attributes.map((a) => ({ name: a.name, type: a.type, value: decodeValue(a.type, a.value) })) }),
    ...(attributeSchema && { attributeSchema: attributeSchema.map((s) => ({ name: s.name, type: s.type, indexed: s.indexed ?? null })) }),
  } as EntityRow;
}
