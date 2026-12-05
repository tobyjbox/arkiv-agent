"use client";

import { CircleHelp } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

export function MetricHelp({ label, definition }: { label: string; definition: string }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const tip = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!open) return;
    const dismiss = (event: PointerEvent | KeyboardEvent) => {
      if (event instanceof KeyboardEvent ? event.key === "Escape" : !tip.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", dismiss);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", dismiss);
    };
  }, [open]);

  return (
    <span ref={tip} className="inline-flex align-middle" onMouseEnter={() => setOpen(true)} onMouseLeave={() => { if (!tip.current?.contains(document.activeElement)) setOpen(false); }}>
      <button type="button" aria-label={`What are ${label.toLowerCase()}?`} aria-describedby={open ? id : undefined}
        onFocus={() => setOpen(true)} onBlur={() => setOpen(false)} onClick={() => setOpen(true)}
        className="inline-flex size-6 items-center justify-center rounded-full text-text-tertiary hover:text-text-primary focus-visible:text-text-primary">
        <CircleHelp size={14} aria-hidden />
      </button>
      {open && <span id={id} role="tooltip" className="absolute inset-x-0 top-full z-30 min-w-full rounded-md border border-border-default bg-overlay p-3 text-left text-[13px] font-normal normal-case leading-5 tracking-normal text-text-secondary shadow-soft sm:right-auto sm:min-w-56">{definition}</span>}
    </span>
  );
}
