"use client";

import { Info } from "lucide-react";
import { historyBanner } from "../../lib/history-copy";
import { useNetwork } from "./network-context";

/** One line under the page header while the network's history is still loading; not dismissable (design/08 §2). */
export function HistoryBanner() {
  const { history, name } = useNetwork();
  if (history.state !== "loading") return null;
  return (
    <p role="status" className="flex items-start gap-2 rounded-md px-4 py-2 caption tint-info">
      <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
      {historyBanner(history, name)}
    </p>
  );
}
