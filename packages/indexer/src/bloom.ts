// Ethereum's 2048-bit logs bloom (yellow paper §4.3.1): each log adds its address and topics, each
// value setting 3 bits taken from its keccak256. A bloom can say "maybe" for a value no log carried,
// but never "no" for one a log did, so a block whose bloom lacks a value has no log carrying it.
import { ENTITY_EVENTS_ABI } from "@arkiv-network/sdk";
import { ARKIV_ADDRESS } from "@arkiv-agent/core";
import { type Hex, hexToBytes, keccak256, toEventSelector } from "viem";

/** The 3 bit positions (0 = lowest bit of the last byte) a value sets in a bloom. */
export function bloomBits(value: Hex): readonly number[] {
  const hash = hexToBytes(keccak256(value));
  return [0, 2, 4].map((i) => ((hash[i]! << 8) | hash[i + 1]!) & 2047);
}

/** Whether all of a value's bits are set: false means no log in the block carries it. */
export function inBloom(bloom: Uint8Array, bits: readonly number[]): boolean {
  return bits.every((bit) => (bloom[255 - (bit >> 3)]! & (1 << (bit & 7))) !== 0);
}

const REGISTRY_BITS = bloomBits(ARKIV_ADDRESS);
const EVENT_BITS = ENTITY_EVENTS_ABI.filter((e) => e.type === "event").map((e) => bloomBits(toEventSelector(e)));

/**
 * Whether a block can hold an entity event: its bloom has the registry address and at least one
 * entity event signature. A missing or malformed bloom can't rule anything out, so it says yes.
 */
export function mayHoldEntityEvents(logsBloom: Hex | null | undefined): boolean {
  if (!logsBloom || logsBloom.length !== 2 + 512) return true;
  const bloom = hexToBytes(logsBloom);
  return inBloom(bloom, REGISTRY_BITS) && EVENT_BITS.some((bits) => inBloom(bloom, bits));
}
