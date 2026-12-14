import type { ArchetypeId, GraphLink } from "@arkiv-agent/decode";

/** One colour per purpose; "unclear" is the quiet grey so decoded projects stand out. */
export const ARCHETYPE_COLOR: Record<ArchetypeId, string> = {
  marketplace: "#f5b544", social: "#ff8fc7", identity: "#a99bff", registry: "#6cb6ff", logistics: "#ff9d5c", health: "#ff7a7a",
  finance: "#ffd76a", game: "#4ade80", civic: "#3ddcc5", agents: "#c58bff", telemetry: "#7fd4ff", files: "#b8c4d9", test: "#7a8499", unclear: "#566175",
  // Betting and predictions (classification-enhance S3): lime, the free hue between finance yellow and game green.
  betting: "#b5e853",
};

export const LINK_KINDS: { kind: Exclude<GraphLink["kind"], "member">; label: string; color: string; hint: string }[] = [
  { kind: "ref", label: "Record links", color: "#3ddcc5", hint: "Records in one dataset point at records in another" },
  { kind: "shape", label: "Same record shape", color: "#a99bff", hint: "Two projects store records with the same attributes" },
  { kind: "builder", label: "Shared wallet", color: "#6cb6ff", hint: "The same wallet writes for both projects" },
];
/** Map-guide marks, matching what the 3D scene draws (the scene stays dark in both themes). */
export const GUIDE_COLOR = { project: "#3ddcc5", dataset: "#8590a6", particle: "#b6fff3", purpose: "#ff7a7a", flags: "#f5b544" } as const;
export const BROKEN_COLOR = "#ff7a7a";
export const BROKEN_PARTICLE_COLOR = "#ffb3b3";
export const MEMBER_COLOR = "#3a4a6b";
/** Record links up to this many all carry moving light; on a larger map only the selected project's do (T31). */
export const PARTICLES_ALL_MAX = 200;
/** At most this many lights move along one record-link line. */
export const PARTICLES_MAX = 5;

export const flagColor = (flags: number) => (flags === 0 ? "#3a4459" : flags === 1 ? "#f5b544" : "#ff7a7a");

/** On-chain text goes into the graph's HTML tooltip: escape it. */
export const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
