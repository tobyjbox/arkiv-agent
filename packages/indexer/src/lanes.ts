// A pool of rate-limited lanes, one per endpoint (A11: Rabdi keyed + public in parallel, each with
// its own budget). A call goes to the lane that is free soonest; a 429 pauses only its lane for
// `Retry-After`; a lane that keeps failing rests and its work moves to the others.

export type LaneSpec<C> = { name: string; client: C; perSecond: number };

type Lane<C> = LaneSpec<C> & { next: number; pausedUntil: number; restUntil: number; failures: number };

export type Lanes<C> = {
  /** Runs `fn` on a lane once `cost` calls fit its budget. Retries on another lane when it throws. */
  run<R>(cost: number, fn: (client: C) => Promise<R>): Promise<R>;
  /** Holds a lane back (a 429's `Retry-After`). */
  pause(name: string, ms: number): void;
  /** Calls per second across lanes that are not resting. */
  readonly perSecond: number;
  readonly names: readonly string[];
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function createLanes<C>(specs: readonly LaneSpec<C>[], { maxFailures = 3, restMs = 60_000 } = {}): Lanes<C> {
  if (!specs.length) throw new Error("createLanes needs at least one lane");
  const lanes: Lane<C>[] = specs.map((s) => ({ ...s, next: 0, pausedUntil: 0, restUntil: 0, failures: 0 }));
  const readyAt = (l: Lane<C>) => Math.max(l.next, l.pausedUntil, l.restUntil);

  async function run<R>(cost: number, fn: (client: C) => Promise<R>): Promise<R> {
    let lastError: unknown;
    for (let attempt = 0; attempt < lanes.length * maxFailures; attempt++) {
      const lane = lanes.reduce((a, b) => (readyAt(b) < readyAt(a) ? b : a));
      const now = Date.now();
      const at = Math.max(now, readyAt(lane));
      lane.next = at + (cost * 1_000) / lane.perSecond;
      if (at > now) await sleep(at - now);
      try {
        const result = await fn(lane.client);
        lane.failures = 0;
        return result;
      } catch (error) {
        lastError = error;
        if (++lane.failures >= maxFailures) {
          lane.failures = 0;
          lane.restUntil = Date.now() + restMs;
        }
      }
    }
    throw lastError;
  }

  return {
    run,
    pause: (name, ms) => {
      const lane = lanes.find((l) => l.name === name);
      if (lane) lane.pausedUntil = Math.max(lane.pausedUntil, Date.now() + ms);
    },
    get perSecond() {
      const now = Date.now();
      return lanes.filter((l) => l.restUntil <= now).reduce((sum, l) => sum + l.perSecond, 0);
    },
    names: lanes.map((l) => l.name),
  };
}

/** A 429's wait in ms: `Retry-After` seconds (or an HTTP date), else a second. */
export function retryAfterMs(header: string | null, now = Date.now()): number {
  if (!header) return 1_000;
  const seconds = Number(header);
  if (Number.isFinite(seconds)) return Math.max(0, seconds * 1_000);
  const at = Date.parse(header);
  return Number.isNaN(at) ? 1_000 : Math.max(0, at - now);
}
