import { mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import nextConfig from "../apps/arkiv-agent/next.config";
import { buildRevision, nextBuildVersion } from "./build-version";

let directory: string;

beforeEach(() => { directory = mkdtempSync(join(tmpdir(), "arkiv-build-version-")); });
afterEach(() => {
  vi.unstubAllEnvs();
  rmSync(directory, { recursive: true, force: true });
});

it("allocates sequential build versions and leaves the counter unchanged when locked", () => {
  expect(nextBuildVersion(directory)).toBe("v0.1.1");
  expect(nextBuildVersion(directory)).toBe("v0.1.2");
  mkdirSync(join(directory, "counter.lock"));
  expect(() => nextBuildVersion(directory)).toThrow(/counter is locked/);
  expect(readFileSync(join(directory, "counter"), "utf8")).toBe("2\n");
});

it("only accepts a full commit SHA when building a source archive", () => {
  const sha = "0123456789abcdef0123456789abcdef01234567";
  const absent = join(directory, "missing");
  expect(buildRevision(absent, sha)).toEqual({ commit: sha, modified: false });
  expect(buildRevision(absent, "main")).toEqual({ commit: "", modified: false });
});

it("reuses the production stamp on config reload and never allocates on server start", () => {
  vi.stubEnv("ARKIV_AGENT_BUILD_DIR", directory);
  vi.stubEnv("ARKIV_AGENT_BUILD_STAMP", undefined);
  const first = nextConfig("phase-production-build").env;
  expect(first?.ARKIV_AGENT_BUILD_VERSION).toBe("v0.1.1");
  expect(nextConfig("phase-production-build").env).toEqual(first);
  nextConfig("phase-production-server");
  expect(readFileSync(join(directory, "counter"), "utf8")).toBe("1\n");
});
