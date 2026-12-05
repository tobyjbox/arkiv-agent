/** Windowed decoder activity. RPC wait counts concurrent lookups only once in wall time. */
export function createDecodeMetrics(now = () => performance.now()) {
  const empty = () => ({ written: 0, undecodable: 0, reused: 0, rpcReads: 0, rpcDurationMs: 0, rpcWaitMs: 0 });
  let totals = empty();
  let windowStart = now();
  let inFlight = 0;
  let waitingSince = 0;

  return {
    written: () => { totals.written++; },
    undecodable: () => { totals.undecodable++; },
    reused: () => { totals.reused++; },
    async rpc<T>(read: () => Promise<T>): Promise<T> {
      const started = now();
      if (inFlight++ === 0) waitingSince = started;
      try {
        return await read();
      } finally {
        const finished = now();
        totals.rpcReads++;
        totals.rpcDurationMs += finished - started;
        if (--inFlight === 0) totals.rpcWaitMs += finished - waitingSince;
      }
    },
    takeWindow() {
      const at = now();
      if (inFlight) {
        totals.rpcWaitMs += at - waitingSince;
        waitingSince = at;
      }
      const elapsedMs = at - windowStart;
      const { rpcDurationMs, ...counts } = totals;
      totals = empty();
      windowStart = at;
      return {
        ...counts, elapsedMs,
        recordsPerMinute: elapsedMs > 0 ? counts.written * 60_000 / elapsedMs : 0,
        averageRpcMs: counts.rpcReads ? rpcDurationMs / counts.rpcReads : null,
      };
    },
  };
}

export type DecodeMetrics = ReturnType<typeof createDecodeMetrics>;

export function decodeProgress(window: ReturnType<DecodeMetrics["takeWindow"]>): string {
  const { written, undecodable, reused, rpcReads, rpcWaitMs, averageRpcMs, elapsedMs, recordsPerMinute } = window;
  const average = averageRpcMs === null ? "" : `, ${Math.round(averageRpcMs)} ms mean per read`;
  return `  decode: ${Math.round(recordsPerMinute)} records/min (${written} written, ${undecodable} undecodable in ${(elapsedMs / 1000).toFixed(1)} s) · ${reused} backfill inputs reused · RPC: ${rpcReads} reads completed, ${(rpcWaitMs / 1000).toFixed(1)} s waiting${average}`;
}
