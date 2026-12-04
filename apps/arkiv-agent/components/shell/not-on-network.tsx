"use client";

import { Info } from "lucide-react";
import type { NetworkId } from "../../lib/network";
import { switchNetwork } from "./network-context";

/**
 * Pattern "Not on this network" (design/08 §2): stands where the feature would be, so nav and
 * sections never vanish per network. "View on X" switches and lands on the same section.
 */
export function NotOnNetwork({ title, line, to, toName, anchor }: { title: string; line: string; to: NetworkId; toName: string; anchor: string }) {
  return (
    <div className="flex flex-wrap items-start gap-3 rounded-md p-4 tint-info">
      <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="font-medium text-text-primary">{title}</p>
        <p className="caption text-text-secondary">{line}</p>
      </div>
      <button type="button" onClick={() => switchNetwork(to, toName, `${window.location.pathname}${window.location.search}#${anchor}`)}
        className="caption font-medium text-accent underline-offset-2 hover:underline">View on {toName}</button>
    </div>
  );
}
