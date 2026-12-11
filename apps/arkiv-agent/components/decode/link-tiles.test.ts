import { describe, expect, it } from "vitest";
import { linkTiles, NOT_CHECKED } from "./link-tiles";

const s = { refs: 400, implicit: 0, broken: 0, crossWallet: 0, crossProject: 0 };

describe("link tiles (QA T04 U7)", () => {
  it("shows plain counts on written networks", () => {
    expect(linkTiles({ ...s, broken: 3, crossWallet: 2 }, undefined).map((t) => t.value)).toEqual(["400", "3", "2"]);
  });

  it("on sampled seeded data: links estimated with ~, broken and across wallets say they can't be checked, never ~0", () => {
    const tiles = linkTiles(s, { traced: true, sampledRefs: true });
    expect(tiles.map((t) => t.value)).toEqual(["~400", NOT_CHECKED, NOT_CHECKED]);
    expect(tiles[0]!.note).toBe("estimated from a sample of seeded records");
    expect(tiles[1]!.note).toBe("Can't be checked for seeded data");
    expect(tiles.some((t) => /~0|^0$/.test(t.value))).toBe(false);
  });

  it("on untraced seeded data: no link count at all", () => {
    expect(linkTiles(s, { traced: false, sampledRefs: false }).every((t) => t.value === NOT_CHECKED)).toBe(true);
  });
});
