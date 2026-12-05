"use client";

import { type KeyboardEvent, useRef } from "react";
import { THEME_OPTIONS, ThemeIcon, useTheme } from "./theme-context";

/**
 * Footer "Theme" row on phones only, below 400 px where the top bar has no theme button (design/09
 * §3 Footer; A19 removed it elsewhere, A21 kept it here): a three-option segmented control with
 * radiogroup semantics. Arrow keys move and choose (roving tabindex); 44 px targets.
 */
export function ThemeFooter() {
  const { theme, choose } = useTheme();
  const radios = useRef<(HTMLButtonElement | null)[]>([]);
  const n = THEME_OPTIONS.length;

  const onKey = (e: KeyboardEvent, i: number) => {
    const to = e.key === "ArrowRight" || e.key === "ArrowDown" ? i + 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : null;
    if (to === null) return;
    e.preventDefault();
    const next = THEME_OPTIONS[(to + n) % n]!;
    choose(next.id);
    radios.current[(to + n) % n]?.focus();
  };

  return (
    <div className="mt-4 flex items-center gap-3 min-[400px]:hidden">
      <span id="footer-theme-label" className="caption text-text-secondary">Theme</span>
      <div role="radiogroup" aria-labelledby="footer-theme-label" className="inline-flex rounded-md border border-border-subtle p-0.5" data-testid="theme-footer">
        {THEME_OPTIONS.map((o, i) => {
          const isOn = o.id === theme;
          return (
            <button
              key={o.id}
              ref={(el) => { radios.current[i] = el; }}
              type="button"
              role="radio"
              aria-checked={isOn}
              tabIndex={isOn ? 0 : -1}
              onClick={() => choose(o.id)}
              onKeyDown={(e) => onKey(e, i)}
              className={`flex min-h-11 items-center gap-1.5 rounded-sm px-3 caption ${isOn ? "bg-raised text-text-primary" : "text-text-secondary hover:text-text-primary"}`}
            >
              <ThemeIcon theme={o.id} size={14} />
              {o.short}
            </button>
          );
        })}
      </div>
    </div>
  );
}
