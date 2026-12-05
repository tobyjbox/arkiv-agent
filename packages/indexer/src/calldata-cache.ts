import type { Hex } from "viem";

/** Keep recent backfill input in memory, with separate bounds for payload size and map overhead. */
export function createCalldataCache({ maxBytes = 32 * 1024 * 1024, maxEntries = 16_384 } = {}) {
  const inputs = new Map<Hex, Hex>();
  let bytes = 0;
  const sizeOf = (tx: Hex, input: Hex) => 2 * (tx.length + input.length);

  return {
    get: (tx: Hex) => inputs.get(tx),
    remember(batch: ReadonlyMap<Hex, Hex>) {
      for (const [tx, input] of batch) {
        const size = sizeOf(tx, input);
        if (size > maxBytes || maxEntries < 1 || inputs.has(tx)) continue;
        while (bytes + size > maxBytes || inputs.size >= maxEntries) {
          const [oldTx, oldInput] = inputs.entries().next().value!;
          inputs.delete(oldTx);
          bytes -= sizeOf(oldTx, oldInput);
        }
        inputs.set(tx, input);
        bytes += size;
      }
    },
  };
}
