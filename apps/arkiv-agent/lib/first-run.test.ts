import { describe, expect, it } from "vitest";
import { FIRST_RUN } from "./first-run";

describe("first-run copy (T06, A11)", () => {
  it("covers Rabdi with and without an access key", () => {
    expect(FIRST_RUN.rabdi).toMatch(/about an hour with an access key/);
    expect(FIRST_RUN.rabdi).toMatch(/several hours on the public endpoint alone/);
  });
});
