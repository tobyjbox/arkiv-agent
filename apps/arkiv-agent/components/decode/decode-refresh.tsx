"use client";

import { type Dispatch, type SetStateAction, useEffect, useRef } from "react";
import type { DecodeSnapshot, DecodeUpdate } from "../../lib/decode-overview";
import { useNetHref } from "../shell/network-context";

const REFRESH_MS = 30_000;

/** Decode refreshes its own data, preserving the page, the camera, and any open records. */
export function DecodeRefresh({ snapshot, setSnapshot }: { snapshot: DecodeSnapshot; setSnapshot: Dispatch<SetStateAction<DecodeSnapshot>> }) {
  const net = useNetHref();
  const current = useRef(snapshot);
  current.current = snapshot;
  useEffect(() => {
    let request: AbortController | undefined;
    let lastChecked = Date.now();
    const poll = () => {
      if (request || document.hidden || Date.now() - lastChecked < REFRESH_MS) return;
      lastChecked = Date.now();
      const controller = new AbortController();
      request = controller;
      const { revision, stamp } = current.current;
      const query = new URLSearchParams({ revision, stamp });
      void fetch(net(`/api/decode?${query}`), { cache: "no-store", signal: controller.signal })
        .then(async (res) => {
          if (res.status !== 200) return;
          const update = await res.json() as DecodeUpdate;
          if (controller.signal.aborted) return;
          setSnapshot((previous) => previous.stamp === stamp ? { ...update, overview: update.overview ?? previous.overview } : previous);
        })
        .catch(() => { /* Keep the last complete view while the server is unavailable. */ })
        .finally(() => { request = undefined; });
    };
    const timer = setInterval(poll, REFRESH_MS);
    document.addEventListener("visibilitychange", poll);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", poll);
      request?.abort();
    };
  }, [net, setSnapshot]);
  return null;
}
