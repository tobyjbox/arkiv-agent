import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, renameSync, rmdirSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

/** Persist the production build number across checkouts, using the same atomic counter as BoxOS. */
export function nextBuildVersion(directory = process.env.ARKIV_AGENT_BUILD_DIR || join(homedir(), ".arkiv-agent-builds")): string {
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  const lock = join(directory, "counter.lock");
  try {
    mkdirSync(lock);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
    throw new Error("ArkivAgent build counter is locked by another build.");
  }
  try {
    const counter = join(directory, "counter");
    let previous = 0;
    try {
      const stored = readFileSync(counter, "utf8").trim();
      if (!/^\d+$/.test(stored) || !Number.isSafeInteger(Number(stored))) throw new Error("Invalid ArkivAgent build counter.");
      previous = Number(stored);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    }
    const next = previous + 1;
    if (!Number.isSafeInteger(next)) throw new Error("ArkivAgent build counter exhausted.");
    const temporary = `${counter}.tmp`;
    writeFileSync(temporary, `${next}\n`, { mode: 0o600 });
    renameSync(temporary, counter);
    return `v0.1.${next}`;
  } finally {
    rmdirSync(lock);
  }
}

/** A GitHub source archive can use the CI revision when Git metadata is absent. */
export function buildRevision(cwd: string, fallback = process.env.GITHUB_SHA) {
  const git = (...args: string[]) => execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  const isSha = (value: string | undefined): value is string => /^[a-f\d]{40}$/i.test(value ?? "");
  try {
    const commit = git("rev-parse", "--verify", "HEAD");
    if (isSha(commit)) return { commit, modified: Boolean(git("status", "--porcelain")) };
  } catch {
    // Source archives and minimal build environments may have no Git metadata.
  }
  return { commit: isSha(fallback) ? fallback.toLowerCase() : "", modified: false };
}
