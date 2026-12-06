/**
 * Which project hubs carry their name on the Decode map (A47): the `max` largest among those shown,
 * by live records, ties broken by id so the named set doesn't flicker between redraws. Ranking what is
 * shown, not a fixed record count, means a colour-key filter to small projects still names them.
 */
export function namedHubs(shown: readonly { id: string; kind: string; live: number }[], max: number): Set<string> {
  const hubs = shown.filter((n) => n.kind === "project");
  hubs.sort((a, b) => b.live - a.live || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  return new Set(hubs.slice(0, Math.max(0, max)).map((n) => n.id));
}
