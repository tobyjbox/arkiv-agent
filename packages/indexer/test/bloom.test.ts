import { ARKIV_ADDRESS } from "@arkiv-agent/core";
import { type Hex, hexToBytes } from "viem";
import { describe, expect, it } from "vitest";
import { bloomBits, inBloom, mayHoldEntityEvents } from "../src/bloom.ts";
import { bloomOf } from "./helpers.ts";

const PATCHED: Hex = "0xe986ee220b2d7947a009d9389d8400b2ac82d3b430a9f72700a0975d3d5a34fe";
const EXTENDED: Hex = "0x10dc3526654c9ba4e2370b1bfcbc0de087d141a5694b3d3305d37df7e6705d4b";
const CREATED: Hex = "0xb282d7c494b8899aa8015cd07be621530beb03409eb8c5e8fdc1411ba64356a5";
/** Rabdi block 300,001's logsBloom (30 bits set); one receipt in it logs EntityPatched and ExpiryExtended. */
const RABDI_300001: Hex = "0x00000000020000000004000000000020000000000002000000000000080000000000000000000000000000000200000000000000000000000000000000008000800000040000000008000000000000000000000000000200000000000000000000000000000000000010000000000000000000080100000000000000000000000000000000000000000000000420020000000000000020100000000000000010000000000000000000000000000100400000002000000000000400440000000000000000000000080000000000000000000000000000020000000000000000000000000000000000000000000000000000000000000000000000003000000000";

describe("logs bloom", () => {
  it("matches a real Rabdi block's bloom bit for bit", () => {
    const bloom = hexToBytes(RABDI_300001);
    for (const value of [ARKIV_ADDRESS, PATCHED, EXTENDED]) expect(inBloom(bloom, bloomBits(value))).toBe(true);
    expect(inBloom(bloom, bloomBits("0x0000000000000000000000000000000000000001"))).toBe(false);
    expect(mayHoldEntityEvents(RABDI_300001)).toBe(true);
  });

  it("rules a block out only when the registry or every entity event is missing", () => {
    expect(mayHoldEntityEvents(bloomOf([]))).toBe(false);
    expect(mayHoldEntityEvents(bloomOf([ARKIV_ADDRESS]))).toBe(false);
    expect(mayHoldEntityEvents(bloomOf([CREATED]))).toBe(false);
    expect(mayHoldEntityEvents(bloomOf(["0x0000000000000000000000000000000000000001", CREATED]))).toBe(false);
    expect(mayHoldEntityEvents(bloomOf([ARKIV_ADDRESS, CREATED]))).toBe(true);
  });

  it("never rules out a block it cannot read", () => {
    expect(mayHoldEntityEvents(null)).toBe(true);
    expect(mayHoldEntityEvents(undefined)).toBe(true);
    expect(mayHoldEntityEvents("0x00")).toBe(true);
  });
});
