"use client";

import { useEffect, useRef, useState } from "react";
import { formatCount } from "../../lib/format";
import { payloadCopy, type PayloadResult } from "../../lib/payload-copy";
import { useNetHref, useNetwork } from "../shell/network-context";
import { CopyButton } from "../ui/copy-button";

/** No answer by then counts as failed (design/11 §4); the caption changes after SLOW_MS. */
const FAIL_MS = 15_000;
const SLOW_MS = 3_000;
const PREVIEW = 120;

/** Payloads read this session, so reopening a record shows its payload at once (design/11 §4). */
const read = new Map<string, { result: PayloadResult; at: number }>();

type State = { kind: "loading"; isSlow: boolean } | { kind: "cancelled" } | { kind: "failed" } | { kind: "done"; result: PayloadResult; at: number };

/**
 * A seeded record's payload (contract source), read from the node when the summary opens, never in
 * lists (design/11 §4): loading, slow with Cancel, loaded (first 120 characters, then Show all),
 * failed with Retry. The area is a polite live region that announces the outcome, not the source.
 */
export function SeededPayload({ recordKey }: { recordKey: string }) {
  const net = useNetHref();
  const { name } = useNetwork();
  const cached = read.get(recordKey);
  const [state, setState] = useState<State>(cached ? { kind: "done", ...cached } : { kind: "loading", isSlow: false });
  const [attempt, setAttempt] = useState(cached ? -1 : 0);
  const [isOpen, setOpen] = useState(false);
  const stop = useRef<AbortController | null>(null);

  useEffect(() => {
    if (attempt < 0) return;
    const controller = new AbortController();
    stop.current = controller;
    setState({ kind: "loading", isSlow: false });
    const slow = setTimeout(() => setState((s) => (s.kind === "loading" ? { kind: "loading", isSlow: true } : s)), SLOW_MS);
    const fail = setTimeout(() => controller.abort("timeout"), FAIL_MS);
    fetch(net(`/api/records/${recordKey}?part=payload`), { cache: "no-store", signal: controller.signal })
      .then((r) => (r.ok ? (r.json() as Promise<PayloadResult>) : Promise.reject(new Error(String(r.status)))))
      .then((result) => { const entry = { result, at: Date.now() }; read.set(recordKey, entry); setState({ kind: "done", ...entry }); })
      .catch(() => setState((s) => (controller.signal.reason === "cancel" ? { kind: "cancelled" } : s.kind === "loading" ? { kind: "failed" } : s)))
      .finally(() => { clearTimeout(slow); clearTimeout(fail); });
    return () => { clearTimeout(slow); clearTimeout(fail); controller.abort("unmount"); };
  }, [recordKey, attempt]);

  const retry = () => setAttempt((n) => Math.max(0, n) + 1);
  const copy = payloadCopy(state, name);
  return (
    <div aria-live="polite" aria-busy={state.kind === "loading"} className="mt-2 space-y-2" data-testid="seeded-payload">
      {state.kind === "loading" && (
        <div className="space-y-1.5" aria-hidden>
          {[92, 100, 76, 60].map((w) => <div key={w} className="shimmer h-3 rounded-sm bg-raised motion-reduce:animate-none" style={{ width: `${w}%` }} />)}
        </div>
      )}
      <p className={`caption ${state.kind === "failed" ? "rounded-sm px-2 py-1 tint-warn" : "text-text-tertiary"}`}>
        {copy}
        {state.kind === "loading" && state.isSlow && <> <button type="button" onClick={() => stop.current?.abort("cancel")} className="text-accent hover:underline">Cancel</button></>}
        {state.kind === "failed" && <> <button type="button" onClick={retry} className="font-medium underline hover:no-underline">Retry</button></>}
        {state.kind === "cancelled" && <> <button type="button" onClick={retry} className="text-accent hover:underline">Load contract source</button></>}
      </p>
      {state.kind === "done" && state.result.state === "loaded" && state.result.payload?.ok && state.result.payload.text !== null && (() => {
        const text = state.result.payload.text;
        return isOpen ? (
          <div className="relative">
            <pre className="mono-sm max-h-[60vh] overflow-auto whitespace-pre-wrap break-all rounded-sm bg-raised p-3" aria-label="Contract source">{text}</pre>
            <div className="mt-1 flex items-center gap-3 caption text-text-tertiary">
              <CopyButton value={text} label="Copy contract source" />
              {state.result.payload.truncated && <span>First {formatCount(text.length)} characters shown.</span>}
            </div>
          </div>
        ) : (
          <div>
            <pre className="mono-sm whitespace-pre-wrap break-all rounded-sm bg-raised p-3" aria-label="Start of the contract source">{text.slice(0, PREVIEW)}{text.length > PREVIEW ? "…" : ""}</pre>
            {text.length > PREVIEW && <button type="button" onClick={() => setOpen(true)} className="caption mt-1 text-accent hover:underline">Show all</button>}
          </div>
        );
      })()}
    </div>
  );
}
