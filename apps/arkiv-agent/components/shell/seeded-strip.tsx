"use client";

import { Info } from "lucide-react";
import { isSummary, SEEDED_MISSING } from "../../lib/summary-copy";
import { useNetwork } from "./network-context";

/**
 * design/11 §2 source strip, in its §5 "summary missing" state: on a genesis-seeded network, every
 * page that reads the index says it shows written records only. Not dismissable; nothing elsewhere.
 * The "summary built" and "importing" states arrive with the summary import (T06).
 */
export function SeededStrip() {
  const { id } = useNetwork();
  if (!isSummary(id)) return null;
  return (
    <p className="flex items-start gap-2 rounded-md px-3 py-2 caption tint-warn" data-testid="seeded-strip">
      <Info size={14} className="mt-0.5 shrink-0" aria-hidden />
      <span className="hidden sm:inline"><span className="font-medium">{SEEDED_MISSING.title}</span> {SEEDED_MISSING.body}</span>
      <span className="sm:hidden">{SEEDED_MISSING.short}</span>
    </p>
  );
}
